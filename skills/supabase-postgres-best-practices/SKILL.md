---
name: supabase-postgres-best-practices
description: Postgres best practices maintained by Supabase for schema design, indexing, connection pooling, RLS performance, concurrency/locking, pagination, and query diagnostics.
---
# Supabase Postgres Best Practices

Prioritized Postgres engineering rules for schema design, performance, and security.

## Rule Categories by Priority

1. **Query Performance (CRITICAL):** Add missing indexes on filter/join/foreign-key columns; use composite, partial, and covering indexes where selective; pick the right index type (B-tree, GIN for JSONB/full-text, GiST, HNSW/IVFFlat for pgvector).
2. **Connection Management (CRITICAL):** Use connection pooling (Supavisor/PgBouncer) for serverless/edge workloads; set idle timeouts and prepared-statement compatibility.
3. **Security & RLS (CRITICAL):** Enforce least-privilege grants; wrap `auth.uid()` inside `(select auth.uid())` in RLS policies so Postgres evaluates it once per query instead of per row; index RLS filter columns.
4. **Schema Design (HIGH):** Choose compact, exact data types (`bigint`/`uuid`, `timestamptz`, `text`, `numeric` for money); enforce `NOT NULL`, `CHECK`, and FK constraints; use lowercase snake_case identifiers.
5. **Concurrency & Locking (MEDIUM-HIGH):** Keep transactions short; prevent deadlocks with consistent lock ordering; use `FOR UPDATE SKIP LOCKED` for job queues.
6. **Data Access Patterns (MEDIUM):** Eliminate N+1 queries; batch inserts; use keyset/cursor pagination over deep `OFFSET`; use `INSERT ... ON CONFLICT` for upserts.
7. **Monitoring (LOW-MEDIUM):** Inspect slow queries with `EXPLAIN (ANALYZE, BUFFERS)` and `pg_stat_statements`.
