import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createSubscriber, findSubscriberByEmail } from "@/lib/db";
import { createSession, setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json().catch(() => ({ email: "", password: "" }));

  if (typeof email !== "string" || !email.includes("@")) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }
  if (typeof password !== "string" || password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  const existing = await findSubscriberByEmail(email);
  if (existing) {
    return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const subscriber = await createSubscriber(email, passwordHash);

  const token = await createSession(subscriber.id);
  await setSessionCookie(token);

  return NextResponse.json({ ok: true });
}
