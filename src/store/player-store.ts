import { create } from "zustand";

export type QueueTrack = {
  id: string;
  title: string;
  artist: string;
  album?: string | null;
  coverUrl?: string | null;
  audioUrl: string;
  duration?: number | null;
  plays?: number | null;
  source?: string | null;
  youtubeId?: string | null;
  spotifyId?: string | null;
};

type QueueEntry = { id: number; track: QueueTrack };

type PlayerState = {
  current: QueueTrack | null;
  queue: QueueEntry[];
  index: number;
  isPlaying: boolean;
  shuffle: boolean;
  repeat: "off" | "one" | "all";
  queueNotice: { id: number; text: string } | null;
  play: (track: QueueTrack, queue?: QueueTrack[]) => void;
  playQueue: (queue: QueueTrack[], index?: number) => void;
  enqueue: (track: QueueTrack, position: "next" | "last") => void;
  playEntry: (id: number) => void;
  moveEntry: (id: number, direction: -1 | 1) => void;
  removeEntry: (id: number) => void;
  clearUpcoming: () => void;
  toggle: () => void;
  setPlaying: (playing: boolean) => void;
  next: () => void;
  prev: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
};

let entryCount = 0;

function makeEntry(track: QueueTrack): QueueEntry {
  return { id: ++entryCount, track };
}

function shuffleEntries(entries: QueueEntry[]) {
  for (let index = entries.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [entries[index], entries[other]] = [entries[other], entries[index]];
  }
  return entries;
}

export const usePlayer = create<PlayerState>((set, get) => {
  function startEntry(queue: QueueEntry[], index: number) {
    set({ queue, index, current: queue[index].track, isPlaying: true });
  }

  return {
    current: null,
    queue: [],
    index: -1,
    isPlaying: false,
    shuffle: false,
    repeat: "off",
    queueNotice: null,

    play: (track, list) => {
      const state = get();
      if (state.current?.id === track.id) {
        state.toggle();
        return;
      }
      const queue = list ?? [track, ...state.queue.map((entry) => entry.track).filter((item) => item.id !== track.id)];
      const index = queue.findIndex((item) => item.id === track.id);
      if (index === -1) state.playQueue([track, ...queue]);
      else state.playQueue(queue, index);
    },
    playQueue: (tracks, index = 0) => {
      if (!tracks[index]) return;
      const queue = tracks.map(makeEntry);
      if (get().shuffle) {
        const [current] = queue.splice(index, 1);
        startEntry([current, ...shuffleEntries(queue)], 0);
      } else {
        startEntry(queue, index);
      }
    },
    enqueue: (track, position) => set((state) => {
      const queue = [...state.queue];
      const index = position === "next" ? state.index + 1 : queue.length;
      const entry = makeEntry(track);
      queue.splice(index, 0, entry);
      return {
        queue,
        queueNotice: {
          id: entry.id,
          text: position === "next" ? `เล่นต่อไป: ${track.title}` : `เพิ่มในคิวแล้ว: ${track.title}`
        }
      };
    }),
    playEntry: (id) => {
      const { queue, index } = get();
      const upcomingIndex = queue.findIndex((entry) => entry.id === id);
      if (upcomingIndex <= index) return;
      // Move the chosen track up so earlier, unplayed entries stay in the queue.
      const reordered = [...queue];
      const [entry] = reordered.splice(upcomingIndex, 1);
      reordered.splice(index + 1, 0, entry);
      startEntry(reordered, index + 1);
    },
    moveEntry: (id, direction) => set((state) => {
      const index = state.queue.findIndex((entry) => entry.id === id);
      const destination = index + direction;
      if (index <= state.index || destination <= state.index || destination >= state.queue.length) return state;
      const queue = [...state.queue];
      [queue[index], queue[destination]] = [queue[destination], queue[index]];
      return { queue };
    }),
    removeEntry: (id) => set((state) => {
      const index = state.queue.findIndex((entry) => entry.id === id);
      if (index <= state.index) return state;
      return { queue: state.queue.filter((entry) => entry.id !== id) };
    }),
    clearUpcoming: () => set((state) => ({ queue: state.queue.slice(0, state.index + 1) })),
    toggle: () => {
      const { current, queue } = get();
      if (current) set((state) => ({ isPlaying: !state.isPlaying }));
      else if (queue.length) startEntry(queue, 0);
    },
    setPlaying: (isPlaying) => set({ isPlaying }),
    next: () => {
      const { queue, index, repeat } = get();
      if (!queue.length) return;
      const nextIndex = index + 1;
      if (nextIndex < queue.length) startEntry(queue, nextIndex);
      else if (repeat === "all") {
        const restarted = queue.map((entry) => makeEntry(entry.track));
        if (get().shuffle) shuffleEntries(restarted);
        startEntry(restarted, 0);
      } else set({ isPlaying: false });
    },
    prev: () => {
      const { queue, index } = get();
      if (index > 0) startEntry(queue, index - 1);
      else if (index === 0) startEntry([makeEntry(queue[0].track), ...queue.slice(1)], 0);
    },
    toggleShuffle: () => set((state) => ({
      shuffle: !state.shuffle,
      queue: state.shuffle
        ? state.queue
        : [...state.queue.slice(0, state.index + 1), ...shuffleEntries(state.queue.slice(state.index + 1))]
    })),
    cycleRepeat: () => set((state) => ({
      repeat: state.repeat === "off" ? "all" : state.repeat === "all" ? "one" : "off"
    }))
  };
});
