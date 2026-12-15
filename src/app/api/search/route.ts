import { and, desc, eq, or, sql, type AnyColumn } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { playlists, tracks } from "@/lib/schema";

function contains(column: AnyColumn, query: string) {
  const escaped = query.replace(/[\\%_]/g, "\\$&");
  return sql`${column} like ${`%${escaped}%`} escape '\\'`;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = (params.get("q") ?? "").trim().slice(0, 200);
  const artist = params.get("artist")?.slice(0, 200);
  const album = params.get("album")?.slice(0, 200);
  const suggest = params.get("suggest") === "1";
  const categoryLimit = suggest ? 2 : 12;
  const grouped = !!query && !artist && !album;

  try {
    const [songs, artists, albums, lists] = await Promise.all([
      db.select().from(tracks)
        .where(and(
          artist ? eq(tracks.artist, artist) : undefined,
          album ? eq(tracks.album, album) : undefined,
          query ? or(contains(tracks.title, query), contains(tracks.artist, query), contains(tracks.album, query)) : undefined
        ))
        .orderBy(desc(tracks.plays), desc(tracks.createdAt), tracks.id)
        .limit(suggest ? 3 : 50),
      grouped ? db.selectDistinct({ name: tracks.artist }).from(tracks)
        .where(contains(tracks.artist, query)).orderBy(tracks.artist).limit(categoryLimit) : [],
      grouped ? db.selectDistinct({ title: tracks.album, artist: tracks.artist }).from(tracks)
        .where(contains(tracks.album, query)).orderBy(tracks.album, tracks.artist).limit(categoryLimit) : [],
      grouped ? db.select({ id: playlists.id, name: playlists.name, description: playlists.description }).from(playlists)
        .where(and(eq(playlists.isPublic, 1), contains(playlists.name, query)))
        .orderBy(desc(playlists.createdAt), playlists.id).limit(categoryLimit) : []
    ]);

    return NextResponse.json({
      tracks: songs,
      artists,
      albums: albums.flatMap(({ title, artist }) => title ? [{ title, artist }] : []),
      playlists: lists
    });
  } catch {
    return NextResponse.json({ error: "ค้นหาไม่สำเร็จ" }, { status: 500 });
  }
}
