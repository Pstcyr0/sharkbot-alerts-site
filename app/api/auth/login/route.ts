import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { findSubscriberByEmail } from "@/lib/db";
import { createSession, setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json().catch(() => ({ email: "", password: "" }));

  if (typeof email !== "string" || typeof password !== "string") {
    return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  }

  const subscriber = await findSubscriberByEmail(email);
  if (!subscriber) {
    return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  }

  const valid = await bcrypt.compare(password, subscriber.password_hash);
  if (!valid) {
    return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  }

  const token = await createSession(subscriber.id);
  await setSessionCookie(token);

  return NextResponse.json({ ok: true });
}
