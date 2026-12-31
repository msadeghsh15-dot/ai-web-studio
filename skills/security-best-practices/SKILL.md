---
name: security-best-practices
description: Perform language and framework specific security best-practice reviews and suggest secure-by-default improvements for Python, JavaScript/TypeScript, and Go web applications.
---
# Security Best Practices

Identify all frontend and backend languages/frameworks in scope and enforce secure-by-default coding and prioritized vulnerability remediation.

## Core Security Checks

1. **Frontend (JS/TS, React, Next.js, Vue):** Prevent XSS (never inject untrusted HTML via `dangerouslySetInnerHTML` / `v-html` without strict sanitization), sanitize `href`/`src` URLs against `javascript:`, protect against CSRF, never leak secrets in client bundles (`NEXT_PUBLIC_*`), enforce strict CSP headers.
2. **Backend (Node/Express/Next.js, Python FastAPI/Django/Flask, Go):** Parameterize all SQL queries (zero string interpolation), validate & bound all inputs, enforce server-side authentication + object-level authorization (prevent IDOR/BOLA), hash passwords with Argon2/bcrypt, set `HttpOnly`, `SameSite`, and TLS-conditional `Secure` cookies, and apply rate limiting.
3. **Identifiers & Secrets:** Avoid predictable auto-incrementing public resource IDs (use UUIDv4/random hex); keep all credentials in environment variables/secret managers, never in Git.
4. **Remediation Discipline:** Report vulnerabilities by severity with file + line numbers and 1-sentence impact statements; apply surgical single-finding fixes without breaking existing functionality.
