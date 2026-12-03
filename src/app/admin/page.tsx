import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listAdminDashboardData } from "@/lib/events";
import AdminDashboardClient from "@/components/AdminDashboardClient";

async function AdminContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/admin");
  }

  if (user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-2xl border border-rose-200 bg-white p-8 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-700">
            Access Denied
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">
            Admin privileges required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your account ({user.email}) does not have administrator access.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const data = await listAdminDashboardData();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">
          Administration
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          SportsExpo Control Panel
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review paid or WhatsApp-confirmed submissions, manage published
          events, archive completed expos, and inspect registered users.
        </p>
      </div>

      <AdminDashboardClient
        pendingReview={data.pendingReview}
        awaitingPayment={data.awaitingPayment}
        managedEvents={data.managedEvents}
        users={data.users}
        bookings={data.bookings}
      />
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
