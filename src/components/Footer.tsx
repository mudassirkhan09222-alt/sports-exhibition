import Link from "next/link";
import { cacheLife } from "next/cache";
import {
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_WHATSAPP_NUMBER,
} from "@/lib/constants";

export default async function Footer() {
  "use cache";
  cacheLife("days");
  const whatsappUrl = `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Hello SportsExpo Support, I have an inquiry regarding the platform."
  )}`;

  return (
    <footer
      id="contact"
      className="relative overflow-hidden border-t border-blue-100 bg-gradient-to-b from-white via-[#F7FAFF] to-[#EEF4FF]"
    >
      {/* Delicate Top Sapphire & Champagne Accent Hairline */}
      <div className="h-0.5 w-full bg-gradient-to-r from-[#0B1E3D] via-blue-600 to-amber-300" />

      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Brand & HQ */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2.5 font-semibold text-[#0B1E3D]">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B1E3D] to-[#1D4ED8] text-sm font-bold text-white shadow-xs">
                SE
              </span>
              <div>
                <span className="block text-lg leading-none">SportsExpo</span>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-blue-700">
                  Exhibition Network
                </span>
              </div>
            </div>

            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-600">
              A premier showcase directory connecting athletes, spectators, and
              sports brands across verified arenas and exhibition halls.
            </p>

            <div className="mt-5 rounded-2xl border border-blue-100 bg-white/90 p-4 shadow-2xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1E3D]">
                Headquarters &amp; Main Desk
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Sports Complex Boulevard, Expo Hall 1, Lahore
              </p>
              <a
                href="https://maps.google.com/?q=Expo+Centre+Lahore"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
              >
                <span>Open Venue Map</span>
                <span aria-hidden="true">-&gt;</span>
              </a>
            </div>
          </div>

          {/* Column 2: Navigation */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#0B1E3D]">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link href="/" className="transition-colors hover:text-blue-700">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/#about" className="transition-colors hover:text-blue-700">
                  About SportsExpo
                </Link>
              </li>
              <li>
                <Link href="/#events" className="transition-colors hover:text-blue-700">
                  Upcoming Events
                </Link>
              </li>
              <li>
                <Link href="/#events" className="transition-colors hover:text-blue-700">
                  Past Archive
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Organizer & Visitor Info */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#0B1E3D]">
              Organizers &amp; Visitors
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link href="/login" className="transition-colors hover:text-blue-700">
                  Organizer Login
                </Link>
              </li>
              <li>
                <Link href="/register" className="transition-colors hover:text-blue-700">
                  Register Account
                </Link>
              </li>
              <li>
                <Link href="/my-events" className="transition-colors hover:text-blue-700">
                  My Event Dashboard
                </Link>
              </li>
              <li>
                <Link href="/my-bookings" className="transition-colors hover:text-blue-700">
                  Track Stall Booking
                </Link>
              </li>
              <li className="pt-1 text-xs leading-relaxed text-slate-500">
                Stall inquiries connect directly with each exhibition&apos;s
                verified organizer.
              </li>
            </ul>
          </div>

          {/* Column 4: Direct Contact & WhatsApp */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#0B1E3D]">
              Contact &amp; Support
            </h3>
            <div className="mt-4 space-y-3 text-sm">
              <div>
                <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Phone Desk
                </span>
                <a
                  href={`tel:${SUPPORT_PHONE_DISPLAY.replace(/\s+/g, "")}`}
                  className="font-medium text-[#0B1E3D] hover:text-blue-700"
                >
                  {SUPPORT_PHONE_DISPLAY}
                </a>
              </div>
              <div>
                <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Email
                </span>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="font-medium text-[#0B1E3D] hover:text-blue-700"
                >
                  {SUPPORT_EMAIL}
                </a>
              </div>
              <div className="pt-1">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:from-[#0F274F] hover:to-[#2563EB]"
                >
                  <span>Platform Support WhatsApp</span>
                  <span aria-hidden="true">-&gt;</span>
                </a>
              </div>
              <div className="flex items-center gap-2 pt-1 text-xs font-medium text-slate-600">
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-blue-100 bg-white px-2.5 py-1.5 transition hover:border-blue-300 hover:text-[#0B1E3D]"
                >
                  Instagram
                </a>
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-blue-100 bg-white px-2.5 py-1.5 transition hover:border-blue-300 hover:text-[#0B1E3D]"
                >
                  Facebook
                </a>
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-blue-100 bg-white px-2.5 py-1.5 transition hover:border-blue-300 hover:text-[#0B1E3D]"
                >
                  X
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Refined Bottom Copyright Bar */}
        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-blue-200/70 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} SportsExpo. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              Verified Venues &amp; Organizer Moderation
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
