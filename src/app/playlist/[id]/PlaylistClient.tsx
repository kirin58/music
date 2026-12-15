"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ListMusic, Play, Share2, Trash2 } from "lucide-react";
import { TrackRow } from "@/components/track/TrackCard";
import type { Playlist } from "@/lib/schema";
import { usePlayer, type QueueTrack } from "@/store/player-store";

export function PlaylistClient({
  playlist,
  initial,
  owner
}: {
  playlist: Playlist;
  initial: QueueTrack[];
  owner: boolean;
}) {
  const router = useRouter();
  const playQueue = usePlayer((state) => state.playQueue);
  const [trackId, setTrackId] = useState("");
  const [catalog, setCatalog] = useState<QueueTrack[]>();
  const [editing, setEditing] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const id = encodeURIComponent(playlist.id);
  const available = catalog?.filter((track) => !initial.some((entry) => entry.id === track.id));
  const disabled = busy || refreshing;

  async function loadCatalog() {
    setLoadingCatalog(true);
    try {
      const response = await fetch("/api/tracks?limit=100");
      const data = await response.json();
      if (!response.ok || data.error) throw new Error();
      setCatalog(data.tracks);
    } catch {
      setMessage("โหลดรายชื่อเพลงไม่สำเร็จ");
    } finally {
      setLoadingCatalog(false);
    }
  }

  async function update(path: string, method: string, body: object | undefined, success: () => void) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(path, {
        method,
        ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {})
      });
      if (!response.ok) {
        const { error } = await response.json().catch(() => ({}));
        setMessage(error || "บันทึกการเปลี่ยนแปลงไม่สำเร็จ");
        return;
      }
      success();
    } catch {
      setMessage("เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  }

  function changeTrack(method: "POST" | "DELETE", selected: string) {
    if (!selected) return;
    void update(`/api/playlists/${id}/tracks`, method, { trackId: selected }, () => {
      if (method === "POST") setTrackId("");
      setMessage(method === "POST" ? "เพิ่มเพลงแล้ว" : "นำเพลงออกแล้ว");
      startTransition(() => router.refresh());
    });
  }

  async function share() {
    const url = new URL(`/playlist/${id}`, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setMessage("คัดลอกลิงก์แล้ว");
    } catch {
      setMessage(url);
    }
  }

  return (
    <div className="mt-2">
      <section className="flex items-start gap-4 rounded-2xl bg-gradient-to-br from-[#2a2a2a] to-surface-raised p-4 sm:gap-5 sm:p-6">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-surface-hover text-brand sm:h-28 sm:w-28">
          <ListMusic aria-hidden="true" size={30} />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-zinc-400">{playlist.isPublic === 1 ? "เพลย์ลิสต์สาธารณะ" : "เพลย์ลิสต์ส่วนตัว"}</p>
          <h1 className="mt-1 break-words text-2xl font-extrabold sm:text-3xl">{playlist.name}</h1>
          {playlist.description && <p className="mt-1 text-sm text-zinc-300">{playlist.description}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => playQueue(initial)} disabled={!initial.length} className="btn-brand inline-flex items-center gap-2">
              <Play size={15} fill="currentColor" /> เล่นทั้งหมด
            </button>
            {playlist.isPublic === 1 && (
              <button onClick={share} className="btn-ghost inline-flex items-center gap-2"><Share2 size={15} /> แชร์ลิงก์</button>
            )}
            {owner && <button onClick={() => setEditing(!editing)} aria-expanded={editing} className="btn-ghost">แก้ไขเพลย์ลิสต์</button>}
          </div>
        </div>
      </section>

      {editing && (
        <form className="card mt-4 grid max-w-xl gap-3 p-4" onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void update(`/api/playlists/${id}`, "PATCH", {
            name: form.get("name"),
            description: form.get("description"),
            isPublic: form.has("isPublic")
          }, () => {
            setEditing(false);
            setMessage("บันทึกเพลย์ลิสต์แล้ว");
            startTransition(() => router.refresh());
          });
        }}>
          <label className="grid gap-1 text-sm">ชื่อเพลย์ลิสต์
            <input className="input" name="name" defaultValue={playlist.name} required maxLength={120} />
          </label>
          <label className="grid gap-1 text-sm">คำอธิบาย
            <textarea className="input" name="description" defaultValue={playlist.description ?? ""} maxLength={400} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isPublic" defaultChecked={playlist.isPublic === 1} /> เปิดให้ค้นหาและแชร์ลิงก์
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={disabled} className="btn-brand">บันทึก</button>
            <button type="button" disabled={disabled} className="btn-ghost text-red-300" onClick={() => {
              if (!window.confirm(`ลบเพลย์ลิสต์ “${playlist.name}” หรือไม่?`)) return;
              void update(`/api/playlists/${id}`, "DELETE", undefined, () => {
                startTransition(() => {
                  router.replace("/library");
                  router.refresh();
                });
              });
            }}>ลบเพลย์ลิสต์</button>
          </div>
        </form>
      )}

      {message && <p role="status" className="mt-3 break-words text-sm text-zinc-300">{message}</p>}

      <div className="mt-5">
        {initial.length === 0 && <p className="text-sm text-zinc-400">เพลย์ลิสต์นี้ยังไม่มีเพลง</p>}
        {initial.map((track, index) => (
          <div key={track.id} className="flex items-center gap-1">
            <div className="min-w-0 flex-1"><TrackRow track={track} queue={initial} index={index} /></div>
            {owner && (
              <button type="button" onClick={() => changeTrack("DELETE", track.id)} disabled={disabled}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-zinc-400 hover:bg-surface-hover hover:text-white disabled:opacity-50"
                aria-label={`นำ ${track.title} ออกจากเพลย์ลิสต์`}>
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
      </div>

      {owner && (
        <div className="card mt-6 p-4">
          <h2 className="text-sm font-semibold">เพิ่มเพลงเข้าเพลย์ลิสต์</h2>
          {available ? (
            <form className="mt-2 flex gap-2" onSubmit={(event) => {
              event.preventDefault();
              changeTrack("POST", trackId);
            }}>
              <select aria-label="เลือกเพลง" value={trackId} onChange={(e) => setTrackId(e.target.value)} className="input min-w-0">
                <option value="">{available.length ? "เลือกเพลง" : "ไม่มีเพลงให้เพิ่ม"}</option>
                {available.map((track) => <option key={track.id} value={track.id}>{track.title} — {track.artist}</option>)}
              </select>
              <button type="submit" disabled={!trackId || disabled} className="btn-brand shrink-0">เพิ่ม</button>
            </form>
          ) : (
            <button onClick={loadCatalog} disabled={loadingCatalog} className="btn-ghost mt-2">
              {loadingCatalog ? "กำลังโหลด…" : "โหลดรายชื่อเพลง"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
