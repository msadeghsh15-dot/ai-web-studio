export interface Sm2State {
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextReviewAt: string;
}

/**
 * Standard SM-2 spaced-repetition calculation (quality 0..5).
 */
export function calculateSm2(
  quality: number,
  prevInterval = 1,
  prevEase = 2.5,
  prevReps = 0
): Sm2State {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let repetitions = prevReps;
  let intervalDays = prevInterval;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.round(prevInterval * prevEase);
  }

  const easeFactor = Math.max(
    1.3,
    Number((prevEase + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2))
  );

  const nextReviewAt = new Date(Date.now() + intervalDays * 86400_000).toISOString();

  return {
    intervalDays,
    easeFactor,
    repetitions,
    nextReviewAt,
  };
}
