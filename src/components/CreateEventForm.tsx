"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  SPORT_CATEGORIES,
  buildWhatsAppListingUrl,
  calculateListingFee,
} from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import EventImage from "./EventImage";

interface StallDraft {
  name_or_size: string;
  price: string;
  total_qty: string;
}

const PRESET_COVERS = [
  { label: "Athletics", url: "/covers/athletics.svg" },
  { label: "Cricket", url: "/covers/cricket.svg" },
  { label: "Badminton", url: "/covers/badminton.svg" },
  { label: "Football", url: "/covers/football.svg" },
  { label: "General", url: "/covers/default.svg" },
];

const inputClass =
  "mt-1.5 w-full rounded-xl border border-blue-100 bg-[#F8FAFF] px-3.5 py-2.5 text-sm text-[#0B1E3D] placeholder:text-slate-400 transition-all focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-600/10";

export default function CreateEventForm() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [sportCategory, setSportCategory] = useState<string>("Athletics");
  const [startDatetime, setStartDatetime] = useState("");
  const [endDatetime, setEndDatetime] = useState("");
  const [city, setCity] = useState("");
  const [venue, setVenue] = useState("");
  const [mapLink, setMapLink] = useState("");
  const [description, setDescription] = useState("");

  const [images, setImages] = useState<string[]>(["/covers/athletics.svg"]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploadingImages, setUploadingImages] = useState(false);

  const [entryType, setEntryType] = useState<"free" | "paid">("free");
  const [ticketPrice, setTicketPrice] = useState("15");
  const [ticketCapacity, setTicketCapacity] = useState("");

  const [hasStalls, setHasStalls] = useState(false);
  const [stalls, setStalls] = useState<StallDraft[]>([
    { name_or_size: "Standard Booth (3m x 3m)", price: "150", total_qty: "10" },
  ]);

  const [feeAction, setFeeAction] = useState<"paid" | "whatsapp_pending" | "unpaid">("paid");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const listingFee = calculateListingFee(hasStalls);

  function addImages(urlsToAdd: string[]) {
    setImages((prev) => {
      const merged = [...prev];
      for (const raw of urlsToAdd) {
        const clean = raw.trim();
        if (clean && !merged.includes(clean)) {
          merged.push(clean);
        }
      }
      return merged.slice(0, 12);
    });
  }

  function handleAddImageUrl() {
    if (!newImageUrl.trim()) return;
    addImages([newImageUrl]);
    setNewImageUrl("");
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  function setPrimaryImage(index: number) {
    setImages((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const target = prev[index];
      return [target, ...prev.filter((_, i) => i !== index)];
    });
  }

  function addStallRow() {
    setStalls((prev) => [
      ...prev,
      { name_or_size: "", price: "100", total_qty: "5" },
    ]);
  }

  function removeStallRow(index: number) {
    setStalls((prev) => prev.filter((_, i) => i !== index));
  }

  function updateStallRow(index: number, field: keyof StallDraft, value: string) {
    setStalls((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError("");
    setUploadingImages(true);
    try {
      const formData = new FormData();
      for (const file of Array.from(files)) {
        formData.append("files", file);
      }
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Image upload failed.");
        return;
      }
      const uploadedUrls: string[] = Array.isArray(data.urls)
        ? data.urls
        : data.url
        ? [data.url]
        : [];
      if (uploadedUrls.length > 0) {
        // Replace untouched default SVG placeholder if user uploads their first real photo
        setImages((prev) => {
          const isOnlyDefaultPreset =
            prev.length === 1 && prev[0].startsWith("/covers/");
          const base = isOnlyDefaultPreset ? [] : prev;
          return Array.from(new Set([...base, ...uploadedUrls])).slice(0, 12);
        });
      }
    } catch {
      setError("Failed to upload image(s).");
    } finally {
      setUploadingImages(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const finalImages =
        images.length > 0 ? images : ["/covers/default.svg"];

      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          sport_category: sportCategory,
          start_datetime: startDatetime,
          end_datetime: endDatetime,
          city,
          venue,
          map_link: mapLink,
          description,
          cover_image: finalImages[0],
          images: finalImages,
          entry_type: entryType,
          ticket_price: entryType === "paid" ? Number(ticketPrice) : 0,
          ticket_capacity:
            entryType === "paid" && ticketCapacity.trim() !== ""
              ? Number(ticketCapacity)
              : null,
          has_stalls: hasStalls,
          stalls: hasStalls
            ? stalls.map((s) => ({
                name_or_size: s.name_or_size,
                price: Number(s.price),
                total_qty: Number(s.total_qty),
              }))
            : [],
          listing_fee_action: feeAction,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit event.");
        return;
      }

      if (feeAction === "whatsapp_pending" && data.eventId) {
        const waUrl = buildWhatsAppListingUrl(data.eventId, title, listingFee);
        window.open(waUrl, "_blank", "noopener,noreferrer");
      }

      router.push("/my-events?created=1");
      router.refresh();
    } catch {
      setError("Network error while creating event.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm font-medium text-rose-800 shadow-xs">
          {error}
        </div>
      )}

      {/* Section 01: Basic Details */}
      <section className="relative overflow-hidden rounded-3xl border border-blue-100/90 bg-white p-6 shadow-[0_14px_38px_-18px_rgba(11,30,61,0.14)] sm:p-8">
        <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#0B1E3D] via-blue-600 to-amber-300" />
        <div className="flex items-start gap-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B1E3D] to-[#1D4ED8] font-mono text-xs font-bold text-white shadow-xs">
            01
          </span>
          <div>
            <h2 className="text-lg font-semibold text-[#0B1E3D]">
              Event Overview &amp; Venue
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Provide the headline, sport discipline, schedule window, and location.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="ev-title" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Event Title
            </label>
            <input
              id="ev-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Regional Badminton & Sports Gear Expo 2027"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="ev-sport" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Sport Category
            </label>
            <select
              id="ev-sport"
              value={sportCategory}
              onChange={(e) => setSportCategory(e.target.value)}
              className={inputClass}
            >
              {SPORT_CATEGORIES.map((sport) => (
                <option key={sport} value={sport}>
                  {sport}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ev-city" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              City
            </label>
            <input
              id="ev-city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Lahore"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="ev-start" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Start Date &amp; Time
            </label>
            <input
              id="ev-start"
              type="datetime-local"
              required
              value={startDatetime}
              onChange={(e) => setStartDatetime(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="ev-end" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              End Date &amp; Time
            </label>
            <input
              id="ev-end"
              type="datetime-local"
              required
              value={endDatetime}
              onChange={(e) => setEndDatetime(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="ev-venue" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Venue Name / Hall
            </label>
            <input
              id="ev-venue"
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Expo Centre Hall 2, Johar Town"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="ev-map" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Google Maps Link{" "}
              <span className="font-normal normal-case text-slate-400">(optional)</span>
            </label>
            <input
              id="ev-map"
              type="url"
              value={mapLink}
              onChange={(e) => setMapLink(e.target.value)}
              placeholder="https://maps.google.com/?q=..."
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="ev-desc" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Exhibition Description
            </label>
            <textarea
              id="ev-desc"
              rows={4}
              required
              minLength={15}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Highlight participating brands, tournament schedule, guest athletes, and visitor details..."
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Section 02: Multi-Image Gallery */}
      <section className="relative overflow-hidden rounded-3xl border border-blue-100/90 bg-white p-6 shadow-[0_14px_38px_-18px_rgba(11,30,61,0.14)] sm:p-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B1E3D] to-[#1D4ED8] font-mono text-xs font-bold text-white shadow-xs">
              02
            </span>
            <div>
              <h2 className="text-lg font-semibold text-[#0B1E3D]">
                Event Gallery &amp; Cover Photos
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Upload multiple photos or add image URLs. The first image becomes your primary cover card.
              </p>
            </div>
          </div>
          <span className="self-start rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800 sm:self-auto">
            {images.length} / 12 images
          </span>
        </div>

        {/* Upload & URL Controls */}
        <div className="mt-6 grid gap-4 rounded-2xl border border-blue-100/80 bg-[#F8FAFF] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:from-[#0F274F] hover:to-[#2563EB]">
              <span>
                {uploadingImages ? "Uploading..." : "+ Upload Photos (Multiple)"}
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                onChange={handleFileUpload}
                disabled={uploadingImages}
                className="hidden"
              />
            </label>
            <span className="text-xs text-slate-500">
              JPG, PNG, WebP, SVG · up to 4 MB each · saved locally
            </span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddImageUrl();
                }
              }}
              placeholder="Or paste an image URL (https://...) and click Add"
              className="flex-1 rounded-xl border border-blue-100 bg-white px-3.5 py-2 text-sm text-[#0B1E3D] placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-[#0B1E3D] transition hover:border-blue-400 hover:bg-blue-50"
            >
              Add URL
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quick Banners:
            </span>
            {PRESET_COVERS.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => addImages([preset.url])}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  images.includes(preset.url)
                    ? "border-blue-600 bg-blue-50 text-blue-900"
                    : "border-blue-100 bg-white text-slate-600 hover:border-blue-300"
                }`}
              >
                + {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Multi-Image Preview Grid */}
        {images.length > 0 && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((imgUrl, idx) => (
              <div
                key={`${imgUrl}-${idx}`}
                className={`group overflow-hidden rounded-2xl border bg-[#F8FAFF] transition-all ${
                  idx === 0
                    ? "border-blue-500 ring-2 ring-blue-600/15"
                    : "border-blue-100"
                }`}
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0B1E3D]">
                  <EventImage
                    src={imgUrl}
                    sportCategory={sportCategory}
                    alt={`Event preview ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                      Primary Cover
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                  {idx > 0 ? (
                    <button
                      type="button"
                      onClick={() => setPrimaryImage(idx)}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-900"
                    >
                      Make Primary
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-slate-500">
                      Image #{idx + 1}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-800"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 03: Entry & Stalls */}
      <section className="relative overflow-hidden rounded-3xl border border-blue-100/90 bg-white p-6 shadow-[0_14px_38px_-18px_rgba(11,30,61,0.14)] sm:p-8">
        <div className="flex items-start gap-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B1E3D] to-[#1D4ED8] font-mono text-xs font-bold text-white shadow-xs">
            03
          </span>
          <div>
            <h2 className="text-lg font-semibold text-[#0B1E3D]">
              Visitor Entry &amp; Exhibitor Stalls
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Configure spectator admission and optional exhibitor booth tiers.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Visitor Entry Type
            </span>
            <div className="mt-2 flex gap-3">
              <button
                type="button"
                onClick={() => setEntryType("free")}
                className={`flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                  entryType === "free"
                    ? "border-blue-600 bg-blue-50 text-blue-900 shadow-2xs"
                    : "border-blue-100 bg-[#F8FAFF] text-slate-700 hover:bg-white"
                }`}
              >
                Free Entry
              </button>
              <button
                type="button"
                onClick={() => setEntryType("paid")}
                className={`flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                  entryType === "paid"
                    ? "border-blue-600 bg-blue-50 text-blue-900 shadow-2xs"
                    : "border-blue-100 bg-[#F8FAFF] text-slate-700 hover:bg-white"
                }`}
              >
                Paid Ticket
              </button>
            </div>
          </div>

          {entryType === "paid" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ev-ticket-price" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Ticket Price (USD)
                </label>
                <input
                  id="ev-ticket-price"
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={ticketPrice}
                  onChange={(e) => setTicketPrice(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ev-ticket-capacity" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Ticket Capacity{" "}
                  <span className="font-normal normal-case text-slate-400">
                    (optional)
                  </span>
                </label>
                <input
                  id="ev-ticket-capacity"
                  type="number"
                  min="1"
                  value={ticketCapacity}
                  onChange={(e) => setTicketCapacity(e.target.value)}
                  placeholder="Unlimited if blank"
                  className={inputClass}
                />
              </div>
            </div>
          )}
        </div>

        {/* Stalls Toggle */}
        <div className="mt-7 border-t border-blue-100/80 pt-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-[#0B1E3D]">
                Offer Exhibitor Stalls at this Event?
              </p>
              <p className="text-xs text-slate-500">
                Publish stall dimensions, pricing, and total quantities for brands &amp; vendors.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setHasStalls(false)}
                className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-all ${
                  !hasStalls
                    ? "border-[#0B1E3D] bg-[#0B1E3D] text-white"
                    : "border-blue-100 bg-[#F8FAFF] text-slate-700"
                }`}
              >
                No Stalls
              </button>
              <button
                type="button"
                onClick={() => setHasStalls(true)}
                className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-all ${
                  hasStalls
                    ? "border-blue-700 bg-blue-700 text-white"
                    : "border-blue-100 bg-[#F8FAFF] text-slate-700"
                }`}
              >
                Yes, Add Stalls
              </button>
            </div>
          </div>

          {hasStalls && (
            <div className="mt-5 space-y-3">
              {stalls.map((stall, idx) => (
                <div
                  key={idx}
                  className="grid gap-3 rounded-2xl border border-blue-100 bg-[#F8FAFF] p-4 sm:grid-cols-12"
                >
                  <div className="sm:col-span-6">
                    <label className="block text-xs font-semibold text-slate-600">
                      Stall Name or Size
                    </label>
                    <input
                      type="text"
                      required
                      value={stall.name_or_size}
                      onChange={(e) =>
                        updateStallRow(idx, "name_or_size", e.target.value)
                      }
                      placeholder="e.g. Standard Booth (3m x 3m)"
                      className="mt-1 w-full rounded-xl border border-blue-100 bg-white px-3 py-2 text-sm text-[#0B1E3D] focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-slate-600">
                      Price (USD)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={stall.price}
                      onChange={(e) => updateStallRow(idx, "price", e.target.value)}
                      className="mt-1 w-full rounded-xl border border-blue-100 bg-white px-3 py-2 text-sm text-[#0B1E3D] focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={stall.total_qty}
                      onChange={(e) => updateStallRow(idx, "total_qty", e.target.value)}
                      className="mt-1 w-full rounded-xl border border-blue-100 bg-white px-3 py-2 text-sm text-[#0B1E3D] focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-end sm:col-span-1">
                    {stalls.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeStallRow(idx)}
                        className="w-full rounded-xl border border-rose-200 bg-white px-2.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        Del
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addStallRow}
                className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2 text-xs font-semibold text-blue-900 transition hover:bg-blue-100/80"
              >
                + Add Another Stall Option
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Section 04: Listing Fee & Submission */}
      <section className="relative overflow-hidden rounded-3xl border border-blue-200 bg-white p-6 shadow-[0_16px_42px_-18px_rgba(29,78,216,0.18)] sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B1E3D] to-[#1D4ED8] font-mono text-xs font-bold text-white shadow-xs">
              04
            </span>
            <div>
              <h2 className="text-lg font-semibold text-[#0B1E3D]">
                Listing Fee &amp; Admin Moderation
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Submissions remain <span className="font-semibold text-[#0B1E3D]">Pending</span>{" "}
                and enter active admin review once the listing fee is paid or confirmed via WhatsApp.
              </p>
            </div>
          </div>

          <div className="shrink-0 rounded-2xl border border-blue-200/80 bg-gradient-to-br from-[#0B1E3D] to-[#1E40AF] px-5 py-3 text-right text-white shadow-sm">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-blue-200">
              Listing Fee
            </span>
            <span className="text-2xl font-bold">
              {formatCurrency(listingFee)}
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-3.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setFeeAction("paid")}
            className={`rounded-2xl border p-4 text-left transition-all ${
              feeAction === "paid"
                ? "border-blue-600 bg-blue-50/80 ring-2 ring-blue-600/15"
                : "border-blue-100 bg-[#F8FAFF] hover:bg-white"
            }`}
          >
            <p className="text-sm font-semibold text-[#0B1E3D]">
              Pay Listing Fee Now
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Instant confirmation. Enters active admin review immediately.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setFeeAction("whatsapp_pending")}
            className={`rounded-2xl border p-4 text-left transition-all ${
              feeAction === "whatsapp_pending"
                ? "border-blue-600 bg-blue-50/80 ring-2 ring-blue-600/15"
                : "border-blue-100 bg-[#F8FAFF] hover:bg-white"
            }`}
          >
            <p className="text-sm font-semibold text-[#0B1E3D]">
              Confirm via WhatsApp
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Opens WhatsApp with your event reference and queues for admin review.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setFeeAction("unpaid")}
            className={`rounded-2xl border p-4 text-left transition-all ${
              feeAction === "unpaid"
                ? "border-[#0B1E3D] bg-slate-50 ring-2 ring-[#0B1E3D]/15"
                : "border-blue-100 bg-[#F8FAFF] hover:bg-white"
            }`}
          >
            <p className="text-sm font-semibold text-[#0B1E3D]">
              Submit &amp; Pay Later
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Saves under My Events as unpaid until you settle the listing fee.
            </p>
          </button>
        </div>

        <div className="mt-7 flex justify-end border-t border-blue-100/80 pt-5">
          <button
            type="submit"
            disabled={submitting || uploadingImages}
            className="w-full rounded-xl bg-gradient-to-r from-[#0B1E3D] to-[#1D4ED8] px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-900/15 transition-all hover:-translate-y-0.5 hover:from-[#0F274F] hover:to-[#2563EB] disabled:opacity-50 sm:w-auto"
          >
            {submitting ? "Submitting Exhibition..." : "Submit Sports Exhibition"}
          </button>
        </div>
      </section>
    </form>
  );
}
