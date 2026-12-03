import type { RowDataPacket } from "mysql2/promise";
import { getDb } from "./db";
import { listAllAdminBookings } from "./bookings";
import type {
  BookingRecord,
  EventImageRecord,
  EventRecord,
  EventStatus,
  ListingFeeStatus,
  StallOption,
} from "./types";

function mapEventRow(
  row: RowDataPacket,
  stallsByEvent: Map<number, StallOption[]>,
  imagesByEvent: Map<number, EventImageRecord[]>
): EventRecord {
  const id = Number(row.id);
  const images = imagesByEvent.get(id) ?? [];
  const legacyCover = row.cover_image ? String(row.cover_image) : null;
  const primaryCover = images[0]?.image_url ?? legacyCover;

  return {
    id,
    organizer_id: Number(row.organizer_id),
    organizer_name: row.organizer_name ? String(row.organizer_name) : undefined,
    organizer_email: row.organizer_email ? String(row.organizer_email) : undefined,
    organizer_phone: row.organizer_phone ? String(row.organizer_phone) : null,
    title: String(row.title),
    sport_category: String(row.sport_category),
    start_datetime: new Date(row.start_datetime).toISOString(),
    end_datetime: new Date(row.end_datetime).toISOString(),
    city: String(row.city),
    venue: String(row.venue),
    map_link: row.map_link ? String(row.map_link) : null,
    description: String(row.description),
    cover_image: primaryCover,
    images,
    entry_type: row.entry_type === "paid" ? "paid" : "free",
    ticket_price: Number(row.ticket_price ?? 0),
    ticket_capacity:
      row.ticket_capacity !== null && row.ticket_capacity !== undefined
        ? Number(row.ticket_capacity)
        : null,
    tickets_available:
      row.tickets_available !== null && row.tickets_available !== undefined
        ? Number(row.tickets_available)
        : null,
    has_stalls: Boolean(row.has_stalls),
    listing_fee_amount: Number(row.listing_fee_amount ?? 0),
    listing_fee_status: row.listing_fee_status as ListingFeeStatus,
    status: row.status as EventStatus,
    created_at: new Date(row.created_at).toISOString(),
    stalls: stallsByEvent.get(id) ?? [],
  };
}

async function fetchStallsForEventIds(
  eventIds: number[]
): Promise<Map<number, StallOption[]>> {
  const map = new Map<number, StallOption[]>();
  if (eventIds.length === 0) return map;

  const db = await getDb();
  const placeholders = eventIds.map(() => "?").join(",");
  const [stallRows] = await db.query<RowDataPacket[]>(
    `SELECT id, event_id, name_or_size, price, total_qty, available_qty
     FROM stall_options
     WHERE event_id IN (${placeholders})
     ORDER BY price ASC, id ASC`,
    eventIds
  );

  for (const row of stallRows) {
    const eventId = Number(row.event_id);
    const list = map.get(eventId) ?? [];
    list.push({
      id: Number(row.id),
      event_id: eventId,
      name_or_size: String(row.name_or_size),
      price: Number(row.price),
      total_qty: Number(row.total_qty),
      available_qty: Number(row.available_qty),
    });
    map.set(eventId, list);
  }
  return map;
}

async function fetchImagesForEventIds(
  eventIds: number[]
): Promise<Map<number, EventImageRecord[]>> {
  const map = new Map<number, EventImageRecord[]>();
  if (eventIds.length === 0) return map;

  const db = await getDb();
  const placeholders = eventIds.map(() => "?").join(",");
  const [imageRows] = await db.query<RowDataPacket[]>(
    `SELECT id, event_id, image_url, sort_order, created_at
     FROM event_images
     WHERE event_id IN (${placeholders})
     ORDER BY sort_order ASC, id ASC`,
    eventIds
  );

  for (const row of imageRows) {
    const eventId = Number(row.event_id);
    const list = map.get(eventId) ?? [];
    list.push({
      id: Number(row.id),
      event_id: eventId,
      image_url: String(row.image_url),
      sort_order: Number(row.sort_order),
      created_at: new Date(row.created_at).toISOString(),
    });
    map.set(eventId, list);
  }
  return map;
}

