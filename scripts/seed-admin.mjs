import fs from "fs";
import path from "path";
import crypto from "crypto";
import mysql from "mysql2/promise";

// Load .env.local manually for standalone script execution
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

function getArg(name) {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return undefined;
}

async function main() {
  const email = (getArg("email") || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = getArg("password") || process.env.ADMIN_PASSWORD || "";
  const name = getArg("name") || process.env.ADMIN_NAME || "Platform Admin";
  const phone = getArg("phone") || process.env.ADMIN_PHONE || null;
  const withDemo = process.argv.includes("--demo");

  if (!email || !email.includes("@")) {
    console.error("Usage: node scripts/seed-admin.mjs --email admin@example.com --password YourStrongPassword [--name \"Admin Name\"] [--demo]");
    process.exit(1);
  }

  const dbHost = process.env.DB_HOST || "127.0.0.1";
  const dbPort = Number(process.env.DB_PORT || "3306");
  const dbUser = process.env.DB_USER || "root";
  const dbPassword = process.env.DB_PASSWORD ?? "";
  const dbName = process.env.DB_NAME || "sports_exhibition";

  const conn = await mysql.createConnection({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
    multipleStatements: true,
  });

  try {
    const schemaSql = fs.readFileSync(path.join(process.cwd(), "src", "db", "schema.sql"), "utf8");
    await conn.query(schemaSql);
    await conn.query(`USE \`${dbName}\``);

    const [rows] = await conn.query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
    let adminId;

    if (rows.length > 0) {
      adminId = rows[0].id;
      if (password) {
        await conn.query("UPDATE users SET role = 'admin', password_hash = ? WHERE id = ?", [
          hashPassword(password),
          adminId,
        ]);
      } else {
        await conn.query("UPDATE users SET role = 'admin' WHERE id = ?", [adminId]);
      }
      console.log(`Promoted existing user (${email}) to admin (id=${adminId}).`);
    } else {
      if (!password || password.length < 8) {
        console.error("Error: --password (min 8 chars) is required when creating a new admin account.");
        process.exit(1);
      }
      const [res] = await conn.query(
        "INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'admin')",
        [name, email, phone, hashPassword(password)]
      );
      adminId = res.insertId;
      console.log(`Created new admin user (${email}, id=${adminId}).`);
    }

    if (withDemo) {
      const [cntRows] = await conn.query("SELECT COUNT(*) AS cnt FROM events");
      if (Number(cntRows[0].cnt) === 0) {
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
            has_stalls: 1,
            listing_fee_amount: 50,
            listing_fee_status: "paid",
            status: "approved",
            stalls: [
              ["Standard Booth (3m x 3m)", 180, 20, 12],
              ["Corner Pavilion (6m x 3m)", 340, 8, 5],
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
            has_stalls: 1,
            listing_fee_amount: 50,
            listing_fee_status: "paid",
            status: "approved",
            stalls: [
              ["Gear Kiosk (2m x 2m)", 120, 16, 9],
              ["Brand Zone (5m x 4m)", 400, 6, 3],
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
            has_stalls: 0,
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
            has_stalls: 1,
            listing_fee_amount: 50,
            listing_fee_status: "paid",
            status: "completed",
            stalls: [["Manufacturer Booth (4m x 3m)", 220, 15, 0]],
          },
        ];

        for (const ev of samples) {
          const [res] = await conn.query(
            `INSERT INTO events (
              organizer_id, title, sport_category, start_datetime, end_datetime,
              city, venue, map_link, description, cover_image, entry_type,
              ticket_price, has_stalls, listing_fee_amount, listing_fee_status, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              adminId,
              ev.title,
              ev.sport_category,
              ev.start_datetime,
              ev.end_datetime,
              ev.city,
              ev.venue,
              ev.map_link,
              ev.description,
              ev.cover_image,
              ev.entry_type,
              ev.ticket_price,
              ev.has_stalls,
              ev.listing_fee_amount,
              ev.listing_fee_status,
              ev.status,
            ]
          );
          for (const [nameOrSize, price, totalQty, availQty] of ev.stalls) {
            await conn.query(
              "INSERT INTO stall_options (event_id, name_or_size, price, total_qty, available_qty) VALUES (?, ?, ?, ?, ?)",
              [res.insertId, nameOrSize, price, totalQty, availQty]
            );
          }
        }
        console.log("Seeded 4 sample sports exhibition events.");
      } else {
        console.log("Events table already has data; skipped demo event seeding.");
      }
    }
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
