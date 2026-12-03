import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getDb } from "./db";
import type {
  BookingPaymentMethod,
  BookingPaymentStatus,
  BookingRecord,
  BookingType,
} from "./types";

function mapBookingRow(row: RowDataPacket): BookingRecord {
  return {
    id: Number(row.id),
    booking_reference: String(row.booking_reference),
    booking_type:
      row.booking_type === "ticket"
        ? ("ticket" as BookingType)
        : ("stall" as BookingType),
    event_id: Number(row.event_id),
    stall_option_id:
      row.stall_option_id !== null && row.stall_option_id !== undefined
        ? Number(row.stall_option_id)
        : null,
    user_id:
      row.user_id !== null && row.user_id !== undefined
        ? Number(row.user_id)
        : null,
    attendee_name: String(row.attendee_name),
    attendee_phone: String(row.attendee_phone),
    attendee_email: row.attendee_email ? String(row.attendee_email) : null,
    quantity: Number(row.quantity),
    unit_price: Number(row.unit_price),
    total_amount: Number(row.total_amount),
    payment_method:
      row.payment_method === "online"
        ? ("online" as BookingPaymentMethod)
        : ("whatsapp" as BookingPaymentMethod),
    payment_status: row.payment_status as BookingPaymentStatus,
    assigned_stall_code: row.assigned_stall_code
      ? String(row.assigned_stall_code)
      : null,
    assigned_location: row.assigned_location
      ? String(row.assigned_location)
      : null,
    organizer_notes: row.organizer_notes ? String(row.organizer_notes) : null,
    created_at: new Date(row.created_at).toISOString(),
    confirmed_at: row.confirmed_at
      ? new Date(row.confirmed_at).toISOString()
      : null,
    event_title: row.event_title ? String(row.event_title) : undefined,
    event_city: row.event_city ? String(row.event_city) : undefined,
    event_venue: row.event_venue ? String(row.event_venue) : undefined,
    event_start_datetime: row.event_start_datetime
      ? new Date(row.event_start_datetime).toISOString()
      : undefined,
    stall_name: row.stall_name ? String(row.stall_name) : null,
    organizer_name: row.organizer_name ? String(row.organizer_name) : undefined,
    organizer_phone: row.organizer_phone ? String(row.organizer_phone) : null,
  };
}

export async function listOrganizerBookings(
  organizerId: number
): Promise<BookingRecord[]> {
  const db = await getDb();
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT b.*,
            e.title AS event_title,
            e.city AS event_city,
            e.venue AS event_venue,
            e.start_datetime AS event_start_datetime,
            s.name_or_size AS stall_name
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     LEFT JOIN stall_options s ON s.id = b.stall_option_id
     WHERE e.organizer_id = ?
     ORDER BY b.created_at DESC`,
    [organizerId]
  );

  return rows.map(mapBookingRow);
}

export async function listAllAdminBookings(): Promise<BookingRecord[]> {
  const db = await getDb();
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT b.*,
            e.title AS event_title,
            e.city AS event_city,
            e.venue AS event_venue,
            e.start_datetime AS event_start_datetime,
            s.name_or_size AS stall_name,
            u.name AS organizer_name,
            u.phone AS organizer_phone
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     JOIN users u ON u.id = e.organizer_id
     LEFT JOIN stall_options s ON s.id = b.stall_option_id
     ORDER BY b.created_at DESC`
  );

  return rows.map(mapBookingRow);
}

export async function listUserBookings(
  userId: number
): Promise<BookingRecord[]> {
  const db = await getDb();
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT b.*,
            e.title AS event_title,
            e.city AS event_city,
            e.venue AS event_venue,
            e.start_datetime AS event_start_datetime,
            s.name_or_size AS stall_name,
            u.name AS organizer_name,
            u.phone AS organizer_phone
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     JOIN users u ON u.id = e.organizer_id
     LEFT JOIN stall_options s ON s.id = b.stall_option_id
     WHERE b.user_id = ?
     ORDER BY b.created_at DESC`,
    [userId]
  );

  return rows.map(mapBookingRow);
}

export async function findBookingByReference(
  reference: string
): Promise<BookingRecord | null> {
  const cleanRef = reference.trim().toUpperCase();
  if (!cleanRef) return null;

  const db = await getDb();
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT b.id, b.booking_reference, b.booking_type, b.event_id,
            b.stall_option_id, b.user_id,
            b.attendee_name, '' AS attendee_phone, NULL AS attendee_email,
            b.quantity, b.unit_price, b.total_amount,
            b.payment_method, b.payment_status,
            b.assigned_stall_code, b.assigned_location, b.organizer_notes,
            b.created_at, b.confirmed_at,
            e.title AS event_title,
            e.city AS event_city,
            e.venue AS event_venue,
            e.start_datetime AS event_start_datetime,
            s.name_or_size AS stall_name,
            u.name AS organizer_name,
            u.phone AS organizer_phone
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     JOIN users u ON u.id = e.organizer_id
     LEFT JOIN stall_options s ON s.id = b.stall_option_id
     WHERE b.booking_reference = ?
     LIMIT 1`,
    [cleanRef]
  );

  if (rows.length === 0) return null;
  return mapBookingRow(rows[0]);
}

export interface BookingUpdateParams {
  bookingId: number;
  actorUserId: number;
  isAdmin: boolean;
  action: "confirm" | "update_assignment" | "cancel";
  assignedStallCode: string | null;
  assignedLocation: string | null;
  organizerNotes: string | null;
}

