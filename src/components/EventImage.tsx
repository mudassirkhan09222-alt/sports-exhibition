"use client";

import { useState } from "react";
import { getCoverImageUrl } from "@/lib/constants";

interface EventImageProps {
  src: string | null | undefined;
  sportCategory?: string;
  alt: string;
  className?: string;
}

export default function EventImage({
  src,
  sportCategory,
  alt,
  className = "h-full w-full object-cover",
}: EventImageProps) {
  const fallback = getCoverImageUrl(null, sportCategory);
  const initial = getCoverImageUrl(src, sportCategory);
  const [imgSrc, setImgSrc] = useState(initial);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imgSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (imgSrc !== fallback) {
          setImgSrc(fallback);
        } else if (imgSrc !== "/covers/default.svg") {
          setImgSrc("/covers/default.svg");
        }
      }}
      className={className}
    />
  );
}
