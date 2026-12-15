"use client";

import { ListEnd, ListPlus, MoreHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePlayer, type QueueTrack } from "@/store/player-store";

export function TrackQueueActions({ track }: { track: QueueTrack }) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const enqueue = usePlayer((state) => state.enqueue);

  function close() {
    if (detailsRef.current) detailsRef.current.open = false;
  }

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !detailsRef.current?.contains(event.target)) close();
    };
    document.addEventListener("pointerdown", closeOnOutside);
    return () => document.removeEventListener("pointerdown", closeOnOutside);
  }, [open]);

  function add(position: "next" | "last") {
    enqueue(track, position);
    close();
    triggerRef.current?.focus();
  }

  return (
    <details
      ref={detailsRef}
      className="relative shrink-0 open:z-20"
      onClick={(event) => event.stopPropagation()}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !detailsRef.current?.open) return;
        close();
        triggerRef.current?.focus();
      }}
    >
      <summary
        ref={(element) => { triggerRef.current = element; }}
        aria-label={`ตัวเลือกของ ${track.title}`}
        title="ตัวเลือกเพลง"
        className="grid h-9 w-9 cursor-pointer list-none place-items-center rounded-full text-zinc-400 hover:bg-surface-hover hover:text-white [&::-webkit-details-marker]:hidden"
      >
        <MoreHorizontal size={20} aria-hidden="true" />
      </summary>
      <div className="absolute right-0 top-full mt-1 w-44 rounded-xl border border-surface-border bg-surface-raised p-1 shadow-xl">
        <button
          type="button"
          onClick={() => add("next")}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-left text-sm hover:bg-surface-hover focus-visible:bg-surface-hover"
        >
          <ListPlus size={17} aria-hidden="true" /> เล่นเป็นเพลงถัดไป
        </button>
        <button
          type="button"
          onClick={() => add("last")}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-left text-sm hover:bg-surface-hover focus-visible:bg-surface-hover"
        >
          <ListEnd size={17} aria-hidden="true" /> เพิ่มท้ายคิว
        </button>
      </div>
    </details>
  );
}
