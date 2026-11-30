# Vehicle QR Sticker Store

Customer-facing storefront for Permanent & Temporary Vehicle QR Stickers with Instant Digital Print Downloads and Print-on-Demand (Printful / Webhook / Manual Queue) fulfillment.

## Storefront & Routes

- `/` — Storefront with sticker bundles (**1 Sticker — $2.99**, **4-Sticker Bundle — $4.00**, **10-Sticker Fleet — $7.99**, **4-Pass Temporary Pack — $2.99**), Digital vs Physical Print-on-Demand checkout, and Order Lookup.
- `/order/:id?token=...` — Customer Instant Digital Print Download Hub (PNG, SVG, Print PDF Sheet) + Shipping Status.
- `/q/:id` — Mobile scan page (first-time claim & 1-tap calling; expired Temporary passes show `9084718407`).
- `/admin` — Protected Store Admin portal for orders, POD dispatch, tracking numbers, QR vault, and call logs.

## Optional Production Environment Variables (Railway Variables)

- `ADMIN_PASSCODE` — Passcode for `/admin` (defaults to `admin123` if unset).
- `STRIPE_SECRET_KEY` — Enable real Stripe Checkout card payments (runs in Test Checkout mode if unset).
- `POD_PROVIDER` — `manual_queue` (default), `printful`, or `webhook`.
- `PRINTFUL_API_KEY` & `PRINTFUL_STICKER_VARIANT_ID` — Auto-submit physical sticker orders to Printful.
- `PUBLIC_BASE_URL` — Explicit public domain embedded inside QR stickers.
