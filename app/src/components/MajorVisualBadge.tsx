/**
 * MajorVisualBadge — Real 3D isometric raster visual emblem per academic major.
 * Strictly follows ADR-01 No-Decorative-SVG rule: renders pre-optimized WebP assets
 * from /public/media/majors/ with motion-safe hover elevation.
 */
export type MajorVisualKey =
  | "medical"
  | "engineering"
  | "science"
  | "law"
  | "compass"
  | "terrain";

const KNOWN_KEYS: readonly MajorVisualKey[] = [
  "medical",
  "engineering",
  "science",
  "law",
  "compass",
  "terrain",
];

export function normalizeMajorVisualKey(value: string | null | undefined): MajorVisualKey {
  if (value && (KNOWN_KEYS as readonly string[]).includes(value)) {
    return value as MajorVisualKey;
  }
  return "terrain";
}

export default function MajorVisualBadge({
  figure,
  size = 48,
  className = "",
}: {
  figure?: string | null;
  size?: number;
  className?: string;
}) {
  const key = normalizeMajorVisualKey(figure);
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 overflow-hidden rounded-2xl border border-line/80 bg-[#FAF8F5] shadow-sm motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md ${className}`}
      aria-hidden="true"
    >
      <img
        src={`/media/majors/${key}.webp`}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
    </div>
  );
}
