import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { listSubscribersForExport } from "@/lib/db";

function tokenMatches(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export async function GET(req: NextRequest) {
  const expected = process.env.ADMIN_EXPORT_TOKEN;
  if (!expected) {
    return NextResponse.json({ error: "ADMIN_EXPORT_TOKEN is not configured." }, { status: 500 });
  }
  const provided = req.nextUrl.searchParams.get("token");
  if (!tokenMatches(provided, expected)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }

  const subscribers = await listSubscribersForExport();
  const header = ["name", "email", "phone", "marketing_consent", "subscription_status", "signed_up_at"];
  const lines = [header.join(",")];
  for (const s of subscribers) {
    lines.push(
      [
        csvEscape(s.full_name ?? ""),
        csvEscape(s.email),
        csvEscape(s.phone_number ?? ""),
        s.marketing_consent ? "yes" : "no",
        csvEscape(s.subscription_status),
        csvEscape(s.created_at),
      ].join(",")
    );
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sharkbot-subscribers.csv"`,
    },
  });
}
