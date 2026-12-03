import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { listOrganizerBookings } from "@/lib/bookings";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const bookings = await listOrganizerBookings(user.id);
    return NextResponse.json({ bookings });
  } catch (error) {
    console.error("List organizer bookings error:", error);
    return NextResponse.json(
      { error: "Unable to load event stall bookings." },
      { status: 500 }
    );
  }
}
