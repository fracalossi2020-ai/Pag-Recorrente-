import { NextResponse } from "next/server";
import { VAPID_PUBLIC } from "@/lib/web-push";

export async function GET() {
  if (!VAPID_PUBLIC) {
    return NextResponse.json({ error: "VAPID not configured" }, { status: 500 });
  }
  return NextResponse.json({ publicKey: VAPID_PUBLIC });
}
