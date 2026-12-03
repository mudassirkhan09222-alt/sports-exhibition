"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import type { SessionUser, StallOption } from "@/lib/types";
import { buildOrganizerStallWhatsAppUrl } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";

interface StallBookingPanelProps {
  eventId: number;
  eventTitle: string;
  eventCity: string;
  eventStatus: string;
  organizerName?: string;
  organizerEmail?: string;
  organizerPhone?: string | null;
  stalls: StallOption[];
  currentUser: SessionUser | null;
}

interface BookingConfirmation {
  booking_reference: string;
  stall_name: string;
  quantity: number;
  total_amount: number;
  payment_status: string;
  whatsapp_url: string | null;
  organizer_has_phone: boolean;
}

const bookingInputClass =
  "mt-1.5 w-full rounded-xl border border-blue-100 bg-white px-3.5 py-2.5 text-sm text-[#0B1E3D] placeholder:text-slate-400 transition-all focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10";

export default function StallBookingPanel({
  eventId,
  eventTitle,
  eventCity,
  eventStatus,
  organizerName,
  organizerEmail,
  organizerPhone,
  stalls,
  currentUser,
}: StallBookingPanelProps) {
  const firstAvailable = stalls.find((s) => s.available_qty > 0) ?? stalls[0];
  const [selectedStallId, setSelectedStallId] = useState<number>(
    firstAvailable ? firstAvailable.id : 0
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [attendeeName, setAttendeeName] = useState(currentUser?.name ?? "");
  const [attendeePhone, setAttendeePhone] = useState("");
  const [attendeeEmail, setAttendeeEmail] = useState(currentUser?.email ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(
    null
  );

  const selectedStall = stalls.find((s) => s.id === selectedStallId) ?? null;
  const maxQty = selectedStall ? Math.max(0, selectedStall.available_qty) : 0;
  const clampedQty =
    maxQty > 0 ? Math.min(maxQty, Math.max(1, quantity)) : 1;
  const previewTotal = selectedStall
    ? Number((selectedStall.price * clampedQty).toFixed(2))
    : 0;

  const organizerGeneralStallUrl = buildOrganizerStallWhatsAppUrl({
    organizerPhone,
    eventTitle,
    city: eventCity,
  });

  const canBook =
    eventStatus === "approved" && stalls.some((s) => s.available_qty > 0);

  function handleSelectStall(stall: StallOption) {
    setSelectedStallId(stall.id);
    setQuantity((prev) =>
      stall.available_qty > 0
        ? Math.min(stall.available_qty, Math.max(1, prev))
        : 1
    );
    setConfirmation(null);
    setError("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedStall) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_id: eventId,
          stall_option_id: selectedStall.id,
          quantity: clampedQty,
          attendee_name: attendeeName,
          attendee_phone: attendeePhone,
          attendee_email: attendeeEmail,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit booking.");
        return;
      }

      setConfirmation({
        booking_reference: data.booking.booking_reference,
        stall_name: data.booking.stall_name,
        quantity: data.booking.quantity,
        total_amount: data.booking.total_amount,
        payment_status: data.booking.payment_status,
        whatsapp_url: data.whatsapp_url,
        organizer_has_phone: data.organizer_has_phone,
      });

      if (data.whatsapp_url) {
        window.open(data.whatsapp_url, "_blank", "noopener,noreferrer");
      }
    } catch {
      setError("Network error while creating booking.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-10 border-t border-blue-100 pt-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-700">
            Exhibitor Booths
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#0B1E3D]">
            Exhibitor Stall Options &amp; WhatsApp Booking
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Booth tiers and pricing offered directly by{" "}
            {organizerName || "the organizer"}.
          </p>
        </div>

        {eventStatus === "approved" && organizerGeneralStallUrl && (
          <a
            href={organizerGeneralStallUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-[#F8FAFF] px-4 py-2.5 text-xs font-semibold text-blue-900 transition-all hover:border-blue-400 hover:bg-blue-50"
          >
            <span>General Stall Inquiry on WhatsApp</span>
            <span aria-hidden="true">-&gt;</span>
          </a>
        )}
      </div>

      {eventStatus === "approved" && !organizerGeneralStallUrl && (
        <div className="mt-4 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-950">
          Organizer&apos;s WhatsApp number is not listed yet.
          {organizerEmail ? ` You can reach out via ${organizerEmail}.` : ""}
        </div>
      )}

      {stalls.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          Stall configurations will be shared by the organizer upon inquiry.
        </p>
      ) : (
        <>
          {/* Stall Tier Cards */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {stalls.map((stall) => {
              const isSelected = stall.id === selectedStallId;
              const isSoldOut = stall.available_qty <= 0;
              const stallWaUrl = buildOrganizerStallWhatsAppUrl({
                organizerPhone,
                eventTitle,
                city: eventCity,
                stallName: stall.name_or_size,
                stallPrice: stall.price,
              });

              return (
                <div
                  key={stall.id}
                  className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 transition-all duration-300 motion-reduce:transition-none ${
                    isSelected
                      ? "border-blue-600 bg-gradient-to-br from-white to-blue-50/80 shadow-[0_14px_30px_-16px_rgba(29,78,216,0.22)] ring-2 ring-blue-600/15"
                      : "border-blue-100 bg-[#F8FAFF] hover:-translate-y-0.5 hover:border-blue-300 hover:bg-white hover:shadow-sm motion-reduce:hover:translate-y-0"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-bold text-[#0B1E3D]">
                        {stall.name_or_size}
                      </p>
                      <span
                        className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isSoldOut
                            ? "border border-rose-200 bg-rose-50 text-rose-700"
                            : "border border-blue-200/80 bg-white text-blue-900"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSoldOut ? "bg-rose-500" : "bg-blue-600"
                          }`}
                        />
                        {isSoldOut
                          ? "Sold Out"
                          : `${stall.available_qty} of ${stall.total_qty} available`}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Per Booth
                      </span>
                      <p className="text-lg font-bold text-blue-800">
                        {formatCurrency(stall.price)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-blue-100/90 pt-3">
                    {eventStatus === "approved" && !isSoldOut && (
                      <button
                        type="button"
                        onClick={() => handleSelectStall(stall)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                          isSelected
                            ? "bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] text-white shadow-xs"
                            : "border border-blue-200 bg-white text-[#0B1E3D] hover:border-blue-400 hover:bg-blue-50"
                        }`}
                      >
                        {isSelected ? "Selected for Booking" : "Select to Book"}
                      </button>
                    )}

                    {eventStatus === "approved" && stallWaUrl && (
                      <a
                        href={stallWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 transition-colors hover:text-blue-950"
                      >
                        <span>Inquire on WhatsApp</span>
                        <span aria-hidden="true">-&gt;</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Luxury WhatsApp Stall Booking Studio */}
          {canBook && (
            <div className="relative mt-8 overflow-hidden rounded-3xl border border-blue-200/90 bg-gradient-to-br from-white via-[#F9FBFF] to-[#EEF4FF] p-6 shadow-[0_16px_42px_-18px_rgba(29,78,216,0.18)] sm:p-7">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B1E3D] via-blue-600 to-amber-300" />

              {confirmation ? (
                <div className="animate-tab-in space-y-5">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-blue-900">
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                        Booking Reference Issued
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
                        Stall Tier
                      </p>
                      <p className="mt-0.5 font-semibold text-[#0B1E3D]">
                        {confirmation.stall_name}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Quantity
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
                        <span>Open WhatsApp to Complete Booking</span>
                        <span aria-hidden="true">-&gt;</span>
                      </a>
                      <Link
                        href={`/my-bookings?ref=${encodeURIComponent(
                          confirmation.booking_reference
                        )}`}
                        className="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-white px-5 py-3.5 text-sm font-semibold text-[#0B1E3D] transition hover:border-blue-400 hover:bg-blue-50"
                      >
                        Track Booking Status
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950">
                        Your booking ({confirmation.booking_reference}) has been
                        saved, however the organizer&apos;s WhatsApp number is not
                        listed yet. Save your reference number to track confirmation.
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
                    + Submit Another Stall Booking
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="flex flex-col justify-between gap-3 border-b border-blue-100/90 pb-4 sm:flex-row sm:items-center">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-700">
                        Instant Reservation
                      </span>
                      <h3 className="mt-0.5 text-lg font-bold text-[#0B1E3D]">
                        Book Exhibitor Stall via WhatsApp
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Reserve your booth tier and receive a booking reference
                        to confirm payment directly with the organizer.
                      </p>
                    </div>

                    {selectedStall && (
                      <div className="shrink-0 rounded-2xl border border-blue-900/15 bg-gradient-to-br from-[#0B1E3D] to-[#1E40AF] px-4 py-2.5 text-right text-white shadow-xs">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                          Estimated Total
                        </span>
                        <span className="text-xl font-bold text-amber-200">
                          {formatCurrency(previewTotal)}
                        </span>
                      </div>
                    )}
                  </div>

                  {error && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                      {error}
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="bk-stall"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                      >
                        Selected Stall Tier
                      </label>
                      <select
                        id="bk-stall"
                        value={selectedStallId}
                        onChange={(e) => {
                          const next = stalls.find(
                            (s) => s.id === Number(e.target.value)
                          );
                          if (next) handleSelectStall(next);
                        }}
                        className={bookingInputClass}
                      >
                        {stalls.map((s) => (
                          <option
                            key={s.id}
                            value={s.id}
                            disabled={s.available_qty <= 0}
                          >
                            {s.name_or_size} — {formatCurrency(s.price)} (
                            {s.available_qty > 0
                              ? `${s.available_qty} avail`
                              : "Sold out"}
                            )
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="bk-qty"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                      >
                        Quantity (max {maxQty})
                      </label>
                      <div className="mt-1.5 flex items-center overflow-hidden rounded-xl border border-blue-100 bg-white focus-within:border-blue-600 focus-within:ring-4 focus-within:ring-blue-600/10">
                        <button
                          type="button"
                          aria-label="Decrease stall quantity"
                          disabled={clampedQty <= 1}
                          onClick={() =>
                            setQuantity((q) => Math.max(1, q - 1))
                          }
                          className="px-3.5 py-2.5 text-sm font-bold text-[#0B1E3D] transition hover:bg-blue-50 disabled:opacity-40"
                        >
                          -
                        </button>
                        <input
                          id="bk-qty"
                          type="number"
                          min={1}
                          max={Math.max(1, maxQty)}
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
                          aria-label="Increase stall quantity"
                          disabled={clampedQty >= maxQty}
                          onClick={() =>
                            setQuantity((q) => Math.min(maxQty, q + 1))
                          }
                          className="px-3.5 py-2.5 text-sm font-bold text-[#0B1E3D] transition hover:bg-blue-50 disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="bk-name"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                      >
                        Your Name / Brand Name
                      </label>
                      <input
                        id="bk-name"
                        type="text"
                        required
                        value={attendeeName}
                        onChange={(e) => setAttendeeName(e.target.value)}
                        placeholder="e.g. Apex Athletics Gear"
                        className={bookingInputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="bk-phone"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                      >
                        Your WhatsApp / Phone Number
                      </label>
                      <input
                        id="bk-phone"
                        type="tel"
                        required
                        value={attendeePhone}
                        onChange={(e) => setAttendeePhone(e.target.value)}
                        placeholder="+92 300 1234567"
                        className={bookingInputClass}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="bk-email"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                      >
                        Email Address{" "}
                        <span className="font-normal normal-case text-slate-400">
                          (optional)
                        </span>
                      </label>
                      <input
                        id="bk-email"
                        type="email"
                        value={attendeeEmail}
                        onChange={(e) => setAttendeeEmail(e.target.value)}
                        placeholder="brand@example.com"
                        className={bookingInputClass}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={submitting || maxQty <= 0}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-900/15 transition-all hover:-translate-y-0.5 hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50 motion-reduce:hover:translate-y-0 sm:w-auto"
                    >
                      <span>
                        {submitting ? "Creating Booking..." : "Book via WhatsApp"}
                      </span>
                      {!submitting && <span aria-hidden="true">-&gt;</span>}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
