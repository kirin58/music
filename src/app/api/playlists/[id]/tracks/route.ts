import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { playlists, playlistTracks, tracks } from "@/lib/schema";
import { getUserId } from "@/lib/current-user";

type Context = { params: { id: string } };

async function changeTracks(req: NextRequest, playlistId: string, remove: boolean) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "ล็อกอินก่อน" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const trackId = body?.trackId;
  if (typeof trackId !== "string" || !trackId.trim()) {
    return NextResponse.json({ error: "เลือกเพลงก่อน" }, { status: 400 });
  }

  try {
    const [playlist] = await db.select({ id: playlists.id }).from(playlists)
      .where(and(eq(playlists.id, playlistId), eq(playlists.userId, userId)));
    if (!playlist) return NextResponse.json({ error: "ไม่พบเพลย์ลิสต์" }, { status: 404 });

    if (remove) {
      await db.delete(playlistTracks)
        .where(and(eq(playlistTracks.playlistId, playlistId), eq(playlistTracks.trackId, trackId)));
    } else {
      const [track] = await db.select({ id: tracks.id }).from(tracks).where(eq(tracks.id, trackId));
      if (!track) return NextResponse.json({ error: "ไม่พบเพลง" }, { status: 404 });
      await db.insert(playlistTracks).values({ playlistId, trackId }).onConflictDoNothing();
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "แก้ไขเพลงในเพลย์ลิสต์ไม่สำเร็จ" }, { status: 500 });
  }
}

export function POST(req: NextRequest, { params }: Context) {
  return changeTracks(req, params.id, false);
}

export function DELETE(req: NextRequest, { params }: Context) {
  return changeTracks(req, params.id, true);
}
