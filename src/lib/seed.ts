import type { RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { getDb } from "./db";
import { hashPassword } from "./password";

export interface AdminSeedInput {
  name?: string;
  email: string;
  password?: string;
  phone?: string;
}

/**
 * Safely creates a new admin user or promotes an existing user by email.
 */
export async function upsertAdminUser(input: AdminSeedInput): Promise<{
  action: "promoted" | "created";
  userId: number;
  email: string;
}> {
  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    throw new Error("A valid email address is required.");
  }

  const db = await getDb();
  const [existingRows] = await db.query<RowDataPacket[]>(
    "SELECT id, role FROM users WHERE email = ? LIMIT 1",
    [email]
  );

  if (existingRows.length > 0) {
    const existingId = Number(existingRows[0].id);
    if (input.password) {
      const passwordHash = hashPassword(input.password);
      await db.query(
        "UPDATE users SET role = 'admin', password_hash = ? WHERE id = ?",
        [passwordHash, existingId]
      );
    } else {
      await db.query("UPDATE users SET role = 'admin' WHERE id = ?", [
        existingId,
      ]);
    }
    return { action: "promoted", userId: existingId, email };
  }

  if (!input.password || input.password.length < 8) {
    throw new Error(
      "Password of at least 8 characters is required when creating a new admin account."
    );
  }

  const name = input.name?.trim() || "Arena Admin";
  const phone = input.phone?.trim() || null;
  const passwordHash = hashPassword(input.password);

  const [result] = await db.query<ResultSetHeader>(
    "INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'admin')",
    [name, email, phone, passwordHash]
  );

  return { action: "created", userId: result.insertId, email };
}

/**
 * Seeds sample upcoming and completed events if the events table is currently empty.
 * Idempotent and safe to run multiple times.
 */
export async function seedSampleEventsIfEmpty(organizerId: number): Promise<number> {
  const db = await getDb();
  const [countRows] = await db.query<RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM events"
  );
  if (Number(countRows[0]?.cnt ?? 0) > 0) {
    return 0;
  }

  const samples = [
    {
      title: "National Athletics & Fitness Expo 2027",
      sport_category: "Athletics",
      start_datetime: "2027-02-14 09:00:00",
      end_datetime: "2027-02-16 18:00:00",
      city: "Lahore",
      venue: "Expo Centre Hall 1 & 2, Johar Town",
      map_link: "https://maps.google.com/?q=Expo+Centre+Lahore",
      description:
        "A three-day multi-sport exhibition uniting track & field clubs, performance gear brands, sports nutrition exhibitors, and live sprint trials.",
      cover_image: "/covers/athletics.svg",
      entry_type: "free",
      ticket_price: 0,
      has_stalls: true,
      listing_fee_amount: 50,
      listing_fee_status: "paid",
      status: "approved",
      stalls: [
        { name_or_size: "Standard Booth (3m x 3m)", price: 180, total_qty: 20, available_qty: 12 },
        { name_or_size: "Corner Pavilion (6m x 3m)", price: 340, total_qty: 8, available_qty: 5 },
      ],
    },
    {
      title: "Premier Indoor Cricket & Turf Showcase",
      sport_category: "Cricket",
      start_datetime: "2027-03-05 10:00:00",
      end_datetime: "2027-03-07 21:00:00",
      city: "Karachi",
      venue: "Karachi Expo Arena, Gulshan-e-Iqbal",
      map_link: "https://maps.google.com/?q=Karachi+Expo+Centre",
      description:
        "Showcasing bat craftspeople, bowling machine demos, academy tryouts, and a floodlit 6-a-side exhibition championship.",
      cover_image: "/covers/cricket.svg",
      entry_type: "paid",
      ticket_price: 15,
      has_stalls: true,
      listing_fee_amount: 50,
      listing_fee_status: "paid",
      status: "approved",
      stalls: [
        { name_or_size: "Gear Kiosk (2m x 2m)", price: 120, total_qty: 16, available_qty: 9 },
        { name_or_size: "Brand Zone (5m x 4m)", price: 400, total_qty: 6, available_qty: 3 },
      ],
    },
    {
      title: "Capital Badminton & Racket Sports Open",
      sport_category: "Badminton",
      start_datetime: "2027-03-22 08:30:00",
      end_datetime: "2027-03-23 19:30:00",
      city: "Islamabad",
      venue: "Liaquat Gymnasium, Pakistan Sports Complex",
      map_link: "https://maps.google.com/?q=Pakistan+Sports+Complex+Islamabad",
      description:
        "Regional invitational badminton and table tennis exhibition featuring live stringing stations, pro coaching clinics, and open spectator seating.",
      cover_image: "/covers/badminton.svg",
      entry_type: "free",
      ticket_price: 0,
      has_stalls: false,
      listing_fee_amount: 25,
      listing_fee_status: "paid",
      status: "approved",
      stalls: [],
    },
    {
      title: "Autumn Football & Sportswear Fair 2026",
      sport_category: "Football",
      start_datetime: "2026-10-10 10:00:00",
      end_datetime: "2026-10-12 20:00:00",
      city: "Sialkot",
      venue: "Jinnah Stadium Exhibition Grounds",
      map_link: "https://maps.google.com/?q=Jinnah+Stadium+Sialkot",
      description:
        "Archived edition highlighting match-ball manufacturers, youth futsal clinics, and regional club kit launches.",
      cover_image: "/covers/football.svg",
      entry_type: "paid",
      ticket_price: 10,
      has_stalls: true,
      listing_fee_amount: 50,
      listing_fee_status: "paid",
      status: "completed",
      stalls: [
        { name_or_size: "Manufacturer Booth (4m x 3m)", price: 220, total_qty: 15, available_qty: 0 },
      ],
    },
  ];

  let inserted = 0;
  for (const item of samples) {
    const [res] = await db.query<ResultSetHeader>(
      `INSERT INTO events (
        organizer_id, title, sport_category, start_datetime, end_datetime,
        city, venue, map_link, description, cover_image, entry_type,
        ticket_price, has_stalls, listing_fee_amount, listing_fee_status, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        organizerId,
        item.title,
        item.sport_category,
        item.start_datetime,
        item.end_datetime,
        item.city,
        item.venue,
        item.map_link,
        item.description,
        item.cover_image,
        item.entry_type,
        item.ticket_price,
        item.has_stalls ? 1 : 0,
        item.listing_fee_amount,
        item.listing_fee_status,
        item.status,
      ]
    );

    const eventId = res.insertId;
    for (const stall of item.stalls) {
      await db.query(
        "INSERT INTO stall_options (event_id, name_or_size, price, total_qty, available_qty) VALUES (?, ?, ?, ?, ?)",
        [eventId, stall.name_or_size, stall.price, stall.total_qty, stall.available_qty]
      );
    }
    inserted++;
  }

  return inserted;
}
