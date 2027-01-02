"use client";

import React from "react";

export type AppIconProps = React.HTMLAttributes<HTMLSpanElement> & {
  size?: number | string;
  strokeWidth?: number;
  absoluteStrokeWidth?: boolean;
};

function makeIcon(glyph: string, label: string, extraClass = "") {
  return function ZeroSvgIcon({
    size,
    strokeWidth: _sw,
    absoluteStrokeWidth: _asw,
    className = "",
    style,
    ...rest
  }: AppIconProps) {
    const dim = typeof size === "number" ? `${size}px` : size;
    return (
      <span
        aria-hidden="true"
        data-icon={label}
        className={`inline-flex shrink-0 items-center justify-center leading-none select-none not-italic ${extraClass} ${className}`.trim()}
        style={{
          fontSize: dim ? `calc(${dim} * 0.92)` : "1em",
          width: dim ?? "1em",
          height: dim ?? "1em",
          ...style,
        }}
        {...rest}
      >
        {glyph}
      </span>
    );
  };
}

function makeChevron(dir: "down" | "up" | "left" | "right", label: string) {
  const rot =
    dir === "down"
      ? "rotate(45deg)"
      : dir === "up"
        ? "rotate(-135deg)"
        : dir === "left"
          ? "rotate(135deg)"
          : "rotate(-45deg)";
  return function CssChevron({
    size,
    strokeWidth: _sw,
    absoluteStrokeWidth: _asw,
    className = "",
    style,
    ...rest
  }: AppIconProps) {
    const dim = typeof size === "number" ? `${size}px` : size ?? "1em";
    return (
      <span
        aria-hidden="true"
        data-icon={label}
        className={`inline-flex shrink-0 items-center justify-center ${className}`.trim()}
        style={{ width: dim, height: dim, ...style }}
        {...rest}
      >
        <span
          className="block border-b-2 border-r-2 border-current"
          style={{
            width: "44%",
            height: "44%",
            transform: `${rot} translate(-8%, -8%)`,
            borderRadius: "1px",
          }}
        />
      </span>
    );
  };
}

export function Loader2({
  size,
  strokeWidth: _sw,
  absoluteStrokeWidth: _asw,
  className = "",
  style,
  ...rest
}: AppIconProps) {
  const dim = typeof size === "number" ? `${size}px` : size ?? "1em";
  return (
    <span
      aria-hidden="true"
      data-icon="loader"
      className={`inline-block shrink-0 rounded-full border-2 border-current border-t-transparent animate-spin ${className}`.trim()}
      style={{ width: dim, height: dim, ...style }}
      {...rest}
    />
  );
}

export const ChevronDown = makeChevron("down", "chevron-down");
export const ChevronUp = makeChevron("up", "chevron-up");
export const ChevronLeft = makeChevron("left", "chevron-left");
export const ChevronRight = makeChevron("right", "chevron-right");

