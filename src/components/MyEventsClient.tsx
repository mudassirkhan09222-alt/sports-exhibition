"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { EventRecord } from "@/lib/types";
import { buildWhatsAppListingUrl } from "@/lib/constants";
import { formatCurrency, formatEventDateRange } from "@/lib/format";

interface MyEventsClientProps {
  events: EventRecord[];
  justCreated?: boolean;
}

export default function MyEventsClient({ events, justCreated }: MyEventsClientProps) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");

  async function updateFeeStatus(
    event: EventRecord,
    nextStatus: "paid" | "whatsapp_pending"
  ) {
    setBusyId(event.id);
    setFeedback("");

    try {
      const res = await fetch(`/api/events/${event.id}/listing-fee`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listing_fee_status: nextStatus }),
      });

      if (!res.ok) {
        const data = await res.json();
        setFeedback(data.error || "Unable to update listing fee status.");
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

  return (
    <div className="space-y-6">
      {justCreated && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-950">
          Your sports exhibition was submitted! Track its listing fee and approval status below.
        </div>
      )}

      {feedback && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-xs">
          {feedback}
        </div>
      )}

      {events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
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
        <div className="space-y-4">
          {events.map((event) => {
            const needsFee =
              event.status === "pending" && event.listing_fee_status === "unpaid";

            return (
              <div
                key={event.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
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

                    <h2 className="mt-2.5 text-lg font-semibold text-slate-900">
                      {event.title}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      {formatEventDateRange(event.start_datetime, event.end_datetime)}{" "}
                      · {event.city} ({event.venue})
                    </p>
                    {event.has_stalls && (
                      <p className="mt-1 text-xs text-slate-500">
                        Stalls configured: {event.stalls?.length ?? 0} option(s)
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link
                      href={`/events/${event.id}`}
                      className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View Details
                    </Link>
                  </div>
                </div>

                {needsFee && (
                  <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center">
                    <p className="text-xs leading-relaxed text-amber-900">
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
                        className="rounded-lg bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50"
                      >
                        Pay Listing Fee
                      </button>
                      <button
                        type="button"
                        disabled={busyId === event.id}
                        onClick={() => updateFeeStatus(event, "whatsapp_pending")}
                        className="rounded-lg border border-blue-600 bg-white px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 disabled:opacity-50"
                      >
                        Confirm via WhatsApp
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
