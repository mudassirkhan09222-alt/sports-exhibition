"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { EventRecord } from "@/lib/types";
import { formatCurrency, formatEventDateRange } from "@/lib/format";
import EventImage from "./EventImage";

interface EventsShowcaseProps {
  upcoming: EventRecord[];
  past: EventRecord[];
}

export default function EventsShowcase({ upcoming, past }: EventsShowcaseProps) {
  const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming");
  const [search, setSearch] = useState("");
  const [sportFilter, setSportFilter] = useState("all");
  const [entryFilter, setEntryFilter] = useState("all");
  const [stallsOnly, setStallsOnly] = useState(false);

  const sourceList = activeTab === "upcoming" ? upcoming : past;

  const availableSports = useMemo(() => {
    const set = new Set<string>();
    for (const ev of [...upcoming, ...past]) {
      set.add(ev.sport_category);
    }
    return Array.from(set).sort();
  }, [upcoming, past]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceList.filter((ev) => {
      if (sportFilter !== "all" && ev.sport_category !== sportFilter) return false;
      if (entryFilter !== "all" && ev.entry_type !== entryFilter) return false;
      if (stallsOnly && !ev.has_stalls) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.city.toLowerCase().includes(q) ||
        ev.venue.toLowerCase().includes(q) ||
        ev.sport_category.toLowerCase().includes(q)
      );
    });
  }, [sourceList, search, sportFilter, entryFilter, stallsOnly]);

  function resetFilters() {
    setSearch("");
    setSportFilter("all");
    setEntryFilter("all");
    setStallsOnly(false);
  }

  return (
    <section
      id="events"
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20"
    >
      {/* Header + Tabs */}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
            Exhibitions Directory
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0B1E3D] sm:text-3xl">
            Sports Exhibitions &amp; Showcases
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Event status filter"
          className="inline-flex rounded-xl border border-blue-200/80 bg-white p-1 shadow-2xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "upcoming"}
            onClick={() => setActiveTab("upcoming")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === "upcoming"
                ? "bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] text-white shadow-xs"
                : "text-slate-600 hover:text-[#0B1E3D]"
            }`}
          >
            Upcoming Events ({upcoming.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "past"}
            onClick={() => setActiveTab("past")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === "past"
                ? "bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] text-white shadow-xs"
                : "text-slate-600 hover:text-[#0B1E3D]"
            }`}
          >
            Past Events ({past.length})
          </button>
        </div>
      </div>

      {/* Search & Filters Bar */}
      <div className="mt-8 grid gap-3 rounded-2xl border border-blue-100/90 bg-white/95 p-4 shadow-[0_8px_24px_-16px_rgba(11,30,61,0.12)] sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <label htmlFor="event-search" className="sr-only">
            Search events
          </label>
          <input
            id="event-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, city, venue, or sport..."
            className="w-full rounded-xl border border-blue-100 bg-[#F8FAFF] px-3.5 py-2.5 text-sm text-[#0B1E3D] placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="sport-filter" className="sr-only">
            Filter by sport
          </label>
          <select
            id="sport-filter"
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            className="w-full rounded-xl border border-blue-100 bg-[#F8FAFF] px-3.5 py-2.5 text-sm text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Sports</option>
            {availableSports.map((sport) => (
              <option key={sport} value={sport}>
                {sport}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="entry-filter" className="sr-only">
            Filter by entry type
          </label>
          <select
            id="entry-filter"
            value={entryFilter}
            onChange={(e) => setEntryFilter(e.target.value)}
            className="w-full rounded-xl border border-blue-100 bg-[#F8FAFF] px-3.5 py-2.5 text-sm text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Entry</option>
            <option value="free">Free Entry</option>
            <option value="paid">Paid Ticket</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 lg:col-span-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 select-none">
            <input
              type="checkbox"
              checked={stallsOnly}
              onChange={(e) => setStallsOnly(e.target.checked)}
              className="h-4 w-4 rounded border-blue-200 text-blue-700 focus:ring-blue-600"
            />
            <span>Stalls only</span>
          </label>
        </div>
      </div>

      {/* Cards Grid */}
      {filteredEvents.length === 0 ? (
        <div
          key={`${activeTab}-empty`}
          className="animate-tab-in mt-10 rounded-2xl border border-dashed border-blue-200 bg-white px-6 py-14 text-center"
        >
          <p className="text-base font-semibold text-[#0B1E3D]">
            No {activeTab === "upcoming" ? "upcoming" : "past"} exhibitions match your filters.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search or switching tabs.
          </p>
          {(search || sportFilter !== "all" || entryFilter !== "all" || stallsOnly) && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-lg border border-blue-200 px-4 py-2 text-sm font-medium text-[#0B1E3D] transition-colors hover:bg-blue-50"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div
          key={activeTab}
          className="animate-tab-in mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filteredEvents.map((event, index) => (
            <article
              key={event.id}
              style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
              className="animate-fade-up group relative flex flex-col overflow-hidden rounded-2xl border border-blue-100/90 bg-white shadow-[0_12px_32px_-16px_rgba(11,30,61,0.14)] transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-400/80 hover:shadow-[0_24px_50px_-16px_rgba(11,30,61,0.22)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0B1E3D]">
                <EventImage
                  src={event.cover_image}
                  sportCategory={event.sport_category}
                  alt={event.title}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071329]/80 via-[#0B1E3D]/15 to-transparent" />
                <div className="absolute left-3 right-3 top-3 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="rounded-full border border-white/40 bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#0B1E3D] shadow-xs transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:group-hover:scale-100">
                    {event.sport_category}
                  </span>
                  {activeTab === "past" && (
                    <span className="rounded-full border border-amber-200/40 bg-[#071329]/90 px-2.5 py-1 text-xs font-medium text-amber-100">
                      Completed
                    </span>
                  )}
                </div>
                <p className="absolute bottom-3 left-3.5 right-3.5 text-xs font-semibold tracking-wide text-amber-200 drop-shadow-xs">
                  {formatEventDateRange(event.start_datetime, event.end_datetime)}
                </p>
              </div>

              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-[#0B1E3D] transition-colors duration-200 group-hover:text-blue-800">
                  {event.title}
                </h3>

                <p className="mt-1.5 text-sm text-slate-600">
                  {event.city} · {event.venue}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span
                    className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-200 ${
                      event.entry_type === "free"
                        ? "border border-blue-200/80 bg-blue-50 text-blue-900 group-hover:bg-blue-100/80"
                        : "border border-amber-200/70 bg-amber-50/70 text-[#0B1E3D] group-hover:bg-amber-100/60"
                    }`}
                  >
                    {event.entry_type === "free"
                      ? "Free Entry"
                      : `Entry ${formatCurrency(event.ticket_price)}`}
                  </span>

                  {event.has_stalls && (
                    <span className="inline-flex items-center rounded-md border border-sky-200/80 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-900 transition-colors duration-200 group-hover:bg-sky-100/80">
                      Stalls Available
                    </span>
                  )}
                </div>

                <div className="mt-auto pt-5">
                  <Link
                    href={`/events/${event.id}`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-blue-200/90 bg-[#F8FAFF] px-4 py-2.5 text-sm font-semibold text-[#0B1E3D] transition-all duration-200 group-hover:border-blue-700 hover:bg-gradient-to-r hover:from-[#0B1E3D] hover:to-[#1D4ED8] hover:text-white"
                  >
                    <span>View Details</span>
                    <span
                      aria-hidden="true"
                      className="transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
                    >
                      -&gt;
                    </span>
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