export const Activity = makeIcon("∿", "activity", "font-bold");
export const AlertCircle = makeIcon("!", "alert-circle", "font-black rounded-full border border-current text-[0.7em]");
export const AlertTriangle = makeIcon("△", "alert-triangle", "font-bold");
export const ArrowDown = makeIcon("↓", "arrow-down", "font-bold");
export const ArrowLeft = makeIcon("←", "arrow-left", "font-bold");
export const ArrowUp = makeIcon("↑", "arrow-up", "font-bold");
export const BarChart3 = makeIcon("▤", "bar-chart");
export const BookMarked = makeIcon("▤", "book-marked");
export const BookOpen = makeIcon("▤", "book-open");
export const Brain = makeIcon("◈", "brain");
export const Building2 = makeIcon("▦", "building");
export const CalendarClock = makeIcon("◷", "calendar-clock");
export const Check = makeIcon("✓", "check", "font-bold");
export const CheckCircle2 = makeIcon("✓", "check-circle", "font-bold rounded-full border border-current text-[0.7em]");
export const Clock = makeIcon("◷", "clock");
export const CloudOff = makeIcon("◌", "cloud-off");
export const Compass = makeIcon("◈", "compass");
export const Download = makeIcon("↓", "download", "font-bold");
export const Eye = makeIcon("◉", "eye");
export const EyeOff = makeIcon("◎", "eye-off");
export const FileEdit = makeIcon("✎", "file-edit");
export const FileImage = makeIcon("▣", "file-image");
export const FileJson = makeIcon("{}", "file-json", "font-mono font-bold text-[0.72em]");
export const FilePlus2 = makeIcon("＋", "file-plus", "font-bold");
export const FileText = makeIcon("≡", "file-text", "font-bold");
export const FileUp = makeIcon("↑", "file-up", "font-bold");
export const Flame = makeIcon("◆", "flame");
export const GraduationCap = makeIcon("◈", "graduation-cap");
export const HardDriveDownload = makeIcon("⤓", "hard-drive-download", "font-bold");
export const HelpCircle = makeIcon("؟", "help-circle", "font-bold rounded-full border border-current text-[0.7em]");
export const Home = makeIcon("⌂", "home", "font-bold");
export const KeyRound = makeIcon("⚷", "key-round");
export const Layers = makeIcon("▤", "layers");
export const Lock = makeIcon("▣", "lock");
export const LogIn = makeIcon("↪", "log-in", "font-bold");
export const LogOut = makeIcon("↩", "log-out", "font-bold");
export const Mail = makeIcon("✉", "mail");
export const Megaphone = makeIcon("◈", "megaphone");
export const Menu = makeIcon("≡", "menu", "font-bold text-[1.15em]");
export function Moon({
  size,
  strokeWidth: _sw,
  absoluteStrokeWidth: _asw,
  className = "",
  style,
  ...rest
}: AppIconProps) {
  const dim = typeof size === "number" ? `${size}px` : size ?? "1em";
  return (
    <span
      aria-hidden="true"
      data-icon="moon"
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`.trim()}
      style={{ width: dim, height: dim, ...style }}
      {...rest}
    >
      <span
        className="block rounded-full"
        style={{
          width: "76%",
          height: "76%",
          boxShadow: "inset -5px -2px 0 0 currentColor",
          transform: "rotate(-18deg)",
        }}
      />
    </span>
  );
}
export const MoonStar = Moon;
export const Pause = makeIcon("❚❚", "pause", "text-[0.65em] tracking-tighter");
export const PenTool = makeIcon("✎", "pen-tool");
export const Pencil = makeIcon("✎", "pencil");
export const Phone = makeIcon("☎", "phone");
export const Play = makeIcon("▶", "play", "text-[0.75em]");
export const PlusCircle = makeIcon("＋", "plus-circle", "font-bold rounded-full border border-current text-[0.72em]");
export const Printer = makeIcon("▤", "printer");
export const RefreshCw = makeIcon("↻", "refresh", "font-bold");
export const RotateCcw = makeIcon("↺", "rotate-ccw", "font-bold");
export const Save = makeIcon("✓", "save", "font-bold");
export const Search = makeIcon("⌕", "search", "font-bold");
export const Settings2 = makeIcon("⚙", "settings");
export const ShieldAlert = makeIcon("◈", "shield-alert", "font-bold");
export const ShieldCheck = makeIcon("✓", "shield-check", "font-bold rounded border border-current text-[0.7em]");
export const Smartphone = makeIcon("▯", "smartphone");
export const Sparkles = makeIcon("✦", "sparkles");
export function Sun({
  size,
  strokeWidth: _sw,
  absoluteStrokeWidth: _asw,
  className = "",
  style,
  ...rest
}: AppIconProps) {
  const dim = typeof size === "number" ? `${size}px` : size ?? "1em";
  return (
    <span
      aria-hidden="true"
      data-icon="sun"
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`.trim()}
      style={{ width: dim, height: dim, ...style }}
      {...rest}
    >
      <span
        className="block rounded-full bg-current"
        style={{
          width: "46%",
          height: "46%",
          boxShadow: "0 0 0 2px transparent, 0 0 0 3px currentColor",
          opacity: 0.92,
        }}
      />
    </span>
  );
}
export const Swords = makeIcon("⚔", "swords");
export const Timer = makeIcon("◷", "timer");
export const Trash2 = makeIcon("×", "trash", "font-bold text-[1.1em]");
export const Trophy = makeIcon("★", "trophy");
export const Type = makeIcon("T", "type", "font-bold font-serif");
export const Unlock = makeIcon("▢", "unlock");
export const User = makeIcon("●", "user", "rounded-full border border-current text-[0.55em]");
export const UserCheck = makeIcon("✓", "user-check", "font-bold");
export const UserPlus = makeIcon("＋", "user-plus", "font-bold");
export const Users = makeIcon("●●", "users", "text-[0.5em] tracking-tighter");
export const X = makeIcon("×", "x", "font-bold text-[1.15em]");
export const XCircle = makeIcon("×", "x-circle", "font-bold rounded-full border border-current text-[0.78em]");
export const ZoomIn = makeIcon("＋", "zoom-in", "font-bold");
export const ZoomOut = makeIcon("−", "zoom-out", "font-bold");
