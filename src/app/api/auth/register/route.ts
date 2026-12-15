import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { users } from "@/lib/schema";
import { uid } from "@/lib/utils";

/** สมัครสมาชิกด้วยอีเมล + รหัสผ่าน */
export async function POST(req: NextRequest) {
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "ข้อมูลสมัครสมาชิกไม่ถูกต้อง" }, { status: 400 });
  }

  const { name, email, password } = body as Record<string, unknown>;
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
    return NextResponse.json({ error: "อีเมลไม่ถูกต้อง" }, { status: 400 });
  }
  if (typeof password !== "string" || password.length < 6) {
    return NextResponse.json({ error: "รหัสผ่านอย่างน้อย 6 ตัวอักษร" }, { status: 400 });
  }

  const cleanName = (typeof name === "string" ? name.trim().slice(0, 80) : "") || cleanEmail.split("@")[0];
  const passwordHash = await bcrypt.hash(password, 10).catch(() => null);
  if (!passwordHash) {
    return NextResponse.json({ error: "สมัครสมาชิกไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
  }

  try {
    const [created] = await db.insert(users).values({
      id: uid("usr"),
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      provider: "credentials"
    }).onConflictDoNothing({ target: users.email }).returning({ id: users.id });

    if (!created) {
      return NextResponse.json({ error: "อีเมลนี้สมัครแล้ว ไปหน้าล็อกอิน" }, { status: 409 });
    }
    return NextResponse.json(created, { status: 201 });
  } catch {
    console.error("[registration] Database write failed");
    return NextResponse.json(
      { error: "ระบบสมัครสมาชิกยังเชื่อมต่อฐานข้อมูลไม่ได้ กรุณาลองใหม่ภายหลัง" },
      { status: 503 }
    );
  }
}
