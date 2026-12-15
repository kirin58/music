import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getUserId } from "@/lib/current-user";
import { db } from "@/lib/db";
import { playlists, playlistTracks, tracks } from "@/lib/schema";
import { PlaylistClient } from "./PlaylistClient";

export const dynamic = "force-dynamic";

export default async function PlaylistPage({ params }: { params: { id: string } }) {
  const [matches, userId] = await Promise.all([
    db.select().from(playlists).where(eq(playlists.id, params.id)).limit(1),
    getUserId()
  ]);
  const playlist = matches[0];
  const owner = !!userId && playlist?.userId === userId;
  if (!playlist || (playlist.isPublic !== 1 && !owner)) notFound();

  const joined = await db.select({ track: tracks }).from(playlistTracks)
    .innerJoin(tracks, eq(playlistTracks.trackId, tracks.id))
    .where(eq(playlistTracks.playlistId, playlist.id))
    .orderBy(asc(playlistTracks.addedAt), asc(playlistTracks.trackId));
  return <PlaylistClient playlist={playlist} initial={joined.map(({ track }) => track)} owner={owner} />;
}
