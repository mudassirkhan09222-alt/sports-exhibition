import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { listPublicEvents } from "@/lib/events";
import { getCurrentUser } from "@/lib/auth";
import EventsShowcase from "@/components/EventsShowcase";
import ShowcaseImage from "@/components/ShowcaseImage";
import EventImage from "@/components/EventImage";

async function HeroActions() {
  const user = await getCurrentUser();

  return (
    <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
      <Link
        href="/#events"
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-[#0B1E3D] shadow-lg shadow-black/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-50 motion-reduce:hover:translate-y-0"
      >
        <span>Explore Events</span>
        <span aria-hidden="true">-&gt;</span>
      </Link>

      {user ? (
        <Link
          href="/events/create"
          className="inline-flex items-center justify-center rounded-xl border border-amber-200/60 bg-blue-700/80 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:bg-blue-600 motion-reduce:hover:translate-y-0"
        >
          Create Event
        </Link>
      ) : (
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="inline-flex flex-1 items-center justify-center rounded-xl border border-white/30 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white/55 hover:bg-white/20 motion-reduce:hover:translate-y-0 sm:flex-none"
          >
            Login
          </Link>
          <Link
            href="/register"
            className="inline-flex flex-1 items-center justify-center rounded-xl border border-amber-200/55 bg-blue-600/85 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:bg-blue-500 motion-reduce:hover:translate-y-0 sm:flex-none"
          >
            Register
          </Link>
        </div>
      )}
    </div>
  );
}

function HeroActionsFallback() {
  return (
    <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
      <Link
        href="/#events"
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-[#0B1E3D] shadow-lg shadow-black/25"
      >
        <span>Explore Events</span>
        <span aria-hidden="true">-&gt;</span>
      </Link>
      <div className="h-12 w-36 animate-pulse rounded-xl bg-white/15" />
    </div>
  );
}

async function EventsShowcaseLoader() {
  await connection();
  const { upcoming, past } = await listPublicEvents();
  return <EventsShowcase upcoming={upcoming} past={past} />;
}

function EventsShowcaseSkeleton() {
  return (
    <section id="events" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="h-8 w-64 animate-pulse rounded-lg bg-blue-100/60" />
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-80 animate-pulse rounded-2xl border border-blue-100 bg-white"
          />
        ))}
      </div>
    </section>
  );
}

