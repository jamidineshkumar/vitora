import { NextResponse } from "next/server";
import { resolveMx } from "node:dns/promises";

export const runtime = "nodejs";

const allowedDomains = new Set(["vitapstudent.ac.in"]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const match = /^[a-z0-9._%+-]+@([a-z0-9.-]+)$/.exec(email);
    if (!match || !allowedDomains.has(match[1])) {
      return NextResponse.json({ valid: false, message: "Use a VIT-AP student email ending in @vitapstudent.ac.in." }, { status: 400 });
    }
    const domain = match[1];
    try {
      const records = await resolveMx(domain);
      if (!records.length) throw new Error("No MX records");
    } catch {
      return NextResponse.json({ valid: false, message: "The VIT-AP student email domain is not accepting mail right now. No OTP was sent." }, { status: 422 });
    }
    return NextResponse.json({ valid: true, message: "The address format and mail domain look valid. This check cannot confirm that the individual mailbox exists; Supabase will send the OTP now." });
  } catch {
    return NextResponse.json({ valid: false, message: "Could not validate the email address. Please try again. No OTP was sent." }, { status: 400 });
  }
}