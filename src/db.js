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

    CREATE TABLE IF NOT EXISTS qr_codes (
      id TEXT PRIMARY KEY,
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

    CREATE INDEX IF NOT EXISTS idx_qr_type_status ON qr_codes(qr_type, status);
    CREATE INDEX IF NOT EXISTS idx_calls_qr ON call_logs(qr_id, id DESC);
  `);

  function formatRow(row, includeNumbers = false) {
    if (!row) return null;
    let effectiveStatus = row.status;
    if (
      row.qr_type === 'temporary' &&
      row.status === 'active' &&
      row.expires_at &&
      Date.parse(row.expires_at) <= Date.now()
    ) {
      effectiveStatus = 'expired';
    }

    const out = {
      id: row.id,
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
        id, qr_type, status, mobile_number, alt_number, duration_hours, expires_at, created_at, activated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const created = [];
    for (let i = 0; i < count; i += 1) {
      const id = nextUniqueId();
      insert.run(
        id,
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

  function getQrPublic(id) {
    const row = db.prepare('SELECT * FROM qr_codes WHERE id = ?').get(id);
    return formatRow(row, false);
  }

  function getQrInternal(id) {
    const row = db.prepare('SELECT * FROM qr_codes WHERE id = ?').get(id);
    return formatRow(row, true);
  }

  function listQrs({ qrType = '', ids = [] } = {}) {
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
    if (ids.length > 0) {
      clauses.push(`q.id IN (${ids.map(() => '?').join(',')})`);
      params.push(...ids);
    }
    if (clauses.length) {
      sql += ` WHERE ${clauses.join(' AND ')}`;
    }
    sql += ' ORDER BY q.created_at DESC';

    const rows = db.prepare(sql).all(...params);
    return rows.map((r) => formatRow(r, false));
  }

  function activatePermanentQr(id, { vehicleNumber, mobileNumber, altNumber, emergencyNumber }) {
    const existing = getQrInternal(id);
    if (!existing) return { ok: false, reason: 'not_found' };
    if (existing.qr_type !== 'permanent') return { ok: false, reason: 'wrong_type' };
    if (existing.status !== 'unclaimed') return { ok: false, reason: 'already_claimed' };

    const now = new Date().toISOString();
    const info = db
      .prepare(`
        UPDATE qr_codes
        SET status = 'active',
            vehicle_number = ?,
            mobile_number = ?,
            alt_number = ?,
            emergency_number = ?,
            activated_at = ?
        WHERE id = ? AND status = 'unclaimed'
      `)
      .run(
        normalizeVehicleNumber(vehicleNumber),
        mobileNumber,
        altNumber || null,
        emergencyNumber || null,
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

  function close() {
    db.close();
  }

  return {
    rawDb: db,
    createQrs,
    getQrPublic,
    getQrInternal,
    listQrs,
    activatePermanentQr,
    activateTemporaryQr,
    resetQr,
    deleteQr,
    recordCall,
    listRecentCalls,
    close,
  };
}

module.exports = { createStore, generateQrId };