const SHOWCASE_CARDS = [
  {
    num: "01",
    tag: "Verified Listings",
    title: "Curated Multi-Sport Directory",
    description:
      "Every public exhibition passes moderator verification so schedules, venues, and ticket tiers stay dependable.",
    image: "/covers/athletics.svg",
    sport: "Athletics",
    delay: "60ms",
  },
  {
    num: "02",
    tag: "Stall Ready",
    title: "Built-In Exhibitor Stalls",
    description:
      "Publish booth dimensions, stall pricing, and live availability directly inside your event showcase.",
    image: "/covers/cricket.svg",
    sport: "Cricket",
    delay: "140ms",
  },
  {
    num: "03",
    tag: "Organized History",
    title: "Clean Past-Event Archive",
    description:
      "Completed exhibitions transition cleanly into a dedicated Past Events archive without cluttering active listings.",
    image: "/covers/football.svg",
    sport: "Football",
    delay: "220ms",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* 1. High-Impact Luxury Sports Arena Hero */}
      <section className="relative overflow-hidden bg-[#071329] text-white">
        {/* Arena Photography Backdrop + Fallback */}
        <div aria-hidden="true" className="absolute inset-0">
          <ShowcaseImage
            src="/images/hero-expo.jpg"
            fallbackSrc="/images/hero-fallback.svg"
            alt=""
            className="h-full w-full object-cover object-center opacity-55"
          />
          {/* Royal Navy & Dark Sapphire Editorial Gradient Overlays */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#061124]/95 via-[#0B1E3D]/85 to-[#1E3A8A]/65" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071329] via-transparent to-[#061124]/50" />
          {/* Subtle Champagne Ambient Highlight */}
          <div className="pointer-events-none absolute -top-24 right-1/4 h-80 w-80 rounded-full bg-amber-200/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pb-24 sm:pt-24">
          <div className="max-w-3xl animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/35 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-widest text-blue-100 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              PREMIER SPORTS EXHIBITION PLATFORM
            </span>

            <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-6xl sm:leading-[1.06]">
              Where athletes, fans, and{" "}
              <span className="bg-gradient-to-r from-blue-200 via-white to-amber-200 bg-clip-text text-transparent">
                flagship sports brands
              </span>{" "}
              converge.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-blue-100/85 sm:text-lg">
              Experience curated athletic expos, arena showcases, and indoor
              tournaments—complete with venue maps, entry tiers, and exhibitor
              stall availability in one authoritative hub.
            </p>

            {/* Auth-Gated Action Buttons */}
            <Suspense fallback={<HeroActionsFallback />}>
              <HeroActions />
            </Suspense>
          </div>

          {/* Quick Location & Category Strip */}
          <div className="mt-12 grid gap-4 rounded-2xl border border-white/15 bg-white/8 p-4 backdrop-blur-md sm:grid-cols-3 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-200/30 bg-white/10 text-xs font-bold text-amber-200">
                01
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200/80">
                  Featured Cities
                </p>
                <p className="text-sm font-medium text-white">
                  Lahore · Karachi · Islamabad · Sialkot
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-200/30 bg-white/10 text-xs font-bold text-amber-200">
                02
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200/80">
                  Sport Tracks
                </p>
                <p className="text-sm font-medium text-white">
                  Athletics, Cricket, Football, Racket &amp; More
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-200/30 bg-white/10 text-xs font-bold text-amber-200">
                03
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200/80">
                  Exhibitor Access
                </p>
                <p className="text-sm font-medium text-white">
                  Live Stall Specs &amp; Verified Venues
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. High-Impact Numbered Showcase Cards (01 / 02 / 03) */}
      <section className="border-b border-blue-100/90 bg-gradient-to-b from-[#EEF4FF] via-[#F7FAFF] to-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="grid gap-6 md:grid-cols-3">
            {SHOWCASE_CARDS.map((card) => (
              <div
                key={card.num}
                style={{ animationDelay: card.delay }}
                className="animate-fade-up group relative flex flex-col overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-[0_12px_32px_-16px_rgba(11,30,61,0.14)] transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-300 hover:shadow-[0_24px_48px_-16px_rgba(29,78,216,0.2)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                {/* Atmospheric Visual Header */}
                <div className="relative h-36 w-full overflow-hidden bg-[#0B1E3D]">
                  <EventImage
                    src={card.image}
                    sportCategory={card.sport}
                    alt={card.title}
                    className="h-full w-full object-cover opacity-80 transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071329]/90 via-[#0B1E3D]/40 to-transparent" />
                  <div className="absolute inset-x-5 bottom-3.5 flex items-end justify-between">
                    <span className="font-mono text-2xl font-bold tracking-tight text-amber-200">
                      {card.num}
                    </span>
                    <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-white backdrop-blur-sm">
                      {card.tag}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="mb-3 h-0.5 w-10 rounded-full bg-gradient-to-r from-blue-700 to-amber-300 transition-all duration-300 group-hover:w-16" />
                  <h2 className="text-lg font-semibold tracking-tight text-[#0B1E3D] transition-colors group-hover:text-blue-800">
                    {card.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {card.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. About Section (with sleek sports exhibition image beneath left heading) */}
      <section
        id="about"
        className="relative overflow-hidden border-b border-blue-100/80 bg-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-blue-50 blur-3xl"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-blue-700">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                About SportsExpo
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0B1E3D] sm:text-3xl">
                Built for organizers, exhibitors, and everyday sports fans.
              </h2>

              <div className="group mt-6 overflow-hidden rounded-2xl border border-blue-100 bg-[#F8FAFF] p-1.5 shadow-[0_14px_34px_-16px_rgba(11,30,61,0.16)] transition-all duration-300 hover:border-blue-300 hover:shadow-[0_20px_42px_-16px_rgba(29,78,216,0.2)]">
                <div className="relative overflow-hidden rounded-xl">
                  <ShowcaseImage
                    src="/images/about-expo.jpg"
                    fallbackSrc="/images/about-fallback.svg"
                    alt="Athletes and exhibitors inside a modern royal-blue and white sports exhibition pavilion"
                    className="aspect-[3/2] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#071329]/45 to-transparent" />
                </div>
              </div>
            </div>

            <div className="space-y-5 text-sm leading-relaxed text-slate-600 sm:text-base lg:col-span-7 lg:pt-8">
              <p>
                SportsExpo streamlines how regional and national sports
                exhibitions are discovered and launched. Instead of scattered
                flyers and broken links, visitors get clear venue directions,
                schedule windows, entry details, and exhibitor stall specs in a
                single uncluttered view.
              </p>
              <p>
                Signed-in organizers can submit an exhibition in one clean form,
                settle or confirm their listing fee online or via WhatsApp, and
                track moderation status straight from their dashboard.
              </p>

              <div className="grid gap-4 pt-2 sm:grid-cols-2">
                <div className="rounded-2xl border border-blue-100/90 bg-[#F8FAFF] p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-white hover:shadow-md hover:shadow-blue-900/5">
                  <p className="text-sm font-semibold text-[#0B1E3D]">
                    For Spectators &amp; Athletes
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Filter upcoming expos by sport, entry type, or stall
                    availability and browse archived past showcases anytime.
                  </p>
                </div>
                <div className="rounded-2xl border border-blue-100/90 bg-[#F8FAFF] p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-white hover:shadow-md hover:shadow-blue-900/5">
                  <p className="text-sm font-semibold text-[#0B1E3D]">
                    For Organizers &amp; Brands
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Configure stall sizes, pricing, and venue map links with
                    transparent listing fee verification and admin review.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Events Showcase (Upcoming & Past Tabs) */}
      <Suspense fallback={<EventsShowcaseSkeleton />}>
        <EventsShowcaseLoader />
      </Suspense>
    </div>
  );
}
