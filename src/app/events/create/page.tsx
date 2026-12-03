import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import CreateEventForm from "@/components/CreateEventForm";

async function CreateEventGate() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/events/create");
  }

  return (
    <div className="bg-gradient-to-b from-[#EDF3FE] via-[#F6F9FE] to-[#F6F9FE]">
      {/* Luxury Header Band */}
      <div className="border-b border-blue-100/90 bg-gradient-to-r from-[#071329] via-[#0B1E3D] to-[#1E3A8A] text-white">
        <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/35 bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-blue-100">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
            Organizer Submission Studio
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
            Create a Sports Exhibition
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-blue-100/85">
            Publish your exhibition schedule, venue map, multi-image gallery,
            and exhibitor stall options for verified approval.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { num: "01", label: "Event Overview" },
              { num: "02", label: "Photo Gallery" },
              { num: "03", label: "Entry & Stalls" },
              { num: "04", label: "Listing Review" },
            ].map((step) => (
              <div
                key={step.num}
                className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/8 px-3 py-2 backdrop-blur-sm"
              >
                <span className="font-mono text-xs font-bold text-amber-200">
                  {step.num}
                </span>
                <span className="text-xs font-medium text-white">
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <CreateEventForm />
      </div>
    </div>
  );
}

export default function CreateEventPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <div className="h-96 animate-pulse rounded-2xl bg-blue-100/60" />
        </div>
      }
    >
      <CreateEventGate />
    </Suspense>
  );
}
