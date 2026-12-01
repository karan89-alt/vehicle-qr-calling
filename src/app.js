const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const QRCode = require('qrcode');
const { BUNDLES, getBundleById, validateCoupon } = require('./catalog');
const { createStore } = require('./db');
const { submitToPrintOnDemand } = require('./pod');
const { isValidPhone, normalizePhone } = require('./phone');
const { renderStickerSvg, renderStickerPng } = require('./sticker');
const { renderScanPageHtml, renderOrderHubHtml, renderPrintSheetHtml } = require('./views');

const ADMIN_COOKIE = 'vqr_store_admin';

function escapeCsv(val) {
  const s = String(val ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function resolveBaseUrl(req) {
  if (process.env.PUBLIC_BASE_URL) {
    return process.env.PUBLIC_BASE_URL.replace(/\/+$/, '');
  }
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const host = req.get('host');
  return `${proto}://${host}`;
}

function parseCookies(req) {
  const header = req.headers?.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function signAdminSession(secret) {
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminSession(token, secret) {
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed.role === 'admin' && parsed.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function createApp({ dbPath, adminPasscode, sessionSecret } = {}) {
  const store = createStore(dbPath);
  const passcode = adminPasscode || process.env.ADMIN_PASSCODE || 'KARAN@ASWAL';
  const secret = sessionSecret || process.env.SESSION_SECRET || crypto.createHash('sha256').update(passcode).digest('hex');

  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));
  app.use(express.static(path.join(__dirname, '..', 'public'), { index: false }));

  function isAdminAuthenticated(req) {
    const cookies = parseCookies(req);
    return verifyAdminSession(cookies[ADMIN_COOKIE], secret);
  }

  function requireAdmin(req, res, next) {
    if (!isAdminAuthenticated(req)) {
      return res.status(401).json({ error: 'Admin passcode login required' });
    }
    return next();
  }

  // ---- Health & Public Pages ----
  app.get('/health', (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
  });

  app.get('/', (req, res) => {
    try {
      const ip = String(req.ip || req.headers['x-forwarded-for'] || 'local');
      const ua = String(req.headers['user-agent'] || '');
      const visitorHash = crypto.createHash('sha256').update(`${ip}|${ua}`).digest('hex').slice(0, 16);
      store.recordVisit(visitorHash);
    } catch {
      // ignore visit logging errors
    }
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
  });

  app.get('/admin', (_req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'admin.html'));
  });

  app.get('/q/:id', (req, res) => {
    const qr = store.getQrPublic(req.params.id);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(renderScanPageHtml(qr));
  });

  // ---- Public Store Catalog & Checkout API ----
  app.get('/api/store/bundles', (_req, res) => {
    res.json({
      bundles: BUNDLES,
      currency: 'INR',
      paymentMode: process.env.STRIPE_SECRET_KEY ? 'stripe' : 'test_checkout',
    });
  });

  app.post('/api/store/validate-coupon', (req, res) => {
    const coupon = validateCoupon(req.body?.couponCode);
    if (!coupon) {
      return res.json({ valid: false });
    }
    return res.json({
      valid: true,
      free: coupon.type === 'free',
      label: coupon.label,
    });
  });

  app.post('/api/orders/checkout', async (req, res) => {
    const {
      bundleId,
      customQrType = '',
      customNote = '',
      couponCode = '',
      customerName = '',
      customerEmail = '',
      customerPhone = '',
      paymentMethod = '',
    } = req.body || {};

    const bundle = getBundleById(bundleId);
    if (!bundle) {
      return res.status(400).json({ error: 'Selected bundle not found' });
    }

    const cleanName = String(customerName || '').trim() || 'Instant Buyer';
    const rawEmail = String(customerEmail || '').trim();
    const hasRealEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail);
    const cleanEmail = hasRealEmail ? rawEmail : 'instant@parkpulse.qr';

    if (customerPhone && !isValidPhone(customerPhone)) {
      return res.status(400).json({ error: 'Invalid phone number' });
    }

    const resolvedQrType =
      bundle.customizable && ['permanent', 'temporary'].includes(String(customQrType).trim())
        ? String(customQrType).trim()
        : bundle.qrType;

    // Coupon validation
    const coupon = validateCoupon(couponCode);
    const isFree = coupon && coupon.type === 'free';

    const baseUrl = resolveBaseUrl(req);
    const totalPaise = isFree ? 0 : bundle.pricePaise;

    const stripeKey = process.env.STRIPE_SECRET_KEY;

    // Real Stripe Checkout mode when STRIPE_SECRET_KEY is configured (and order is not free)
    if (stripeKey && !isFree) {
      const created = store.createOrderWithQrs({
        bundle,
        qrTypeOverride: resolvedQrType,
        customNote,
        fulfillmentType: 'digital',
        paymentStatus: 'pending',
        paymentProvider: 'stripe',
        customerName: cleanName,
        customerEmail: cleanEmail,
        customerPhone: customerPhone ? normalizePhone(customerPhone) : '',
        couponCode: coupon ? coupon.code : null,
      });

      const params = new URLSearchParams({
        mode: 'payment',
        success_url: `${baseUrl}/order/${created.order.id}?token=${created.order.access_token}&stripe_session={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/?cancelled=1`,
        'line_items[0][price_data][currency]': 'inr',
        'line_items[0][price_data][unit_amount]': String(totalPaise),
        'line_items[0][price_data][product_data][name]': `${bundle.name} (${bundle.quantity} QR Digital Pack)`,
        'line_items[0][quantity]': '1',
        'metadata[order_id]': created.order.id,
      });
      if (hasRealEmail) {
        params.set('customer_email', created.order.customer_email);
      }

      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });
      const stripeJson = await stripeRes.json().catch(() => ({}));
      if (!stripeRes.ok || !stripeJson.url) {
        return res.status(502).json({ error: stripeJson.error?.message || 'Stripe checkout session failed' });
      }
      store.updateOrderFulfillment(created.order.id, { paymentRef: stripeJson.id });
      return res.status(201).json({
        ok: true,
        mode: 'stripe',
        orderId: created.order.id,
        checkoutUrl: stripeJson.url,
      });
    }

    // Direct UPI / Test Checkout Mode / Free Coupon (instant paid order + immediate digital print)
    const resolvedProvider = isFree
      ? 'coupon_free'
      : paymentMethod === 'upi_direct'
        ? 'upi_direct'
        : 'test_checkout';

    const { order } = store.createOrderWithQrs({
      bundle,
      qrTypeOverride: resolvedQrType,
      customNote,
      fulfillmentType: 'digital',
      paymentStatus: 'paid',
      paymentProvider: resolvedProvider,
      paymentRef: isFree ? coupon.code : resolvedProvider === 'upi_direct' ? '9456161548@ybl' : null,
      customerName: cleanName,
      customerEmail: cleanEmail,
      customerPhone: customerPhone ? normalizePhone(customerPhone) : '',
      couponCode: coupon ? coupon.code : null,
    });

    return res.status(201).json({
      ok: true,
      mode: 'instant',
      orderId: order.id,
      accessToken: order.access_token,
      orderUrl: `/order/${order.id}?token=${order.access_token}`,
    });
  });

  app.post('/api/orders/lookup', (req, res) => {
    const { orderId, email } = req.body || {};
    if (!orderId || !email) {
      return res.status(400).json({ error: 'Order ID and email are required' });
    }
    const order = store.findOrderByIdAndEmail(orderId, email);
    if (!order) {
      return res.status(404).json({ error: 'No matching order found for that Order ID and email' });
    }
    return res.json({
      ok: true,
      orderUrl: `/order/${order.id}?token=${order.access_token}`,
    });
  });

  // Customer Order Receipt & Digital Print Hub
  app.get('/order/:id', async (req, res) => {
    const order = store.getOrderById(req.params.id);
    if (!order || req.query.token !== order.access_token) {
      return res.status(404).send('Order not found or invalid access token.');
    }

    // If returning from Stripe redirect and still pending, verify Stripe session directly
    if (order.payment_status === 'pending' && req.query.stripe_session && process.env.STRIPE_SECRET_KEY) {
      const sRes = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(String(req.query.stripe_session))}`,
        { headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` } }
      );
      const sJson = await sRes.json().catch(() => ({}));
      if (sRes.ok && sJson.payment_status === 'paid') {
        const updated = store.updateOrderFulfillment(order.id, { paymentStatus: 'paid' });
        if (updated.fulfillment_type === 'pod_physical') {
          const minted = store.listQrs({ orderId: updated.id });
          const podRes = await submitToPrintOnDemand({ order: updated, qrs: minted, baseUrl: resolveBaseUrl(req) });
          store.updateOrderFulfillment(updated.id, {
            podProvider: podRes.provider,
            podStatus: podRes.podStatus,
            podExternalId: podRes.externalOrderId,
          });
        }
      }
    }

    const refreshedOrder = store.getOrderById(order.id);
    const qrs = store.listQrs({ orderId: refreshedOrder.id });
    const html = await renderOrderHubHtml({ order: refreshedOrder, qrs, baseUrl: resolveBaseUrl(req) });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  });

  // Sticker Print Sheet (Customer Order Token OR Admin Session)
  app.get('/print', async (req, res) => {
    const orderId = req.query.orderId ? String(req.query.orderId) : '';
    const token = req.query.token ? String(req.query.token) : '';

    if (orderId) {
      const order = store.getOrderById(orderId);
      if (!order || (token !== order.access_token && !isAdminAuthenticated(req))) {
        return res.status(403).send('Unauthorized to print this order.');
      }
      const qrs = store.listQrs({ orderId });
      const html = await renderPrintSheetHtml(qrs, resolveBaseUrl(req));
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(html);
    }

    if (!isAdminAuthenticated(req)) {
      return res.status(401).send('Admin login required for global print sheets.');
    }

    const ids = req.query.ids
      ? String(req.query.ids)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const qrType = req.query.type ? String(req.query.type) : '';
    const qrs = store.listQrs({ qrType, ids });
    const html = await renderPrintSheetHtml(qrs, resolveBaseUrl(req));
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  });

  // Public Sticker Image Download (PNG / SVG)
  app.get('/api/qrs/:id/download', async (req, res) => {
    const qr = store.getQrPublic(req.params.id);
    if (!qr) return res.status(404).json({ error: 'QR not found' });
    const scanUrl = `${resolveBaseUrl(req)}/q/${qr.id}`;
    const format = req.query.format === 'svg' ? 'svg' : 'png';

    if (format === 'svg') {
      const svg = renderStickerSvg(scanUrl, {
        id: qr.id,
        qrType: qr.qr_type,
        vehicleNumber: qr.vehicle_number,
      });
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="sticker-${qr.id}.svg"`);
      return res.send(svg);
    }

    const buf = renderStickerPng(scanUrl, { id: qr.id, qrType: qr.qr_type });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="sticker-${qr.id}.png"`);
    return res.send(buf);
  });

  // ---- QR Claim & Calling Endpoints ----
  app.post('/api/q/:id/activate-permanent', (req, res) => {
    const { vehicleNumber, mobileNumber, altNumber = '', emergencyNumber = '' } = req.body || {};
    if (!vehicleNumber || String(vehicleNumber).trim().length < 4) {
      return res.status(400).json({ error: 'Valid vehicle number is required' });
    }
    if (!isValidPhone(mobileNumber)) {
      return res.status(400).json({ error: 'Valid 10-digit mobile number is required' });
    }
    if (String(altNumber).trim() && !isValidPhone(altNumber)) {
      return res.status(400).json({ error: 'Alternate number is invalid' });
    }
    if (String(emergencyNumber).trim() && !isValidPhone(emergencyNumber)) {
      return res.status(400).json({ error: 'Emergency number is invalid' });
    }

    const result = store.activatePermanentQr(req.params.id, {
      vehicleNumber,
      mobileNumber: normalizePhone(mobileNumber),
      altNumber: String(altNumber).trim() ? normalizePhone(altNumber) : null,
      emergencyNumber: String(emergencyNumber).trim() ? normalizePhone(emergencyNumber) : null,
    });

    if (!result.ok) {
      return res.status(result.reason === 'not_found' ? 404 : 409).json({
        error: result.reason === 'not_found' ? 'QR not found' : 'This QR is already registered',
      });
    }
    return res.status(201).json({ ok: true, qr: result.qr });
  });

  app.post('/api/q/:id/activate-temporary', (req, res) => {
    const { mobileNumber, altNumber = '', durationHours = 4 } = req.body || {};
    if (!isValidPhone(mobileNumber)) {
      return res.status(400).json({ error: 'Valid 10-digit mobile number is required' });
    }
    if (String(altNumber).trim() && !isValidPhone(altNumber)) {
      return res.status(400).json({ error: 'Alternate number is invalid' });
    }
    const hrs = Number(durationHours);
    if (!Number.isFinite(hrs) || hrs < 0.1 || hrs > 720) {
      return res.status(400).json({ error: 'Expiry hours must be between 0.1 and 720' });
    }

    const result = store.activateTemporaryQr(req.params.id, {
      mobileNumber: normalizePhone(mobileNumber),
      altNumber: String(altNumber).trim() ? normalizePhone(altNumber) : null,
      durationHours: hrs,
    });

    if (!result.ok) {
      return res.status(result.reason === 'not_found' ? 404 : 409).json({
        error: result.reason === 'not_found' ? 'QR not found' : 'This temporary QR is already activated',
      });
    }
    return res.status(201).json({ ok: true, qr: result.qr });
  });

  app.post('/api/q/:id/call', (req, res) => {
    const targetType = ['primary', 'alt', 'emergency'].includes(req.body?.targetType)
      ? req.body.targetType
      : 'primary';
    const result = store.recordCall(req.params.id, targetType);
    if (!result.ok) {
      return res.status(result.code).json({ error: result.message, reason: result.reason });
    }
    return res.json(result);
  });

  // ---- Store Owner Admin API (/admin) ----
  app.get('/api/admin/status', (req, res) => {
    res.json({ authenticated: isAdminAuthenticated(req) });
  });

  app.post('/api/admin/login', (req, res) => {
    const supplied = String(req.body?.passcode || '');
    if (
      supplied.length !== passcode.length ||
      !crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(passcode))
    ) {
      return res.status(401).json({ error: 'Incorrect admin passcode' });
    }
    const token = signAdminSession(secret);
    const isHttps = req.secure || String(req.headers['x-forwarded-proto'] || '').toLowerCase() === 'https';
    res.setHeader(
      'Set-Cookie',
      `${ADMIN_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${isHttps ? '; Secure' : ''}`
    );
    return res.json({ ok: true });
  });

  app.post('/api/admin/logout', (_req, res) => {
    res.setHeader('Set-Cookie', `${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
    res.json({ ok: true });
  });

  app.get('/api/admin/dashboard', requireAdmin, (req, res) => {
    const orders = store.listOrders();
    const qrType = req.query.type ? String(req.query.type) : '';
    const qrs = store.listQrs({ qrType, includeNumbers: true });
    const calls = store.listRecentCalls(40);
    const visitStats = store.getVisitStats();
    const revenueCents = orders
      .filter((o) => o.payment_status === 'paid')
      .reduce((sum, o) => sum + Number(o.total_cents || 0), 0);

    res.json({
      orders,
      qrs,
      calls,
      baseUrl: resolveBaseUrl(req),
      stats: {
        totalOrders: orders.length,
        revenueInr: (revenueCents / 100).toFixed(2),
        podPending: orders.filter((o) => o.fulfillment_type === 'pod_physical' && o.pod_status !== 'shipped').length,
        totalQrs: qrs.length,
        activeQrs: qrs.filter((q) => q.status === 'active').length,
        totalCalls: calls.length,
        totalVisits: visitStats.totalVisits,
        uniqueVisitors: visitStats.uniqueVisitors,
      },
      integrations: {
        paymentMode: process.env.STRIPE_SECRET_KEY ? 'stripe_live' : 'test_checkout',
        podProvider: process.env.POD_PROVIDER || 'manual_queue',
        defaultPasscodeInUse: !process.env.ADMIN_PASSCODE,
      },
    });
  });

  app.post('/api/admin/qrs/permanent', requireAdmin, (req, res) => {
    const created = store.createQrs({ qrType: 'permanent', quantity: 1 });
    res.status(201).json({ qrs: created, baseUrl: resolveBaseUrl(req) });
  });

  app.post('/api/admin/qrs/temporary', requireAdmin, (req, res) => {
    const { mobileNumber = '', altNumber = '', durationHours = '' } = req.body || {};
    let normMobile = null;
    let normAlt = null;
    let hrs = null;

    if (String(mobileNumber).trim()) {
      if (!isValidPhone(mobileNumber)) return res.status(400).json({ error: 'Invalid mobile number' });
      normMobile = normalizePhone(mobileNumber);
      if (String(altNumber).trim()) {
        if (!isValidPhone(altNumber)) return res.status(400).json({ error: 'Invalid alternate number' });
        normAlt = normalizePhone(altNumber);
      }
      const parsedHours = Number(durationHours || 4);
      if (!Number.isFinite(parsedHours) || parsedHours < 0.1 || parsedHours > 720) {
        return res.status(400).json({ error: 'Expiry hours must be between 0.1 and 720' });
      }
      hrs = parsedHours;
    }

    const created = store.createQrs({
      qrType: 'temporary',
      quantity: 1,
      mobileNumber: normMobile,
      altNumber: normAlt,
      durationHours: hrs,
    });
    return res.status(201).json({ qrs: created, baseUrl: resolveBaseUrl(req) });
  });

  app.post('/api/admin/orders/:id/ship', requireAdmin, (req, res) => {
    const updated = store.updateOrderFulfillment(req.params.id, {
      podStatus: 'shipped',
      trackingNumber: String(req.body?.trackingNumber || '').trim() || 'SHIPPED',
    });
    if (!updated) return res.status(404).json({ error: 'Order not found' });
    return res.json({ ok: true, order: updated });
  });

  app.post('/api/admin/orders/:id/dispatch-pod', requireAdmin, async (req, res) => {
    const order = store.getOrderById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const qrs = store.listQrs({ orderId: order.id });
    const podRes = await submitToPrintOnDemand({ order, qrs, baseUrl: resolveBaseUrl(req) });
    const updated = store.updateOrderFulfillment(order.id, {
      podProvider: podRes.provider,
      podStatus: podRes.podStatus,
      podExternalId: podRes.externalOrderId,
    });
    return res.json({ ok: podRes.ok, podRes, order: updated });
  });

  app.get('/api/admin/qrs/export.csv', requireAdmin, (req, res) => {
    const qrs = store.listQrs({ qrType: req.query.type ? String(req.query.type) : '' });
    const baseUrl = resolveBaseUrl(req);
    const lines = ['id,order_id,type,status,scan_url,vehicle_number,expires_at,created_at'];
    for (const q of qrs) {
      lines.push(
        [
          q.id,
          q.order_id || '',
          q.qr_type,
          q.status,
          `${baseUrl}/q/${q.id}`,
          q.vehicle_number,
          q.expires_at || '',
          q.created_at,
        ]
          .map(escapeCsv)
          .join(',')
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="qr-codes.csv"');
    res.send(lines.join('\r\n'));
  });

  app.post('/api/admin/qrs/:id/reset', requireAdmin, (req, res) => {
    if (!store.resetQr(req.params.id)) return res.status(404).json({ error: 'QR not found' });
    return res.json({ ok: true, qr: store.getQrPublic(req.params.id) });
  });

  app.delete('/api/admin/qrs/:id', requireAdmin, (req, res) => {
    if (!store.deleteQr(req.params.id)) return res.status(404).json({ error: 'QR not found' });
    return res.json({ ok: true });
  });

  app.locals.store = store;
  return app;
}

module.exports = { createApp };
