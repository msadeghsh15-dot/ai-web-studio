"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "@/components/AppIcon";

interface HeroCinemaMediaProps {
  variant?: "framed" | "overlay";
}

/**
 * HeroCinemaMedia — Respects prefers-reduced-motion (including live OS change listener),
 * Navigator Save-Data, and provides an accessible 44x44px Pause/Play toggle (Muse R31 & R33).
 */
export default function HeroCinemaMedia({ variant = "framed" }: HeroCinemaMediaProps) {
  const [allowVideo, setAllowVideo] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };

    function evaluate() {
      const reducedMotion = mq?.matches ?? false;
      const saveData = Boolean(nav.connection?.saveData);
      setAllowVideo(!reducedMotion && !saveData);
    }

    evaluate();
    mq?.addEventListener?.("change", evaluate);
    return () => {
      mq?.removeEventListener?.("change", evaluate);
    };
  }, []);

  function togglePlayback() {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play();
      setUserPaused(false);
    } else {
      vid.pause();
      setUserPaused(true);
    }
  }

  if (variant === "overlay") {
    return (
      <div className="absolute inset-0 h-full w-full overflow-hidden">
        {allowVideo ? (
          <>
            <video
              ref={videoRef}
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
            <button
              type="button"
              onClick={togglePlayback}
              aria-label={userPaused ? "پخش ویدیوی پس‌زمینه" : "توقف ویدیوی پس‌زمینه"}
              aria-pressed={userPaused}
              className="absolute left-4 top-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#FFFDF7]/30 bg-[#0C120F]/65 text-[#FFFDF7] backdrop-blur-sm transition-colors hover:border-[#D9B36A]"
            >
              {userPaused ? (
                <Play className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </>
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
      <div className="relative overflow-hidden rounded-[1.5rem] bg-paper">
        {allowVideo ? (
          <video
            ref={videoRef}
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
