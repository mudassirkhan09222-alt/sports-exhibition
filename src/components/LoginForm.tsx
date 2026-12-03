"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }

      const target =
        nextPath && nextPath.startsWith("/")
          ? nextPath
          : data.user?.role === "admin"
          ? "/admin"
          : "/my-events";

      router.push(target);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-blue-100 bg-white p-7 shadow-[0_16px_40px_-16px_rgba(11,30,61,0.12)] sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0B1E3D]">
          Sign in to SportsExpo
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Manage your event submissions, stalls, and approvals.
        </p>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-medium text-slate-700"
          >
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-xl border border-blue-100 bg-[#F8FAFF] px-3.5 py-2.5 text-sm text-[#0B1E3D] focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-slate-700"
          >
            Password
          </label>
          <input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="mt-1.5 w-full rounded-xl border border-blue-100 bg-[#F8FAFF] px-3.5 py-2.5 text-sm text-[#0B1E3D] focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 w-full rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        New organizer?{" "}
        <Link
          href="/register"
          className="font-semibold text-blue-700 hover:text-blue-900"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
