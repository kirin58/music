import type { QueueTrack } from "@/store/player-store";

export type SearchResults = {
  tracks: QueueTrack[];
  artists: { name: string }[];
  albums: { title: string; artist: string }[];
  playlists: { id: string; name: string; description: string | null }[];
};

export function searchHref(query: string, selection?: { artist?: string; album?: string }) {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (selection?.artist) params.set("artist", selection.artist);
  if (selection?.album) params.set("album", selection.album);
  return params.size ? `/search?${params}` : "/search";
}
