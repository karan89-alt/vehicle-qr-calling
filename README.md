# AROHA — Vehicle QR Calling System (MVP)

Digital Vehicle QR Stickers with instant PNG/SVG/A4 Print Downloads, manual UPI approval workflow, and Instagram/funnel click analytics.

## Routes

- `/` — Public storefront with sticker packs, activation guide, UPI checkout (with mobile verification), and funnel tracking (`?src=...` or `?utm_source=...`).
- `/order/:id?token=...` — Customer Order Status & Download Hub (shows pending verification until admin approves, then unlocks PNG, SVG, and Print PDF Sheet automatically).
- `/q/:id` — Mobile scan page (first-time activation & 1-tap calling; expired passes show support contact).
- `/admin` — Protected Admin portal for Pending UPI Approvals, Funnel & Traffic Source Analytics, QR Vault, and Call Logs.

## Required Production Environment Variables (Railway Variables)

- `ADMIN_PASSCODE` — Strong secret passcode for `/admin` login (no hardcoded default in code).
- `VIP_COUPON_CODE` — Secret 100% free coupon code(s), comma-separated if multiple (e.g. `CODE1,CODE2`).
- `SESSION_SECRET` — Random secret string for signing admin session cookies.
- `DB_PATH` — Persistent SQLite file path (e.g. `/data/qr.db` when using a Railway Volume; auto-detects `RAILWAY_VOLUME_MOUNT_PATH`).

## Optional Variables

- `FREE_ACCESS_MODE` — Temporarily defaults to `true` so anyone can download QR stickers without payment. Set to `false` to re-enable UPI / Stripe payment requirement.
- `PUBLIC_BASE_URL` — Explicit public domain embedded inside QR stickers.
- `STRIPE_SECRET_KEY` — Enable Stripe Checkout instead of manual UPI approval (when `FREE_ACCESS_MODE=false`).
- `SUPPORT_PHONE` — Support phone number shown on expired QR / pending order screens (defaults to `9084718407`).
- `UPI_ID` & `UPI_NAME` — UPI VPA and payee display name for payment deep links.
