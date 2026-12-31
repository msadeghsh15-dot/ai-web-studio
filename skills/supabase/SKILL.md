---
name: supabase
description: Supabase Database, Auth, Edge Functions, Realtime, Storage, RLS security checklist, CLI, MCP, and schema migrations.
---
# Supabase Engineering & Security Guide

## Core Principles

1. **Verify Current Docs & Changelog:** Check `https://supabase.com/changelog.md` for breaking changes before relying on older signatures.
2. **RLS Everywhere in Exposed Schemas:** Enable Row-Level Security on every table in `public` or any Data-API-exposed schema. Verify `GRANT` permissions when a table is unexpectedly inaccessible.
3. **Critical Security Checklist:**
   - Never use `user_metadata` (`raw_user_meta_data`) in JWT authorization/RLS — it is user-editable. Use `app_metadata`.
   - Never expose `service_role` / secret keys in frontend code or `NEXT_PUBLIC_*` env vars.
   - Views bypass RLS by default — use `CREATE VIEW ... WITH (security_invoker = true)` on Postgres 15+.
   - `UPDATE` policies require a matching `SELECT` policy AND both `USING` and `WITH CHECK`.
   - `auth.role()` is deprecated — use `TO authenticated` combined with an ownership predicate `(select auth.uid()) = user_id` to prevent BOLA/IDOR.
   - Avoid `SECURITY DEFINER` in `public` (callable by `PUBLIC` by default); prefer `SECURITY INVOKER` or isolate in a non-exposed schema with explicit `auth.uid()` checks.
   - Storage upsert requires `INSERT` + `SELECT` + `UPDATE` policies.
4. **Schema Migrations:** Use declarative schemas (`supabase/schemas/`) if configured; otherwise iterate with SQL/CLI, run `supabase db advisors`, generate migration with `supabase db pull`, and verify with `supabase migration list`.
