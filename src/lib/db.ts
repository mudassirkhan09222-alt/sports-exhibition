import mysql, { type Pool } from "mysql2/promise";
import { hashPassword } from "./password";

const DB_HOST = process.env.DB_HOST || "127.0.0.1";
const DB_PORT = Number(process.env.DB_PORT || "3306");
const DB_USER = process.env.DB_USER || "root";
const DB_PASSWORD = process.env.DB_PASSWORD ?? "";
const DB_NAME = process.env.DB_NAME || "sports_exhibition";

function validateDbIdentifier(name: string): string {
  if (!/^[a-zA-Z0-9_]+$/.test(name)) {
    throw new Error(`Invalid database name: ${name}`);
  }
  return name;
}

const globalForDb = globalThis as unknown as {
  mysqlPool?: Pool;
  dbInitPromise?: Promise<void>;
};

export function getPool(): Pool {
  if (!globalForDb.mysqlPool) {
    globalForDb.mysqlPool = mysql.createPool({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
      database: validateDbIdentifier(DB_NAME),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      timezone: "Z",
    });
  }
  return globalForDb.mysqlPool;
}

/**
 * Ensures the target database, required tables, and migration columns exist.
 * Safe to invoke concurrently; runs DDL once per server lifecycle.
 */
export async function ensureDbInitialized(): Promise<void> {
  if (globalForDb.dbInitPromise) {
    return globalForDb.dbInitPromise;
  }

  globalForDb.dbInitPromise = (async () => {
    const safeDbName = validateDbIdentifier(DB_NAME);

    const bootstrapConn = await mysql.createConnection({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
    });

    try {
      await bootstrapConn.query(
        `CREATE DATABASE IF NOT EXISTS ${safeDbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await bootstrapConn.query(`USE ${safeDbName}`);

      await bootstrapConn.query(`
        CREATE TABLE IF NOT EXISTS users (
          id INT NOT NULL AUTO_INCREMENT,
          name VARCHAR(120) NOT NULL,
          email VARCHAR(190) NOT NULL,
          phone VARCHAR(40) NULL,
          password_hash VARCHAR(255) NOT NULL,
          role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          UNIQUE KEY uq_users_email (email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await bootstrapConn.query(`
        CREATE TABLE IF NOT EXISTS events (
          id INT NOT NULL AUTO_INCREMENT,
          organizer_id INT NOT NULL,
          title VARCHAR(200) NOT NULL,
          sport_category VARCHAR(100) NOT NULL,
          start_datetime DATETIME NOT NULL,
          end_datetime DATETIME NOT NULL,
          city VARCHAR(120) NOT NULL,
          venue VARCHAR(200) NOT NULL,
          map_link VARCHAR(500) NULL,
          description TEXT NOT NULL,
          cover_image VARCHAR(500) NULL,
          entry_type ENUM('free', 'paid') NOT NULL DEFAULT 'free',
          ticket_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
          ticket_capacity INT NULL DEFAULT NULL,
          tickets_available INT NULL DEFAULT NULL,
          has_stalls BOOLEAN NOT NULL DEFAULT FALSE,
          listing_fee_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
          listing_fee_status ENUM('unpaid', 'paid', 'whatsapp_pending') NOT NULL DEFAULT 'unpaid',
          status ENUM('pending', 'approved', 'rejected', 'completed') NOT NULL DEFAULT 'pending',
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          KEY idx_events_status (status),
          KEY idx_events_organizer (organizer_id),
          KEY idx_events_start (start_datetime),
          CONSTRAINT fk_events_organizer FOREIGN KEY (organizer_id) REFERENCES users (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await bootstrapConn.query(`
        CREATE TABLE IF NOT EXISTS event_images (
          id INT NOT NULL AUTO_INCREMENT,
          event_id INT NOT NULL,
          image_url VARCHAR(500) NOT NULL,
          sort_order INT NOT NULL DEFAULT 0,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          KEY idx_event_images_event (event_id, sort_order),
          CONSTRAINT fk_event_images_event FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // Backfill primary image into event_images for any legacy event rows
      await bootstrapConn.query(`
        INSERT INTO event_images (event_id, image_url, sort_order)
        SELECT e.id, e.cover_image, 0
        FROM events e
        LEFT JOIN event_images ei ON ei.event_id = e.id
        WHERE e.cover_image IS NOT NULL AND e.cover_image <> '' AND ei.id IS NULL
      `);

      await bootstrapConn.query(`
        CREATE TABLE IF NOT EXISTS stall_options (
          id INT NOT NULL AUTO_INCREMENT,
          event_id INT NOT NULL,
          name_or_size VARCHAR(120) NOT NULL,
          price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
          total_qty INT NOT NULL DEFAULT 1,
          available_qty INT NOT NULL DEFAULT 1,
          PRIMARY KEY (id),
          KEY idx_stalls_event (event_id),
          CONSTRAINT fk_stalls_event FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await bootstrapConn.query(`
        CREATE TABLE IF NOT EXISTS bookings (
          id INT NOT NULL AUTO_INCREMENT,
          booking_reference VARCHAR(40) NOT NULL,
          booking_type ENUM('stall', 'ticket') NOT NULL DEFAULT 'stall',
          event_id INT NOT NULL,
          stall_option_id INT NULL,
          user_id INT NULL,
          attendee_name VARCHAR(120) NOT NULL,
          attendee_phone VARCHAR(40) NOT NULL,
          attendee_email VARCHAR(120) NULL,
          quantity INT NOT NULL DEFAULT 1,
          unit_price DECIMAL(10,2) NOT NULL,
          total_amount DECIMAL(10,2) NOT NULL,
          payment_method ENUM('whatsapp', 'online') NOT NULL DEFAULT 'whatsapp',
          payment_status ENUM('whatsapp_pending', 'paid', 'cancelled') NOT NULL DEFAULT 'whatsapp_pending',
          assigned_stall_code VARCHAR(60) NULL,
          assigned_location VARCHAR(255) NULL,
          organizer_notes TEXT NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          confirmed_at TIMESTAMP NULL DEFAULT NULL,
          PRIMARY KEY (id),
          UNIQUE KEY uq_bookings_reference (booking_reference),
          KEY idx_bookings_event (event_id),
          KEY idx_bookings_user (user_id),
          KEY idx_bookings_status (payment_status),
          KEY idx_bookings_type (booking_type),
          CONSTRAINT fk_bookings_event FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE,
          CONSTRAINT fk_bookings_stall FOREIGN KEY (stall_option_id) REFERENCES stall_options (id) ON DELETE SET NULL,
          CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // Idempotent column migrations for existing tables
      const [colRows] = await bootstrapConn.query<mysql.RowDataPacket[]>(
        `SELECT TABLE_NAME, COLUMN_NAME
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ?
           AND (
             (TABLE_NAME = 'events' AND COLUMN_NAME IN ('ticket_capacity', 'tickets_available'))
             OR (TABLE_NAME = 'bookings' AND COLUMN_NAME = 'booking_type')
           )`,
        [safeDbName]
      );
      const hasCol = (tbl: string, col: string) =>
        colRows.some((r) => r.TABLE_NAME === tbl && r.COLUMN_NAME === col);

      if (!hasCol("events", "ticket_capacity")) {
        await bootstrapConn.query(
          "ALTER TABLE events ADD COLUMN ticket_capacity INT NULL DEFAULT NULL AFTER ticket_price"
        );
      }
      if (!hasCol("events", "tickets_available")) {
        await bootstrapConn.query(
          "ALTER TABLE events ADD COLUMN tickets_available INT NULL DEFAULT NULL AFTER ticket_capacity"
        );
      }
      if (!hasCol("bookings", "booking_type")) {
        await bootstrapConn.query(
          "ALTER TABLE bookings ADD COLUMN booking_type ENUM('stall', 'ticket') NOT NULL DEFAULT 'stall' AFTER booking_reference"
        );
      }

      // Ensure configured env admin exists if ADMIN_EMAIL & ADMIN_PASSWORD are set
      const envAdminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
      const envAdminPassword = process.env.ADMIN_PASSWORD || "";
      const envAdminName = (process.env.ADMIN_NAME || "Sports Expo Admin").trim();
      if (envAdminEmail && envAdminEmail.includes("@") && envAdminPassword.length >= 8) {
        const [adminRows] = await bootstrapConn.query<mysql.RowDataPacket[]>(
          "SELECT id, role FROM users WHERE email = ? LIMIT 1",
          [envAdminEmail]
        );
        if (adminRows.length === 0) {
          await bootstrapConn.query(
            "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
            [envAdminName, envAdminEmail, hashPassword(envAdminPassword)]
          );
        } else if (adminRows[0].role !== "admin") {
          await bootstrapConn.query(
            "UPDATE users SET role = 'admin' WHERE id = ?",
            [adminRows[0].id]
          );
        }
      }
    } finally {
      await bootstrapConn.end();
    }
  })().catch((err) => {
    globalForDb.dbInitPromise = undefined;
    throw err;
  });

  return globalForDb.dbInitPromise;
}

export async function getDb(): Promise<Pool> {
  await ensureDbInitialized();
  return getPool();
}
