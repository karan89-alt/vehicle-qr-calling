const path = require('node:path');
const express = require('express');
const QRCode = require('qrcode');
const { createStore } = require('./db');
const { isValidPhone, normalizePhone } = require('./phone');

const PERMANENT_CONTACT_NUMBER = '9084718407';

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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

function renderScanPageHtml(qr) {
  const payload = qr
    ? {
        found: true,
        id: qr.id,
        qrType: qr.qr_type,
        status: qr.status,
        vehicleNumber: qr.vehicle_number,
        hasAlt: qr.has_alt,
        hasEmergency: qr.has_emergency,
        expiresAt: qr.expires_at,
      }
    : { found: false };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Vehicle QR Calling</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f1f5f9;color:#0f172a;padding:14px}
.wrap{max-width:440px;margin:12px auto}
.card{background:#fff;border-radius:16px;padding:20px;box-shadow:0 8px 24px rgba(15,23,42,.08);border:1px solid #e2e8f0}
.top{display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;color:#475569;margin-bottom:10px}
.pill{padding:3px 9px;border-radius:999px;font-size:11px;background:#dbeafe;color:#1d4ed8}
.pill.temp{background:#fef3c7;color:#92400e}
.pill.exp{background:#fee2e2;color:#b91c1c}
.pill.ok{background:#dcfce7;color:#15803d}
h1{font-size:20px;margin:0 0 6px}
.sub{font-size:13px;color:#475569;margin:0 0 14px;line-height:1.45}
.plate{font-size:24px;font-weight:800;letter-spacing:1.2px;background:#0f172a;color:#fff;padding:10px 14px;border-radius:10px;text-align:center;margin:10px 0 14px}
label{display:block;font-size:12px;font-weight:600;margin:10px 0 4px;color:#334155}
input{width:100%;padding:11px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:15px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.chip{border:1px solid #cbd5e1;background:#f8fafc;border-radius:999px;padding:6px 11px;font-size:12px;font-weight:600;cursor:pointer}
.chip.sel{background:#b45309;color:#fff;border-color:#b45309}
.btn{width:100%;border:0;border-radius:12px;padding:14px 16px;font-size:16px;font-weight:700;cursor:pointer;margin-top:10px;display:block;text-align:center;text-decoration:none}
.btn-call{background:#16a34a;color:#fff}
.btn-alt{background:#0284c7;color:#fff}
.btn-emg{background:#dc2626;color:#fff}
.btn-pri{background:#1d4ed8;color:#fff}
.box{padding:12px;border-radius:10px;font-size:13px;margin-top:10px;line-height:1.45}
.box-info{background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a}
.box-err{background:#fef2f2;border:1px solid #fecaca;color:#991b1b}
.box-ok{background:#f0fdf4;border:1px solid #bbf7d0;color:#166534}
.foot{text-align:center;font-size:11px;color:#64748b;margin-top:12px}
</style>
</head>
<body>
<div class="wrap">
  <div class="card" id="app">Loading...</div>
  <div class="foot">Vehicle QR Calling • Privacy Protected</div>
</div>
<script>
const D=${JSON.stringify(payload)};
const $=id=>document.getElementById(id),root=$("app");
function esc(s){return String(s||"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
async function post(url,body){const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const j=await r.json();return{ok:r.ok,j};}

function render(){
  if(!D.found){
    root.innerHTML='<h1>Invalid QR Code</h1><p class="sub">This QR sticker is not in our system.</p>';
    return;
  }
  const isTemp=D.qrType==="temporary";
  const badge=D.status==="expired"?'<span class="pill exp">TEMPORARY EXPIRED</span>':isTemp?'<span class="pill temp">TEMPORARY QR</span>':'<span class="pill ok">PERMANENT QR</span>';
  const top='<div class="top"><span>Vehicle QR Calling</span>'+badge+'</div>';

  if(D.status==="expired"){
    root.innerHTML=top+
      '<h1>Temporary QR Expired</h1>'+
      '<div class="box box-err"><b>यह Temporary QR था (समय समाप्त हो चुका है)।</b><br/>अगर आपको Permanent QR चाहिए तो <b>${PERMANENT_CONTACT_NUMBER}</b> पर संपर्क करें।</div>'+
      '<p class="sub" style="margin-top:10px;">This was a Temporary QR and its validity hours have ended. For a Permanent QR, contact <b>${PERMANENT_CONTACT_NUMBER}</b>.</p>'+
      '<a class="btn btn-call" href="tel:+91${PERMANENT_CONTACT_NUMBER}">Call ${PERMANENT_CONTACT_NUMBER} for Permanent QR</a>';
    return;
  }

  if(D.status==="unclaimed"&&!isTemp){
    root.innerHTML=top+
      '<h1>Register Permanent Vehicle QR</h1>'+
      '<p class="sub">First-time scan: enter your vehicle details once to activate calling.</p>'+
      '<form id="permForm">'+
      '<label>Vehicle Number / गाड़ी नंबर *</label><input id="vehicleNumber" required placeholder="e.g. MH12AB1234" style="text-transform:uppercase"/>'+
      '<label>Mobile Number / मोबाइल नंबर *</label><input id="mobileNumber" type="tel" required placeholder="10-digit mobile"/>'+
      '<label>Alternate Number (Optional)</label><input id="altNumber" type="tel" placeholder="Optional alternate number"/>'+
      '<label>Emergency Number (Optional / इमरजेंसी नंबर)</label><input id="emergencyNumber" type="tel" placeholder="Optional emergency contact"/>'+
      '<button type="submit" class="btn btn-pri">Save & Activate QR</button><div id="msg"></div></form>';
    $("permForm").onsubmit=async e=>{
      e.preventDefault();
      const body={
        vehicleNumber:$("vehicleNumber").value,
        mobileNumber:$("mobileNumber").value,
        altNumber:$("altNumber").value,
        emergencyNumber:$("emergencyNumber").value
      };
      const {ok,j}=await post("/api/q/"+encodeURIComponent(D.id)+"/activate-permanent",body);
      if(!ok){$("msg").innerHTML='<div class="box box-err">'+esc(j.error||"Failed")+'</div>';return;}
      D.status="active";D.vehicleNumber=j.qr.vehicle_number;D.hasAlt=j.qr.has_alt;D.hasEmergency=j.qr.has_emergency;render();
    };
    return;
  }

  if(D.status==="unclaimed"&&isTemp){
    const hrs=[1,2,4,8,12,24,48].map(h=>'<span class="chip'+(h===4?' sel':'')+'" data-h="'+h+'">'+h+'h</span>').join('');
    root.innerHTML=top+
      '<h1>Activate Temporary QR</h1>'+
      '<p class="sub">First-time scan: enter mobile number, optional alternate number & expiry hours.</p>'+
      '<form id="tempForm">'+
      '<label>Mobile Number / मोबाइल नंबर *</label><input id="tMobile" type="tel" required placeholder="10-digit mobile"/>'+
      '<label>Alternate Number (Optional)</label><input id="tAlt" type="tel" placeholder="Optional alternate number"/>'+
      '<label>Expiry Hours / कितने घंटे के लिए चालू रखें *</label>'+
      '<div class="chips" id="hrChips">'+hrs+'</div>'+
      '<input id="tHours" type="number" step="any" min="0.1" max="720" value="4" required/>'+
      '<button type="submit" class="btn btn-pri">Activate Temporary QR</button><div id="msg"></div></form>';
    document.querySelectorAll("#hrChips .chip").forEach(el=>{
      el.onclick=()=>{
        document.querySelectorAll("#hrChips .chip").forEach(c=>c.classList.remove("sel"));
        el.classList.add("sel");
        $("tHours").value=el.dataset.h;
      };
    });
    $("tempForm").onsubmit=async e=>{
      e.preventDefault();
      const body={
        mobileNumber:$("tMobile").value,
        altNumber:$("tAlt").value,
        durationHours:Number($("tHours").value)
      };
      const {ok,j}=await post("/api/q/"+encodeURIComponent(D.id)+"/activate-temporary",body);
      if(!ok){$("msg").innerHTML='<div class="box box-err">'+esc(j.error||"Failed")+'</div>';return;}
      D.status="active";D.hasAlt=j.qr.has_alt;D.expiresAt=j.qr.expires_at;render();
    };
    return;
  }

  const plate=D.vehicleNumber?'<div class="plate">'+esc(D.vehicleNumber)+'</div>':"";
  const expBox=isTemp&&D.expiresAt?'<div class="box box-info">Temporary QR valid until: <b>'+esc(new Date(D.expiresAt).toLocaleString())+'</b></div>':"";
  root.innerHTML=top+
    '<h1>'+(isTemp?'Call Temporary Parking Contact':'Call Vehicle Owner')+'</h1>'+
    '<p class="sub">Numbers stay hidden on this page. Tap a button below to call.</p>'+
    plate+expBox+
    '<button class="btn btn-call" id="callMain">'+(isTemp?'Call Primary Number':'Call Owner')+'</button>'+
    (D.hasAlt?'<button class="btn btn-alt" id="callAlt">Call Alternate Number</button>':'')+
    (D.hasEmergency?'<button class="btn btn-emg" id="callEmg">Emergency Call</button>':'')+
    '<div id="callOut"></div>';

  async function dial(targetType){
    const out=$("callOut");
    out.innerHTML='<div class="box box-info">Connecting call...</div>';
    const {ok,j}=await post("/api/q/"+encodeURIComponent(D.id)+"/call",{targetType});
    if(!ok){
      if(j.reason==="expired"){D.status="expired";render();return;}
      out.innerHTML='<div class="box box-err">'+esc(j.error||"Call failed")+'</div>';
      return;
    }
    out.innerHTML='<div class="box box-ok">Opening phone dialer... <a class="btn btn-call" href="'+esc(j.dialUri)+'">Tap Here if Dialer Didn&#39;t Open</a></div>';
    window.location.href=j.dialUri;
  }
  $("callMain").onclick=()=>dial("primary");
  if($("callAlt")) $("callAlt").onclick=()=>dial("alt");
  if($("callEmg")) $("callEmg").onclick=()=>dial("emergency");
}
render();
</script>
</body>
</html>`;
}

async function renderPrintSheetHtml(qrs, baseUrl) {
  const cards = [];
  for (const q of qrs) {
    const scanUrl = `${baseUrl}/q/${q.id}`;
    const svg = await QRCode.toString(scanUrl, { type: 'svg', margin: 1, width: 190 });
    const isTemp = q.qr_type === 'temporary';
    cards.push(`
      <div class="sticker ${isTemp ? 'temp' : 'perm'}">
        <div class="head">
          <span>VEHICLE QR CALLING</span>
          <span class="badge">${isTemp ? 'TEMPORARY QR' : 'PERMANENT QR'}</span>
        </div>
        <div class="qr">${svg}</div>
        <div class="cta">SCAN TO CALL ${isTemp ? 'PARKING CONTACT' : 'VEHICLE OWNER'}</div>
        <div class="meta">ID: ${escapeHtml(q.id)}${q.vehicle_number ? ' • ' + escapeHtml(q.vehicle_number) : ''}</div>
      </div>
    `);
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Print QR Stickers</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,Arial,sans-serif;background:#f1f5f9;color:#0f172a}
.bar{position:sticky;top:0;background:#0f172a;color:#fff;padding:12px 18px;display:flex;justify-content:space-between;align-items:center}
.bar button{background:#2563eb;color:#fff;border:0;border-radius:8px;padding:9px 16px;font-weight:700;cursor:pointer}
.grid{max-width:960px;margin:18px auto;padding:12px;display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.sticker{background:#fff;border:2px solid #0f172a;border-radius:14px;padding:12px;text-align:center;page-break-inside:avoid}
.sticker.temp{border-style:dashed;border-color:#b45309}
.head{display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:800;margin-bottom:6px}
.badge{background:#1e3a8a;color:#fff;padding:2px 7px;border-radius:999px}
.sticker.temp .badge{background:#b45309}
.qr{width:170px;height:170px;margin:0 auto}
.qr svg{width:100%;height:100%}
.cta{margin-top:6px;background:#0f172a;color:#fff;font-size:11px;font-weight:800;padding:5px;border-radius:6px}
.sticker.temp .cta{background:#92400e}
.meta{margin-top:6px;font-size:10px;font-family:monospace;color:#334155}
@media print{body{background:#fff}.bar{display:none}.grid{margin:0;padding:6mm;max-width:none}}
</style>
</head>
<body>
<div class="bar">
  <div><b>QR Sticker Print Sheet</b> • ${qrs.length} sticker(s) • ${escapeHtml(baseUrl)}</div>
  <button onclick="window.print()">Print / Save PDF</button>
</div>
<div class="grid">${cards.join('')}</div>
</body>
</html>`;
}

function createApp({ dbPath } = {}) {
  const store = createStore(dbPath);
  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
  });

  app.get('/', (_req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
  });

  app.get('/q/:id', (req, res) => {
    const qr = store.getQrPublic(req.params.id);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(renderScanPageHtml(qr));
  });

  app.get('/print', async (req, res) => {
    const ids = req.query.ids
      ? String(req.query.ids)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const qrType = req.query.type ? String(req.query.type) : '';
    const qrs = store.listQrs({ qrType, ids });
    const baseUrl = resolveBaseUrl(req);
    const html = await renderPrintSheetHtml(qrs, baseUrl);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  });

  app.get('/api/qrs', (req, res) => {
    const qrType = req.query.type ? String(req.query.type) : '';
    const qrs = store.listQrs({ qrType });
    const calls = store.listRecentCalls(40);
    res.json({ qrs, calls, baseUrl: resolveBaseUrl(req) });
  });

  app.post('/api/qrs/permanent', (req, res) => {
    const quantity = req.body?.quantity ?? 1;
    const created = store.createQrs({ qrType: 'permanent', quantity });
    res.status(201).json({ qrs: created, baseUrl: resolveBaseUrl(req) });
  });

  app.post('/api/qrs/temporary', (req, res) => {
    const { quantity = 1, mobileNumber = '', altNumber = '', durationHours = '' } = req.body || {};

    let normMobile = null;
    let normAlt = null;
    let hrs = null;

    if (String(mobileNumber).trim()) {
      if (!isValidPhone(mobileNumber)) {
        return res.status(400).json({ error: 'Enter a valid 10-digit mobile number' });
      }
      normMobile = normalizePhone(mobileNumber);

      if (String(altNumber).trim()) {
        if (!isValidPhone(altNumber)) {
          return res.status(400).json({ error: 'Enter a valid alternate number' });
        }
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
      quantity,
      mobileNumber: normMobile,
      altNumber: normAlt,
      durationHours: hrs,
    });
    return res.status(201).json({ qrs: created, baseUrl: resolveBaseUrl(req) });
  });

  app.get('/api/qrs/export.csv', (req, res) => {
    const qrs = store.listQrs({ qrType: req.query.type ? String(req.query.type) : '' });
    const baseUrl = resolveBaseUrl(req);
    const lines = ['id,type,status,scan_url,vehicle_number,expires_at,created_at'];
    for (const q of qrs) {
      lines.push(
        [q.id, q.qr_type, q.status, `${baseUrl}/q/${q.id}`, q.vehicle_number, q.expires_at || '', q.created_at]
          .map(escapeCsv)
          .join(',')
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="qr-codes.csv"');
    res.send(lines.join('\r\n'));
  });

  app.get('/api/qrs/:id/download', async (req, res) => {
    const qr = store.getQrPublic(req.params.id);
    if (!qr) return res.status(404).json({ error: 'QR not found' });
    const scanUrl = `${resolveBaseUrl(req)}/q/${qr.id}`;
    const format = req.query.format === 'svg' ? 'svg' : 'png';

    if (format === 'svg') {
      const svg = await QRCode.toString(scanUrl, { type: 'svg', margin: 1, width: 360 });
      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Content-Disposition', `attachment; filename="qr-${qr.id}.svg"`);
      return res.send(svg);
    }

    const buf = await QRCode.toBuffer(scanUrl, { margin: 1, width: 500 });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="qr-${qr.id}.png"`);
    return res.send(buf);
  });

  app.post('/api/qrs/:id/reset', (req, res) => {
    if (!store.resetQr(req.params.id)) return res.status(404).json({ error: 'QR not found' });
    return res.json({ ok: true, qr: store.getQrPublic(req.params.id) });
  });

  app.delete('/api/qrs/:id', (req, res) => {
    if (!store.deleteQr(req.params.id)) return res.status(404).json({ error: 'QR not found' });
    return res.json({ ok: true });
  });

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

  app.locals.store = store;
  return app;
}

module.exports = { createApp };
