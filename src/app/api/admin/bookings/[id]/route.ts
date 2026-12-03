import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { executeBookingActionTransaction } from "@/lib/bookings";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const bookingId = Number(id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return NextResponse.json({ error: "Invalid booking ID." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const action = String(body.action ?? "confirm");
    if (action !== "confirm" && action !== "update_assignment" && action !== "cancel") {
      return NextResponse.json({ error: "Invalid action." }, { status: 400 });
    }

    const result = await executeBookingActionTransaction({
      bookingId,
      actorUserId: user.id,
      isAdmin: true,
      action,
      assignedStallCode:
        String(body.assigned_stall_code ?? "").trim().slice(0, 60) || null,
      assignedLocation:
        String(body.assigned_location ?? "").trim().slice(0, 255) || null,
      organizerNotes: String(body.organizer_notes ?? "").trim() || null,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(result.data);
  } catch (error) {
    console.error("Admin update booking error:", error);
    return NextResponse.json(
      { error: "Unable to update booking." },
      { status: 500 }
    );
  }
}
