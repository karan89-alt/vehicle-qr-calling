const QRCode = require('qrcode');
const { renderStickerSvg } = require('./sticker');

const PERMANENT_CONTACT_NUMBER = process.env.SUPPORT_PHONE || '9084718407';
const WHATSAPP_NUMBER = String(process.env.WHATSAPP_NUMBER || '9456161548').replace(/\D/g, '');
const WHATSAPP_E164 = WHATSAPP_NUMBER.length === 10 ? `91${WHATSAPP_NUMBER}` : WHATSAPP_NUMBER;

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
  const isPaid = order.payment_status === 'paid';
  const isPending = order.payment_status === 'pending';
  const isFailed = order.payment_status === 'failed';

  const stickerCards = [];
  if (isPaid) {
    for (let i = 0; i < qrs.length; i += 1) {
      const q = qrs[i];
      const scanUrl = `${baseUrl}/q/${q.id}`;
      const svg = renderStickerSvg(scanUrl, { qrType: q.qr_type });
      stickerCards.push(`
        <div class="sticker-card">
          <div class="sc-top">
            <span>Sticker #${i + 1}</span>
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
  }

  const totalInr = (order.total_cents / 100).toFixed(0);
  const printUrl = `/print?orderId=${encodeURIComponent(order.id)}&token=${encodeURIComponent(order.access_token)}`;
  const statusUrl = `/api/orders/${encodeURIComponent(order.id)}/status?token=${encodeURIComponent(order.access_token)}`;
  const waMessage = `Hi! I have paid ₹${totalInr} via UPI for ParkPlus Order ${order.id} (${order.bundle_name}). My Mobile: ${order.customer_phone || 'N/A'}${order.payment_ref ? ` | Ref: ${order.payment_ref}` : ''}. Please approve and unlock my QR stickers.`;
  const waUrl = `https://wa.me/${WHATSAPP_E164}?text=${encodeURIComponent(waMessage)}`;
  const waSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.27-1.64a11.9 11.9 0 0 0 5.79 1.48h.01c6.57 0 11.92-5.34 11.92-11.92 0-3.18-1.24-6.17-3.47-8.44zm-8.46 18.34h-.01a9.89 9.89 0 0 1-5.04-1.38l-.36-.22-3.72.98.99-3.63-.24-.37a9.9 9.9 0 0 1-1.52-5.28c0-5.46 4.44-9.9 9.91-9.9 2.65 0 5.14 1.03 7.01 2.91a9.84 9.84 0 0 1 2.9 7c0 5.46-4.45 9.89-9.92 9.89zm5.43-7.41c-.3-.15-1.76-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.88.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35z"/></svg>';

  const topPill = isPaid
    ? '<span class="pill pill-lime">STICKERS READY TO DOWNLOAD</span>'
    : isFailed
      ? '<span class="pill pill-err">PAYMENT NOT VERIFIED</span>'
      : '<span class="pill pill-amber">PAYMENT VERIFICATION PENDING</span>';

  const topSub = isPaid
    ? 'Download PNG / SVG or print your A4 sheet. Scan any sticker once to activate emergency details.'
    : isFailed
      ? 'We could not verify this UPI payment. If money was deducted, message us on WhatsApp with your Order ID.'
      : 'Your payment confirmation is received. Wait 2–5 minutes for automatic unlock, or send a WhatsApp message for instant approval.';

  const statusText = isPaid ? 'DIGITAL READY' : isFailed ? 'REJECTED' : 'PENDING APPROVAL';

  const bodySection = isPaid
    ? `<div class="stickers">${stickerCards.join('')}</div>`
    : isPending
      ? `<div class="card pending-card">
          <div class="v-stepper">
            <div class="v-step done"><span class="vn">✓</span><span>Order Placed</span></div>
            <div class="v-step active"><span class="vn">2</span><span>Verifying UPI</span></div>
            <div class="v-step"><span class="vn">3</span><span>Unlock Stickers</span></div>
          </div>
          <div class="pulse-dot"></div>
          <h2 style="margin:12px 0 6px;font-size:21px;">Waiting for Admin Approval</h2>
          <p style="margin:0 0 18px;font-size:13.5px;color:var(--mut);max-width:520px;line-height:1.55;">
            Order <b>${escapeHtml(order.id)}</b> (${escapeHtml(order.customer_phone || 'No phone')}) is in our verification queue.
            Keep this page open — your QR stickers will unlock <b>automatically</b> as soon as ₹${escapeHtml(totalInr)} is confirmed.
          </p>
          <div class="pending-opts">
            <div class="p-opt">
              <div class="p-opt-tag">OPTION 1 · AUTOMATIC</div>
              <strong>Wait 2–5 Minutes Here</strong>
              <span>This page checks automatically every 4 seconds and unlocks your QRs as soon as approved.</span>
              <button type="button" class="btn btn-lime" style="width:100%;margin-top:auto;" onclick="window.location.reload()">Refresh Status Now</button>
            </div>
            <div class="p-opt p-opt-wa">
              <div class="p-opt-tag" style="color:#4ade80;">OPTION 2 · FASTEST APPROVAL</div>
              <strong>Message on WhatsApp</strong>
              <span>Want instant approval? Send your payment screenshot to <b>+91 ${escapeHtml(WHATSAPP_NUMBER)}</b> with your Order ID pre-filled.</span>
              <a class="btn btn-wa" style="width:100%;margin-top:auto;" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener">${waSvg}<span>WhatsApp +91 ${escapeHtml(WHATSAPP_NUMBER)}</span></a>
            </div>
          </div>
          <div id="pollNote" style="margin-top:14px;font-size:11.5px;color:var(--mut);">● Live status active — checking every 4 seconds...</div>
        </div>`
      : `<div class="card pending-card" style="border-color:rgba(255,59,92,.4);">
          <h2 style="margin:0 0 6px;font-size:20px;color:#ff859a;">Payment Not Verified</h2>
          <p style="margin:0 0 16px;font-size:13.5px;color:var(--mut);max-width:480px;">
            Order <b>${escapeHtml(order.id)}</b> could not be verified. If money was deducted from your UPI app, please message us on WhatsApp with your screenshot &amp; Order ID.
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <a class="btn btn-wa" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener">${waSvg}<span>Message on WhatsApp</span></a>
            <a class="btn btn-lime" href="/">Try Again / Back to Store</a>
          </div>
        </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Order ${escapeHtml(order.id)} — ${isPaid ? 'Download Your Stickers' : 'Verification Status'}</title>
<style>
:root{--void:#05070c;--card:rgba(13,18,32,.9);--blue:#2b59ff;--blue-s:#60a5fa;--lime:#c4ff00;--amber:#fbbf24;--wa:#22c55e;--txt:#f8fafc;--mut:#8b9bb4}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--void);color:var(--txt);min-height:100vh;padding:18px}
.grid-bg{position:fixed;inset:0;z-index:-2;background-image:linear-gradient(rgba(43,89,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(43,89,255,.06) 1px,transparent 1px);background-size:40px 40px}
.wrap{max-width:960px;margin:10px auto}
.brand-row{display:flex;align-items:center;gap:9px;margin-bottom:14px;font-weight:800;font-size:15px}
.brand-dot{width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#2b59ff,#c4ff00);color:#05070c;display:grid;place-items:center;font-size:11px;font-weight:900}
.topbar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:18px}
.card{background:var(--card);border:1px solid rgba(43,89,255,.28);border-radius:20px;padding:22px;margin-bottom:18px}
.pending-card{text-align:center;display:flex;flex-direction:column;align-items:center;padding:28px 20px;border-color:rgba(251,191,36,.35)}
.v-stepper{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;max-width:520px;margin-bottom:20px;background:#060911;padding:7px;border-radius:12px;border:1px solid rgba(255,255,255,.08)}
.v-step{display:flex;align-items:center;justify-content:center;gap:6px;padding:6px;border-radius:8px;font-size:11.5px;font-weight:700;color:var(--mut)}
.v-step .vn{width:18px;height:18px;border-radius:999px;display:grid;place-items:center;font-size:10px;font-weight:800;background:rgba(255,255,255,.08)}
.v-step.done{color:var(--lime)}
.v-step.done .vn{background:rgba(196,255,0,.18);color:var(--lime)}
.v-step.active{background:rgba(251,191,36,.14);color:var(--amber)}
.v-step.active .vn{background:var(--amber);color:var(--void)}
.pending-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;width:100%;max-width:680px;text-align:left}
@media(max-width:640px){.pending-opts{grid-template-columns:1fr}}
.p-opt{background:#060911;border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:15px;display:flex;flex-direction:column;gap:8px}
.p-opt-wa{border-color:rgba(34,197,94,.4);background:linear-gradient(155deg,rgba(20,83,45,.22),#060911)}
.p-opt-tag{font-size:10px;font-weight:800;letter-spacing:.7px;color:var(--amber)}
.p-opt strong{font-size:15px}
.p-opt span{font-size:12.5px;color:var(--mut);line-height:1.45;margin-bottom:6px}
.pulse-dot{width:16px;height:16px;border-radius:999px;background:var(--amber);box-shadow:0 0 0 0 rgba(251,191,36,.7);animation:pDot 1.8s infinite}
@keyframes pDot{0%{box-shadow:0 0 0 0 rgba(251,191,36,.7)}70%{box-shadow:0 0 0 16px rgba(251,191,36,0)}100%{box-shadow:0 0 0 0 rgba(251,191,36,0)}}
.pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800}
.pill-lime{background:rgba(196,255,0,.16);color:var(--lime);border:1px solid rgba(196,255,0,.38)}
.pill-blue{background:rgba(43,89,255,.2);color:var(--blue-s);border:1px solid rgba(96,165,250,.35)}
.pill-amber{background:rgba(251,191,36,.16);color:var(--amber);border:1px solid rgba(251,191,36,.4)}
.pill-err{background:rgba(255,59,92,.18);color:#ff859a;border:1px solid rgba(255,59,92,.4)}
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
.btn{border:0;border-radius:11px;padding:10px 14px;font-size:13px;font-weight:800;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:7px}
.btn-sm{padding:6px 10px;font-size:12px;border-radius:8px}
.btn-lime{background:var(--lime);color:var(--void)}
.btn-wa{background:var(--wa);color:#042f14}
.btn-blue{background:var(--blue);color:#fff}
.btn-ghost{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.14)}
</style>
</head>
<body>
<div class="grid-bg"></div>
<div class="wrap">
  <div class="brand-row"><span class="brand-dot">QR</span><span>ParkPlus · Order Hub</span></div>
  <div class="topbar">
    <div>
      ${topPill}
      <h1 style="margin:6px 0 2px;font-size:24px;">Order ${escapeHtml(order.id)}</h1>
      <div style="font-size:12px;color:var(--mut);">${escapeHtml(topSub)}</div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      ${isPaid ? `<a class="btn btn-lime" href="${printUrl}" target="_blank">Print Full Sheet (PDF)</a>` : ''}
      <a class="btn btn-ghost" href="/">Back to Store</a>
    </div>
  </div>

  <div class="card">
    <div class="meta-grid">
      <div class="meta-box"><div class="k">Pack</div><div class="v">${escapeHtml(order.bundle_name)} (${order.quantity} QR)</div></div>
      <div class="meta-box"><div class="k">Amount</div><div class="v" style="color:var(--lime);">${Number(totalInr) === 0 ? '₹0 FREE' : `₹${totalInr}`}</div></div>
      <div class="meta-box"><div class="k">QR Mode</div><div class="v">${escapeHtml(String(order.qr_type || '').toUpperCase())}</div></div>
      <div class="meta-box"><div class="k">Status</div><div class="v">${escapeHtml(statusText)}</div></div>
    </div>
    ${
      order.customer_phone
        ? `<div style="font-size:12px;color:#cbd5e1;margin-top:6px;">Mobile: <b>${escapeHtml(order.customer_phone)}</b>${order.payment_ref ? ` · Ref: <b>${escapeHtml(order.payment_ref)}</b>` : ''}</div>`
        : ''
    }
    ${
      order.custom_note
        ? `<div style="font-size:12px;color:#cbd5e1;margin-top:6px;">Custom Requirement: <b>${escapeHtml(order.custom_note)}</b></div>`
        : ''
    }
  </div>

  ${bodySection}
</div>
<script>
${
  isPending
    ? `setInterval(async () => {
  try {
    const r = await fetch(${JSON.stringify(statusUrl)}, { cache: 'no-store' });
    const j = await r.json();
    if (j && j.paymentStatus && j.paymentStatus !== 'pending') {
      window.location.reload();
    }
  } catch {}
}, 4000);`
    : ''
}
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
      canvas.height = 1600;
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
    const svg = renderStickerSvg(scanUrl, { qrType: q.qr_type });
    cards.push(`<div class="sticker">${svg}</div>`);
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Print QR Stickers</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,Arial,sans-serif;background:#05070c;color:#f8fafc}
.bar{position:sticky;top:0;z-index:10;background:#0b0f1a;border-bottom:1px solid rgba(43,89,255,.35);padding:12px 18px;display:flex;justify-content:space-between;align-items:center}
.bar button{background:#c4ff00;color:#05070c;border:0;border-radius:9px;padding:9px 16px;font-weight:800;cursor:pointer}
.grid{max-width:960px;margin:18px auto;padding:12px;display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.sticker{page-break-inside:avoid}
.sticker svg{width:100%;height:auto;display:block}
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
