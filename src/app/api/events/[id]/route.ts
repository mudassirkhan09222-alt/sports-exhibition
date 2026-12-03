import { NextResponse } from "next/server";
import { getEventById } from "@/lib/events";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  const event = await getEventById(eventId);
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const isPublic = event.status === "approved" || event.status === "completed";
  if (!isPublic) {
    const user = await getCurrentUser();
    if (!user || (user.role !== "admin" && user.id !== event.organizer_id)) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
  }

  return NextResponse.json({ event });
}
