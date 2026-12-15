import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/current-user";
import { db } from "@/lib/db";
import { playlists } from "@/lib/schema";

type Context = { params: { id: string } };

export async function PATCH(request: NextRequest, { params }: Context) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "ล็อกอินก่อน" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 120 || typeof body.description !== "string" || body.description.length > 400 || typeof body.isPublic !== "boolean") {
    return NextResponse.json({ error: "กรอกข้อมูลเพลย์ลิสต์ให้ครบ" }, { status: 400 });
  }

  try {
    const updated = await db.update(playlists)
      .set({ name, description: body.description.trim() || null, isPublic: body.isPublic ? 1 : 0 })
      .where(and(eq(playlists.id, params.id), eq(playlists.userId, userId)))
      .returning({ id: playlists.id });
    if (!updated.length) return NextResponse.json({ error: "ไม่พบเพลย์ลิสต์" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "ล็อกอินก่อน" }, { status: 401 });
  try {
    const deleted = await db.delete(playlists)
      .where(and(eq(playlists.id, params.id), eq(playlists.userId, userId)))
      .returning({ id: playlists.id });
    if (!deleted.length) return NextResponse.json({ error: "ไม่พบเพลย์ลิสต์" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "ลบเพลย์ลิสต์ไม่สำเร็จ" }, { status: 500 });
  }
}