export async function listPublicEvents(): Promise<{
  upcoming: EventRecord[];
  past: EventRecord[];
}> {
  const db = await getDb();
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT e.*, u.name AS organizer_name
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.status IN ('approved', 'completed')
     ORDER BY e.start_datetime ASC`
  );

  const eventIds = rows.map((r) => Number(r.id));
  const [stallsMap, imagesMap] = await Promise.all([
    fetchStallsForEventIds(eventIds),
    fetchImagesForEventIds(eventIds),
  ]);
  const mapped = rows.map((r) => mapEventRow(r, stallsMap, imagesMap));

  return {
    upcoming: mapped.filter((e) => e.status === "approved"),
    past: mapped
      .filter((e) => e.status === "completed")
      .sort(
        (a, b) =>
          new Date(b.end_datetime).getTime() - new Date(a.end_datetime).getTime()
      ),
  };
}

export async function getEventById(id: number): Promise<EventRecord | null> {
  const db = await getDb();
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email, u.phone AS organizer_phone
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = ?
     LIMIT 1`,
    [id]
  );

  if (rows.length === 0) return null;
  const [stallsMap, imagesMap] = await Promise.all([
    fetchStallsForEventIds([id]),
    fetchImagesForEventIds([id]),
  ]);
  return mapEventRow(rows[0], stallsMap, imagesMap);
}

export async function listUserEvents(organizerId: number): Promise<EventRecord[]> {
  const db = await getDb();
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT e.*, u.name AS organizer_name
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.organizer_id = ?
     ORDER BY e.created_at DESC`,
    [organizerId]
  );

  const eventIds = rows.map((r) => Number(r.id));
  const [stallsMap, imagesMap] = await Promise.all([
    fetchStallsForEventIds(eventIds),
    fetchImagesForEventIds(eventIds),
  ]);
  return rows.map((r) => mapEventRow(r, stallsMap, imagesMap));
}

export interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: "user" | "admin";
  created_at: string;
  event_count: number;
}

export async function listAdminDashboardData(): Promise<{
  pendingReview: EventRecord[];
  awaitingPayment: EventRecord[];
  managedEvents: EventRecord[];
  users: AdminUserRow[];
  bookings: BookingRecord[];
}> {
  const db = await getDb();
  const [eventRows] = await db.query<RowDataPacket[]>(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email, u.phone AS organizer_phone
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     ORDER BY e.created_at DESC`
  );

  const eventIds = eventRows.map((r) => Number(r.id));
  const [stallsMap, imagesMap, bookings] = await Promise.all([
    fetchStallsForEventIds(eventIds),
    fetchImagesForEventIds(eventIds),
    listAllAdminBookings(),
  ]);
  const allEvents = eventRows.map((r) => mapEventRow(r, stallsMap, imagesMap));

  const pendingReview = allEvents.filter(
    (e) =>
      e.status === "pending" &&
      (e.listing_fee_status === "paid" ||
        e.listing_fee_status === "whatsapp_pending")
  );
  const awaitingPayment = allEvents.filter(
    (e) => e.status === "pending" && e.listing_fee_status === "unpaid"
  );
  const managedEvents = allEvents.filter((e) => e.status !== "pending");

  const [userRows] = await db.query<RowDataPacket[]>(
    `SELECT u.id, u.name, u.email, u.phone, u.role, u.created_at,
            COUNT(e.id) AS event_count
     FROM users u
     LEFT JOIN events e ON e.organizer_id = u.id
     GROUP BY u.id
     ORDER BY u.created_at DESC`
  );

  const users: AdminUserRow[] = userRows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: r.phone ? String(r.phone) : null,
    role: r.role === "admin" ? "admin" : "user",
    created_at: new Date(r.created_at).toISOString(),
    event_count: Number(r.event_count ?? 0),
  }));

  return {
    pendingReview,
    awaitingPayment,
    managedEvents,
    users,
    bookings,
  };
}
