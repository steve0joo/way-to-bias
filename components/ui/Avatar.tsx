"use client";

import { useState } from "react";

export function Avatar({ src, name, className = "size-10" }: { src: string | null; name: string; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = src && src !== failedSrc;
  return (
    <span
      data-slot="avatar"
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary-container text-body-md font-semibold text-on-secondary-container ${className}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- X profile pictures come from pbs.twimg.com, which next/image isn't set up for
        <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</span>
      )}
    </span>
  );
}
