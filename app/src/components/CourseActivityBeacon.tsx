"use client";

import { useEffect } from "react";

/**
 * Lightweight study duration beacon.
 * Logs 60 seconds of active study time every minute while the tab is visible.
 */
export default function CourseActivityBeacon({ courseId }: { courseId: string }) {
  useEffect(() => {
    let active = true;

    async function sendPing(seconds: number) {
      if (!active || document.visibilityState !== "visible") return;
      try {
        await fetch("/api/student/activity", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ courseId, seconds }),
        });
      } catch {
        // Ignore transient network drops
      }
    }

    // Initial visit ping after 15 seconds on course page
    const initTimer = window.setTimeout(() => {
      void sendPing(15);
    }, 15_000);

    // Subsequent 60-second active-tab pings
    const interval = window.setInterval(() => {
      void sendPing(60);
    }, 60_000);

    return () => {
      active = false;
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [courseId]);

  return null;
}
