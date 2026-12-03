"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }

      router.push("/my-events");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-14rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-blue-100 bg-white p-7 shadow-[0_16px_40px_-16px_rgba(11,30,61,0.12)] sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B1E3D]">
            Create an organizer account
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Submit sports exhibitions, configure stalls, and track approval.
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
              htmlFor="reg-name"
              className="block text-sm font-medium text-slate-700"
            >
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ayesha Khan"
              className="mt-1.5 w-full rounded-xl border border-blue-100 bg-[#F8FAFF] px-3.5 py-2.5 text-sm text-[#0B1E3D] focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-sm font-medium text-slate-700"
            >
              Email Address
            </label>
            <input
              id="reg-email"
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
              htmlFor="reg-phone"
              className="block text-sm font-medium text-slate-700"
            >
              Phone / WhatsApp{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+92 300 1234567"
              className="mt-1.5 w-full rounded-xl border border-blue-100 bg-[#F8FAFF] px-3.5 py-2.5 text-sm text-[#0B1E3D] focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="mt-1.5 w-full rounded-xl border border-blue-100 bg-[#F8FAFF] px-3.5 py-2.5 text-sm text-[#0B1E3D] focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-blue-700 hover:text-blue-900"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
