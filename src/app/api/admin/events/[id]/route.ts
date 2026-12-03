import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { toSqlDateTime } from "@/lib/format";

interface IncomingEditStall {
  id?: number;
  name_or_size?: string;
  price?: number | string;
  total_qty?: number | string;
  available_qty?: number | string;
}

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
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const db = await getDb();

    const [existingRows] = await db.query<RowDataPacket[]>(
      "SELECT * FROM events WHERE id = ? LIMIT 1",
      [eventId]
    );

    if (existingRows.length === 0) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const current = existingRows[0];

    const title =
      body.title !== undefined ? String(body.title).trim() : String(current.title);
    const sportCategory =
      body.sport_category !== undefined
        ? String(body.sport_category).trim()
        : String(current.sport_category);
    const city =
      body.city !== undefined ? String(body.city).trim() : String(current.city);
    const venue =
      body.venue !== undefined ? String(body.venue).trim() : String(current.venue);
    const mapLink =
      body.map_link !== undefined
        ? String(body.map_link).trim() || null
        : current.map_link
        ? String(current.map_link)
        : null;
    const description =
      body.description !== undefined
        ? String(body.description).trim()
        : String(current.description);

    const hasImagesArray = Array.isArray(body.images);
    const cleanedImages = hasImagesArray
      ? Array.from(
          new Set(
            (body.images as unknown[])
              .map((img) => String(img ?? "").trim())
              .filter(Boolean)
          )
        ).slice(0, 12)
      : null;

    const coverImage = hasImagesArray
      ? cleanedImages?.[0] ?? null
      : body.cover_image !== undefined
      ? String(body.cover_image).trim() || null
      : current.cover_image
      ? String(current.cover_image)
      : null;

    const entryType =
      body.entry_type !== undefined
        ? body.entry_type === "paid"
          ? "paid"
          : "free"
        : current.entry_type === "paid"
        ? "paid"
        : "free";

    const ticketPrice =
      entryType === "paid"
        ? Math.max(
            0,
            Number(
              body.ticket_price !== undefined ? body.ticket_price : current.ticket_price
            )
          )
        : 0;

    let ticketCapacity: number | null =
      current.ticket_capacity !== null && current.ticket_capacity !== undefined
        ? Number(current.ticket_capacity)
        : null;
    let ticketsAvailable: number | null =
      current.tickets_available !== null && current.tickets_available !== undefined
        ? Number(current.tickets_available)
        : null;

    if (entryType === "free") {
      ticketCapacity = null;
      ticketsAvailable = null;
    } else {
      if (body.ticket_capacity !== undefined) {
        const capStr = String(body.ticket_capacity ?? "").trim();
        ticketCapacity =
          capStr === "" ? null : Math.max(1, Math.floor(Number(capStr)));
      }
      if (body.tickets_available !== undefined) {
        const availStr = String(body.tickets_available ?? "").trim();
        ticketsAvailable =
          availStr === ""
            ? ticketCapacity
            : Math.max(0, Math.floor(Number(availStr)));
      } else if (body.ticket_capacity !== undefined && ticketsAvailable === null) {
        ticketsAvailable = ticketCapacity;
      }
      if (ticketCapacity !== null && ticketsAvailable !== null) {
        ticketsAvailable = Math.min(ticketCapacity, ticketsAvailable);
      }
    }

    const startSql =
      body.start_datetime !== undefined
        ? toSqlDateTime(String(body.start_datetime))
        : toSqlDateTime(new Date(current.start_datetime).toISOString());
    const endSql =
      body.end_datetime !== undefined
        ? toSqlDateTime(String(body.end_datetime))
        : toSqlDateTime(new Date(current.end_datetime).toISOString());

    if (!startSql || !endSql) {
      return NextResponse.json(
        { error: "Invalid start or end datetime." },
        { status: 400 }
      );
    }

    const allowedStatuses = new Set(["pending", "approved", "rejected", "completed"]);
    const status =
      body.status !== undefined && allowedStatuses.has(String(body.status))
        ? String(body.status)
        : String(current.status);

    const allowedFeeStatuses = new Set(["unpaid", "paid", "whatsapp_pending"]);
    let listingFeeStatus =
      body.listing_fee_status !== undefined &&
      allowedFeeStatuses.has(String(body.listing_fee_status))
        ? String(body.listing_fee_status)
        : String(current.listing_fee_status);

    if (
      status === "approved" &&
      current.listing_fee_status === "whatsapp_pending" &&
      body.listing_fee_status === undefined
    ) {
      listingFeeStatus = "paid";
    }

    const hasStallsUpdate = Array.isArray(body.stalls);
    const cleanedStalls = hasStallsUpdate
      ? (body.stalls as IncomingEditStall[])
          .map((s) => {
            const nameOrSize = String(s.name_or_size ?? "").trim();
            const price = Math.max(0, Number(s.price ?? 0));
            const totalQty = Math.max(1, Math.floor(Number(s.total_qty ?? 1)));
            const availableRaw = Math.floor(Number(s.available_qty ?? totalQty));
            const availableQty = Math.min(totalQty, Math.max(0, availableRaw));
            return {
              name_or_size: nameOrSize,
              price,
              total_qty: totalQty,
              available_qty: availableQty,
            };
          })
          .filter((s) => s.name_or_size.length > 0)
      : null;

    const hasStallsFlag =
      cleanedStalls !== null
        ? cleanedStalls.length > 0
        : Boolean(current.has_stalls);

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        `UPDATE events
         SET title = ?, sport_category = ?, start_datetime = ?, end_datetime = ?,
             city = ?, venue = ?, map_link = ?, description = ?, cover_image = ?,
             entry_type = ?, ticket_price = ?, ticket_capacity = ?, tickets_available = ?,
             has_stalls = ?, status = ?, listing_fee_status = ?
         WHERE id = ?`,
        [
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
          ticketsAvailable,
          hasStallsFlag ? 1 : 0,
          status,
          listingFeeStatus,
          eventId,
        ]
      );

      if (cleanedImages !== null) {
        await conn.query("DELETE FROM event_images WHERE event_id = ?", [eventId]);
        for (let i = 0; i < cleanedImages.length; i++) {
          await conn.query(
            "INSERT INTO event_images (event_id, image_url, sort_order) VALUES (?, ?, ?)",
            [eventId, cleanedImages[i], i]
          );
        }
      } else if (body.cover_image !== undefined) {
        const [imgCountRows] = await conn.query<RowDataPacket[]>(
          "SELECT id FROM event_images WHERE event_id = ? ORDER BY sort_order ASC, id ASC LIMIT 1",
          [eventId]
        );
        if (imgCountRows.length === 0 && coverImage) {
          await conn.query(
            "INSERT INTO event_images (event_id, image_url, sort_order) VALUES (?, ?, 0)",
            [eventId, coverImage]
          );
        }
      }

      if (cleanedStalls !== null) {
        await conn.query("DELETE FROM stall_options WHERE event_id = ?", [eventId]);
        for (const stall of cleanedStalls) {
          await conn.query(
            `INSERT INTO stall_options (event_id, name_or_size, price, total_qty, available_qty)
             VALUES (?, ?, ?, ?, ?)`,
            [
              eventId,
              stall.name_or_size,
              stall.price,
              stall.total_qty,
              stall.available_qty,
            ]
          );
        }
      }

      await conn.commit();
    } catch (txErr) {
      await conn.rollback();
      throw txErr;
    } finally {
      conn.release();
    }

    return NextResponse.json({
      ok: true,
      id: eventId,
      status,
      listing_fee_status: listingFeeStatus,
    });
  } catch (error) {
    console.error("Admin update event error:", error);
    return NextResponse.json(
      { error: "Unable to update event." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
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
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  try {
    const db = await getDb();
    await db.query("DELETE FROM events WHERE id = ?", [eventId]);
    return NextResponse.json({ ok: true, id: eventId });
  } catch (error) {
    console.error("Admin delete event error:", error);
    return NextResponse.json(
      { error: "Unable to delete event." },
      { status: 500 }
    );
  }
}
