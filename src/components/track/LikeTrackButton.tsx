"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import type { QueueTrack } from "@/store/player-store";
import { useLikedTracks } from "./LikedTracksProvider";

export function LikeTrackButton({ track }: { track: QueueTrack }) {
  const pathname = usePathname();
  const { status, tracks, isPending, toggle, retry } = useLikedTracks();
  const [errorTrackId, setErrorTrackId] = useState<string | null>(null);
  const liked = tracks.some((entry) => entry.id === track.id);
  const saving = isPending(track.id);
  const className = "grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-surface-hover hover:text-white disabled:opacity-50";

  useEffect(() => {
    if (!errorTrackId) return;
    const timer = setTimeout(() => setErrorTrackId(null), 4000);
    return () => clearTimeout(timer);
  }, [errorTrackId]);

  if (status === "signed-out") {
    const label = `เข้าสู่ระบบเพื่อกดถูกใจ ${track.title}`;
    return (
      <Link
        href={{ pathname: "/login", query: { callbackUrl: pathname } }}
        onClick={(event) => event.stopPropagation()}
        aria-label={label}
        title={label}
        className={`${className} text-zinc-400`}
      >
        <Heart size={17} aria-hidden="true" />
      </Link>
    );
  }

  const label = status === "error"
    ? "โหลดเพลงที่ถูกใจอีกครั้ง"
    : liked ? `เลิกถูกใจ ${track.title}` : `ถูกใจ ${track.title}`;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={async (event) => {
          event.stopPropagation();
          if (status === "error") {
            retry();
            return;
          }
          setErrorTrackId(null);
          try {
            await toggle(track);
          } catch {
            setErrorTrackId(track.id);
          }
        }}
        disabled={saving || status === "loading"}
        aria-label={label}
        title={label}
        className={`${className} ${liked ? "text-brand" : "text-zinc-400"}`}
      >
        <Heart size={17} fill={liked ? "currentColor" : "none"} aria-hidden="true" />
      </button>
      <span aria-live="polite" className={errorTrackId === track.id
        ? "absolute right-0 z-20 w-36 rounded-lg border border-surface-border bg-surface-raised p-2 text-xs shadow-lg"
        : "sr-only"}>
        {errorTrackId === track.id ? "บันทึกไม่สำเร็จ ลองอีกครั้ง" : ""}
      </span>
    </div>
  );
}
