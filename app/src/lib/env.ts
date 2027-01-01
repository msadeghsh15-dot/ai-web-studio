import crypto from "crypto";
import { z } from "zod";

const PublicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url("NEXT_PUBLIC_SUPABASE_URL نامعتبر است."),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20, "NEXT_PUBLIC_SUPABASE_ANON_KEY نامعتبر است."),
});

const ServerEnvSchema = PublicEnvSchema.extend({
  ADMIN_PORTAL_SLUG: z.string().min(12, "ADMIN_PORTAL_SLUG باید حداقل ۱۲ کاراکتر امن باشد.").optional(),
});

export function getPublicEnv() {
  return PublicEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}

export function getServerEnv() {
  return ServerEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ADMIN_PORTAL_SLUG: process.env.ADMIN_PORTAL_SLUG,
  });
}

/**
 * Timing-safe comparison for secret admin portal slug (Muse Round 3 security fix).
 */
export function timingSafeSlugMatch(candidate: string, expected: string | undefined): boolean {
  if (!expected || !candidate) return false;
  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
