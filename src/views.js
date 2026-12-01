const QRCode = require('qrcode');
const { renderStickerSvg } = require('./sticker');

const PERMANENT_CONTACT_NUMBER = '9084718407';

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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
.foot a{color:var(--blue-s);text-decoration:none}
</style>
</head>
<body>
<div class="grid"></div>
<div class="glow g1"></div>
<div class="glow g2"></div>
<div class="wrap">
  <div class="card" id="app">Loading...</div>
  <div class="foot">Vehicle QR Calling • 1-Tap Direct Call · <a href="/">Get Your Sticker</a></div>
</div>
<script>
const D=${JSON.stringify(payload)};
const $=id=>document.getElementById(id),root=$("app");
function esc(s){return String(s||"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
async function post(url,body){const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const j=await r.json();return{ok:r.ok,j};}
const qrSvg='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/></svg>';

function render(){
  if(!D.found){
    root.innerHTML='<h1>Invalid QR</h1><p class="sub">Sticker not recognized.</p><a class="btn btn-lime" href="/">Visit Store</a>';
    return;
  }
  const isTemp=D.qrType==="temporary";
  const badge=D.status==="expired"?'<span class="pill exp">EXPIRED</span>':isTemp?'<span class="pill temp">TEMPORARY</span>':'<span class="pill perm">PERMANENT</span>';
  const top='<div class="top"><span>VEHICLE QR</span>'+badge+'</div>';

  if(D.status==="expired"){
    root.innerHTML=top+
      '<div class="hud"><div class="reticle" style="border-color:var(--err)"><span style="color:var(--err);font-weight:900">!</span></div><div><h1>'+(isTemp?'Temporary QR Expired':'Plan Expired')+'</h1><p class="sub">Validity ended</p></div></div>'+
      '<div class="box box-err"><b>इस QR की समय सीमा समाप्त हो चुकी है।</b><br/>अगर आपको Lifetime Permanent QR चाहिए तो <b>${PERMANENT_CONTACT_NUMBER}</b> पर संपर्क करें।</div>'+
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
  const expBox=D.expiresAt?'<div class="timer"><span>VALID UNTIL</span><span>'+esc(new Date(D.expiresAt).toLocaleString())+'</span></div>':"";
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

async function renderOrderHubHtml({ order, qrs, baseUrl }) {
  const stickerCards = [];
  for (let i = 0; i < qrs.length; i += 1) {
    const q = qrs[i];
    const scanUrl = `${baseUrl}/q/${q.id}`;
    const svg = renderStickerSvg(scanUrl, {
      id: q.id,
      qrType: q.qr_type,
      vehicleNumber: q.vehicle_number,
    });
    stickerCards.push(`
      <div class="sticker-card">
        <div class="sc-top">
          <span>#${i + 1} · <code>${escapeHtml(q.id)}</code></span>
          <span class="pill ${q.qr_type === 'temporary' ? 'pill-lime' : 'pill-blue'}">${escapeHtml(q.qr_type.toUpperCase())}</span>
        </div>
        <div class="qr-box" id="svgWrap-${escapeHtml(q.id)}">${svg}</div>
        <div class="sc-actions">
          <a class="btn btn-lime btn-sm js-dl-png" data-qrid="${escapeHtml(q.id)}" href="/api/qrs/${encodeURIComponent(q.id)}/download?format=png" download="sticker-${escapeHtml(q.id)}.png">Download PNG</a>
          <a class="btn btn-blue btn-sm" href="/api/qrs/${encodeURIComponent(q.id)}/download?format=svg" download="sticker-${escapeHtml(q.id)}.svg">SVG</a>
          <a class="btn btn-ghost btn-sm" href="/q/${encodeURIComponent(q.id)}" target="_blank">Claim / Scan</a>
        </div>
      </div>
    `);
  }

  const totalInr = (order.total_cents / 100).toFixed(0);
  const printUrl = `/print?orderId=${encodeURIComponent(order.id)}&token=${encodeURIComponent(order.access_token)}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Order ${escapeHtml(order.id)} — Download Your Stickers</title>
<style>
:root{--void:#05070c;--card:rgba(13,18,32,.9);--blue:#2b59ff;--blue-s:#60a5fa;--lime:#c4ff00;--txt:#f8fafc;--mut:#8b9bb4}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--void);color:var(--txt);min-height:100vh;padding:18px}
.grid-bg{position:fixed;inset:0;z-index:-2;background-image:linear-gradient(rgba(43,89,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(43,89,255,.06) 1px,transparent 1px);background-size:40px 40px}
.wrap{max-width:960px;margin:10px auto}
.topbar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:18px}
.card{background:var(--card);border:1px solid rgba(43,89,255,.28);border-radius:20px;padding:22px;margin-bottom:18px}
.pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800}
.pill-lime{background:rgba(196,255,0,.16);color:var(--lime);border:1px solid rgba(196,255,0,.38)}
.pill-blue{background:rgba(43,89,255,.2);color:var(--blue-s);border:1px solid rgba(96,165,250,.35)}
.meta-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:14px 0}
.meta-box{background:#060911;border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:11px 13px}
.meta-box .k{font-size:10px;text-transform:uppercase;letter-spacing:.9px;color:var(--mut);font-weight:700}
.meta-box .v{font-size:15px;font-weight:800;margin-top:3px}
.stickers{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
.sticker-card{background:#090d18;border:1px solid rgba(43,89,255,.25);border-radius:16px;padding:14px;text-align:center}
.sc-top{display:flex;justify-content:space-between;align-items:center;font-size:12px;margin-bottom:10px}
.qr-box{width:220px;margin:0 auto 12px;border-radius:14px;overflow:hidden}
.qr-box svg{width:100%;height:auto;display:block}
.sc-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.btn{border:0;border-radius:10px;padding:9px 14px;font-size:13px;font-weight:800;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
.btn-sm{padding:6px 10px;font-size:12px;border-radius:8px}
.btn-lime{background:var(--lime);color:var(--void)}
.btn-blue{background:var(--blue);color:#fff}
.btn-ghost{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.14)}
</style>
</head>
<body>
<div class="grid-bg"></div>
<div class="wrap">
  <div class="topbar">
    <div>
      <span class="pill pill-lime">STICKERS READY TO DOWNLOAD</span>
      <h1 style="margin:6px 0 2px;font-size:24px;">Order ${escapeHtml(order.id)}</h1>
      <div style="font-size:12px;color:var(--mut);">Download PNG / SVG or print your A4 sheet. Scan any sticker once to activate emergency details.</div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <a class="btn btn-lime" href="${printUrl}" target="_blank">Print Full Sheet (PDF)</a>
      <a class="btn btn-ghost" href="/">Back to Store</a>
    </div>
  </div>

  <div class="card">
    <div class="meta-grid">
      <div class="meta-box"><div class="k">Pack</div><div class="v">${escapeHtml(order.bundle_name)} (${order.quantity} QR)</div></div>
      <div class="meta-box"><div class="k">Paid</div><div class="v" style="color:var(--lime);">${Number(totalInr) === 0 ? '₹0 FREE' : `₹${totalInr}`}</div></div>
      <div class="meta-box"><div class="k">QR Mode</div><div class="v">${escapeHtml(String(order.qr_type || '').toUpperCase())}</div></div>
      <div class="meta-box"><div class="k">Status</div><div class="v">DIGITAL READY</div></div>
    </div>
    ${
      order.custom_note
        ? `<div style="font-size:12px;color:#cbd5e1;margin-top:8px;">Custom Requirement: <b>${escapeHtml(order.custom_note)}</b></div>`
        : ''
    }
  </div>

  <div class="stickers">${stickerCards.join('')}</div>
</div>
<script>
document.querySelectorAll('.js-dl-png').forEach((link) => {
  link.addEventListener('click', (e) => {
    const id = link.dataset.qrid;
    const svgEl = document.querySelector('#svgWrap-' + id + ' svg');
    if (!svgEl) return;
    e.preventDefault();
    const xml = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 1520;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) { window.location.href = link.href; return; }
        const dlUrl = URL.createObjectURL(pngBlob);
        const a = document.createElement('a');
        a.href = dlUrl;
        a.download = 'sticker-' + id + '.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
      }, 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); window.location.href = link.href; };
    img.src = url;
  });
});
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
        <div class="emg-head">EMERGENCY?</div>
        <div class="qr">${svg}</div>
        <div class="cta-main">Inform Owner / Family Members</div>
        <div class="cta-sub">Open camera, scan it, call owner / family member.</div>
        <div class="meta">${escapeHtml(q.id)}${q.vehicle_number ? ' · ' + escapeHtml(q.vehicle_number) : ''}${isTemp ? ' · TEMP' : ''}</div>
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
.sticker{background:#fff;color:#05070c;border:2.5px solid #0f172a;border-radius:16px;padding:14px 12px;text-align:center;page-break-inside:avoid}
.sticker.temp{border-style:dashed;border-color:#05070c}
.emg-head{color:#dc2626;font-size:22px;font-weight:900;letter-spacing:.6px;margin-bottom:6px;line-height:1.1}
.qr{width:170px;height:170px;margin:0 auto}
.qr svg{width:100%;height:100%}
.cta-main{margin-top:8px;color:#05070c;font-size:13px;font-weight:900;line-height:1.25}
.cta-sub{margin-top:4px;color:#475569;font-size:9.5px;font-weight:600;line-height:1.3}
.meta{margin-top:7px;padding-top:5px;border-top:1px solid #e2e8f0;font-size:9.5px;font-family:monospace;color:#64748b}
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

module.exports = {
  renderScanPageHtml,
  renderOrderHubHtml,
  renderPrintSheetHtml,
};
