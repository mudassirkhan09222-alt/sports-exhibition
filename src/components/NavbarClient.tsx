"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { SessionUser } from "@/lib/types";

interface NavbarClientProps {
  user: SessionUser | null;
}

export default function NavbarClient({ user }: NavbarClientProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setMenuOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/#about", label: "About" },
    { href: "/#events", label: "Events" },
    { href: "/#contact", label: "Contact" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-blue-100/90 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-[#0B1E3D]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#0B1E3D] to-[#1D4ED8] text-sm font-bold text-white shadow-xs">
            SE
          </span>
          <span className="text-base sm:text-lg">SportsExpo</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {navLinks.map((item) => {
            const isActive = item.href === "/" ? pathname === "/" : false;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition-colors ${
                  isActive
                    ? "text-blue-700"
                    : "text-slate-600 hover:text-[#0B1E3D]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link
                href="/my-events"
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  pathname === "/my-events"
                    ? "bg-blue-50 text-blue-900"
                    : "text-slate-600 hover:bg-blue-50/70 hover:text-[#0B1E3D]"
                }`}
              >
                My Events
              </Link>
              <Link
                href="/my-bookings"
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  pathname === "/my-bookings"
                    ? "bg-blue-50 text-blue-900"
                    : "text-slate-600 hover:bg-blue-50/70 hover:text-[#0B1E3D]"
                }`}
              >
                My Bookings
              </Link>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                    pathname === "/admin"
                      ? "border-amber-300 bg-amber-100 text-amber-950"
                      : "border-amber-200/80 bg-amber-50/80 text-amber-900 hover:bg-amber-100"
                  }`}
                >
                  Admin
                </Link>
              )}
              <Link
                href="/events/create"
                className="rounded-lg bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-all hover:from-[#0F274F] hover:to-[#2563EB]"
              >
                Create Event
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-lg border border-blue-200/80 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-blue-50/60 disabled:opacity-50"
              >
                {loggingOut ? "Signing out..." : "Logout"}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-blue-50/70 hover:text-[#0B1E3D]"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-4 py-2 text-sm font-medium text-white shadow-xs transition-all hover:from-[#0F274F] hover:to-[#2563EB]"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-blue-200/80 text-[#0B1E3D] hover:bg-blue-50/60 md:hidden"
        >
          {menuOpen ? (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div className="border-t border-blue-100 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50/60"
              >
                {item.label}
              </Link>
            ))}
            <div className="my-2 border-t border-blue-100" />
            {user ? (
              <>
                <div className="px-3 py-1 text-xs font-medium text-slate-500">
                  Signed in as {user.name}
                </div>
                <Link
                  href="/events/create"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-3 py-2.5 text-center text-sm font-medium text-white hover:from-[#0F274F] hover:to-[#2563EB]"
                >
                  Create Event
                </Link>
                <Link
                  href="/my-events"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50/60"
                >
                  My Events
                </Link>
                <Link
                  href="/my-bookings"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50/60"
                >
                  My Bookings
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100"
                  >
                    Admin Panel
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="mt-1 rounded-lg border border-blue-200 px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-blue-50/60"
                >
                  {loggingOut ? "Signing out..." : "Logout"}
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg border border-blue-200 px-3 py-2 text-center text-sm font-medium text-[#0B1E3D] hover:bg-blue-50/60"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-3 py-2 text-center text-sm font-medium text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
