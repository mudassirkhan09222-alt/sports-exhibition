import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getEventById } from "@/lib/events";
import { getCurrentUser } from "@/lib/auth";
import { formatCurrency, formatEventDateRange } from "@/lib/format";
import { buildOrganizerStallWhatsAppUrl } from "@/lib/constants";
import EventGallery from "@/components/EventGallery";

async function EventDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    notFound();
  }

  const event = await getEventById(eventId);
  if (!event) {
    notFound();
  }

  const isPublic = event.status === "approved" || event.status === "completed";
  if (!isPublic) {
    const user = await getCurrentUser();
    if (!user || (user.role !== "admin" && user.id !== event.organizer_id)) {
      notFound();
    }
  }

  const galleryUrls =
    event.images && event.images.length > 0
      ? event.images.map((img) => img.image_url)
      : event.cover_image
      ? [event.cover_image]
      : [];

  const organizerGeneralStallUrl = buildOrganizerStallWhatsAppUrl({
    organizerPhone: event.organizer_phone,
    eventTitle: event.title,
    city: event.city,
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-6">
        <Link
          href="/#events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0B1E3D]"
        >
          <span aria-hidden="true">&lt;-</span> Back to Exhibitions
        </Link>
      </div>

      <div className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-[0_16px_42px_-18px_rgba(11,30,61,0.14)]">
        <EventGallery
          images={galleryUrls}
          sportCategory={event.sport_category}
          title={event.title}
        />

        <div className="p-6 sm:p-10">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900">
              {event.sport_category}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                event.status === "approved"
                  ? "bg-[#0B1E3D] text-white"
                  : event.status === "completed"
                  ? "bg-slate-200 text-slate-800"
                  : event.status === "rejected"
                  ? "bg-rose-100 text-rose-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {event.status === "approved"
                ? "Upcoming / Approved"
                : event.status === "completed"
                ? "Completed (Past Event)"
                : event.status === "rejected"
                ? "Rejected"
                : "Pending Approval"}
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              {event.entry_type === "free"
                ? "Free Entry"
                : `Ticket: ${formatCurrency(event.ticket_price)}`}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#0B1E3D] sm:text-4xl">
            {event.title}
          </h1>

          {/* Key Metadata Grid */}
          <div className="mt-8 grid gap-4 rounded-2xl border border-blue-100 bg-[#F8FAFF] p-5 sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Date &amp; Time
              </p>
              <p className="mt-1 text-sm font-medium text-[#0B1E3D]">
                {formatEventDateRange(event.start_datetime, event.end_datetime)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Venue &amp; City
              </p>
              <p className="mt-1 text-sm font-medium text-[#0B1E3D]">
                {event.venue}
              </p>
              <p className="text-sm text-slate-600">{event.city}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Organizer
              </p>
              <p className="mt-1 text-sm font-medium text-[#0B1E3D]">
                {event.organizer_name || "Verified Organizer"}
              </p>
              {event.organizer_phone && (
                <p className="mt-0.5 text-xs text-slate-600">
                  {event.organizer_phone}
                </p>
              )}
              {event.map_link && (
                <a
                  href={event.map_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-xs font-semibold text-blue-700 hover:text-blue-900"
                >
                  View Venue on Map -&gt;
                </a>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="mt-8">
            <h2 className="text-lg font-semibold text-[#0B1E3D]">
              About This Exhibition
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-base">
              {event.description}
            </p>
          </div>

          {/* Stall Options & Organizer WhatsApp Inquiry */}
          {event.has_stalls && (
            <div className="mt-10 border-t border-blue-100 pt-8">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-semibold text-[#0B1E3D]">
                    Exhibitor Stall Options
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Booth configurations and pricing offered directly by{" "}
                    {event.organizer_name || "the organizer"}.
                  </p>
                </div>

                {event.status === "approved" && organizerGeneralStallUrl && (
                  <a
                    href={organizerGeneralStallUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:from-[#0F274F] hover:to-[#2563EB]"
                  >
                    <span>Inquire About Stalls</span>
                    <span aria-hidden="true">-&gt;</span>
                  </a>
                )}
              </div>

              {event.status === "approved" && !organizerGeneralStallUrl && (
                <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-950">
                  Organizer&apos;s WhatsApp number is not listed yet.
                  {event.organizer_email ? ` You can reach out via ${event.organizer_email}.` : ""}
                </div>
              )}

              {event.stalls && event.stalls.length > 0 ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {event.stalls.map((stall) => {
                    const stallWaUrl = buildOrganizerStallWhatsAppUrl({
                      organizerPhone: event.organizer_phone,
                      eventTitle: event.title,
                      city: event.city,
                      stallName: stall.name_or_size,
                      stallPrice: stall.price,
                    });

                    return (
                      <div
                        key={stall.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-blue-100 bg-[#F8FAFF] p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-[#0B1E3D]">
                              {stall.name_or_size}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {stall.available_qty} of {stall.total_qty} available
                            </p>
                          </div>
                          <p className="text-base font-bold text-blue-800">
                            {formatCurrency(stall.price)}
                          </p>
                        </div>

                        {event.status === "approved" && stallWaUrl && (
                          <div className="border-t border-blue-100/80 pt-2.5">
                            <a
                              href={stallWaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
                            >
                              <span>WhatsApp Organizer about this stall</span>
                              <span aria-hidden="true">-&gt;</span>
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-500">
                  Stall configurations will be shared by the organizer upon inquiry.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function EventDetailsPage(props: PageProps<"/events/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="h-96 animate-pulse rounded-2xl bg-blue-100/60" />
        </div>
      }
    >
      <EventDetailContent params={props.params} />
    </Suspense>
  );
}
