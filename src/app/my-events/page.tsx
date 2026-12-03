import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listUserEvents } from "@/lib/events";
import { listOrganizerBookings } from "@/lib/bookings";
import MyEventsClient from "@/components/MyEventsClient";

async function MyEventsContent({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/my-events");
  }

  const [resolvedParams, events, organizerBookings] = await Promise.all([
    searchParams,
    listUserEvents(user.id),
    listOrganizerBookings(user.id),
  ]);

  const pendingBookings = organizerBookings.filter(
    (b) => b.payment_status === "whatsapp_pending"
  ).length;

  return (
    <div className="bg-gradient-to-b from-[#EDF3FE] via-[#F6F9FE] to-[#F6F9FE]">
      {/* Luxury Header Banner */}
      <div className="border-b border-blue-100/90 bg-gradient-to-r from-[#071329] via-[#0B1E3D] to-[#1E3A8A] text-white">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/35 bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-blue-100">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                Organizer Studio
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
                My Events &amp; Booth Assignments
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-blue-100/85">
                Welcome back, {user.name}. Track exhibition approvals, confirm
                WhatsApp stall payments, and assign exhibitor booth codes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-sm">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                  Pending Booths
                </span>
                <span className="text-lg font-bold text-amber-200">
                  {pendingBookings}
                </span>
              </div>
              <Link
                href="/events/create"
                className="inline-flex items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#0B1E3D] shadow-sm transition-all hover:-translate-y-0.5 hover:bg-blue-50 motion-reduce:hover:translate-y-0"
              >
                + Create Event
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
        <MyEventsClient
          events={events}
          organizerBookings={organizerBookings}
          justCreated={resolvedParams.created === "1"}
        />
      </div>
    </div>
  );
}

export default function MyEventsPage(props: PageProps<"/my-events">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="h-80 animate-pulse rounded-2xl bg-blue-100/60" />
        </div>
      }
    >
      <MyEventsContent searchParams={props.searchParams} />
    </Suspense>
  );
}
