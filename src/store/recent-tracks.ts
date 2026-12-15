import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { QueueTrack } from "./player-store";

type RecentTracksState = {
  tracks: QueueTrack[];
  record: (track: QueueTrack) => void;
  clear: () => void;
};

const storage = createJSONStorage<{ tracks: QueueTrack[] }>(() => ({
  getItem(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Playback and in-memory history still work with storage disabled or full.
    }
  },
  removeItem(key) {
    try {
      localStorage.removeItem(key);
    } catch {}
  }
}));

export const useRecentTracks = create<RecentTracksState>()(
  persist(
    (set) => ({
      tracks: [],
      record: (track) => set(({ tracks }) => ({
        tracks: [track, ...tracks.filter((entry) => entry.id !== track.id)].slice(0, 30)
      })),
      clear: () => set({ tracks: [] })
    }),
    {
      name: "waveform-recent-tracks",
      storage,
      partialize: (state) => ({ tracks: state.tracks }),
      skipHydration: true
    }
  )
);
