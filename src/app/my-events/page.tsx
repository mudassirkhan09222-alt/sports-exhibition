import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listUserEvents } from "@/lib/events";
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

  const resolvedParams = await searchParams;
  const events = await listUserEvents(user.id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
            Organizer Dashboard
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            My Submitted Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome back, {user.name}. Track approval status and listing fees here.
          </p>
        </div>

        <Link
          href="/events/create"
          className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:from-[#0F274F] hover:to-[#2563EB]"
        >
          + Create Event
        </Link>
      </div>

      <MyEventsClient
        events={events}
        justCreated={resolvedParams.created === "1"}
      />
    </div>
  );
}

export default function MyEventsPage(props: PageProps<"/my-events">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      }
    >
      <MyEventsContent searchParams={props.searchParams} />
    </Suspense>
  );
}
