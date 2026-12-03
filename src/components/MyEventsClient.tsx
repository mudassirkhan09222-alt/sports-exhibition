"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { BookingRecord, EventRecord } from "@/lib/types";
import { buildWhatsAppListingUrl, formatWhatsAppDigits } from "@/lib/constants";
import {
  formatCurrency,
  formatEventDateRange,
  formatShortDate,
} from "@/lib/format";

interface MyEventsClientProps {
  events: EventRecord[];
  organizerBookings: BookingRecord[];
  justCreated?: boolean;
}

interface AssignmentDraft {
  assigned_stall_code: string;
  assigned_location: string;
  organizer_notes: string;
}

const organizerInputClass =
  "mt-1.5 w-full rounded-xl border border-blue-100 bg-white px-3.5 py-2.5 text-sm text-[#0B1E3D] placeholder:text-slate-400 transition-all focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10";

export default function MyEventsClient({
  events,
  organizerBookings,
  justCreated,
}: MyEventsClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"events" | "bookings">(
    organizerBookings.some((b) => b.payment_status === "whatsapp_pending")
      ? "bookings"
      : "events"
  );
  const [bookingTypeFilter, setBookingTypeFilter] = useState<
    "all" | "stall" | "ticket"
  >("all");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const [drafts, setDrafts] = useState<Record<number, AssignmentDraft>>(() => {
    const init: Record<number, AssignmentDraft> = {};
    for (const b of organizerBookings) {
      init[b.id] = {
        assigned_stall_code: b.assigned_stall_code ?? "",
        assigned_location: b.assigned_location ?? "",
        organizer_notes: b.organizer_notes ?? "",
      };
    }
    return init;
  });

  function getDraft(b: BookingRecord): AssignmentDraft {
    return (
      drafts[b.id] ?? {
        assigned_stall_code: b.assigned_stall_code ?? "",
        assigned_location: b.assigned_location ?? "",
        organizer_notes: b.organizer_notes ?? "",
      }
    );
  }

  function updateDraft(
    bookingId: number,
    field: keyof AssignmentDraft,
    value: string,
    fallback: BookingRecord
  ) {
    setDrafts((prev) => ({
      ...prev,
      [bookingId]: {
        ...(prev[bookingId] ?? {
          assigned_stall_code: fallback.assigned_stall_code ?? "",
          assigned_location: fallback.assigned_location ?? "",
          organizer_notes: fallback.organizer_notes ?? "",
        }),
        [field]: value,
      },
    }));
  }

  async function updateFeeStatus(
    event: EventRecord,
    nextStatus: "paid" | "whatsapp_pending"
  ) {
    setBusyId(event.id);
    setFeedback("");
    setError("");

    try {
      const res = await fetch(`/api/events/${event.id}/listing-fee`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listing_fee_status: nextStatus }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Unable to update listing fee status.");
        return;
      }

      if (nextStatus === "whatsapp_pending") {
        window.open(
          buildWhatsAppListingUrl(event.id, event.title, event.listing_fee_amount),
          "_blank",
          "noopener,noreferrer"
        );
      }

      setFeedback(
        nextStatus === "paid"
          ? `"${event.title}" listing fee marked as paid. It is now in active admin review.`
          : `"${event.title}" marked as WhatsApp confirmation pending. It is now in active admin review.`
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleBookingAction(
    booking: BookingRecord,
    action: "confirm" | "update_assignment" | "cancel"
  ) {
    if (
      action === "cancel" &&
      !window.confirm(
        `Cancel booking ${booking.booking_reference} for ${booking.attendee_name}?`
      )
    ) {
      return;
    }

    const draft = getDraft(booking);
    setBusyBookingId(booking.id);
    setFeedback("");
    setError("");

    try {
      const res = await fetch(`/api/organizer/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          assigned_stall_code: draft.assigned_stall_code,
          assigned_location: draft.assigned_location,
          organizer_notes: draft.organizer_notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update booking.");
        return;
      }

      if (action === "confirm") {
        setFeedback(
          `Confirmed payment for ${booking.booking_reference} and assigned booth ${
            draft.assigned_stall_code || "details"
          }.`
        );
      } else if (action === "update_assignment") {
        setFeedback(
          `Updated booth assignment for ${booking.booking_reference}.`
        );
      } else {
        setFeedback(`Cancelled booking ${booking.booking_reference}.`);
      }
      router.refresh();
    } finally {
      setBusyBookingId(null);
    }
  }

  const pendingBookingCount = organizerBookings.filter(
    (b) => b.payment_status === "whatsapp_pending"
  ).length;

  return (
    <div className="space-y-6">
      {justCreated && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 px-5 py-3.5 text-sm font-medium text-blue-950 shadow-2xs">
          Your sports exhibition was submitted! Track its listing fee and approval status below.
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2.5 rounded-2xl border border-blue-100 bg-white p-1.5 shadow-2xs sm:inline-flex">
        <button
          type="button"
          onClick={() => setActiveTab("events")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
            activeTab === "events"
              ? "bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] text-white shadow-xs"
              : "text-slate-600 hover:bg-blue-50/70 hover:text-[#0B1E3D]"
          }`}
        >
          My Events ({events.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("bookings")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
            activeTab === "bookings"
              ? "bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] text-white shadow-xs"
              : "text-slate-600 hover:bg-blue-50/70 hover:text-[#0B1E3D]"
          }`}
        >
          <span>Incoming Bookings ({organizerBookings.length})</span>
          {pendingBookingCount > 0 && (
            <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[11px] font-bold text-[#0B1E3D]">
              {pendingBookingCount} pending
            </span>
          )}
        </button>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 px-5 py-3.5 text-sm font-medium text-blue-950 shadow-xs">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm font-medium text-rose-800 shadow-xs">
          {error}
        </div>
      )}

      {/* TAB 1: MY EVENTS */}
      {activeTab === "events" && (
        <div key="events-tab" className="animate-tab-in space-y-4">
          {events.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-blue-200 bg-white px-6 py-14 text-center">
              <h2 className="text-lg font-semibold text-[#0B1E3D]">
                You haven&apos;t submitted any events yet
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Publish your sports exhibition and configure exhibitor stalls in minutes.
              </p>
              <Link
                href="/events/create"
                className="mt-5 inline-flex rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:from-[#0F274F] hover:to-[#2563EB]"
              >
                Create Your First Event
              </Link>
            </div>
          ) : (
            events.map((event) => {
              const needsFee =
                event.status === "pending" && event.listing_fee_status === "unpaid";

              return (
                <div
                  key={event.id}
                  className="rounded-3xl border border-blue-100 bg-white p-5 shadow-[0_10px_28px_-16px_rgba(11,30,61,0.12)] sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-blue-100 bg-[#F8FAFF] px-2.5 py-1 text-xs font-semibold text-[#0B1E3D]">
                          {event.sport_category}
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            event.status === "approved"
                              ? "bg-blue-100 text-blue-900"
                              : event.status === "completed"
                              ? "bg-slate-200 text-slate-800"
                              : event.status === "rejected"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {event.status === "pending"
                            ? needsFee
                              ? "Pending (Awaiting Listing Fee)"
                              : "Pending Admin Review"
                            : event.status.charAt(0).toUpperCase() +
                              event.status.slice(1)}
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            event.listing_fee_status === "paid"
                              ? "bg-blue-50 text-blue-800"
                              : event.listing_fee_status === "whatsapp_pending"
                              ? "bg-sky-50 text-sky-800"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          Fee ({formatCurrency(event.listing_fee_amount)}):{" "}
                          {event.listing_fee_status === "paid"
                            ? "Paid"
                            : event.listing_fee_status === "whatsapp_pending"
                            ? "WhatsApp Pending"
                            : "Unpaid"}
                        </span>
                      </div>

                      <h2 className="mt-2.5 text-lg font-bold text-[#0B1E3D]">
                        {event.title}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {formatEventDateRange(event.start_datetime, event.end_datetime)}{" "}
                        · {event.city} ({event.venue})
                      </p>
                      {event.has_stalls && (
                        <p className="mt-1 text-xs font-medium text-blue-700">
                          Stalls configured: {event.stalls?.length ?? 0} tier(s)
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Link
                        href={`/events/${event.id}`}
                        className="rounded-xl border border-blue-200 bg-[#F8FAFF] px-4 py-2 text-xs font-semibold text-[#0B1E3D] hover:bg-blue-50"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>

                  {needsFee && (
                    <div className="mt-4 flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center">
                      <p className="text-xs leading-relaxed text-amber-950">
                        This submission is paused until you pay the{" "}
                        <strong>{formatCurrency(event.listing_fee_amount)}</strong>{" "}
                        listing fee or confirm via WhatsApp so it can enter active
                        admin review.
                      </p>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === event.id}
                          onClick={() => updateFeeStatus(event, "paid")}
                          className="rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50"
                        >
                          Pay Listing Fee
                        </button>
                        <button
                          type="button"
                          disabled={busyId === event.id}
                          onClick={() => updateFeeStatus(event, "whatsapp_pending")}
                          className="rounded-xl border border-blue-600 bg-white px-4 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 disabled:opacity-50"
                        >
                          Confirm via WhatsApp
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: ORGANIZER TICKET & STALL BOOKINGS */}
      {activeTab === "bookings" && (
        <div key="bookings-tab" className="animate-tab-in space-y-5">
          <div className="flex flex-wrap gap-2">
            {(["all", "ticket", "stall"] as const).map((typeOpt) => (
              <button
                key={typeOpt}
                type="button"
                onClick={() => setBookingTypeFilter(typeOpt)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  bookingTypeFilter === typeOpt
                    ? "border-blue-600 bg-blue-50 text-blue-900"
                    : "border-blue-100 bg-white text-slate-600 hover:bg-blue-50/50"
                }`}
              >
                {typeOpt === "all"
                  ? `All (${organizerBookings.length})`
                  : typeOpt === "ticket"
                  ? `Tickets (${organizerBookings.filter((b) => b.booking_type === "ticket").length})`
                  : `Stalls (${organizerBookings.filter((b) => b.booking_type === "stall").length})`}
              </button>
            ))}
          </div>

          {organizerBookings.filter((b) =>
            bookingTypeFilter === "all" ? true : b.booking_type === bookingTypeFilter
          ).length === 0 ? (
            <div className="rounded-3xl border border-dashed border-blue-200 bg-white px-6 py-14 text-center">
              <h2 className="text-lg font-semibold text-[#0B1E3D]">
                No bookings in this view
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                When visitors or exhibitors reserve tickets or stalls via WhatsApp,
                they will appear here for confirmation.
              </p>
            </div>
          ) : (
            organizerBookings
              .filter((b) =>
                bookingTypeFilter === "all" ? true : b.booking_type === bookingTypeFilter
              )
              .map((booking) => {
                const draft = getDraft(booking);
                const isTicket = booking.booking_type === "ticket";
                const attendeeDigits = formatWhatsAppDigits(booking.attendee_phone);
                const replyWaUrl = attendeeDigits
                  ? `https://wa.me/${attendeeDigits}?text=${encodeURIComponent(
                      `Hello ${booking.attendee_name}, regarding your ${
                        isTicket ? "ticket" : "stall"
                      } booking ${booking.booking_reference} for "${booking.event_title}".`
                    )}`
                  : null;

                const isPending = booking.payment_status === "whatsapp_pending";

                return (
                  <div
                    key={booking.id}
                    className="relative overflow-hidden rounded-3xl border border-blue-100/90 bg-white shadow-[0_12px_34px_-16px_rgba(11,30,61,0.14)]"
                  >
                    <div
                      className={`h-1 w-full ${
                        isPending
                          ? "bg-gradient-to-r from-amber-400 via-blue-600 to-[#0B1E3D]"
                          : booking.payment_status === "paid"
                          ? "bg-gradient-to-r from-[#0B1E3D] via-blue-600 to-sky-400"
                          : "bg-rose-300"
                      }`}
                    />

                    <div className="p-5 sm:p-7">
                      <div className="flex flex-col justify-between gap-4 border-b border-blue-100/80 pb-5 sm:flex-row sm:items-start">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#0B1E3D] px-3 py-1 font-mono text-xs font-semibold text-white">
                              {booking.booking_reference}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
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
                              {booking.payment_status === "paid"
                                ? "Paid & Confirmed"
                                : booking.payment_status === "cancelled"
                                ? "Cancelled"
                                : "WhatsApp Payment Pending"}
                            </span>
                            <span className="text-xs text-slate-400">
                              Requested {formatShortDate(booking.created_at)}
                            </span>
                          </div>

                          <h3 className="mt-2.5 text-lg font-bold text-[#0B1E3D]">
                            {booking.event_title}
                          </h3>

                          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                            <span>
                              {isTicket ? "Pass:" : "Tier:"}{" "}
                              <strong className="text-[#0B1E3D]">
                                {isTicket
                                  ? `Admission Ticket (${formatCurrency(booking.unit_price)})`
                                  : booking.stall_name || "Stall"}
                              </strong>
                            </span>
                            <span>
                              Quantity:{" "}
                              <strong className="text-[#0B1E3D]">
                                {booking.quantity}
                              </strong>
                            </span>
                            <span>
                              Total:{" "}
                              <strong className="text-blue-800">
                                {formatCurrency(booking.total_amount)}
                              </strong>
                            </span>
                          </div>

                          <div className="mt-2.5 inline-flex flex-wrap items-center gap-2 rounded-xl border border-blue-100 bg-[#F8FAFF] px-3 py-1.5 text-xs text-slate-600">
                            <span className="font-semibold text-[#0B1E3D]">
                              {booking.attendee_name}
                            </span>
                            <span>·</span>
                            <span className="font-mono">{booking.attendee_phone}</span>
                            {booking.attendee_email && (
                              <>
                                <span>·</span>
                                <span>{booking.attendee_email}</span>
                              </>
                            )}
                          </div>
                        </div>

                        {replyWaUrl && (
                          <a
                            href={replyWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-blue-200 bg-[#F8FAFF] px-4 py-2 text-xs font-semibold text-blue-800 transition hover:border-blue-400 hover:bg-blue-50"
                          >
                            <span>Message on WhatsApp</span>
                            <span aria-hidden="true">-&gt;</span>
                          </a>
                        )}
                      </div>

                      {booking.payment_status !== "cancelled" && (
                        <div className="mt-5 rounded-2xl border border-blue-100 bg-[#F6F9FE] p-4 sm:p-5">
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-semibold uppercase tracking-widest text-[#0B1E3D]">
                              {isTicket
                                ? "Ticket Payment Confirmation"
                                : "Payment Confirmation & Booth Assignment"}
                            </p>
                            {booking.confirmed_at && (
                              <span className="text-[11px] font-medium text-blue-800">
                                Confirmed on {formatShortDate(booking.confirmed_at)}
                              </span>
                            )}
                          </div>

                          <div className="grid gap-4 sm:grid-cols-3">
                            {!isTicket && (
                              <>
                                <div>
                                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                    Assigned Stall Code
                                  </label>
                                  <input
                                    type="text"
                                    value={draft.assigned_stall_code}
                                    onChange={(e) =>
                                      updateDraft(
                                        booking.id,
                                        "assigned_stall_code",
                                        e.target.value,
                                        booking
                                      )
                                    }
                                    placeholder="e.g. STALL-08 or B-14"
                                    className={organizerInputClass}
                                  />
                                </div>

                                <div className="sm:col-span-2">
                                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                    Assigned Location
                                  </label>
                                  <input
                                    type="text"
                                    value={draft.assigned_location}
                                    onChange={(e) =>
                                      updateDraft(
                                        booking.id,
                                        "assigned_location",
                                        e.target.value,
                                        booking
                                      )
                                    }
                                    placeholder="e.g. Main Hall - North Wing, Aisle 2"
                                    className={organizerInputClass}
                                  />
                                </div>
                              </>
                            )}

                            <div className="sm:col-span-3">
                              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                Organizer Notes{" "}
                                <span className="font-normal normal-case text-slate-400">
                                  {isTicket
                                    ? "(optional — gate entry / wristband pickup instructions)"
                                    : "(optional — setup time, gate access, power hookup)"}
                                </span>
                              </label>
                              <input
                                type="text"
                                value={draft.organizer_notes}
                                onChange={(e) =>
                                  updateDraft(
                                    booking.id,
                                    "organizer_notes",
                                    e.target.value,
                                    booking
                                  )
                                }
                                placeholder={
                                  isTicket
                                    ? "e.g. Present booking ref at Gate A Ticket Desk"
                                    : "e.g. Setup opens at 7:30 AM via Gate C"
                                }
                                className={organizerInputClass}
                              />
                            </div>
                          </div>

                          <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-blue-100/90 pt-4">
                            <button
                              type="button"
                              disabled={busyBookingId === booking.id}
                              onClick={() => handleBookingAction(booking, "cancel")}
                              className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                            >
                              Cancel Booking
                            </button>

                            {isPending ? (
                              <button
                                type="button"
                                disabled={busyBookingId === booking.id}
                                onClick={() => handleBookingAction(booking, "confirm")}
                                className="rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50"
                              >
                                {busyBookingId === booking.id
                                  ? "Confirming..."
                                  : isTicket
                                  ? "Confirm Ticket Payment"
                                  : "Confirm Payment & Assign Booth"}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyBookingId === booking.id}
                                onClick={() =>
                                  handleBookingAction(booking, "update_assignment")
                                }
                                className="rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50"
                              >
                                {busyBookingId === booking.id
                                  ? "Saving..."
                                  : isTicket
                                  ? "Save Organizer Notes"
                                  : "Update Booth Assignment"}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
          )}
        </div>
      )}
    </div>
  );
}
