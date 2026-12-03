import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getEventById } from "@/lib/events";
import { getCurrentUser } from "@/lib/auth";
import { formatCurrency, formatEventDateRange } from "@/lib/format";
import EventGallery from "@/components/EventGallery";
import StallBookingPanel from "@/components/StallBookingPanel";
import TicketBookingPanel from "@/components/TicketBookingPanel";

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

  const [event, currentUser] = await Promise.all([
    getEventById(eventId),
    getCurrentUser(),
  ]);

  if (!event) {
    notFound();
  }

  const isPublic = event.status === "approved" || event.status === "completed";
  if (!isPublic) {
    if (
      !currentUser ||
      (currentUser.role !== "admin" && currentUser.id !== event.organizer_id)
    ) {
      notFound();
    }
  }

  const galleryUrls =
    event.images && event.images.length > 0
      ? event.images.map((img) => img.image_url)
      : event.cover_image
      ? [event.cover_image]
      : [];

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

          {/* Paid Event Ticket Booking */}
          {event.entry_type === "paid" && (
            <TicketBookingPanel
              eventId={event.id}
              eventTitle={event.title}
              eventStatus={event.status}
              ticketPrice={event.ticket_price}
              ticketCapacity={event.ticket_capacity}
              ticketsAvailable={event.tickets_available}
              organizerName={event.organizer_name}
              currentUser={currentUser}
            />
          )}

          {/* Stall Options & WhatsApp Stall Booking */}
          {event.has_stalls && (
            <StallBookingPanel
              eventId={event.id}
              eventTitle={event.title}
              eventCity={event.city}
              eventStatus={event.status}
              organizerName={event.organizer_name}
              organizerEmail={event.organizer_email}
              organizerPhone={event.organizer_phone}
              stalls={event.stalls ?? []}
              currentUser={currentUser}
            />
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
