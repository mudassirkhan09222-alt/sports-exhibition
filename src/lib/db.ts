import mysql, { type Pool } from "mysql2/promise";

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
 * Ensures the target database and required tables exist.
 * Safe to invoke concurrently; runs DDL once per server lifecycle.
 */
export async function ensureDbInitialized(): Promise<void> {
  if (globalForDb.dbInitPromise) {
    return globalForDb.dbInitPromise;
  }

  globalForDb.dbInitPromise = (async () => {
    const safeDbName = validateDbIdentifier(DB_NAME);

    // Connect without selecting a database first so we can auto-create it if missing
    const bootstrapConn = await mysql.createConnection({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
    });

    try {
      await bootstrapConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${safeDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await bootstrapConn.query(`USE \`${safeDbName}\``);

      await bootstrapConn.query(`
        CREATE TABLE IF NOT EXISTS \`users\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`name\` VARCHAR(120) NOT NULL,
          \`email\` VARCHAR(190) NOT NULL,
          \`phone\` VARCHAR(40) NULL,
          \`password_hash\` VARCHAR(255) NOT NULL,
          \`role\` ENUM('user', 'admin') NOT NULL DEFAULT 'user',
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`uq_users_email\` (\`email\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await bootstrapConn.query(`
        CREATE TABLE IF NOT EXISTS \`events\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`organizer_id\` INT NOT NULL,
          \`title\` VARCHAR(200) NOT NULL,
          \`sport_category\` VARCHAR(100) NOT NULL,
          \`start_datetime\` DATETIME NOT NULL,
          \`end_datetime\` DATETIME NOT NULL,
          \`city\` VARCHAR(120) NOT NULL,
          \`venue\` VARCHAR(200) NOT NULL,
          \`map_link\` VARCHAR(500) NULL,
          \`description\` TEXT NOT NULL,
          \`cover_image\` VARCHAR(500) NULL,
          \`entry_type\` ENUM('free', 'paid') NOT NULL DEFAULT 'free',
          \`ticket_price\` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
          \`has_stalls\` BOOLEAN NOT NULL DEFAULT FALSE,
          \`listing_fee_amount\` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
          \`listing_fee_status\` ENUM('unpaid', 'paid', 'whatsapp_pending') NOT NULL DEFAULT 'unpaid',
          \`status\` ENUM('pending', 'approved', 'rejected', 'completed') NOT NULL DEFAULT 'pending',
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          KEY \`idx_events_status\` (\`status\`),
          KEY \`idx_events_organizer\` (\`organizer_id\`),
          KEY \`idx_events_start\` (\`start_datetime\`),
          CONSTRAINT \`fk_events_organizer\` FOREIGN KEY (\`organizer_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await bootstrapConn.query(`
        CREATE TABLE IF NOT EXISTS \`event_images\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`event_id\` INT NOT NULL,
          \`image_url\` VARCHAR(500) NOT NULL,
          \`sort_order\` INT NOT NULL DEFAULT 0,
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          KEY \`idx_event_images_event\` (\`event_id\`, \`sort_order\`),
          CONSTRAINT \`fk_event_images_event\` FOREIGN KEY (\`event_id\`) REFERENCES \`events\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // Backfill primary image into event_images for any legacy event rows
      await bootstrapConn.query(`
        INSERT INTO \`event_images\` (\`event_id\`, \`image_url\`, \`sort_order\`)
        SELECT e.id, e.cover_image, 0
        FROM \`events\` e
        LEFT JOIN \`event_images\` ei ON ei.event_id = e.id
        WHERE e.cover_image IS NOT NULL AND e.cover_image <> '' AND ei.id IS NULL
      `);

      await bootstrapConn.query(`
        CREATE TABLE IF NOT EXISTS \`stall_options\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`event_id\` INT NOT NULL,
          \`name_or_size\` VARCHAR(120) NOT NULL,
          \`price\` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
          \`total_qty\` INT NOT NULL DEFAULT 1,
          \`available_qty\` INT NOT NULL DEFAULT 1,
          PRIMARY KEY (\`id\`),
          KEY \`idx_stalls_event\` (\`event_id\`),
          CONSTRAINT \`fk_stalls_event\` FOREIGN KEY (\`event_id\`) REFERENCES \`events\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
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
