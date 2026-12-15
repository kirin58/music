"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import type { QueueTrack } from "@/store/player-store";

type LikedTracks = {
  status: "loading" | "signed-out" | "ready" | "error";
  tracks: QueueTrack[];
  isPending: (trackId: string) => boolean;
  toggle: (track: QueueTrack) => Promise<void>;
  retry: () => void;
};

type Collection = {
  owner: string;
  tracks: QueueTrack[];
  status: "ready" | "error";
};

const LikedTracksContext = createContext<LikedTracks | null>(null);
const emptyTracks: QueueTrack[] = [];

function mutationKey(owner: string, trackId: string) {
  return JSON.stringify([owner, trackId]);
}

export function LikedTracksProvider({ children }: { children: ReactNode }) {
  const { data: session, status: sessionStatus } = useSession();
  const owner = session?.user?.id;
  const [collection, setCollection] = useState<Collection | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const running = useRef(new Set<string>());
  const active = collection?.owner === owner ? collection : null;

  useEffect(() => {
    if (!owner) {
      setCollection(null);
      return;
    }
    const controller = new AbortController();
    fetch("/api/likes", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load likes");
        const { tracks } = (await response.json()) as { tracks: QueueTrack[] };
        if (!controller.signal.aborted) setCollection({ owner, tracks, status: "ready" });
      })
      .catch(() => {
        if (!controller.signal.aborted) setCollection({ owner, tracks: [], status: "error" });
      });
    return () => controller.abort();
  }, [owner, refresh]);

  async function toggle(track: QueueTrack) {
    if (!owner || active?.status !== "ready") return;
    const key = mutationKey(owner, track.id);
    if (running.current.has(key)) return;

    const liked = active.tracks.some((entry) => entry.id === track.id);
    running.current.add(key);
    setPending(new Set(running.current));
    try {
      const response = await fetch("/api/likes", {
        method: liked ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackId: track.id })
      });
      if (!response.ok) throw new Error("Could not save like");
      setCollection((current) => {
        if (!current || current.owner !== owner || current.status !== "ready") return current;
        const rest = current.tracks.filter((entry) => entry.id !== track.id);
        return { ...current, tracks: liked ? rest : [track, ...rest] };
      });
    } finally {
      running.current.delete(key);
      setPending(new Set(running.current));
    }
  }

  const status = active?.status ?? (sessionStatus === "loading" || owner ? "loading" : "signed-out");
  return (
    <LikedTracksContext.Provider value={{
      status,
      tracks: active?.tracks ?? emptyTracks,
      isPending: (trackId) => !!owner && pending.has(mutationKey(owner, trackId)),
      toggle,
      retry: () => {
        setCollection(null);
        setRefresh((count) => count + 1);
      }
    }}>
      {children}
    </LikedTracksContext.Provider>
  );
}

export function useLikedTracks() {
  const collection = useContext(LikedTracksContext);
  if (!collection) throw new Error("LikedTracksProvider is missing");
  return collection;
}
