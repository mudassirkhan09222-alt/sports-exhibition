"use client";

import { useState } from "react";

interface ShowcaseImageProps {
  src: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
}

export default function ShowcaseImage({
  src,
  fallbackSrc,
  alt,
  className = "h-full w-full object-cover",
}: ShowcaseImageProps) {
  const [currentSrc, setCurrentSrc] = useState(src);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={currentSrc}
      alt={alt}
      loading="eager"
      onError={() => {
        if (currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        }
      }}
      className={className}
    />
  );
}

