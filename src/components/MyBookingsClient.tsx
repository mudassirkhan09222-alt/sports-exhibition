"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import type { BookingRecord } from "@/lib/types";
import {
  buildOrganizerBookingWhatsAppUrl,
  buildOrganizerTicketWhatsAppUrl,
} from "@/lib/constants";
import {
  formatCurrency,
  formatEventDateRange,
  formatShortDate,
} from "@/lib/format";

interface MyBookingsClientProps {
  initialBookings: BookingRecord[];
  initialLookupBooking: BookingRecord | null;
  initialRefQuery: string;
  isLoggedIn: boolean;
}

function BookingCard({
  booking,
  index = 0,
}: {
  booking: BookingRecord;
  index?: number;
}) {
  const isTicket = booking.booking_type === "ticket";

  const organizerWaUrl = isTicket
    ? buildOrganizerTicketWhatsAppUrl({
        organizerPhone: booking.organizer_phone,
        bookingReference: booking.booking_reference,
        eventTitle: booking.event_title || `Event #${booking.event_id}`,
        unitPrice: booking.unit_price,
        quantity: booking.quantity,
        totalAmount: booking.total_amount,
        attendeeName: booking.attendee_name,
        attendeePhone: booking.attendee_phone || "Provided on booking",
        attendeeEmail: booking.attendee_email,
      })
    : buildOrganizerBookingWhatsAppUrl({
        organizerPhone: booking.organizer_phone,
        bookingReference: booking.booking_reference,
        eventTitle: booking.event_title || `Event #${booking.event_id}`,
        stallName: booking.stall_name || "Stall",
        quantity: booking.quantity,
        totalAmount: booking.total_amount,
        attendeeName: booking.attendee_name,
        attendeePhone: booking.attendee_phone || "Provided on booking",
        attendeeEmail: booking.attendee_email,
      });

  const hasStallAssignment =
    !isTicket &&
    Boolean(booking.assigned_stall_code || booking.assigned_location);

  return (
    <article
      style={{ animationDelay: `${Math.min(index, 6) * 55}ms` }}
      className="animate-fade-up group relative overflow-hidden rounded-3xl border border-blue-100/90 bg-white shadow-[0_12px_34px_-16px_rgba(11,30,61,0.14)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-[0_24px_48px_-16px_rgba(29,78,216,0.18)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div
        className={`h-1 w-full ${
          isTicket
            ? "bg-gradient-to-r from-blue-700 via-sky-500 to-amber-300"
            : "bg-gradient-to-r from-[#0B1E3D] via-blue-600 to-sky-400"
        }`}
      />

      <div className="p-5 sm:p-7">
        {/* Top Metadata & Actions */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#0B1E3D] px-3 py-1 font-mono text-xs font-semibold tracking-wide text-white shadow-2xs">
                {booking.booking_reference}
              </span>

              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${
                  isTicket
                    ? "border border-sky-200 bg-sky-50 text-sky-900"
                    : "border border-blue-200 bg-blue-50 text-blue-900"
                }`}
              >
                {isTicket ? "Event Ticket" : "Exhibitor Stall"}
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  booking.payment_status === "paid"
                    ? "border border-blue-200 bg-blue-50 text-blue-900"
                    : booking.payment_status === "cancelled"
                    ? "border border-rose-200 bg-rose-50 text-rose-800"
                    : "border border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    booking.payment_status === "paid"
                      ? "bg-blue-600"
                      : booking.payment_status === "cancelled"
                      ? "bg-rose-500"
                      : "bg-amber-500"
                  }`}
                />
                {booking.payment_status === "paid"
                  ? "Confirmed"
                  : booking.payment_status === "cancelled"
                  ? "Cancelled"
                  : "WhatsApp Payment Pending"}
              </span>

              <span className="text-xs font-medium text-slate-400">
                Booked {formatShortDate(booking.created_at)}
              </span>
            </div>

            <h2 className="mt-3 text-xl font-bold tracking-tight text-[#0B1E3D] transition-colors group-hover:text-blue-800">
              {booking.event_title || `Event #${booking.event_id}`}
            </h2>

            {booking.event_start_datetime && (
              <p className="mt-1 text-xs font-medium text-slate-500">
                {formatEventDateRange(
                  booking.event_start_datetime,
                  booking.event_start_datetime
                )}
                {booking.event_city ? ` · ${booking.event_city}` : ""}
                {booking.event_venue ? ` (${booking.event_venue})` : ""}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap gap-2.5">
            <Link
              href={`/events/${booking.event_id}`}
              className="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-[#F8FAFF] px-4 py-2 text-xs font-semibold text-[#0B1E3D] transition-colors hover:border-blue-400 hover:bg-blue-50"
            >
              View Event
            </Link>
            {booking.payment_status === "whatsapp_pending" && organizerWaUrl && (
              <a
                href={organizerWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:from-[#0F274F] hover:to-[#2563EB]"
              >
                <span>WhatsApp Organizer</span>
                <span aria-hidden="true">-&gt;</span>
              </a>
            )}
          </div>
        </div>

        {/* Structured Tier / Quantity / Amount Strip */}
        <div className="mt-5 grid gap-3 rounded-2xl border border-blue-100/90 bg-[#F8FAFF] p-4 sm:grid-cols-3">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {isTicket ? "Pass Type" : "Stall Tier"}
            </span>
            <span className="mt-0.5 block text-sm font-semibold text-[#0B1E3D]">
              {isTicket
                ? `Admission Ticket (${formatCurrency(booking.unit_price)} ea)`
                : booking.stall_name || "Exhibitor Stall"}
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quantity
            </span>
            <span className="mt-0.5 block text-sm font-semibold text-[#0B1E3D]">
              {booking.quantity}{" "}
              {isTicket
                ? booking.quantity === 1
                  ? "Ticket"
                  : "Tickets"
                : booking.quantity === 1
                ? "Booth"
                : "Booths"}
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Total Amount
            </span>
            <span className="mt-0.5 block text-base font-bold text-blue-800">
              {formatCurrency(booking.total_amount)}
            </span>
          </div>
        </div>

        {/* Ticket Confirmed Pass OR Stall Assignment Highlight Box */}
        {isTicket ? (
          booking.payment_status === "paid" ? (
            <div className="mt-5 overflow-hidden rounded-2xl border border-blue-900/20 bg-gradient-to-r from-[#071329] via-[#0B1E3D] to-[#1E3A8A] p-5 text-white shadow-md shadow-blue-950/15">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-amber-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                  Confirmed Event Ticket Pass
                </span>
                {booking.confirmed_at && (
                  <span className="text-[11px] text-blue-200">
                    Confirmed {formatShortDate(booking.confirmed_at)}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-blue-100">
                Present reference{" "}
                <strong className="font-mono text-amber-200">
                  {booking.booking_reference}
                </strong>{" "}
                at the venue entry desk for{" "}
                <strong className="text-white">
                  {booking.quantity}{" "}
                  {booking.quantity === 1 ? "admit" : "admits"}
                </strong>
                .
              </p>
              {booking.organizer_notes && (
                <p className="mt-2.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-blue-100">
                  <strong className="text-amber-200">Organizer Note:</strong>{" "}
                  {booking.organizer_notes}
                </p>
              )}
            </div>
          ) : (
            booking.payment_status !== "cancelled" && (
              <div className="mt-5 flex items-center gap-3 rounded-2xl border border-dashed border-blue-200 bg-[#F9FBFF] px-4 py-3.5 text-xs text-slate-600">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-800">
                  i
                </span>
                <span>
                  Complete payment with the organizer via WhatsApp using reference{" "}
                  <strong className="font-mono text-[#0B1E3D]">
                    {booking.booking_reference}
                  </strong>
                  . Your Confirmed Event Ticket Pass will appear here once approved.
                </span>
              </div>
            )
          )
        ) : hasStallAssignment ? (
          <div className="mt-5 overflow-hidden rounded-2xl border border-blue-900/20 bg-gradient-to-r from-[#071329] via-[#0B1E3D] to-[#1E3A8A] text-white shadow-md shadow-blue-950/15">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 px-5 py-2.5">
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-amber-200">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                Assigned Booth Pass &amp; Location
              </span>
              {booking.confirmed_at && (
                <span className="text-[11px] text-blue-200">
                  Confirmed {formatShortDate(booking.confirmed_at)}
                </span>
              )}
            </div>

            <div className="grid gap-4 p-5 sm:grid-cols-12 sm:items-center">
              <div className="rounded-xl border border-amber-200/35 bg-white/10 px-4 py-3 backdrop-blur-sm sm:col-span-4">
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-blue-200">
                  Booth Code / ID
                </span>
                <span className="mt-0.5 block font-mono text-xl font-bold tracking-tight text-amber-200">
                  {booking.assigned_stall_code || "ASSIGNED"}
                </span>
              </div>

              <div className="sm:col-span-8">
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-blue-200">
                  Hall &amp; Aisle Location
                </span>
                <span className="mt-0.5 block text-base font-semibold text-white">
                  {booking.assigned_location || "Location confirmed by organizer"}
                </span>
                {booking.organizer_notes && (
                  <p className="mt-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs leading-relaxed text-blue-100">
                    <strong className="text-amber-200">Organizer Note:</strong>{" "}
                    {booking.organizer_notes}
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          booking.payment_status !== "cancelled" && (
            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-dashed border-blue-200 bg-[#F9FBFF] px-4 py-3.5 text-xs text-slate-600">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-800">
                i
              </span>
              <span>
                Your <strong>Assigned Booth Pass</strong> (stall code and hall
                location) will appear here once the organizer confirms your
                WhatsApp payment.
              </span>
            </div>
          )
        )}
      </div>
    </article>
  );
}

export default function MyBookingsClient({
  initialBookings,
  initialLookupBooking,
  initialRefQuery,
  isLoggedIn,
}: MyBookingsClientProps) {
  const [refInput, setRefInput] = useState(initialRefQuery);
  const [lookupResult, setLookupResult] = useState<BookingRecord | null>(
    initialLookupBooking
  );
  const [lookupError, setLookupError] = useState(
    initialRefQuery && !initialLookupBooking
      ? `No booking found for reference "${initialRefQuery}".`
      : ""
  );
  const [searching, setSearching] = useState(false);

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    const cleaned = refInput.trim().toUpperCase();
    if (!cleaned) return;
    setSearching(true);
    setLookupError("");

    try {
      const res = await fetch(
        `/api/bookings?reference=${encodeURIComponent(cleaned)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setLookupResult(null);
        setLookupError(data.error || "Booking reference not found.");
        return;
      }
      setLookupResult(data.booking);
    } catch {
      setLookupError("Unable to search right now. Please try again.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Reference Lookup Card */}
      <form
        onSubmit={handleLookup}
        className="relative overflow-hidden rounded-3xl border border-blue-100/90 bg-white p-6 shadow-[0_12px_34px_-16px_rgba(11,30,61,0.12)] sm:p-7"
      >
        <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#0B1E3D] via-blue-600 to-amber-300" />
        <label
          htmlFor="booking-ref-lookup"
          className="block text-base font-semibold text-[#0B1E3D]"
        >
          Look Up by Booking Reference
        </label>
        <p className="mt-1 text-xs text-slate-500">
          Enter your ticket or stall booking code (for example{" "}
          <span className="font-mono font-semibold text-blue-800">
            SE-2-T1A2B3
          </span>
          ) to check confirmation status.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            id="booking-ref-lookup"
            type="text"
            value={refInput}
            onChange={(e) => setRefInput(e.target.value)}
            placeholder="SE-..."
            className="flex-1 rounded-xl border border-blue-100 bg-[#F8FAFF] px-4 py-2.5 font-mono text-sm uppercase text-[#0B1E3D] placeholder:text-slate-400 transition-all focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-600/10"
          />
          <button
            type="submit"
            disabled={searching}
            className="rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50"
          >
            {searching ? "Searching..." : "Check Reference"}
          </button>
        </div>

        {lookupError && (
          <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
            {lookupError}
          </p>
        )}

        {lookupResult && (
          <div className="mt-6 border-t border-blue-100 pt-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-blue-700">
              Lookup Result
            </p>
            <BookingCard booking={lookupResult} />
          </div>
        )}
      </form>

      {/* Logged-in User Bookings List */}
      {isLoggedIn ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight text-[#0B1E3D]">
              Your Account Bookings ({initialBookings.length})
            </h2>
          </div>

          {initialBookings.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-blue-200 bg-white px-6 py-14 text-center shadow-2xs">
              <p className="text-base font-semibold text-[#0B1E3D]">
                No ticket or stall bookings tied to your account yet
              </p>
              <p className="mt-1.5 text-sm text-slate-600">
                Browse upcoming exhibitions to reserve tickets or exhibitor booths via WhatsApp.
              </p>
              <Link
                href="/#events"
                className="mt-5 inline-flex rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:from-[#0F274F] hover:to-[#2563EB]"
              >
                Explore Events
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {initialBookings.map((b, idx) => (
                <BookingCard key={b.id} booking={b} index={idx} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-3xl border border-blue-100 bg-white p-7 text-center shadow-xs">
          <p className="text-base font-semibold text-[#0B1E3D]">
            Have a SportsExpo account?
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Sign in to view all ticket and stall bookings submitted under your account in one place.
          </p>
          <Link
            href="/login?next=/my-bookings"
            className="mt-4 inline-flex rounded-xl border border-blue-200 bg-[#F8FAFF] px-5 py-2.5 text-xs font-semibold text-[#0B1E3D] transition hover:border-blue-400 hover:bg-blue-50"
          >
            Sign In to View Account Bookings
          </Link>
        </div>
      )}
    </div>
  );
}
