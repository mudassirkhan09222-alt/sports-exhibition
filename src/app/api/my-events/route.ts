import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { listUserEvents } from "@/lib/events";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const events = await listUserEvents(user.id);
    return NextResponse.json({ events });
  } catch (error) {
    console.error("My events error:", error);
    return NextResponse.json(
      { error: "Unable to load your events." },
      { status: 500 }
    );
  }
}
