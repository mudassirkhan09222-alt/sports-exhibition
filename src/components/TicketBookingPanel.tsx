"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import type { SessionUser } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

interface TicketBookingPanelProps {
  eventId: number;
  eventTitle: string;
  eventStatus: string;
  ticketPrice: number;
  ticketCapacity: number | null;
  ticketsAvailable: number | null;
  organizerName?: string;
  currentUser: SessionUser | null;
}

interface TicketConfirmation {
  booking_reference: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  whatsapp_url: string | null;
}

const ticketInputClass =
  "mt-1.5 w-full rounded-xl border border-blue-100 bg-white px-3.5 py-2.5 text-sm text-[#0B1E3D] placeholder:text-slate-400 transition-all focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10";

export default function TicketBookingPanel({
  eventId,
  eventStatus,
  ticketPrice,
  ticketCapacity,
  ticketsAvailable,
  organizerName,
  currentUser,
}: TicketBookingPanelProps) {
  const [quantity, setQuantity] = useState<number>(1);
  const [attendeeName, setAttendeeName] = useState(currentUser?.name ?? "");
  const [attendeePhone, setAttendeePhone] = useState("");
  const [attendeeEmail, setAttendeeEmail] = useState(currentUser?.email ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<TicketConfirmation | null>(
    null
  );

  const isSoldOut = ticketsAvailable !== null && ticketsAvailable <= 0;
  const maxQty =
    ticketsAvailable !== null ? Math.min(50, Math.max(0, ticketsAvailable)) : 50;
  const clampedQty =
    maxQty > 0 ? Math.min(maxQty, Math.max(1, quantity)) : 1;
  const previewTotal = Number((ticketPrice * clampedQty).toFixed(2));
  const canBook = eventStatus === "approved" && !isSoldOut && ticketPrice > 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_type: "ticket",
          event_id: eventId,
          quantity: clampedQty,
          attendee_name: attendeeName,
          attendee_phone: attendeePhone,
          attendee_email: attendeeEmail,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to book tickets.");
        return;
      }

      setConfirmation({
        booking_reference: data.booking.booking_reference,
        quantity: data.booking.quantity,
        unit_price: data.booking.unit_price,
        total_amount: data.booking.total_amount,
        whatsapp_url: data.whatsapp_url,
      });

      if (data.whatsapp_url) {
        window.open(data.whatsapp_url, "_blank", "noopener,noreferrer");
      }
    } catch {
      setError("Network error while reserving tickets.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-10 border-t border-blue-100 pt-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-700">
            Visitor Admission
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#0B1E3D]">
            Event Ticket Booking
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Reserve spectator admission tickets directly with{" "}
            {organizerName || "the organizer"} via WhatsApp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              isSoldOut
                ? "border border-rose-200 bg-rose-50 text-rose-700"
                : "border border-blue-200 bg-blue-50 text-blue-900"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSoldOut ? "bg-rose-500" : "bg-blue-600"
              }`}
            />
            {ticketsAvailable === null
              ? "Tickets Available"
              : isSoldOut
              ? "Tickets Sold Out"
              : ticketCapacity !== null
              ? `${ticketsAvailable} of ${ticketCapacity} left`
              : `${ticketsAvailable} left`}
          </span>

          <span className="rounded-full bg-[#0B1E3D] px-3.5 py-1 text-xs font-bold text-amber-200">
            {formatCurrency(ticketPrice)} / ticket
          </span>
        </div>
      </div>

      {canBook ? (
        <div className="relative mt-6 overflow-hidden rounded-3xl border border-blue-200/90 bg-gradient-to-br from-white via-[#F9FBFF] to-[#EEF4FF] p-6 shadow-[0_16px_42px_-18px_rgba(29,78,216,0.18)] sm:p-7">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B1E3D] via-blue-600 to-sky-400" />

          {confirmation ? (
            <div className="animate-tab-in space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-blue-900">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                    Ticket Reference Issued
                  </span>
                  <h3 className="mt-2 font-mono text-xl font-bold tracking-tight text-[#0B1E3D]">
                    {confirmation.booking_reference}
                  </h3>
                </div>
                <span className="self-start rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-xs font-semibold text-amber-900 sm:self-auto">
                  WhatsApp Payment Pending
                </span>
              </div>

              <div className="grid gap-3 rounded-2xl border border-blue-100 bg-white p-4 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Booking Type
                  </p>
                  <p className="mt-0.5 font-semibold text-[#0B1E3D]">
                    Event Admission Ticket
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Ticket Quantity
                  </p>
                  <p className="mt-0.5 font-semibold text-[#0B1E3D]">
                    {confirmation.quantity}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Total Amount
                  </p>
                  <p className="mt-0.5 text-base font-bold text-blue-800">
                    {formatCurrency(confirmation.total_amount)}
                  </p>
                </div>
              </div>

              {confirmation.whatsapp_url ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <a
                    href={confirmation.whatsapp_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-900/15 transition-all hover:-translate-y-0.5 hover:from-[#0F274F] hover:to-[#2563EB] motion-reduce:hover:translate-y-0"
                  >
                    <span>Open WhatsApp to Complete Ticket Booking</span>
                    <span aria-hidden="true">-&gt;</span>
                  </a>
                  <Link
                    href={`/my-bookings?ref=${encodeURIComponent(
                      confirmation.booking_reference
                    )}`}
                    className="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-white px-5 py-3.5 text-sm font-semibold text-[#0B1E3D] transition hover:border-blue-400 hover:bg-blue-50"
                  >
                    Track Ticket Status
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950">
                    Your ticket booking ({confirmation.booking_reference}) has been
                    saved, however the organizer&apos;s WhatsApp number is not
                    listed yet. Save your reference code to track confirmation.
                  </p>
                  <Link
                    href={`/my-bookings?ref=${encodeURIComponent(
                      confirmation.booking_reference
                    )}`}
                    className="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#0B1E3D] hover:bg-blue-50"
                  >
                    View in My Bookings -&gt;
                  </Link>
                </div>
              )}

              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="text-xs font-semibold text-blue-700 hover:text-blue-950"
              >
                + Reserve Additional Tickets
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex flex-col justify-between gap-3 border-b border-blue-100/90 pb-4 sm:flex-row sm:items-center">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-700">
                    Quick Ticket Pass
                  </span>
                  <h3 className="mt-0.5 text-lg font-bold text-[#0B1E3D]">
                    Book Event Tickets via WhatsApp
                  </h3>
                </div>

                <div className="shrink-0 rounded-2xl border border-blue-900/15 bg-gradient-to-br from-[#0B1E3D] to-[#1E40AF] px-4 py-2.5 text-right text-white shadow-xs">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                    Ticket Total
                  </span>
                  <span className="text-xl font-bold text-amber-200">
                    {formatCurrency(previewTotal)}
                  </span>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="tk-qty"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Ticket Quantity{" "}
                    {ticketsAvailable !== null ? `(max ${maxQty})` : ""}
                  </label>
                  <div className="mt-1.5 flex items-center overflow-hidden rounded-xl border border-blue-100 bg-white focus-within:border-blue-600 focus-within:ring-4 focus-within:ring-blue-600/10">
                    <button
                      type="button"
                      aria-label="Decrease ticket quantity"
                      disabled={clampedQty <= 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="px-3.5 py-2.5 text-sm font-bold text-[#0B1E3D] transition hover:bg-blue-50 disabled:opacity-40"
                    >
                      -
                    </button>
                    <input
                      id="tk-qty"
                      type="number"
                      min={1}
                      max={maxQty}
                      required
                      value={clampedQty}
                      onChange={(e) =>
                        setQuantity(
                          Math.max(1, Math.floor(Number(e.target.value) || 1))
                        )
                      }
                      className="w-full border-x border-blue-100 bg-transparent py-2.5 text-center text-sm font-semibold text-[#0B1E3D] focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase ticket quantity"
                      disabled={clampedQty >= maxQty}
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      className="px-3.5 py-2.5 text-sm font-bold text-[#0B1E3D] transition hover:bg-blue-50 disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="tk-name"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Attendee Name
                  </label>
                  <input
                    id="tk-name"
                    type="text"
                    required
                    value={attendeeName}
                    onChange={(e) => setAttendeeName(e.target.value)}
                    placeholder="Full name"
                    className={ticketInputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="tk-phone"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                  >
                    WhatsApp / Phone Number
                  </label>
                  <input
                    id="tk-phone"
                    type="tel"
                    required
                    value={attendeePhone}
                    onChange={(e) => setAttendeePhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className={ticketInputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="tk-email"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Email Address{" "}
                    <span className="font-normal normal-case text-slate-400">
                      (optional)
                    </span>
                  </label>
                  <input
                    id="tk-email"
                    type="email"
                    value={attendeeEmail}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={ticketInputClass}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-900/15 transition-all hover:-translate-y-0.5 hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50 motion-reduce:hover:translate-y-0 sm:w-auto"
                >
                  <span>
                    {submitting
                      ? "Creating Ticket Booking..."
                      : "Book Tickets via WhatsApp"}
                  </span>
                  {!submitting && <span aria-hidden="true">-&gt;</span>}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        eventStatus === "approved" &&
        isSoldOut && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            Tickets for this exhibition are currently sold out.
          </div>
        )
      )}
    </div>
  );
}
