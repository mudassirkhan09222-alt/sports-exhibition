import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const action = String(body.listing_fee_status ?? "");

    if (action !== "paid" && action !== "whatsapp_pending") {
      return NextResponse.json(
        { error: "Invalid listing fee status update." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const [rows] = await db.query<RowDataPacket[]>(
      "SELECT id, organizer_id, status FROM events WHERE id = ? LIMIT 1",
      [eventId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const eventRow = rows[0];
    if (Number(eventRow.organizer_id) !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await db.query(
      "UPDATE events SET listing_fee_status = ? WHERE id = ?",
      [action, eventId]
    );

    return NextResponse.json({
      id: eventId,
      listing_fee_status: action,
    });
  } catch (error) {
    console.error("Listing fee update error:", error);
    return NextResponse.json(
      { error: "Unable to update listing fee status." },
      { status: 500 }
    );
  }
}
