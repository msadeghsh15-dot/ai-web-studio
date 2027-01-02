"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "@/components/AppIcon";
import { useTheme } from "next-themes";

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "تغییر به تم روشن" : "تغییر به تم تاریک"}
      title={isDark ? "تم روشن" : "تم تاریک"}
      className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-recessed/70 text-ink transition-colors hover:border-gold/60 active:scale-95"
    >
      {isDark ? (
        <Sun className="h-[18px] w-[18px] text-gold" aria-hidden="true" />
      ) : (
        <Moon className="h-[18px] w-[18px] text-brand" aria-hidden="true" />
      )}
    </button>
  );
}
