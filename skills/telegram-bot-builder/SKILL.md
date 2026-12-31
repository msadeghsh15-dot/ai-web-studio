---
name: telegram-bot-builder
description: Design, build, review, and debug production Telegram bots across aiogram 3, python-telegram-bot, grammY, Telegraf, or raw Bot API HTTP. Use when building a Telegram bot, designing bot menus/inline keyboards/pagination/FSM flows, configuring webhooks vs polling, handling streaming AI replies, implementing Telegram Stars payments, or reviewing bot security and rate limits.
---
# Telegram Bot Builder

Architect, implement, and debug reliable Telegram bots grounded in official Bot API behavior and the project's installed library.

## Stack Selection

- **Python (Async / Production):** `aiogram` v3 (routers, FSM, middleware, clean typing)
- **Python (Simple / Rapid):** `python-telegram-bot` v21+ (async handlers, ConversationHandler)
- **TypeScript / Node.js:** `grammY` (modern TS-first, plugins, serverless-friendly) or `Telegraf`

## Architecture & Best Practices

1. **Project Structure:** Separate `bot` entry, `commands/` or `routers/`, `handlers/`, `keyboards/`, `middlewares/` (auth, throttling, logging), `services/`, and `.env` (never hardcode `BOT_TOKEN`).
2. **Updates & Delivery:** Use long polling locally; HTTPS webhooks with `secret_token` (`X-Telegram-Bot-Api-Secret-Token`) in production. Acknowledge webhooks fast (`200 OK`) and offload slow jobs to background queues. Handle graceful shutdown on `SIGINT`/`SIGTERM`.
3. **UX, Keyboards & Callbacks:** Keep `callback_data` strictly under `64 bytes`, always call `answerCallbackQuery` quickly, paginate inline menus (5 items/page), split messages > `4096` chars at paragraph boundaries, and escape HTML/MarkdownV2 properly.
4. **Long-Running / AI Replies:** Send immediate status/typing action, throttle edits (~1 msg/sec per chat, ~30 msgs/sec global), and offer a Cancel button.
5. **Monetization (Telegram Stars):** Validate `pre_checkout_query` within `10 seconds`, persist `telegram_payment_charge_id`, and support idempotent fulfillment and refunds.
6. **Security:** Never commit tokens, validate admin/user IDs in middleware, sanitize user text before formatting.
