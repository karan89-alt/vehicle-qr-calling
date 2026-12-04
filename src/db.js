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

function resolveDbPath(explicitPath) {
  if (explicitPath) return explicitPath;
  if (process.env.DB_PATH && process.env.DB_PATH.trim()) {
    return process.env.DB_PATH.trim();
  }
  if (process.env.RAILWAY_VOLUME_MOUNT_PATH && process.env.RAILWAY_VOLUME_MOUNT_PATH.trim()) {
    return path.join(process.env.RAILWAY_VOLUME_MOUNT_PATH.trim(), 'qr.db');
  }
  return path.join(process.cwd(), 'data', 'qr.db');
}

function normalizeSource(raw) {
  const s = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 60);
  return s || 'direct';
}

function createStore(explicitDbPath) {
  const dbPath = resolveDbPath(explicitDbPath);
  const isPersistent =
    dbPath !== ':memory:' &&
    Boolean(
      (process.env.DB_PATH && process.env.DB_PATH.trim()) ||
        (process.env.RAILWAY_VOLUME_MOUNT_PATH && process.env.RAILWAY_VOLUME_MOUNT_PATH.trim())
    );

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
      duration_hours REAL,
      traffic_source TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS qr_codes (
      id TEXT PRIMARY KEY,
      order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
      qr_type TEXT NOT NULL CHECK (qr_type IN ('permanent', 'temporary')),
      status TEXT NOT NULL DEFAULT 'unclaimed' CHECK (status IN ('unclaimed', 'active', 'expired')),
      owner_name TEXT,
      vehicle_number TEXT,
      flat_number TEXT,
      resident_type TEXT,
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
      source TEXT,
      visited_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visitor_hash TEXT NOT NULL,
      event_name TEXT NOT NULL,
      bundle_id TEXT,
      source TEXT,
      meta TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email, id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(payment_status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_qr_type_status ON qr_codes(qr_type, status);
    CREATE INDEX IF NOT EXISTS idx_calls_qr ON call_logs(qr_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_visits_hash ON site_visits(visitor_hash);
    CREATE INDEX IF NOT EXISTS idx_events_name ON analytics_events(event_name, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_events_source ON analytics_events(source);
  `);

  // Safe migrations for existing local qr.db files
  const qrCols = db.prepare('PRAGMA table_info(qr_codes)').all().map((c) => c.name);
  if (!qrCols.includes('order_id')) {
    db.exec('ALTER TABLE qr_codes ADD COLUMN order_id TEXT REFERENCES orders(id) ON DELETE SET NULL;');
  }
  if (!qrCols.includes('owner_name')) {
    db.exec('ALTER TABLE qr_codes ADD COLUMN owner_name TEXT;');
  }
  if (!qrCols.includes('flat_number')) {
    db.exec('ALTER TABLE qr_codes ADD COLUMN flat_number TEXT;');
  }
  if (!qrCols.includes('resident_type')) {
    db.exec('ALTER TABLE qr_codes ADD COLUMN resident_type TEXT;');
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_qr_order ON qr_codes(order_id);');

  const orderCols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
  if (!orderCols.includes('custom_note')) {
    db.exec('ALTER TABLE orders ADD COLUMN custom_note TEXT;');
  }
  if (!orderCols.includes('duration_hours')) {
    db.exec('ALTER TABLE orders ADD COLUMN duration_hours REAL;');
  }
  if (!orderCols.includes('traffic_source')) {
    db.exec('ALTER TABLE orders ADD COLUMN traffic_source TEXT;');
  }

  const visitCols = db.prepare('PRAGMA table_info(site_visits)').all().map((c) => c.name);
  if (!visitCols.includes('source')) {
    db.exec('ALTER TABLE site_visits ADD COLUMN source TEXT;');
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
      owner_name: row.owner_name || '',
      vehicle_number: row.vehicle_number || '',
      flat_number: row.flat_number || '',
      resident_type: row.resident_type || '',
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
    vehicleNumber = null,
    flatNumber = null,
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
        id, order_id, qr_type, status, vehicle_number, flat_number, mobile_number, alt_number, duration_hours, expires_at, created_at, activated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const created = [];
    for (let i = 0; i < count; i += 1) {
      const id = nextUniqueId();
      insert.run(
        id,
        orderId,
        qrType,
        preActiveTemp ? 'active' : 'unclaimed',
        preActiveTemp && vehicleNumber ? normalizeVehicleNumber(vehicleNumber) : null,
        preActiveTemp && flatNumber ? String(flatNumber).trim() : null,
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
    paymentProvider = 'upi_direct',
    paymentRef = null,
    customerName,
    customerEmail,
    customerPhone = '',
    shippingAddress = '',
    shippingCity = '',
    shippingState = '',
    shippingZip = '',
    shippingCountry = 'IN',
    isFree = false,
    trafficSource = '',
  }) {
    const orderId = generateOrderId();
    const accessToken = generateAccessToken();
    const now = new Date().toISOString();
    const resolvedQrType = ['permanent', 'temporary'].includes(qrTypeOverride)
      ? qrTypeOverride
      : bundle.qrType;
    const subtotalCents = isFree ? 0 : (bundle.pricePaise ?? bundle.priceCents ?? 0);
    const shippingCents = 0;
    const totalCents = isFree ? 0 : subtotalCents;
    const initialPodStatus =
      paymentStatus === 'paid'
        ? 'digital_ready'
        : paymentStatus === 'failed'
          ? 'rejected'
          : 'awaiting_verification';
    const durationHours = bundle.durationHours ?? null;
    const cleanSource = trafficSource ? normalizeSource(trafficSource) : 'direct';

    db.prepare(`
      INSERT INTO orders (
        id, access_token, bundle_id, bundle_name, qr_type, quantity,
        subtotal_cents, shipping_cents, total_cents, fulfillment_type,
        payment_status, payment_provider, payment_ref, pod_provider, pod_status,
        customer_name, customer_email, customer_phone,
        shipping_address, shipping_city, shipping_state, shipping_zip, shipping_country,
        custom_note, duration_hours, traffic_source, created_at, updated_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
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
      durationHours,
      cleanSource,
      now,
      now
    );

    const qrs =
      paymentStatus === 'paid'
        ? createQrs({
            qrType: resolvedQrType,
            quantity: bundle.quantity,
            durationHours,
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

  function updateOrderFulfillment(orderId, { paymentStatus, podProvider, podStatus, podExternalId, trackingNumber, paymentRef }) {
    const now = new Date().toISOString();
    const existing = getOrderById(orderId);
    if (!existing) return null;

    db.prepare(`
      UPDATE orders
      SET payment_status = COALESCE(?, payment_status),
          payment_ref = COALESCE(?, payment_ref),
          pod_provider = COALESCE(?, pod_provider),
          pod_status = COALESCE(?, pod_status),
          pod_external_id = COALESCE(?, pod_external_id),
          tracking_number = COALESCE(?, tracking_number),
          updated_at = ?
      WHERE id = ?
    `).run(
      paymentStatus ?? null,
      paymentRef ?? null,
      podProvider ?? null,
      podStatus ?? null,
      podExternalId ?? null,
      trackingNumber ?? null,
      now,
      orderId
    );

    if (paymentStatus === 'paid') {
      const existingQrs = listQrs({ orderId });
      if (existingQrs.length === 0) {
        createQrs({
          qrType: existing.qr_type,
          quantity: existing.quantity,
          durationHours: existing.duration_hours ?? null,
          orderId,
        });
      }
    }

    return getOrderById(orderId);
  }

  function approveOrder(orderId) {
    const existing = getOrderById(orderId);
    if (!existing) return { ok: false, reason: 'not_found' };
    if (existing.payment_status === 'paid') {
      return { ok: true, alreadyPaid: true, order: existing, qrs: listQrs({ orderId }) };
    }
    const order = updateOrderFulfillment(orderId, {
      paymentStatus: 'paid',
      podStatus: 'digital_ready',
    });
    return { ok: true, alreadyPaid: false, order, qrs: listQrs({ orderId }) };
  }

  function rejectOrder(orderId) {
    const existing = getOrderById(orderId);
    if (!existing) return { ok: false, reason: 'not_found' };
    if (existing.payment_status === 'paid') {
      return { ok: false, reason: 'already_paid' };
    }
    const order = updateOrderFulfillment(orderId, {
      paymentStatus: 'failed',
      podStatus: 'rejected',
    });
    return { ok: true, order };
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

  function activatePermanentQr(
    id,
    {
      ownerName = null,
      vehicleNumber,
      flatNumber = null,
      residentType = null,
      mobileNumber,
      altNumber,
      emergencyNumber,
    }
  ) {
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
            owner_name = ?,
            vehicle_number = ?,
            flat_number = ?,
            resident_type = ?,
            mobile_number = ?,
            alt_number = ?,
            emergency_number = ?,
            expires_at = ?,
            activated_at = ?
        WHERE id = ? AND status = 'unclaimed'
      `)
      .run(
        ownerName ? String(ownerName).trim() : null,
        normalizeVehicleNumber(vehicleNumber),
        flatNumber ? String(flatNumber).trim() : null,
        residentType ? String(residentType).trim() : null,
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

  function activateTemporaryQr(
    id,
    { vehicleNumber = null, mobileNumber, altNumber, flatNumber = null, durationHours }
  ) {
    const existing = getQrInternal(id);
    if (!existing) return { ok: false, reason: 'not_found' };
    if (existing.qr_type !== 'temporary') return { ok: false, reason: 'wrong_type' };
    if (existing.status !== 'unclaimed') return { ok: false, reason: 'already_claimed' };

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const hrs = Math.min(Math.max(Number(durationHours) || 4, 0.1), 720);
    const expiresAt = new Date(nowMs + hrs * 3600 * 1000).toISOString();
    const normVehicle = vehicleNumber ? normalizeVehicleNumber(vehicleNumber) : '';

    const info = db
      .prepare(`
        UPDATE qr_codes
        SET status = 'active',
            vehicle_number = ?,
            flat_number = ?,
            mobile_number = ?,
            alt_number = ?,
            duration_hours = ?,
            expires_at = ?,
            activated_at = ?
        WHERE id = ? AND status = 'unclaimed'
      `)
      .run(
        normVehicle || null,
        flatNumber ? String(flatNumber).trim() : null,
        mobileNumber,
        altNumber || null,
        hrs,
        expiresAt,
        nowIso,
        id
      );

    if (info.changes === 0) return { ok: false, reason: 'already_claimed' };
    return { ok: true, qr: getQrPublic(id) };
  }

  function resetQr(id) {
    const info = db
      .prepare(`
        UPDATE qr_codes
        SET status = 'unclaimed',
            owner_name = NULL,
            vehicle_number = NULL,
            flat_number = NULL,
            resident_type = NULL,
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
        SELECT c.id, c.qr_id, c.target_type, c.called_at, q.qr_type, q.vehicle_number, q.owner_name, q.flat_number, q.resident_type
        FROM call_logs c
        JOIN qr_codes q ON q.id = c.qr_id
        ORDER BY c.id DESC
        LIMIT ?
      `)
      .all(Math.min(Number(limit) || 50, 200))
      .map((r) => ({ ...r }));
  }

  function recordVisit(visitorHash, source = 'direct') {
    const now = new Date().toISOString();
    db.prepare('INSERT INTO site_visits (visitor_hash, source, visited_at) VALUES (?, ?, ?)').run(
      String(visitorHash || 'anon'),
      normalizeSource(source),
      now
    );
  }

  function recordEvent({ visitorHash, eventName, bundleId = null, source = 'direct', meta = null }) {
    const cleanEvent = String(eventName || '').trim().slice(0, 50);
    if (!cleanEvent) return;
    const now = new Date().toISOString();
    const cleanMeta = meta ? String(meta).trim().slice(0, 160) : null;
    db.prepare(
      'INSERT INTO analytics_events (visitor_hash, event_name, bundle_id, source, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      String(visitorHash || 'anon'),
      cleanEvent,
      bundleId ? String(bundleId).trim().slice(0, 50) : null,
      normalizeSource(source),
      cleanMeta,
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

  function getAnalyticsDashboard() {
    const visits = getVisitStats();
    const eventRows = db
      .prepare(`
        SELECT event_name, COUNT(*) AS total, COUNT(DISTINCT visitor_hash) AS unique_users
        FROM analytics_events
        GROUP BY event_name
      `)
      .all();

    const funnel = {};
    for (const r of eventRows) {
      funnel[r.event_name] = {
        total: Number(r.total || 0),
        unique: Number(r.unique_users || 0),
      };
    }

    const byBundle = db
      .prepare(`
        SELECT COALESCE(bundle_id, 'unknown') AS bundle_id,
               COUNT(*) AS total_clicks,
               COUNT(DISTINCT visitor_hash) AS unique_users
        FROM analytics_events
        WHERE event_name = 'pack_click'
        GROUP BY bundle_id
        ORDER BY total_clicks DESC
      `)
      .all()
      .map((r) => ({
        bundleId: r.bundle_id,
        totalClicks: Number(r.total_clicks || 0),
        uniqueUsers: Number(r.unique_users || 0),
      }));

    // Merge traffic sources across visits, events, and orders
    const sourceMap = new Map();
    const ensureSrc = (src) => {
      const key = normalizeSource(src);
      if (!sourceMap.has(key)) {
        sourceMap.set(key, {
          source: key,
          visits: 0,
          uniqueVisitors: 0,
          packClicks: 0,
          proceedToPay: 0,
          iHavePaidClicks: 0,
          submittedOrders: 0,
          approvedPaidOrders: 0,
        });
      }
      return sourceMap.get(key);
    };

    const visitBySrc = db
      .prepare(`
        SELECT COALESCE(NULLIF(source, ''), 'direct') AS src,
               COUNT(*) AS visits,
               COUNT(DISTINCT visitor_hash) AS uniq
        FROM site_visits
        GROUP BY src
      `)
      .all();
    for (const r of visitBySrc) {
      const item = ensureSrc(r.src);
      item.visits += Number(r.visits || 0);
      item.uniqueVisitors += Number(r.uniq || 0);
    }

    const evtBySrc = db
      .prepare(`
        SELECT COALESCE(NULLIF(source, ''), 'direct') AS src,
               event_name,
               COUNT(DISTINCT visitor_hash) AS uniq
        FROM analytics_events
        WHERE event_name IN ('pack_click', 'proceed_to_pay', 'i_have_paid_click', 'payment_submitted')
        GROUP BY src, event_name
      `)
      .all();
    for (const r of evtBySrc) {
      const item = ensureSrc(r.src);
      if (r.event_name === 'pack_click') item.packClicks += Number(r.uniq || 0);
      if (r.event_name === 'proceed_to_pay') item.proceedToPay += Number(r.uniq || 0);
      if (r.event_name === 'i_have_paid_click') item.iHavePaidClicks += Number(r.uniq || 0);
      if (r.event_name === 'payment_submitted') item.submittedOrders += Number(r.uniq || 0);
    }

    const ordBySrc = db
      .prepare(`
        SELECT COALESCE(NULLIF(traffic_source, ''), 'direct') AS src,
               COUNT(*) AS total_orders,
               SUM(CASE WHEN payment_status = 'paid' AND total_cents > 0 THEN 1 ELSE 0 END) AS paid_orders
        FROM orders
        GROUP BY src
      `)
      .all();
    for (const r of ordBySrc) {
      const item = ensureSrc(r.src);
      item.approvedPaidOrders += Number(r.paid_orders || 0);
    }

    const bySource = Array.from(sourceMap.values()).sort((a, b) => b.visits - a.visits);

    return {
      visits,
      funnel,
      byBundle,
      bySource,
    };
  }

  function close() {
    db.close();
  }

  return {
    rawDb: db,
    dbPath,
    isPersistent,
    createQrs,
    createOrderWithQrs,
    getOrderById,
    findOrderByIdAndEmail,
    updateOrderFulfillment,
    approveOrder,
    rejectOrder,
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
    recordEvent,
    getVisitStats,
    getAnalyticsDashboard,
    close,
  };
}

module.exports = { createStore, generateQrId };
