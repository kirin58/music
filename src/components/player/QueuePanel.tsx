"use client";

import { useId, useRef } from "react";
import { ChevronDown, ChevronUp, ListMusic, Play, X } from "lucide-react";
import { usePlayer } from "@/store/player-store";

const iconButton = "grid h-10 w-10 shrink-0 place-items-center rounded-lg text-zinc-400 hover:bg-surface-hover hover:text-white disabled:opacity-25 disabled:hover:bg-transparent";

export function QueuePanel() {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const {
    current, queue, index, playEntry, moveEntry, removeEntry, clearUpcoming
  } = usePlayer();
  const upcoming = queue.slice(index + 1);

  function nextQueueFocus(button: HTMLButtonElement) {
    const row = button.parentElement;
    const nearbyRow = row?.nextElementSibling ?? row?.previousElementSibling;
    const focusTarget = nearbyRow?.querySelector("button") ?? closeRef.current;
    focusTarget?.focus();
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`เปิดคิวเพลง (${upcoming.length})`}
        title="คิวเพลง"
        className="relative grid h-10 w-10 shrink-0 place-items-center rounded-lg text-zinc-300 hover:bg-surface-hover hover:text-white"
        onClick={() => ref.current?.showModal()}
      >
        <ListMusic size={21} aria-hidden="true" />
        {upcoming.length > 0 && (
          <span className="absolute right-0 top-0 rounded-full bg-brand px-1 text-[10px] font-bold leading-4 text-black" aria-hidden="true">
            {upcoming.length}
          </span>
        )}
      </button>

      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border border-surface-border bg-surface-raised p-0 text-zinc-100 shadow-2xl backdrop:bg-black/60 sm:inset-x-auto sm:bottom-24 sm:right-5 sm:max-h-[75dvh] sm:w-[420px] sm:rounded-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-surface-border bg-surface-raised px-5 py-2">
          <h2 id={titleId} className="text-lg font-bold">คิวเพลง</h2>
          <button
            ref={closeRef}
            type="button"
            className={iconButton}
            aria-label="ปิดคิวเพลง"
            onClick={() => ref.current?.close()}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        {current && (
          <section className="border-b border-surface-border px-5 py-4">
            <h3 className="text-xs font-medium text-zinc-400">เพลงปัจจุบัน</h3>
            <p className="mt-1 break-words text-sm font-semibold text-brand">{current.title}</p>
            <p className="break-words text-sm text-zinc-400">{current.artist}</p>
          </section>
        )}

        <section className="p-4">
          <div className="flex min-h-9 items-center justify-between gap-2 px-1">
            <h3 className="text-sm font-semibold">เพลงถัดไป</h3>
            <button
              type="button"
              onClick={() => {
                clearUpcoming();
                closeRef.current?.focus();
              }}
              disabled={!upcoming.length}
              className="rounded-lg px-2 py-1.5 text-sm text-zinc-400 hover:bg-surface-hover hover:text-white disabled:opacity-40"
            >
              ล้างคิว
            </button>
          </div>
          {upcoming.length === 0 ? (
            <p className="px-1 py-3 text-sm text-zinc-400">ยังไม่มีเพลงในคิว</p>
          ) : (
            <ol className="mt-2 space-y-1">
              {upcoming.map(({ id, track }, position) => (
                <li key={id} className="flex items-center gap-0.5 rounded-lg bg-surface-hover/30 px-0.5">
                  <button
                    type="button"
                    onClick={(event) => {
                      nextQueueFocus(event.currentTarget);
                      playEntry(id);
                    }}
                    aria-label={`เล่น ${track.title} ตอนนี้`}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-surface-hover"
                  >
                    <Play size={15} className="shrink-0 text-zinc-400" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{track.title}</span>
                      <span className="block truncate text-xs text-zinc-400">{track.artist}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    onClick={() => moveEntry(id, -1)}
                    disabled={position === 0}
                    aria-label={`เลื่อน ${track.title} ขึ้น`}
                  >
                    <ChevronUp size={17} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    onClick={() => moveEntry(id, 1)}
                    disabled={position === upcoming.length - 1}
                    aria-label={`เลื่อน ${track.title} ลง`}
                  >
                    <ChevronDown size={17} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    onClick={(event) => {
                      nextQueueFocus(event.currentTarget);
                      removeEntry(id);
                    }}
                    aria-label={`นำ ${track.title} ออกจากคิว`}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      </dialog>
    </>
  );
}
