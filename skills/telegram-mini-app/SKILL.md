---
name: telegram-mini-app
description: Build and secure Telegram Mini Apps (Web Apps) with native Telegram theming, safe areas, fullscreen, MainButton/BackButton, haptics, deep-link startapp parameters, and mandatory HMAC-SHA256 / Ed25519 initData server authentication. Use whenever building a web interface inside Telegram, connecting a Mini App to a Telegram bot, or debugging Telegram WebApp SDK and mobile viewport issues.
---
# Telegram Mini App Development

Build responsive, native-feeling Telegram Mini Apps with verified server-side authentication and mobile-first UX.

## Core Implementation Checklist

1. **SDK & Initialization:** Load Telegram WebApp script or `@telegram-apps/sdk` / `@twa-dev/sdk`; call `ready()` on initial render and `expand()` (or fullscreen APIs when supported).
2. **Mandatory Server-Side Auth (`initData`):** Never trust `initDataUnsafe` for authorization or balances. Send raw `window.Telegram.WebApp.initData` to the backend and verify via HMAC-SHA256 with `HMAC_SHA256("WebAppData", BOT_TOKEN)` (or Telegram's Ed25519 public key). Check `auth_date` freshness and issue a short-lived session token.
3. **Native Look & Mobile Ergonomics:** Bind colors to `--tg-theme-*` CSS variables with browser fallbacks; respect `--tg-safe-area-inset-*` and `--tg-content-safe-area-inset-*`; use native `BackButton`, `MainButton` / `SecondaryButton`, and `HapticFeedback`; prevent accidental vertical swipe-to-close on scroll views.
4. **Launch Paths & Deep Links:** Parse `start_param` (`?startapp=...`) safely and gate newer features with `isVersionAtLeast()`.
