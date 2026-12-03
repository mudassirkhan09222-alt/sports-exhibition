"use client";

import { useState } from "react";
import EventImage from "./EventImage";

interface EventGalleryProps {
  images: string[];
  sportCategory: string;
  title: string;
}

export default function EventGallery({
  images,
  sportCategory,
  title,
}: EventGalleryProps) {
  const gallery = images.length > 0 ? images : [""];
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = activeIndex < gallery.length ? activeIndex : 0;

  return (
    <div className="bg-[#0B1E3D]">
      <div className="relative aspect-[16/9] max-h-[460px] w-full overflow-hidden bg-slate-100">
        <EventImage
          key={gallery[safeIndex] || "fallback"}
          src={gallery[safeIndex] || null}
          sportCategory={sportCategory}
          alt={`${title} — image ${safeIndex + 1}`}
          className="h-full w-full object-cover"
        />

        {gallery.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={() =>
                setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length)
              }
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-white/30 bg-[#071329]/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-[#071329]"
            >
              Prev
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={() => setActiveIndex((prev) => (prev + 1) % gallery.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-white/30 bg-[#071329]/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-[#071329]"
            >
              Next
            </button>
            <span className="absolute bottom-3 right-3 rounded-full border border-white/25 bg-[#071329]/80 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
              {safeIndex + 1} / {gallery.length}
            </span>
          </>
        )}
      </div>

      {gallery.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto border-t border-blue-100 bg-[#F8FAFF] p-3">
          {gallery.map((imgUrl, idx) => (
            <button
              key={`${imgUrl}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View gallery image ${idx + 1}`}
              className={`relative h-16 w-28 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                safeIndex === idx
                  ? "border-blue-700 ring-2 ring-blue-600/25"
                  : "border-transparent opacity-75 hover:opacity-100"
              }`}
            >
              <EventImage
                src={imgUrl}
                sportCategory={sportCategory}
                alt={`${title} thumbnail ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