export async function executeBookingActionTransaction(
  params: BookingUpdateParams
): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: number; error: string }
> {
  const db = await getDb();
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT b.*, e.organizer_id, e.ticket_capacity, e.tickets_available
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.id = ?
       LIMIT 1
       FOR UPDATE`,
      [params.bookingId]
    );

    if (rows.length === 0) {
      await conn.rollback();
      return { ok: false, status: 404, error: "Booking not found." };
    }

    const booking = rows[0];
    if (Number(booking.organizer_id) !== params.actorUserId && !params.isAdmin) {
      await conn.rollback();
      return { ok: false, status: 403, error: "Forbidden" };
    }

    const prevStatus = String(booking.payment_status);
    const bookingType = booking.booking_type === "ticket" ? "ticket" : "stall";
    const stallOptionId =
      booking.stall_option_id !== null ? Number(booking.stall_option_id) : null;
    const eventId = Number(booking.event_id);
    const qty = Number(booking.quantity);

    if (params.action === "confirm") {
      if (prevStatus === "cancelled") {
        await conn.rollback();
        return {
          ok: false,
          status: 400,
          error: "Cancelled bookings cannot be confirmed.",
        };
      }

      if (prevStatus === "whatsapp_pending") {
        if (bookingType === "stall" && stallOptionId !== null) {
          const [stallRows] = await conn.query<RowDataPacket[]>(
            "SELECT available_qty FROM stall_options WHERE id = ? FOR UPDATE",
            [stallOptionId]
          );

          if (stallRows.length === 0) {
            await conn.rollback();
            return {
              ok: false,
              status: 409,
              error: "Associated stall tier no longer exists.",
            };
          }

          const avail = Number(stallRows[0].available_qty);
          if (avail < qty) {
            await conn.rollback();
            return {
              ok: false,
              status: 409,
              error: `Insufficient stall availability (${avail} available, ${qty} requested).`,
            };
          }

          const [decRes] = await conn.query<ResultSetHeader>(
            "UPDATE stall_options SET available_qty = available_qty - ? WHERE id = ? AND available_qty >= ?",
            [qty, stallOptionId, qty]
          );
          if (decRes.affectedRows !== 1) {
            await conn.rollback();
            return {
              ok: false,
              status: 409,
              error: "Could not reserve stall quantity.",
            };
          }
        } else if (
          bookingType === "ticket" &&
          booking.tickets_available !== null &&
          booking.tickets_available !== undefined
        ) {
          const [evRows] = await conn.query<RowDataPacket[]>(
            "SELECT tickets_available FROM events WHERE id = ? FOR UPDATE",
            [eventId]
          );
          const availTickets =
            evRows[0]?.tickets_available !== null &&
            evRows[0]?.tickets_available !== undefined
              ? Number(evRows[0].tickets_available)
              : null;

          if (availTickets !== null) {
            if (availTickets < qty) {
              await conn.rollback();
              return {
                ok: false,
                status: 409,
                error: `Insufficient ticket capacity (${availTickets} remaining, ${qty} requested).`,
              };
            }

            const [decTicketRes] = await conn.query<ResultSetHeader>(
              "UPDATE events SET tickets_available = tickets_available - ? WHERE id = ? AND tickets_available >= ?",
              [qty, eventId, qty]
            );
            if (decTicketRes.affectedRows !== 1) {
              await conn.rollback();
              return {
                ok: false,
                status: 409,
                error: "Could not reserve ticket availability.",
              };
            }
          }
        }
      }

      await conn.query(
        `UPDATE bookings
         SET payment_status = 'paid',
             confirmed_at = COALESCE(confirmed_at, NOW()),
             assigned_stall_code = ?,
             assigned_location = ?,
             organizer_notes = ?
         WHERE id = ?`,
        [
          bookingType === "stall" ? params.assignedStallCode : null,
          bookingType === "stall" ? params.assignedLocation : null,
          params.organizerNotes,
          params.bookingId,
        ]
      );
    } else if (params.action === "update_assignment") {
      if (prevStatus === "cancelled") {
        await conn.rollback();
        return {
          ok: false,
          status: 400,
          error: "Cannot update a cancelled booking.",
        };
      }

      await conn.query(
        `UPDATE bookings
         SET assigned_stall_code = ?,
             assigned_location = ?,
             organizer_notes = ?
         WHERE id = ?`,
        [
          bookingType === "stall" ? params.assignedStallCode : null,
          bookingType === "stall" ? params.assignedLocation : null,
          params.organizerNotes,
          params.bookingId,
        ]
      );
    } else if (params.action === "cancel") {
      if (prevStatus === "paid") {
        if (bookingType === "stall" && stallOptionId !== null) {
          await conn.query(
            "UPDATE stall_options SET available_qty = LEAST(total_qty, available_qty + ?) WHERE id = ?",
            [qty, stallOptionId]
          );
        } else if (
          bookingType === "ticket" &&
          booking.tickets_available !== null &&
          booking.tickets_available !== undefined
        ) {
          await conn.query(
            "UPDATE events SET tickets_available = LEAST(COALESCE(ticket_capacity, tickets_available + ?), tickets_available + ?) WHERE id = ?",
            [qty, qty, eventId]
          );
        }
      }

      await conn.query(
        `UPDATE bookings
         SET payment_status = 'cancelled',
             organizer_notes = COALESCE(?, organizer_notes)
         WHERE id = ?`,
        [params.organizerNotes, params.bookingId]
      );
    }

    await conn.commit();

    const [updatedRows] = await db.query<RowDataPacket[]>(
      "SELECT payment_status, confirmed_at, assigned_stall_code, assigned_location, organizer_notes FROM bookings WHERE id = ? LIMIT 1",
      [params.bookingId]
    );

    return {
      ok: true,
      data: {
        ok: true,
        id: params.bookingId,
        ...updatedRows[0],
      },
    };
  } catch (txErr) {
    await conn.rollback();
    throw txErr;
  } finally {
    conn.release();
  }
}
