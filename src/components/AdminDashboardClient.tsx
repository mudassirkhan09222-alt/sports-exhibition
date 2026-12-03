"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { BookingRecord, EventRecord, EventStatus, ListingFeeStatus } from "@/lib/types";
import type { AdminUserRow } from "@/lib/events";
import { SPORT_CATEGORIES } from "@/lib/constants";
import {
  formatCurrency,
  formatEventDateRange,
  formatShortDate,
  toDateTimeLocalInput,
} from "@/lib/format";

interface AdminDashboardClientProps {
  pendingReview: EventRecord[];
  awaitingPayment: EventRecord[];
  managedEvents: EventRecord[];
  users: AdminUserRow[];
  bookings: BookingRecord[];
}

export default function AdminDashboardClient({
  pendingReview,
  awaitingPayment,
  managedEvents,
  users,
  bookings,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"pending" | "events" | "bookings" | "users">("pending");
  const [bookingFilter, setBookingFilter] = useState<"all" | "ticket" | "stall">("all");
  const [managedFilter, setManagedFilter] = useState<"all" | "approved" | "completed" | "rejected">("all");
  const [inspectEvent, setInspectEvent] = useState<EventRecord | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventRecord | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const [showUnpaid, setShowUnpaid] = useState(false);

  // Edit Modal Form State
  const [editTitle, setEditTitle] = useState("");
  const [editSport, setEditSport] = useState("");
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editVenue, setEditVenue] = useState("");
  const [editMapLink, setEditMapLink] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCover, setEditCover] = useState("");
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editNewImageUrl, setEditNewImageUrl] = useState("");
  const [editUploadingImages, setEditUploadingImages] = useState(false);
  const [editStalls, setEditStalls] = useState<
    Array<{ name_or_size: string; price: string; total_qty: string; available_qty: string }>
  >([]);
  const [editEntryType, setEditEntryType] = useState<"free" | "paid">("free");
  const [editTicketPrice, setEditTicketPrice] = useState("0");
  const [editStatus, setEditStatus] = useState<EventStatus>("approved");
  const [editFeeStatus, setEditFeeStatus] = useState<ListingFeeStatus>("paid");

  function openEditModal(event: EventRecord) {
    setEditingEvent(event);
    setEditTitle(event.title);
    setEditSport(event.sport_category);
    setEditStart(toDateTimeLocalInput(event.start_datetime));
    setEditEnd(toDateTimeLocalInput(event.end_datetime));
    setEditCity(event.city);
    setEditVenue(event.venue);
    setEditMapLink(event.map_link || "");
    setEditDescription(event.description);
    setEditCover(event.cover_image || "");
    const existingImages =
      event.images && event.images.length > 0
        ? event.images.map((i) => i.image_url)
        : event.cover_image
        ? [event.cover_image]
        : [];
    setEditImages(existingImages);
    setEditNewImageUrl("");
    setEditStalls(
      (event.stalls || []).map((s) => ({
        name_or_size: s.name_or_size,
        price: String(s.price),
        total_qty: String(s.total_qty),
        available_qty: String(s.available_qty),
      }))
    );
    setEditEntryType(event.entry_type);
    setEditTicketPrice(String(event.ticket_price));
    setEditStatus(event.status);
    setEditFeeStatus(event.listing_fee_status);
  }

  async function handleStatusUpdate(eventId: number, status: EventStatus, label: string) {
    setBusyId(eventId);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Failed to update event.");
        return;
      }
      setFeedback(`Event #${eventId} marked as ${label}.`);
      setInspectEvent(null);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(event: EventRecord) {
    if (!window.confirm(`Permanently delete "${event.title}"? This cannot be undone.`)) {
      return;
    }
    setBusyId(event.id);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/events/${event.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        setFeedback(data.error || "Failed to delete event.");
        return;
      }
      setFeedback(`Deleted "${event.title}".`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleEditSave(e: FormEvent) {
    e.preventDefault();
    if (!editingEvent) return;

    setBusyId(editingEvent.id);
    setFeedback("");

    try {
      const res = await fetch(`/api/admin/events/${editingEvent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          sport_category: editSport,
          start_datetime: editStart,
          end_datetime: editEnd,
          city: editCity,
          venue: editVenue,
          map_link: editMapLink,
          description: editDescription,
          cover_image: editImages[0] ?? editCover,
          images: editImages,
          stalls: editStalls.map((s) => ({
            name_or_size: s.name_or_size,
            price: Number(s.price),
            total_qty: Number(s.total_qty),
            available_qty: Number(s.available_qty),
          })),
          entry_type: editEntryType,
          ticket_price: editEntryType === "paid" ? Number(editTicketPrice) : 0,
          status: editStatus,
          listing_fee_status: editFeeStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Could not save changes.");
        return;
      }
      setFeedback(`Updated "${editTitle}".`);
      setEditingEvent(null);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  const filteredManaged =
    managedFilter === "all"
      ? managedEvents
      : managedEvents.filter((e) => e.status === managedFilter);

  return (
    <div className="space-y-6">
      {/* Top Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Active Review Queue
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-amber-700">
            {pendingReview.length}
          </p>
        </div>
        <div className="rounded-2xl border border-blue-100 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Approved Upcoming
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-blue-700">
            {managedEvents.filter((e) => e.status === "approved").length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Completed (Past)
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-800">
            {managedEvents.filter((e) => e.status === "completed").length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Registered Users
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900">
            {users.length}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("pending")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "pending"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          Pending Queue ({pendingReview.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("events")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "events"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          Manage Events ({managedEvents.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("bookings")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "bookings"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          Bookings ({bookings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("users")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "users"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          Registered Users ({users.length})
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-950">
          {feedback}
        </div>
      )}

      {/* TAB 1: PENDING QUEUE */}
      {activeTab === "pending" && (
        <div className="space-y-6">
          {pendingReview.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <p className="font-medium text-slate-900">
                No paid or WhatsApp-confirmed events waiting for review.
              </p>
              <p className="mt-1 text-sm text-slate-500">
                New submissions enter this queue once their listing fee is paid or confirmed via WhatsApp.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingReview.map((event) => (
                <div
                  key={event.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          #{event.id} · {event.sport_category}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            event.listing_fee_status === "paid"
                              ? "bg-blue-100 text-blue-900"
                              : "bg-sky-100 text-sky-900"
                          }`}
                        >
                          Listing Fee ({formatCurrency(event.listing_fee_amount)}):{" "}
                          {event.listing_fee_status === "paid"
                            ? "Paid"
                            : "WhatsApp Confirmation Pending"}
                        </span>
                      </div>

                      <h3 className="text-lg font-semibold text-slate-900">
                        {event.title}
                      </h3>
                      <p className="text-sm text-slate-600">
                        {formatEventDateRange(event.start_datetime, event.end_datetime)} ·{" "}
                        {event.city} ({event.venue})
                      </p>
                      <p className="text-xs text-slate-500">
                        Organizer: {event.organizer_name} ({event.organizer_email})
                        {event.organizer_phone ? ` · ${event.organizer_phone}` : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectEvent(event)}
                        className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        disabled={busyId === event.id}
                        onClick={() => handleStatusUpdate(event.id, "approved", "Approved")}
                        className="rounded-lg bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === event.id}
                        onClick={() => handleStatusUpdate(event.id, "rejected", "Rejected")}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {awaitingPayment.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Awaiting Listing Fee ({awaitingPayment.length})
                  </p>
                  <p className="text-xs text-slate-500">
                    These drafts have unpaid listing fees and have not entered active review yet.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUnpaid((prev) => !prev)}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-900"
                >
                  {showUnpaid ? "Hide" : "Show"}
                </button>
              </div>

              {showUnpaid && (
                <div className="mt-4 divide-y divide-slate-100 border-t border-slate-100 pt-2">
                  {awaitingPayment.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-800">
                          #{ev.id} · {ev.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {ev.organizer_name} ({ev.organizer_email}) · Fee{" "}
                          {formatCurrency(ev.listing_fee_amount)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditModal(ev)}
                        className="self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:self-auto"
                      >
                        Edit / Override
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PUBLISHED & MANAGED EVENTS */}
      {activeTab === "events" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(["all", "approved", "completed", "rejected"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setManagedFilter(filter)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize ${
                  managedFilter === filter
                    ? "border-blue-600 bg-blue-50 text-blue-900"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          {filteredManaged.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
              No events in this status category.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredManaged.map((event) => (
                <div
                  key={event.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          event.status === "approved"
                            ? "bg-blue-100 text-blue-900"
                            : event.status === "completed"
                            ? "bg-slate-200 text-slate-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {event.status}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {event.sport_category} · {event.city}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-semibold text-slate-900">
                      {event.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatEventDateRange(event.start_datetime, event.end_datetime)} ·{" "}
                      {event.venue}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link
                      href={`/events/${event.id}`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditModal(event)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    {event.status === "approved" && (
                      <button
                        type="button"
                        disabled={busyId === event.id}
                        onClick={() =>
                          handleStatusUpdate(event.id, "completed", "Completed")
                        }
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        Mark Completed
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === event.id}
                      onClick={() => handleDelete(event)}
                      className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TICKET & STALL BOOKINGS */}
      {activeTab === "bookings" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(["all", "ticket", "stall"] as const).map((typeOpt) => (
              <button
                key={typeOpt}
                type="button"
                onClick={() => setBookingFilter(typeOpt)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize ${
                  bookingFilter === typeOpt
                    ? "border-blue-600 bg-blue-50 text-blue-900"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {typeOpt === "all"
                  ? `All (${bookings.length})`
                  : typeOpt === "ticket"
                  ? `Tickets (${bookings.filter((b) => b.booking_type === "ticket").length})`
                  : `Stalls (${bookings.filter((b) => b.booking_type === "stall").length})`}
              </button>
            ))}
          </div>

          {bookings.filter((b) =>
            bookingFilter === "all" ? true : b.booking_type === bookingFilter
          ).length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
              No bookings found in this category.
            </div>
          ) : (
            <div className="space-y-3">
              {bookings
                .filter((b) =>
                  bookingFilter === "all" ? true : b.booking_type === bookingFilter
                )
                .map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#0B1E3D] px-2.5 py-0.5 font-mono text-xs font-semibold text-white">
                          {b.booking_reference}
                        </span>
                        <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-blue-900">
                          {b.booking_type}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            b.payment_status === "paid"
                              ? "bg-blue-100 text-blue-900"
                              : b.payment_status === "cancelled"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {b.payment_status}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-semibold text-[#0B1E3D]">
                        {b.event_title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {b.booking_type === "ticket"
                          ? `Admission Ticket (${formatCurrency(b.unit_price)})`
                          : b.stall_name || "Stall"}{" "}
                        · Qty: {b.quantity} · Total:{" "}
                        <strong className="text-blue-800">
                          {formatCurrency(b.total_amount)}
                        </strong>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Attendee: {b.attendee_name} ({b.attendee_phone}) · Organizer:{" "}
                        {b.organizer_name}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      {b.payment_status === "whatsapp_pending" && (
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={async () => {
                            setBusyId(b.id);
                            setFeedback("");
                            try {
                              const res = await fetch(`/api/admin/bookings/${b.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  action: "confirm",
                                  assigned_stall_code: b.assigned_stall_code,
                                  assigned_location: b.assigned_location,
                                  organizer_notes: b.organizer_notes,
                                }),
                              });
                              const d = await res.json();
                              if (!res.ok) {
                                setFeedback(d.error || "Could not confirm booking.");
                                return;
                              }
                              setFeedback(`Confirmed booking ${b.booking_reference}.`);
                              router.refresh();
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="rounded-lg bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50"
                        >
                          Mark Paid / Confirmed
                        </button>
                      )}
                      {b.payment_status !== "cancelled" && (
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={async () => {
                            if (!window.confirm(`Cancel booking ${b.booking_reference}?`)) {
                              return;
                            }
                            setBusyId(b.id);
                            setFeedback("");
                            try {
                              const res = await fetch(`/api/admin/bookings/${b.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ action: "cancel" }),
                              });
                              if (res.ok) {
                                setFeedback(`Cancelled booking ${b.booking_reference}.`);
                                router.refresh();
                              }
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: REGISTERED USERS */}
      {activeTab === "users" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">ID</th>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Phone</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Events</th>
                  <th className="px-5 py-3.5">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                      #{u.id}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {u.name}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                    <td className="px-5 py-3.5 text-slate-500">
                      {u.phone || "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.role === "admin"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{u.event_count}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatShortDate(u.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* INSPECT MODAL */}
      {inspectEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Inspect Submission #{inspectEvent.id}
                </p>
                <h2 className="mt-1 text-xl font-semibold text-slate-900">
                  {inspectEvent.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectEvent(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm text-slate-700">
              <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <p>
                  <span className="font-semibold text-slate-900">Sport:</span>{" "}
                  {inspectEvent.sport_category}
                </p>
                <p>
                  <span className="font-semibold text-slate-900">Entry:</span>{" "}
                  {inspectEvent.entry_type === "free"
                    ? "Free"
                    : formatCurrency(inspectEvent.ticket_price)}
                </p>
                <p>
                  <span className="font-semibold text-slate-900">City &amp; Venue:</span>{" "}
                  {inspectEvent.city} · {inspectEvent.venue}
                </p>
                <p>
                  <span className="font-semibold text-slate-900">Schedule:</span>{" "}
                  {formatEventDateRange(
                    inspectEvent.start_datetime,
                    inspectEvent.end_datetime
                  )}
                </p>
                <p>
                  <span className="font-semibold text-slate-900">Organizer:</span>{" "}
                  {inspectEvent.organizer_name} ({inspectEvent.organizer_email})
                </p>
                <p>
                  <span className="font-semibold text-slate-900">Listing Fee:</span>{" "}
                  {formatCurrency(inspectEvent.listing_fee_amount)} (
                  {inspectEvent.listing_fee_status})
                </p>
              </div>

              <div>
                <p className="font-semibold text-slate-900">Description</p>
                <p className="mt-1 whitespace-pre-line text-slate-600">
                  {inspectEvent.description}
                </p>
              </div>

              {inspectEvent.map_link && (
                <a
                  href={inspectEvent.map_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-xs font-semibold text-blue-700 hover:underline"
                >
                  Open Map Link -&gt;
                </a>
              )}

              {inspectEvent.has_stalls && (
                <div>
                  <p className="font-semibold text-slate-900">Stall Options</p>
                  <ul className="mt-2 space-y-1.5">
                    {(inspectEvent.stalls || []).map((st) => (
                      <li
                        key={st.id}
                        className="flex justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      >
                        <span>
                          {st.name_or_size} ({st.total_qty} total)
                        </span>
                        <span className="font-semibold">
                          {formatCurrency(st.price)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={busyId === inspectEvent.id}
                onClick={() =>
                  handleStatusUpdate(inspectEvent.id, "rejected", "Rejected")
                }
                className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
              >
                Reject
              </button>
              <button
                type="button"
                disabled={busyId === inspectEvent.id}
                onClick={() =>
                  handleStatusUpdate(inspectEvent.id, "approved", "Approved")
                }
                className="rounded-lg bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:from-[#0F274F] hover:to-[#2563EB]"
              >
                Approve &amp; Publish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Edit Event #{editingEvent.id}
              </h2>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>

            <form onSubmit={handleEditSave} className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Sport Category
                </label>
                <select
                  value={editSport}
                  onChange={(e) => setEditSport(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {SPORT_CATEGORIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  City
                </label>
                <input
                  type="text"
                  required
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Start Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={editStart}
                  onChange={(e) => setEditStart(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  End Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={editEnd}
                  onChange={(e) => setEditEnd(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Venue
                </label>
                <input
                  type="text"
                  required
                  value={editVenue}
                  onChange={(e) => setEditVenue(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Map Link
                </label>
                <input
                  type="text"
                  value={editMapLink}
                  onChange={(e) => setEditMapLink(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Entry Type
                </label>
                <select
                  value={editEntryType}
                  onChange={(e) =>
                    setEditEntryType(e.target.value === "paid" ? "paid" : "free")
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="free">Free</option>
                  <option value="paid">Paid</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Ticket Price (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  disabled={editEntryType === "free"}
                  value={editTicketPrice}
                  onChange={(e) => setEditTicketPrice(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Event Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as EventStatus)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved (Upcoming)</option>
                  <option value="completed">Completed (Past Events)</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Listing Fee Status
                </label>
                <select
                  value={editFeeStatus}
                  onChange={(e) =>
                    setEditFeeStatus(e.target.value as ListingFeeStatus)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="whatsapp_pending">WhatsApp Pending</option>
                  <option value="paid">Paid</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-600">
                    Event Images ({editImages.length})
                  </label>
                  <label className="cursor-pointer text-xs font-semibold text-blue-700 hover:text-blue-900">
                    <span>{editUploadingImages ? "Uploading..." : "+ Upload Photos"}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/svg+xml"
                      disabled={editUploadingImages}
                      onChange={async (e: ChangeEvent<HTMLInputElement>) => {
                        const files = e.target.files;
                        if (!files || files.length === 0) return;
                        setEditUploadingImages(true);
                        try {
                          const fd = new FormData();
                          for (const f of Array.from(files)) fd.append("files", f);
                          const upRes = await fetch("/api/upload", { method: "POST", body: fd });
                          const upData = await upRes.json();
                          if (upRes.ok) {
                            const added: string[] = Array.isArray(upData.urls)
                              ? upData.urls
                              : upData.url
                              ? [upData.url]
                              : [];
                            setEditImages((prev) =>
                              Array.from(new Set([...prev, ...added])).slice(0, 12)
                            );
                          }
                        } finally {
                          setEditUploadingImages(false);
                          e.target.value = "";
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={editNewImageUrl}
                    onChange={(e) => setEditNewImageUrl(e.target.value)}
                    placeholder="Paste image URL to add..."
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = editNewImageUrl.trim();
                      if (!trimmed) return;
                      setEditImages((prev) =>
                        Array.from(new Set([...prev, trimmed])).slice(0, 12)
                      );
                      setEditNewImageUrl("");
                    }}
                    className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-900 hover:bg-blue-100"
                  >
                    Add URL
                  </button>
                </div>

                {editImages.length > 0 && (
                  <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {editImages.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-blue-100 bg-[#F8FAFF] px-2.5 py-1.5 text-xs"
                      >
                        <span className="truncate font-medium text-[#0B1E3D]">
                          {idx === 0 ? "★ " : `#${idx + 1} `}
                          {url}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="shrink-0 font-semibold text-rose-600 hover:text-rose-800"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-600">
                    Stall Options &amp; Quantities ({editStalls.length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditStalls((prev) => [
                        ...prev,
                        { name_or_size: "", price: "100", total_qty: "5", available_qty: "5" },
                      ])
                    }
                    className="text-xs font-semibold text-blue-700 hover:text-blue-900"
                  >
                    + Add Stall
                  </button>
                </div>
                {editStalls.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {editStalls.map((st, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-12 gap-2 rounded-lg border border-blue-100 bg-[#F8FAFF] p-2"
                      >
                        <input
                          type="text"
                          placeholder="Stall size"
                          value={st.name_or_size}
                          onChange={(e) =>
                            setEditStalls((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, name_or_size: e.target.value } : row
                              )
                            )
                          }
                          className="col-span-5 rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Price"
                          value={st.price}
                          onChange={(e) =>
                            setEditStalls((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, price: e.target.value } : row
                              )
                            )
                          }
                          className="col-span-2 rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        />
                        <input
                          type="number"
                          min="1"
                          placeholder="Total"
                          value={st.total_qty}
                          onChange={(e) =>
                            setEditStalls((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, total_qty: e.target.value } : row
                              )
                            )
                          }
                          className="col-span-2 rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder="Avail"
                          value={st.available_qty}
                          onChange={(e) =>
                            setEditStalls((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, available_qty: e.target.value } : row
                              )
                            )
                          }
                          className="col-span-2 rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditStalls((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="col-span-1 rounded border border-rose-200 bg-white text-xs font-semibold text-rose-600"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === editingEvent.id}
                  className="rounded-lg bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-5 py-2 text-xs font-semibold text-white hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50"
                >
                  {busyId === editingEvent.id ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
