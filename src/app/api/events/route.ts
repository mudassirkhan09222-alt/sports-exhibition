import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { listPublicEvents } from "@/lib/events";
import { calculateListingFee } from "@/lib/constants";
import { toSqlDateTime } from "@/lib/format";
import type { ListingFeeStatus } from "@/lib/types";

interface IncomingStall {
  name_or_size?: string;
  price?: number | string;
  total_qty?: number | string;
}

function normalizeImageList(rawImages: unknown, fallbackCover: unknown): string[] {
  const candidates: string[] = [];
  if (Array.isArray(rawImages)) {
    for (const item of rawImages) {
      const s = String(item ?? "").trim();
      if (s) candidates.push(s);
    }
  }
  const single = String(fallbackCover ?? "").trim();
  if (candidates.length === 0 && single) {
    candidates.push(single);
  }
  return Array.from(new Set(candidates)).slice(0, 12);
}

export async function GET() {
  try {
    const data = await listPublicEvents();
    return NextResponse.json(data);
  } catch (error) {
    console.error("List events error:", error);
    return NextResponse.json(
      { error: "Unable to load events." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to create an event." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();

    const title = String(body.title ?? "").trim();
    const sportCategory = String(body.sport_category ?? "").trim();
    const startRaw = String(body.start_datetime ?? "").trim();
    const endRaw = String(body.end_datetime ?? "").trim();
    const city = String(body.city ?? "").trim();
    const venue = String(body.venue ?? "").trim();
    const mapLink = String(body.map_link ?? "").trim() || null;
    const description = String(body.description ?? "").trim();
    const cleanedImages = normalizeImageList(body.images, body.cover_image);
    const coverImage = cleanedImages[0] ?? null;
    const entryType = body.entry_type === "paid" ? "paid" : "free";
    const ticketPrice =
      entryType === "paid" ? Math.max(0, Number(body.ticket_price ?? 0)) : 0;
    const rawCapacity =
      entryType === "paid" &&
      body.ticket_capacity !== undefined &&
      body.ticket_capacity !== null &&
      String(body.ticket_capacity).trim() !== ""
        ? Math.floor(Number(body.ticket_capacity))
        : null;
    const ticketCapacity =
      rawCapacity !== null && Number.isFinite(rawCapacity) && rawCapacity > 0
        ? rawCapacity
        : null;
    const hasStalls = Boolean(body.has_stalls);

    if (!title || title.length < 3 || title.length > 200) {
      return NextResponse.json(
        { error: "Event title must be between 3 and 200 characters." },
        { status: 400 }
      );
    }
    if (!sportCategory) {
      return NextResponse.json(
        { error: "Please select a sport category." },
        { status: 400 }
      );
    }

    const startSql = toSqlDateTime(startRaw);
    const endSql = toSqlDateTime(endRaw);
    if (!startSql || !endSql) {
      return NextResponse.json(
        { error: "Valid start and end dates/times are required." },
        { status: 400 }
      );
    }
    if (new Date(endRaw).getTime() <= new Date(startRaw).getTime()) {
      return NextResponse.json(
        { error: "End date/time must be after start date/time." },
        { status: 400 }
      );
    }
    if (!city || !venue) {
      return NextResponse.json(
        { error: "City and venue are required." },
        { status: 400 }
      );
    }
    if (!description || description.length < 15) {
      return NextResponse.json(
        { error: "Please provide a description (at least 15 characters)." },
        { status: 400 }
      );
    }
    if (entryType === "paid" && (Number.isNaN(ticketPrice) || ticketPrice <= 0)) {
      return NextResponse.json(
        { error: "Ticket price must be greater than 0 for paid entry events." },
        { status: 400 }
      );
    }

    const stallsInput: IncomingStall[] = Array.isArray(body.stalls) ? body.stalls : [];
    const cleanedStalls = hasStalls
      ? stallsInput
          .map((s) => {
            const nameOrSize = String(s.name_or_size ?? "").trim();
            const price = Math.max(0, Number(s.price ?? 0));
            const totalQty = Math.max(1, Math.floor(Number(s.total_qty ?? 1)));
            return { name_or_size: nameOrSize, price, total_qty: totalQty };
          })
          .filter((s) => s.name_or_size.length > 0)
      : [];

    if (hasStalls && cleanedStalls.length === 0) {
      return NextResponse.json(
        { error: "Please add at least one stall option or turn off stalls." },
        { status: 400 }
      );
    }

    const feeAction = String(body.listing_fee_action ?? "unpaid");
    let listingFeeStatus: ListingFeeStatus = "unpaid";
    if (feeAction === "paid") listingFeeStatus = "paid";
    else if (feeAction === "whatsapp_pending") listingFeeStatus = "whatsapp_pending";

    const listingFeeAmount = calculateListingFee(hasStalls);

    const db = await getDb();
    const conn = await db.getConnection();
    let eventId = 0;

    try {
      await conn.beginTransaction();

      const [res] = await conn.query<ResultSetHeader>(
        `INSERT INTO events (
          organizer_id, title, sport_category, start_datetime, end_datetime,
          city, venue, map_link, description, cover_image, entry_type,
          ticket_price, ticket_capacity, tickets_available,
          has_stalls, listing_fee_amount, listing_fee_status, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [
          user.id,
          title,
          sportCategory,
          startSql,
          endSql,
          city,
          venue,
          mapLink,
          description,
          coverImage,
          entryType,
          ticketPrice,
          ticketCapacity,
          ticketCapacity,
          hasStalls ? 1 : 0,
          listingFeeAmount,
          listingFeeStatus,
        ]
      );

      eventId = res.insertId;

      for (let i = 0; i < cleanedImages.length; i++) {
        await conn.query(
          `INSERT INTO event_images (event_id, image_url, sort_order) VALUES (?, ?, ?)`,
          [eventId, cleanedImages[i], i]
        );
      }

      for (const stall of cleanedStalls) {
        await conn.query(
          `INSERT INTO stall_options (event_id, name_or_size, price, total_qty, available_qty)
           VALUES (?, ?, ?, ?, ?)`,
          [eventId, stall.name_or_size, stall.price, stall.total_qty, stall.total_qty]
        );
      }

      await conn.commit();
    } catch (txErr) {
      await conn.rollback();
      throw txErr;
    } finally {
      conn.release();
    }

    return NextResponse.json(
      {
        eventId,
        listing_fee_amount: listingFeeAmount,
        listing_fee_status: listingFeeStatus,
        status: "pending",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create event error:", error);
    return NextResponse.json(
      { error: "Unable to create event. Please verify your inputs and try again." },
      { status: 500 }
    );
  }
}
