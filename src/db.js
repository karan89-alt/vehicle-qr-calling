const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { maskPhone, normalizeVehicleNumber } = require('./phone');

const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

function generateQrId(length = 10) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return out;
}

function generateOrderId() {
  return `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function generateAccessToken() {
  return crypto.randomBytes(16).toString('hex');
}

function createStore(dbPath = path.join(process.cwd(), 'data', 'qr.db')) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  }

  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      access_token TEXT NOT NULL,
      bundle_id TEXT NOT NULL,
      bundle_name TEXT NOT NULL,
      qr_type TEXT NOT NULL CHECK (qr_type IN ('permanent', 'temporary')),
      quantity INTEGER NOT NULL,
      subtotal_cents INTEGER NOT NULL,
      shipping_cents INTEGER NOT NULL DEFAULT 0,
      total_cents INTEGER NOT NULL,
      fulfillment_type TEXT NOT NULL CHECK (fulfillment_type IN ('digital', 'pod_physical')),
      payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('pending', 'paid', 'failed')),
      payment_provider TEXT NOT NULL DEFAULT 'test_checkout',
      payment_ref TEXT,
      pod_provider TEXT DEFAULT 'none',
      pod_status TEXT NOT NULL DEFAULT 'digital_ready',
      pod_external_id TEXT,
      tracking_number TEXT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT,
      shipping_address TEXT,
      shipping_city TEXT,
      shipping_state TEXT,
      shipping_zip TEXT,
      shipping_country TEXT,
      custom_note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS qr_codes (
      id TEXT PRIMARY KEY,
      order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
      qr_type TEXT NOT NULL CHECK (qr_type IN ('permanent', 'temporary')),
      status TEXT NOT NULL DEFAULT 'unclaimed' CHECK (status IN ('unclaimed', 'active', 'expired')),
      vehicle_number TEXT,
      mobile_number TEXT,
      alt_number TEXT,
      emergency_number TEXT,
      duration_hours REAL,
      expires_at TEXT,
      created_at TEXT NOT NULL,
      activated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS call_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      qr_id TEXT NOT NULL REFERENCES qr_codes(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL CHECK (target_type IN ('primary', 'alt', 'emergency')),
      called_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visitor_hash TEXT NOT NULL,
      visited_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email, id);
    CREATE INDEX IF NOT EXISTS idx_qr_type_status ON qr_codes(qr_type, status);
    CREATE INDEX IF NOT EXISTS idx_calls_qr ON call_logs(qr_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_visits_hash ON site_visits(visitor_hash);
  `);

  // Safe migration if upgrading an existing local qr.db that lacks order_id or custom_note
  const qrCols = db.prepare('PRAGMA table_info(qr_codes)').all().map((c) => c.name);
  if (!qrCols.includes('order_id')) {
    db.exec('ALTER TABLE qr_codes ADD COLUMN order_id TEXT REFERENCES orders(id) ON DELETE SET NULL;');
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_qr_order ON qr_codes(order_id);');

  const orderCols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
  if (!orderCols.includes('custom_note')) {
    db.exec('ALTER TABLE orders ADD COLUMN custom_note TEXT;');
  }

  function formatRow(row, includeNumbers = false) {
    if (!row) return null;
    let effectiveStatus = row.status;
    if (
      row.status === 'active' &&
      row.expires_at &&
      Date.parse(row.expires_at) <= Date.now()
    ) {
      effectiveStatus = 'expired';
    }

    const out = {
      id: row.id,
      order_id: row.order_id || null,
      qr_type: row.qr_type,
      status: effectiveStatus,
      vehicle_number: row.vehicle_number || '',
      mobile_masked: row.mobile_number ? maskPhone(row.mobile_number) : '',
      alt_masked: row.alt_number ? maskPhone(row.alt_number) : '',
      emergency_masked: row.emergency_number ? maskPhone(row.emergency_number) : '',
      has_alt: Boolean(row.alt_number),
      has_emergency: Boolean(row.emergency_number),
      duration_hours: row.duration_hours ?? null,
      expires_at: row.expires_at || null,
      created_at: row.created_at,
      activated_at: row.activated_at || null,
      call_count: row.call_count !== undefined ? Number(row.call_count) : undefined,
      last_called_at: row.last_called_at || null,
    };

    if (includeNumbers) {
      out.mobile_number = row.mobile_number || '';
      out.alt_number = row.alt_number || '';
      out.emergency_number = row.emergency_number || '';
    }
    return out;
  }

  function nextUniqueId() {
    for (let i = 0; i < 8; i += 1) {
      const id = generateQrId(10);
      if (!db.prepare('SELECT id FROM qr_codes WHERE id = ?').get(id)) return id;
    }
    throw new Error('Could not generate unique QR ID');
  }

  function createQrs({
    qrType = 'permanent',
    quantity = 1,
    orderId = null,
    mobileNumber = null,
    altNumber = null,
    durationHours = null,
  }) {
    const count = Math.min(Math.max(Number(quantity) || 1, 1), 100);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const preActiveTemp =
      qrType === 'temporary' && Boolean(mobileNumber) && Number(durationHours) > 0;
    const hrs = preActiveTemp ? Math.min(Math.max(Number(durationHours), 0.1), 720) : null;
    const expiresAt = preActiveTemp ? new Date(nowMs + hrs * 3600 * 1000).toISOString() : null;

    const insert = db.prepare(`
      INSERT INTO qr_codes (
        id, order_id, qr_type, status, mobile_number, alt_number, duration_hours, expires_at, created_at, activated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const created = [];
    for (let i = 0; i < count; i += 1) {
      const id = nextUniqueId();
      insert.run(
        id,
        orderId,
        qrType,
        preActiveTemp ? 'active' : 'unclaimed',
        preActiveTemp ? mobileNumber : null,
        preActiveTemp ? altNumber || null : null,
        hrs,
        expiresAt,
        nowIso,
        preActiveTemp ? nowIso : null
      );
      created.push(getQrPublic(id));
    }
    return created;
  }

  function createOrderWithQrs({
    bundle,
    qrTypeOverride = null,
    customNote = '',
    fulfillmentType = 'digital',
    paymentStatus = 'paid',
    paymentProvider = 'test_checkout',
    paymentRef = null,
    customerName,
    customerEmail,
    customerPhone = '',
    shippingAddress = '',
    shippingCity = '',
    shippingState = '',
    shippingZip = '',
    shippingCountry = 'IN',
    couponCode = null,
  }) {
    const orderId = generateOrderId();
    const accessToken = generateAccessToken();
    const now = new Date().toISOString();
    const resolvedQrType = ['permanent', 'temporary'].includes(qrTypeOverride)
      ? qrTypeOverride
      : bundle.qrType;
    const isFree = couponCode && String(couponCode).toUpperCase() === 'KARAN@89';
    const subtotalCents = isFree ? 0 : (bundle.pricePaise ?? bundle.priceCents ?? 0);
    const shippingCents = 0;
    const totalCents = isFree ? 0 : subtotalCents;
    const initialPodStatus = 'digital_ready';

    db.prepare(`
      INSERT INTO orders (
        id, access_token, bundle_id, bundle_name, qr_type, quantity,
        subtotal_cents, shipping_cents, total_cents, fulfillment_type,
        payment_status, payment_provider, payment_ref, pod_provider, pod_status,
        customer_name, customer_email, customer_phone,
        shipping_address, shipping_city, shipping_state, shipping_zip, shipping_country,
        custom_note, created_at, updated_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      orderId,
      accessToken,
      bundle.id,
      bundle.name,
      resolvedQrType,
      bundle.quantity,
      subtotalCents,
      shippingCents,
      totalCents,
      fulfillmentType,
      paymentStatus,
      paymentProvider,
      paymentRef || null,
      'none',
      initialPodStatus,
      customerName.trim(),
      customerEmail.trim().toLowerCase(),
      customerPhone || null,
      shippingAddress || null,
      shippingCity || null,
      shippingState || null,
      shippingZip || null,
      shippingCountry || null,
      String(customNote || '').trim() || null,
      now,
      now
    );

    const qrs =
      paymentStatus === 'paid'
        ? createQrs({
            qrType: resolvedQrType,
            quantity: bundle.quantity,
            durationHours: bundle.durationHours || null,
            orderId,
          })
        : [];

    return { order: getOrderById(orderId), qrs };
  }

  function getOrderById(id) {
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    return row ? { ...row } : null;
  }

  function findOrderByIdAndEmail(orderId, email) {
    const row = db
      .prepare('SELECT * FROM orders WHERE UPPER(id) = UPPER(?) AND LOWER(customer_email) = LOWER(?)')
      .get(String(orderId || '').trim(), String(email || '').trim());
    return row ? { ...row } : null;
  }

  function updateOrderFulfillment(orderId, { paymentStatus, podProvider, podStatus, podExternalId, trackingNumber }) {
    const now = new Date().toISOString();
    const existing = getOrderById(orderId);
    if (!existing) return null;

    db.prepare(`
      UPDATE orders
      SET payment_status = COALESCE(?, payment_status),
          pod_provider = COALESCE(?, pod_provider),
          pod_status = COALESCE(?, pod_status),
          pod_external_id = COALESCE(?, pod_external_id),
          tracking_number = COALESCE(?, tracking_number),
          updated_at = ?
      WHERE id = ?
    `).run(
      paymentStatus ?? null,
      podProvider ?? null,
      podStatus ?? null,
      podExternalId ?? null,
      trackingNumber ?? null,
      now,
      orderId
    );

    // If order transitioned to paid from Stripe webhook and had 0 QRs yet, mint them now.
    if (paymentStatus === 'paid') {
      const existingQrs = listQrs({ orderId });
      if (existingQrs.length === 0) {
        createQrs({ qrType: existing.qr_type, quantity: existing.quantity, orderId });
      }
    }

    return getOrderById(orderId);
  }

  function listOrders() {
    return db
      .prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200')
      .all()
      .map((r) => ({ ...r }));
  }

  function getQrPublic(id) {
    const row = db.prepare('SELECT * FROM qr_codes WHERE id = ?').get(id);
    return formatRow(row, false);
  }

  function getQrInternal(id) {
    const row = db.prepare('SELECT * FROM qr_codes WHERE id = ?').get(id);
    return formatRow(row, true);
  }

  function listQrs({ qrType = '', orderId = '', ids = [], includeNumbers = false } = {}) {
    let sql = `
      SELECT q.*,
        (SELECT COUNT(*) FROM call_logs c WHERE c.qr_id = q.id) AS call_count,
        (SELECT MAX(c.called_at) FROM call_logs c WHERE c.qr_id = q.id) AS last_called_at
      FROM qr_codes q
    `;
    const clauses = [];
    const params = [];

    if (qrType === 'permanent' || qrType === 'temporary') {
      clauses.push('q.qr_type = ?');
      params.push(qrType);
    }
    if (orderId) {
      clauses.push('q.order_id = ?');
      params.push(orderId);
    }
    if (ids.length > 0) {
      clauses.push(`q.id IN (${ids.map(() => '?').join(',')})`);
      params.push(...ids);
    }
    if (clauses.length) {
      sql += ` WHERE ${clauses.join(' AND ')}`;
    }
    sql += ' ORDER BY q.created_at DESC';

    const rows = db.prepare(sql).all(...params);
    return rows.map((r) => formatRow(r, includeNumbers));
  }

  function activatePermanentQr(id, { vehicleNumber, mobileNumber, altNumber, emergencyNumber }) {
    const existing = getQrInternal(id);
    if (!existing) return { ok: false, reason: 'not_found' };
    if (existing.qr_type !== 'permanent') return { ok: false, reason: 'wrong_type' };
    if (existing.status !== 'unclaimed') return { ok: false, reason: 'already_claimed' };

    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();
    const expiresAt = existing.duration_hours
      ? new Date(nowMs + Number(existing.duration_hours) * 3600 * 1000).toISOString()
      : null;

    const info = db
      .prepare(`
        UPDATE qr_codes
        SET status = 'active',
            vehicle_number = ?,
            mobile_number = ?,
            alt_number = ?,
            emergency_number = ?,
            expires_at = ?,
            activated_at = ?
        WHERE id = ? AND status = 'unclaimed'
      `)
      .run(
        normalizeVehicleNumber(vehicleNumber),
        mobileNumber,
        altNumber || null,
        emergencyNumber || null,
        expiresAt,
        now,
        id
      );

    if (info.changes === 0) return { ok: false, reason: 'already_claimed' };
    return { ok: true, qr: getQrPublic(id) };
  }

  function activateTemporaryQr(id, { mobileNumber, altNumber, durationHours }) {
    const existing = getQrInternal(id);
    if (!existing) return { ok: false, reason: 'not_found' };
    if (existing.qr_type !== 'temporary') return { ok: false, reason: 'wrong_type' };
    if (existing.status !== 'unclaimed') return { ok: false, reason: 'already_claimed' };

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const hrs = Math.min(Math.max(Number(durationHours) || 4, 0.1), 720);
    const expiresAt = new Date(nowMs + hrs * 3600 * 1000).toISOString();

    const info = db
      .prepare(`
        UPDATE qr_codes
        SET status = 'active',
            mobile_number = ?,
            alt_number = ?,
            duration_hours = ?,
            expires_at = ?,
            activated_at = ?
        WHERE id = ? AND status = 'unclaimed'
      `)
      .run(mobileNumber, altNumber || null, hrs, expiresAt, nowIso, id);

    if (info.changes === 0) return { ok: false, reason: 'already_claimed' };
    return { ok: true, qr: getQrPublic(id) };
  }

  function resetQr(id) {
    const info = db
      .prepare(`
        UPDATE qr_codes
        SET status = 'unclaimed',
            vehicle_number = NULL,
            mobile_number = NULL,
            alt_number = NULL,
            emergency_number = NULL,
            duration_hours = NULL,
            expires_at = NULL,
            activated_at = NULL
        WHERE id = ?
      `)
      .run(id);
    return info.changes > 0;
  }

  function deleteQr(id) {
    const info = db.prepare('DELETE FROM qr_codes WHERE id = ?').run(id);
    return info.changes > 0;
  }

  function recordCall(id, targetType) {
    const qr = getQrInternal(id);
    if (!qr) return { ok: false, code: 404, reason: 'not_found', message: 'QR code not found' };
    if (qr.status === 'expired') {
      return {
        ok: false,
        code: 410,
        reason: 'expired',
        message: 'This Temporary QR has expired. Contact 9084718407 for a Permanent QR.',
      };
    }
    if (qr.status !== 'active') {
      return { ok: false, code: 400, reason: 'not_active', message: 'QR is not active yet' };
    }

    const phone =
      targetType === 'emergency'
        ? qr.emergency_number
        : targetType === 'alt'
          ? qr.alt_number
          : qr.mobile_number;

    if (!phone) {
      return { ok: false, code: 400, reason: 'no_number', message: 'Number not available for this option' };
    }

    const calledAt = new Date().toISOString();
    db.prepare('INSERT INTO call_logs (qr_id, target_type, called_at) VALUES (?, ?, ?)').run(
      id,
      targetType,
      calledAt
    );

    return { ok: true, dialUri: `tel:${phone}`, calledAt };
  }

  function listRecentCalls(limit = 50) {
    return db
      .prepare(`
        SELECT c.id, c.qr_id, c.target_type, c.called_at, q.qr_type, q.vehicle_number
        FROM call_logs c
        JOIN qr_codes q ON q.id = c.qr_id
        ORDER BY c.id DESC
        LIMIT ?
      `)
      .all(Math.min(Number(limit) || 50, 200))
      .map((r) => ({ ...r }));
  }

  function recordVisit(visitorHash) {
    const now = new Date().toISOString();
    db.prepare('INSERT INTO site_visits (visitor_hash, visited_at) VALUES (?, ?)').run(
      String(visitorHash || 'anon'),
      now
    );
  }

  function getVisitStats() {
    const row = db
      .prepare('SELECT COUNT(*) AS totalVisits, COUNT(DISTINCT visitor_hash) AS uniqueVisitors FROM site_visits')
      .get();
    return {
      totalVisits: Number(row?.totalVisits || 0),
      uniqueVisitors: Number(row?.uniqueVisitors || 0),
    };
  }

  function close() {
    db.close();
  }

  return {
    rawDb: db,
    createQrs,
    createOrderWithQrs,
    getOrderById,
    findOrderByIdAndEmail,
    updateOrderFulfillment,
    listOrders,
    getQrPublic,
    getQrInternal,
    listQrs,
    activatePermanentQr,
    activateTemporaryQr,
    resetQr,
    deleteQr,
    recordCall,
    listRecentCalls,
    recordVisit,
    getVisitStats,
    close,
  };
}

module.exports = { createStore, generateQrId };
