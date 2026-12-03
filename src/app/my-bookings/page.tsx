import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { findBookingByReference, listUserBookings } from "@/lib/bookings";
import MyBookingsClient from "@/components/MyBookingsClient";

async function MyBookingsContent({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const [user, resolvedParams] = await Promise.all([
    getCurrentUser(),
    searchParams,
  ]);

  const refQuery = String(resolvedParams.ref ?? "").trim().toUpperCase();
  const [userBookings, lookupBooking] = await Promise.all([
    user ? listUserBookings(user.id) : Promise.resolve([]),
    refQuery ? findBookingByReference(refQuery) : Promise.resolve(null),
  ]);

  const confirmedCount = userBookings.filter(
    (b) => b.payment_status === "paid"
  ).length;
  const pendingCount = userBookings.filter(
    (b) => b.payment_status === "whatsapp_pending"
  ).length;

  return (
    <div className="bg-gradient-to-b from-[#EDF3FE] via-[#F6F9FE] to-[#F6F9FE]">
      {/* Luxury Header Banner */}
      <div className="border-b border-blue-100/90 bg-gradient-to-r from-[#071329] via-[#0B1E3D] to-[#1E3A8A] text-white">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/35 bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-blue-100">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                Tickets &amp; Booth Reservations
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
                My Bookings
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-blue-100/85">
                Track WhatsApp payment confirmation for your event tickets and
                exhibitor stalls, or look up any booking by reference code.
              </p>
            </div>

            {user && (
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                    Total
                  </span>
                  <span className="mt-0.5 block text-xl font-bold text-white">
                    {userBookings.length}
                  </span>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                    Confirmed
                  </span>
                  <span className="mt-0.5 block text-xl font-bold text-amber-200">
                    {confirmedCount}
                  </span>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                    Pending
                  </span>
                  <span className="mt-0.5 block text-xl font-bold text-white">
                    {pendingCount}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
        <MyBookingsClient
          initialBookings={userBookings}
          initialLookupBooking={lookupBooking}
          initialRefQuery={refQuery}
          isLoggedIn={Boolean(user)}
        />
      </div>
    </div>
  );
}

export default function MyBookingsPage(props: PageProps<"/my-bookings">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="h-80 animate-pulse rounded-2xl bg-blue-100/60" />
        </div>
      }
    >
      <MyBookingsContent searchParams={props.searchParams} />
    </Suspense>
  );
}
