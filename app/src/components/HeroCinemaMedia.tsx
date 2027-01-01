"use client";

import { useEffect, useState } from "react";

interface HeroCinemaMediaProps {
  variant?: "framed" | "overlay";
}

/**
 * HeroCinemaMedia — Respects prefers-reduced-motion AND Navigator Save-Data.
 * On SSR, Save-Data, or reduced-motion, mounts ONLY the lightweight WebP poster
 * so zero MP4 bytes are downloaded unnecessarily (Muse Round 13 & Round 27).
 */
export default function HeroCinemaMedia({ variant = "framed" }: HeroCinemaMediaProps) {
  const [allowVideo, setAllowVideo] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    const saveData = Boolean(nav.connection?.saveData);

    if (!reducedMotion && !saveData) {
      setAllowVideo(true);
    }
  }, []);

  if (variant === "overlay") {
    return (
      <div className="absolute inset-0 h-full w-full overflow-hidden">
        {allowVideo ? (
          <video
            className="h-full w-full object-cover object-center"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            poster="/media/hero-study.webp"
            aria-label="نمای متحرک محیط آرام دفتر مطالعه"
          >
            <source src="/media/hero-motion.mp4" type="video/mp4" />
            <img
              src="/media/hero-study.webp"
              alt="محیط آرام دفتر مطالعه"
              className="h-full w-full object-cover object-center"
            />
          </video>
        ) : (
          <img
            src="/media/hero-study.webp"
            alt="محیط آرام دفتر مطالعه"
            width={1440}
            height={810}
            className="h-full w-full object-cover object-center"
          />
        )}
      </div>
    );
  }

  return (
    <div className="luxury-frame overflow-hidden rounded-[2rem] bg-surface p-2">
      <div className="overflow-hidden rounded-[1.5rem] bg-paper">
        {allowVideo ? (
          <video
            className="aspect-video w-full object-cover"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            poster="/media/hero-study.webp"
            aria-label="نمای متحرک محیط آرام دفتر مطالعه"
          >
            <source src="/media/hero-motion.mp4" type="video/mp4" />
            <img
              src="/media/hero-study.webp"
              alt="محیط آرام دفتر مطالعه"
              className="aspect-video w-full object-cover"
            />
          </video>
        ) : (
          <img
            src="/media/hero-study.webp"
            alt="محیط آرام دفتر مطالعه"
            width={1440}
            height={810}
            className="aspect-video w-full object-cover"
          />
        )}
      </div>
    </div>
  );
}
