import crypto from "crypto";
import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  buildOrganizerBookingWhatsAppUrl,
  buildOrganizerTicketWhatsAppUrl,
} from "@/lib/constants";
import { findBookingByReference, listUserBookings } from "@/lib/bookings";

function generateBookingReference(eventId: number, prefix: "S" | "T"): string {
  const token = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `SE-${eventId}-${prefix}${token}`;
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const reference = url.searchParams.get("reference");

    if (reference !== null) {
      const booking = await findBookingByReference(reference);
      if (!booking) {
        return NextResponse.json(
          { error: "No booking found with that reference." },
          { status: 404 }
        );
      }
      return NextResponse.json({ booking });
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const bookings = await listUserBookings(user.id);
    return NextResponse.json({ bookings });
  } catch (error) {
    console.error("Get bookings error:", error);
    return NextResponse.json(
      { error: "Unable to load bookings." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const body = await request.json();

    const bookingType = body.booking_type === "ticket" ? "ticket" : "stall";
    const eventId = Number(body.event_id);
    const quantity = Math.floor(Number(body.quantity ?? 1));
    const attendeeName = String(body.attendee_name ?? "").trim();
    const attendeePhone = String(body.attendee_phone ?? "").trim();
    const attendeeEmail = String(body.attendee_email ?? "").trim() || null;

    if (!Number.isInteger(eventId) || eventId <= 0) {
      return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      return NextResponse.json(
        { error: "Quantity must be between 1 and 50." },
        { status: 400 }
      );
    }
    if (attendeeName.length < 2 || attendeeName.length > 120) {
      return NextResponse.json(
        { error: "Please enter your name (2–120 characters)." },
        { status: 400 }
      );
    }
    if (attendeePhone.replace(/\D/g, "").length < 7) {
      return NextResponse.json(
        { error: "Please enter a valid phone / WhatsApp number." },
        { status: 400 }
      );
    }
    if (attendeeEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(attendeeEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid email address or leave it blank." },
        { status: 400 }
      );
    }

    const db = await getDb();

    // Load authoritative event row + organizer phone
    const [eventRows] = await db.query<RowDataPacket[]>(
      `SELECT e.id, e.title, e.status, e.entry_type, e.ticket_price,
              e.ticket_capacity, e.tickets_available, e.has_stalls,
              u.phone AS organizer_phone
       FROM events e
       JOIN users u ON u.id = e.organizer_id
       WHERE e.id = ?
       LIMIT 1`,
      [eventId]
    );

    if (eventRows.length === 0) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const eventRow = eventRows[0];
    if (eventRow.status !== "approved") {
      return NextResponse.json(
        { error: "Bookings are only open for approved upcoming exhibitions." },
        { status: 400 }
      );
    }

    const organizerPhone = eventRow.organizer_phone
      ? String(eventRow.organizer_phone)
      : null;

    // TICKET BOOKING FLOW
    if (bookingType === "ticket") {
      if (eventRow.entry_type !== "paid" || Number(eventRow.ticket_price) <= 0) {
        return NextResponse.json(
          { error: "Ticket booking is only available for paid events." },
          { status: 400 }
        );
      }

      const ticketsAvailable =
        eventRow.tickets_available !== null &&
        eventRow.tickets_available !== undefined
          ? Number(eventRow.tickets_available)
          : null;

      if (ticketsAvailable !== null && ticketsAvailable < quantity) {
        return NextResponse.json(
          {
            error:
              ticketsAvailable <= 0
                ? "Tickets for this exhibition are currently sold out."
                : `Only ${ticketsAvailable} ticket(s) remaining.`,
          },
          { status: 409 }
        );
      }

      // Server-computed pricing from MySQL events.ticket_price
      const unitPrice = Number(eventRow.ticket_price);
      const totalAmount = Number((unitPrice * quantity).toFixed(2));
      const bookingReference = generateBookingReference(eventId, "T");

      const [insertRes] = await db.query<ResultSetHeader>(
        `INSERT INTO bookings (
          booking_reference, booking_type, event_id, stall_option_id, user_id,
          attendee_name, attendee_phone, attendee_email,
          quantity, unit_price, total_amount,
          payment_method, payment_status
        ) VALUES (?, 'ticket', ?, NULL, ?, ?, ?, ?, ?, ?, ?, 'whatsapp', 'whatsapp_pending')`,
        [
          bookingReference,
          eventId,
          user ? user.id : null,
          attendeeName,
          attendeePhone,
          attendeeEmail,
          quantity,
          unitPrice,
          totalAmount,
        ]
      );

      const whatsappUrl = buildOrganizerTicketWhatsAppUrl({
        organizerPhone,
        bookingReference,
        eventTitle: String(eventRow.title),
        unitPrice,
        quantity,
        totalAmount,
        attendeeName,
        attendeePhone,
        attendeeEmail,
      });

      return NextResponse.json(
        {
          booking: {
            id: insertRes.insertId,
            booking_reference: bookingReference,
            booking_type: "ticket",
            event_id: eventId,
            stall_option_id: null,
            stall_name: null,
            quantity,
            unit_price: unitPrice,
            total_amount: totalAmount,
            payment_method: "whatsapp",
            payment_status: "whatsapp_pending",
          },
          whatsapp_url: whatsappUrl,
          organizer_has_phone: Boolean(whatsappUrl),
        },
        { status: 201 }
      );
    }

    // STALL BOOKING FLOW
    const stallOptionId = Number(body.stall_option_id);
    if (!Number.isInteger(stallOptionId) || stallOptionId <= 0) {
      return NextResponse.json(
        { error: "Please select a valid stall option." },
        { status: 400 }
      );
    }

    if (!eventRow.has_stalls) {
      return NextResponse.json(
        { error: "This exhibition does not offer stall bookings." },
        { status: 400 }
      );
    }

    const [stallRows] = await db.query<RowDataPacket[]>(
      `SELECT id, name_or_size, price, available_qty
       FROM stall_options
       WHERE id = ? AND event_id = ?
       LIMIT 1`,
      [stallOptionId, eventId]
    );

    if (stallRows.length === 0) {
      return NextResponse.json(
        { error: "Selected stall option was not found for this event." },
        { status: 404 }
      );
    }

    const stall = stallRows[0];
    const availableQty = Number(stall.available_qty);
    if (availableQty < quantity) {
      return NextResponse.json(
        {
          error:
            availableQty <= 0
              ? "This stall tier is currently sold out."
              : `Only ${availableQty} stall(s) remaining in this tier.`,
        },
        { status: 409 }
      );
    }

    // Server-computed pricing from MySQL stall_options.price
    const unitPrice = Number(stall.price);
    const totalAmount = Number((unitPrice * quantity).toFixed(2));
    const bookingReference = generateBookingReference(eventId, "S");

    const [insertRes] = await db.query<ResultSetHeader>(
      `INSERT INTO bookings (
        booking_reference, booking_type, event_id, stall_option_id, user_id,
        attendee_name, attendee_phone, attendee_email,
        quantity, unit_price, total_amount,
        payment_method, payment_status
      ) VALUES (?, 'stall', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'whatsapp', 'whatsapp_pending')`,
      [
        bookingReference,
        eventId,
        stallOptionId,
        user ? user.id : null,
        attendeeName,
        attendeePhone,
        attendeeEmail,
        quantity,
        unitPrice,
        totalAmount,
      ]
    );

    const whatsappUrl = buildOrganizerBookingWhatsAppUrl({
      organizerPhone,
      bookingReference,
      eventTitle: String(eventRow.title),
      stallName: String(stall.name_or_size),
      quantity,
      totalAmount,
      attendeeName,
      attendeePhone,
      attendeeEmail,
    });

    return NextResponse.json(
      {
        booking: {
          id: insertRes.insertId,
          booking_reference: bookingReference,
          booking_type: "stall",
          event_id: eventId,
          stall_option_id: stallOptionId,
          stall_name: String(stall.name_or_size),
          quantity,
          unit_price: unitPrice,
          total_amount: totalAmount,
          payment_method: "whatsapp",
          payment_status: "whatsapp_pending",
        },
        whatsapp_url: whatsappUrl,
        organizer_has_phone: Boolean(whatsappUrl),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create booking error:", error);
    return NextResponse.json(
      { error: "Unable to create booking. Please try again." },
      { status: 500 }
    );
  }
}
