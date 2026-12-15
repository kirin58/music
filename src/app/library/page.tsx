"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { TrackRow } from "@/components/track/TrackCard";
import type { QueueTrack } from "@/store/player-store";
import { Plus } from "lucide-react";
import { useRecentTracks } from "@/store/recent-tracks";
import { useLikedTracks } from "@/components/track/LikedTracksProvider";

type Playlist = { id: string; name: string; description?: string | null; _count?: number };

export default function LibraryPage() {
  const recent = useRecentTracks((state) => state.tracks);
  const clearRecent = useRecentTracks((state) => state.clear);
  const { tracks: liked, status: likesStatus, retry: retryLikes } = useLikedTracks();
  const { data: session, status: sessionStatus } = useSession();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [playlistError, setPlaylistError] = useState("");

  async function refresh(signal?: AbortSignal) {
    const response = await fetch("/api/playlists", { signal });
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (!signal?.aborted) setPlaylists(result.playlists ?? []);
  }

  useEffect(() => {
    const controller = new AbortController();
    setPlaylists([]);
    setPlaylistError("");
    if (userId) void refresh(controller.signal).catch(() => {
      if (!controller.signal.aborted) setPlaylistError("โหลดเพลย์ลิสต์ไม่สำเร็จ");
    });
    return () => controller.abort();
  }, [userId]);

  async function createPlaylist(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !userId) return;
    setCreating(true);
    setPlaylistError("");
    try {
      const response = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() })
      });
      if (!response.ok) throw new Error();
      setName("");
      await refresh();
    } catch {
      setPlaylistError("อัปเดตรายการเพลย์ลิสต์ไม่สำเร็จ");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="mt-2 grid gap-4 lg:grid-cols-[320px_1fr]">
      <section className="card h-fit p-5">
        <h2 className="text-lg font-bold">เพลย์ลิสต์ของฉัน</h2>
        {userId && <form onSubmit={createPlaylist} className="mt-3 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ชื่อเพลย์ลิสต์ใหม่..."
            aria-label="ชื่อเพลย์ลิสต์ใหม่"
            maxLength={120}
            className="input"
          />
          <button className="btn-brand shrink-0" aria-label="สร้างเพลย์ลิสต์" disabled={creating || !name.trim()}>
            <Plus size={16} />
          </button>
        </form>}
        {playlistError && <p role="alert" className="mt-3 text-sm text-red-300">{playlistError}</p>}
        {sessionStatus === "unauthenticated" && <Link href="/login?callbackUrl=%2Flibrary" className="mt-3 block text-sm text-zinc-300 underline">เข้าสู่ระบบเพื่อสร้างเพลย์ลิสต์</Link>}
        {userId && <div className="mt-4 space-y-2">
          {playlists.length === 0 && (
            <p className="text-[13px] text-zinc-500">ยังไม่มีเพลย์ลิสต์ สร้างอันแรกเลย</p>
          )}
          {playlists.map((p) => (
            <Link
              key={p.id}
              href={`/playlist/${p.id}`}
              className="block rounded-lg bg-surface-hover p-3 transition hover:bg-[#333]"
            >
              <p className="truncate text-sm font-semibold">{p.name}</p>
              <p className="text-xs text-zinc-500">{p.description ?? "—"}</p>
            </Link>
          ))}
        </div>}
      </section>

      <div className="min-w-0 space-y-8">
        <section id="recent" className="scroll-mt-20">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">เพลงที่เปิดล่าสุด</h2>
            {recent.length > 0 && (
              <button
                type="button"
                onClick={clearRecent}
                className="rounded-lg px-2 py-1.5 text-sm text-zinc-400 hover:bg-surface-hover hover:text-white"
              >
                ล้างประวัติ
              </button>
            )}
          </div>
          <p className="mt-1 text-sm text-zinc-500">เก็บประวัติไว้ในเบราว์เซอร์นี้</p>
          <div className="mt-2">
            {recent.length === 0 ? (
              <p className="text-sm text-zinc-500">เพลงที่คุณเปิดจะปรากฏที่นี่</p>
            ) : (
              recent.map((track, index) => <TrackRow key={track.id} track={track} queue={recent} index={index} />)
            )}
          </div>
        </section>
        <section id="liked" className="scroll-mt-20">
          <h2 className="text-lg font-bold">เพลงที่ถูกใจ</h2>
          <div className="mt-2">
            {likesStatus === "signed-out" ? (
              <Link href="/login?callbackUrl=%2Flibrary%23liked" className="text-sm text-zinc-300 underline">
                เข้าสู่ระบบเพื่อดูเพลงที่ถูกใจ
              </Link>
            ) : likesStatus === "loading" ? (
              <p className="text-sm text-zinc-400">กำลังโหลดเพลงที่ถูกใจ…</p>
            ) : likesStatus === "error" ? (
              <button type="button" onClick={retryLikes} className="text-sm text-zinc-300 underline">
                โหลดเพลงที่ถูกใจไม่สำเร็จ ลองอีกครั้ง
              </button>
            ) : liked.length === 0 ? (
              <p className="text-sm text-zinc-500">กดหัวใจที่เพลงไหนก็จะมาอยู่ตรงนี้</p>
            ) : (
              liked.map((t, i) => <TrackRow key={t.id} track={t} queue={liked} index={i} />)
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
