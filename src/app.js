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
:root{--void:#05070c;--card:rgba(13,18,32,.92);--blue:#2b59ff;--blue-s:#60a5fa;--lime:#c4ff00;--txt:#f8fafc;--mut:#8b9bb4;--err:#ff3b5c}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--void);color:var(--txt);padding:16px;min-height:100vh;display:flex;align-items:center;justify-content:center;overflow-x:hidden}
.grid{position:fixed;inset:0;z-index:-2;background-image:linear-gradient(rgba(43,89,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(43,89,255,.07) 1px,transparent 1px);background-size:36px 36px;mask-image:radial-gradient(circle at 50% 30%,#000 30%,transparent 80%)}
.glow{position:fixed;width:360px;height:360px;border-radius:999px;filter:blur(100px);z-index:-1;opacity:.45;pointer-events:none}
.g1{background:rgba(43,89,255,.55);top:-120px;left:-80px}
.g2{background:rgba(196,255,0,.22);bottom:-120px;right:-80px}
.wrap{width:100%;max-width:430px;animation:rise .45s cubic-bezier(.22,1,.36,1) both}
@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
.card{background:var(--card);backdrop-filter:blur(16px);border-radius:22px;padding:22px;border:1px solid rgba(43,89,255,.28);box-shadow:0 24px 60px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.07)}
.top{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800;letter-spacing:.7px;color:var(--mut);margin-bottom:14px}
.pill{padding:4px 10px;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:.6px}
.pill.perm{background:rgba(43,89,255,.2);color:var(--blue-s);border:1px solid rgba(96,165,250,.35)}
.pill.temp{background:rgba(196,255,0,.14);color:var(--lime);border:1px solid rgba(196,255,0,.38)}
.pill.exp{background:rgba(255,59,92,.18);color:#ff7a92;border:1px solid rgba(255,59,92,.4)}
.hud{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.reticle{width:46px;height:46px;border-radius:13px;border:1.5px solid var(--blue);background:rgba(43,89,255,.12);position:relative;display:grid;place-items:center;overflow:hidden;flex-shrink:0}
.reticle::after{content:'';position:absolute;left:4px;right:4px;height:2px;background:var(--lime);box-shadow:0 0 8px var(--lime);animation:scan 2s ease-in-out infinite}
@keyframes scan{0%,100%{top:6px}50%{top:38px}}
h1{font-size:21px;font-weight:900;margin:0;letter-spacing:-.4px}
.sub{font-size:12px;color:var(--mut);margin:3px 0 0}
.plate{font-size:26px;font-weight:900;letter-spacing:2px;font-family:monospace;background:#05070c;border:1.5px solid var(--blue);color:#fff;padding:12px 14px;border-radius:14px;text-align:center;margin:14px 0;box-shadow:0 0 26px rgba(43,89,255,.22)}
.timer{display:flex;justify-content:space-between;align-items:center;background:rgba(196,255,0,.09);border:1px solid rgba(196,255,0,.3);color:var(--lime);padding:10px 12px;border-radius:12px;font-size:12px;font-weight:700;margin:10px 0 14px}
label{display:block;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;margin:11px 0 5px;color:var(--mut)}
input{width:100%;padding:12px 13px;background:#05070c;border:1px solid rgba(148,163,184,.24);border-radius:11px;color:#fff;font-size:15px;outline:none;transition:border-color .2s,box-shadow .2s}
input:focus{border-color:var(--lime);box-shadow:0 0 0 3px rgba(196,255,0,.18)}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.chip{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:#e2e8f0;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;transition:all .2s}
.chip.sel{background:var(--lime);color:var(--void);border-color:var(--lime)}
.btn{width:100%;border:0;border-radius:13px;padding:14px 16px;font-size:15px;font-weight:800;cursor:pointer;margin-top:11px;display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;transition:transform .16s,box-shadow .2s}
.btn:active{transform:scale(.97)}
.btn-lime{background:var(--lime);color:var(--void);box-shadow:0 10px 28px rgba(196,255,0,.28)}
.btn-lime.pulse{animation:ctaPulse 2.2s infinite}
@keyframes ctaPulse{0%{box-shadow:0 0 0 0 rgba(196,255,0,.5)}70%{box-shadow:0 0 0 14px rgba(196,255,0,0)}100%{box-shadow:0 0 0 0 rgba(196,255,0,0)}}
.btn-blue{background:linear-gradient(135deg,#2563eb,#3b82f6);color:#fff;box-shadow:0 8px 22px rgba(43,89,255,.35)}
.btn-emg{background:rgba(255,59,92,.16);border:1px solid rgba(255,59,92,.55);color:#ff859a}
.box{padding:12px;border-radius:12px;font-size:13px;margin-top:12px;line-height:1.45}
.box-err{background:rgba(255,59,92,.14);border:1px solid rgba(255,59,92,.45);color:#fecdd3}
.box-ok{background:rgba(196,255,0,.1);border:1px solid rgba(196,255,0,.38);color:#ecfccb}
.box-info{background:rgba(43,89,255,.12);border:1px solid rgba(43,89,255,.35);color:#dbeafe}
.foot{text-align:center;font-size:10px;letter-spacing:1px;text-transform:uppercase;color:var(--mut);margin-top:14px}
</style>
</head>
<body>
<div class="grid"></div>
<div class="glow g1"></div>
<div class="glow g2"></div>
<div class="wrap">
  <div class="card" id="app">Loading...</div>
  <div class="foot">Privacy Shield Active • Zero Number Exposed</div>
</div>
<script>
const D=${JSON.stringify(payload)};
const $=id=>document.getElementById(id),root=$("app");
function esc(s){return String(s||"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
async function post(url,body){const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const j=await r.json();return{ok:r.ok,j};}

const qrSvg='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/></svg>';

function render(){
  if(!D.found){
    root.innerHTML='<h1>Invalid QR</h1><p class="sub">Sticker not recognized.</p>';
    return;
  }
  const isTemp=D.qrType==="temporary";
  const badge=D.status==="expired"?'<span class="pill exp">EXPIRED</span>':isTemp?'<span class="pill temp">TEMPORARY</span>':'<span class="pill perm">PERMANENT</span>';
  const top='<div class="top"><span>VEHICLE QR</span>'+badge+'</div>';

  if(D.status==="expired"){
    root.innerHTML=top+
      '<div class="hud"><div class="reticle" style="border-color:var(--err)"><span style="color:var(--err);font-weight:900">!</span></div><div><h1>Temporary QR Expired</h1><p class="sub">Validity ended</p></div></div>'+
      '<div class="box box-err"><b>यह Temporary QR था (समय समाप्त हो चुका है)।</b><br/>अगर आपको Permanent QR चाहिए तो <b>${PERMANENT_CONTACT_NUMBER}</b> पर संपर्क करें।</div>'+
      '<a class="btn btn-lime pulse" href="tel:+91${PERMANENT_CONTACT_NUMBER}">Call ${PERMANENT_CONTACT_NUMBER} for Permanent QR</a>';
    return;
  }

  if(D.status==="unclaimed"&&!isTemp){
    root.innerHTML=top+
      '<div class="hud"><div class="reticle">'+qrSvg+'</div><div><h1>Claim Permanent QR</h1><p class="sub">One-time vehicle link</p></div></div>'+
      '<form id="permForm">'+
      '<label>Vehicle Number *</label><input id="vehicleNumber" required placeholder="MH12AB1234" style="text-transform:uppercase"/>'+
      '<label>Mobile Number *</label><input id="mobileNumber" type="tel" required placeholder="10-digit mobile"/>'+
      '<label>Alternate Number</label><input id="altNumber" type="tel" placeholder="Optional"/>'+
      '<label>Emergency Number</label><input id="emergencyNumber" type="tel" placeholder="Optional"/>'+
      '<button type="submit" class="btn btn-lime">Activate QR</button><div id="msg"></div></form>';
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
      '<div class="hud"><div class="reticle">'+qrSvg+'</div><div><h1>Activate Temporary QR</h1><p class="sub">Auto-expires on timer</p></div></div>'+
      '<form id="tempForm">'+
      '<label>Mobile Number *</label><input id="tMobile" type="tel" required placeholder="10-digit mobile"/>'+
      '<label>Alternate Number</label><input id="tAlt" type="tel" placeholder="Optional"/>'+
      '<label>Expiry Hours *</label>'+
      '<div class="chips" id="hrChips">'+hrs+'</div>'+
      '<input id="tHours" type="number" step="any" min="0.1" max="720" value="4" required/>'+
      '<button type="submit" class="btn btn-lime">Start Timed QR</button><div id="msg"></div></form>';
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
  const expBox=isTemp&&D.expiresAt?'<div class="timer"><span>VALID UNTIL</span><span>'+esc(new Date(D.expiresAt).toLocaleString())+'</span></div>':"";
  root.innerHTML=top+
    '<div class="hud"><div class="reticle">'+qrSvg+'</div><div><h1>'+(isTemp?'Temporary Contact':'Contact Owner')+'</h1><p class="sub">1-tap private dialer</p></div></div>'+
    plate+expBox+
    '<button class="btn btn-lime pulse" id="callMain">'+(isTemp?'Call Primary':'Call Owner')+'</button>'+
    (D.hasAlt?'<button class="btn btn-blue" id="callAlt">Call Alternate</button>':'')+
    (D.hasEmergency?'<button class="btn btn-emg" id="callEmg">Emergency Call</button>':'')+
    '<div id="callOut"></div>';

  async function dial(targetType){
    const out=$("callOut");
    out.innerHTML='<div class="box box-info">Connecting...</div>';
    const {ok,j}=await post("/api/q/"+encodeURIComponent(D.id)+"/call",{targetType});
    if(!ok){
      if(j.reason==="expired"){D.status="expired";render();return;}
      out.innerHTML='<div class="box box-err">'+esc(j.error||"Call failed")+'</div>';
      return;
    }
    out.innerHTML='<div class="box box-ok">Dialer ready <a class="btn btn-lime" href="'+esc(j.dialUri)+'">Tap to Call</a></div>';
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
          <span>VEHICLE QR</span>
          <span class="badge">${isTemp ? 'TEMPORARY QR' : 'PERMANENT QR'}</span>
        </div>
        <div class="qr">${svg}</div>
        <div class="cta">SCAN TO CALL ${isTemp ? 'CONTACT' : 'OWNER'}</div>
        <div class="meta">${escapeHtml(q.id)}${q.vehicle_number ? ' · ' + escapeHtml(q.vehicle_number) : ''}</div>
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
body{margin:0;font-family:system-ui,Arial,sans-serif;background:#05070c;color:#f8fafc}
.bar{position:sticky;top:0;background:#0b0f1a;border-bottom:1px solid rgba(43,89,255,.35);padding:12px 18px;display:flex;justify-content:space-between;align-items:center}
.bar button{background:#c4ff00;color:#05070c;border:0;border-radius:9px;padding:9px 16px;font-weight:800;cursor:pointer}
.grid{max-width:960px;margin:18px auto;padding:12px;display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.sticker{background:#fff;color:#05070c;border:2.5px solid #2b59ff;border-radius:16px;padding:12px;text-align:center;page-break-inside:avoid}
.sticker.temp{border-style:dashed;border-color:#05070c}
.head{display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:900;margin-bottom:6px}
.badge{background:#2b59ff;color:#fff;padding:2px 8px;border-radius:999px}
.sticker.temp .badge{background:#c4ff00;color:#05070c}
.qr{width:170px;height:170px;margin:0 auto}
.qr svg{width:100%;height:100%}
.cta{margin-top:6px;background:#05070c;color:#c4ff00;font-size:11px;font-weight:900;padding:5px;border-radius:7px;letter-spacing:.4px}
.meta{margin-top:6px;font-size:10px;font-family:monospace;color:#334155}
@media print{body{background:#fff;color:#000}.bar{display:none}.grid{margin:0;padding:6mm;max-width:none}}
</style>
</head>
<body>
<div class="bar">
  <div><b>Sticker Sheet</b> · ${qrs.length} QR(s) · ${escapeHtml(baseUrl)}</div>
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
