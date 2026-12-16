import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createSubscriber, findSubscriberByEmail } from "@/lib/db";
import { createSession, setSessionCookie } from "@/lib/auth";

function isAtLeast18(dateOfBirth: string): boolean {
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return false;
  const eighteenYearsAgo = new Date();
  eighteenYearsAgo.setFullYear(eighteenYearsAgo.getFullYear() - 18);
  return dob <= eighteenYearsAgo;
}

export async function POST(req: NextRequest) {
  const { email, password, fullName, dateOfBirth, phoneNumber, marketingConsent } = await req
    .json()
    .catch(() => ({
      email: "",
      password: "",
      fullName: "",
      dateOfBirth: "",
      phoneNumber: "",
      marketingConsent: false,
    }));

  if (typeof fullName !== "string" || fullName.trim().length < 2) {
    return NextResponse.json({ error: "Enter your full name." }, { status: 400 });
  }
  if (typeof email !== "string" || !email.includes("@")) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }
  if (typeof password !== "string" || password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }
  if (typeof dateOfBirth !== "string" || !dateOfBirth) {
    return NextResponse.json({ error: "Enter your date of birth." }, { status: 400 });
  }
  if (!isAtLeast18(dateOfBirth)) {
    return NextResponse.json({ error: "You must be at least 18 to use SharkBot Alerts." }, { status: 400 });
  }
  const cleanPhone = typeof phoneNumber === "string" ? phoneNumber.trim() : "";
  const consent = marketingConsent === true;
  // TCPA requires express consent before texting someone for marketing — so a
  // phone number is only stored if they checked the consent box for it.
  if (cleanPhone && !consent) {
    return NextResponse.json(
      { error: "Check the box to confirm you'd like text updates, or leave the phone number blank." },
      { status: 400 }
    );
  }

  const existing = await findSubscriberByEmail(email);
  if (existing) {
    return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const subscriber = await createSubscriber(
    email,
    passwordHash,
    fullName,
    dateOfBirth,
    cleanPhone || null,
    consent
  );

  const token = await createSession(subscriber.id);
  await setSessionCookie(token);

  return NextResponse.json({ ok: true });
}
