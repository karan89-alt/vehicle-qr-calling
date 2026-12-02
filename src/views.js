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
<title>ParkPlus — Reach Owner or Waiting Family</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
<style>
:root{
  --linen:#fbf7f0;
  --sand:#f3ece1;
  --card:#ffffff;
  --border:rgba(116,94,70,.16);
  --ink:#1a222d;
  --stone:#5a554e;
  --sage:#1b5e4b;
  --sage-soft:#e9f3ef;
  --terra:#c2412d;
  --terra-soft:#fdf1ee;
  --amber:#b45309;
  --amber-soft:#fef6e7;
}
*{box-sizing:border-box}
body{
  margin:0;
  font-family:'Plus Jakarta Sans',system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
  background:var(--linen);
  color:var(--ink);
  padding:18px;
  min-height:100vh;
  display:flex;
  align-items:center;
  justify-content:center;
  overflow-x:hidden;
  -webkit-font-smoothing:antialiased;
}
.warm-glow{
  position:fixed;inset:0;z-index:-1;pointer-events:none;
  background:
    radial-gradient(circle at 12% 10%, rgba(217,119,6,.10), transparent 48%),
    radial-gradient(circle at 88% 88%, rgba(27,94,75,.09), transparent 46%);
}
.wrap{width:100%;max-width:440px;animation:rise .45s cubic-bezier(.22,1,.36,1) both}
@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
.card{
  background:var(--card);
  border-radius:26px;
  padding:24px 22px;
  border:1px solid var(--border);
  box-shadow:0 22px 52px -18px rgba(45,34,20,.14);
}
.top{
  display:flex;justify-content:space-between;align-items:center;
  font-size:11px;font-weight:800;letter-spacing:.7px;color:var(--stone);margin-bottom:16px;
}
.pill{padding:4px 11px;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:.5px}
.pill.perm{background:var(--sage-soft);color:var(--sage);border:1px solid rgba(27,94,75,.22)}
.pill.temp{background:var(--amber-soft);color:var(--amber);border:1px solid rgba(180,83,9,.22)}
.pill.exp{background:var(--terra-soft);color:var(--terra);border:1px solid rgba(194,65,45,.28)}
.hud{display:flex;align-items:flex-start;gap:13px;margin-bottom:14px}
.heart-badge{
  width:46px;height:46px;border-radius:14px;
  background:var(--terra-soft);border:1px solid rgba(194,65,45,.2);
  color:var(--terra);display:grid;place-items:center;flex-shrink:0;
}
.heart-badge.sage{background:var(--sage-soft);border-color:rgba(27,94,75,.2);color:var(--sage)}
h1{
  font-family:'Fraunces',Georgia,serif;
  font-size:23px;font-weight:700;margin:0;letter-spacing:-.02em;line-height:1.18;color:var(--ink);
}
.sub{font-size:13px;color:var(--stone);margin:4px 0 0;line-height:1.45}
.plate{
  font-size:24px;font-weight:800;letter-spacing:2px;font-family:monospace;
  background:var(--linen);border:1.5px solid rgba(26,34,45,.16);color:var(--ink);
  padding:11px 14px;border-radius:14px;text-align:center;margin:14px 0;
}
.timer{
  display:flex;justify-content:space-between;align-items:center;
  background:var(--amber-soft);border:1px solid rgba(180,83,9,.24);color:var(--amber);
  padding:10px 12px;border-radius:12px;font-size:12px;font-weight:700;margin:10px 0 14px;
}
.moment-box{
  border-radius:18px;padding:14px;margin-top:14px;
}
.moment-parking{background:var(--sage-soft);border:1px solid rgba(27,94,75,.2)}
.moment-family{background:var(--terra-soft);border:1px solid rgba(194,65,45,.22)}
.moment-label{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;margin-bottom:4px}
.moment-parking .moment-label{color:var(--sage)}
.moment-family .moment-label{color:var(--terra)}
.moment-copy{font-size:12.5px;color:var(--stone);line-height:1.45;margin:0 0 10px}
label{display:block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;margin:12px 0 5px;color:var(--stone)}
.field-hint{font-size:11.5px;color:var(--stone);margin:0 0 6px;line-height:1.4}
input{
  width:100%;padding:12px 13px;background:var(--linen);
  border:1px solid rgba(116,94,70,.24);border-radius:12px;
  color:var(--ink);font-size:15px;outline:none;transition:border-color .2s,box-shadow .2s;
  font-family:inherit;
}
input:focus{border-color:var(--sage);box-shadow:0 0 0 3px rgba(27,94,75,.14);background:#fff}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.chip{
  border:1px solid var(--border);background:var(--linen);color:var(--ink);
  border-radius:999px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;transition:all .2s;
}
.chip.sel{background:var(--sage);color:#fff;border-color:var(--sage)}
.btn{
  width:100%;border:0;border-radius:14px;padding:13px 16px;font-size:14.5px;font-weight:700;
  cursor:pointer;margin-top:8px;display:flex;align-items:center;justify-content:center;gap:8px;
  text-decoration:none;transition:transform .16s,box-shadow .2s,background .2s;font-family:inherit;
}
.btn:active{transform:scale(.98)}
.btn-sage{background:var(--sage);color:#fff;box-shadow:0 8px 20px -6px rgba(27,94,75,.42)}
.btn-sage:hover{background:#14493a}
.btn-soft{background:#fff;color:var(--ink);border:1px solid var(--border)}
.btn-terra{background:var(--terra);color:#fff;box-shadow:0 10px 24px -6px rgba(194,65,45,.45)}
.btn-terra:hover{background:#a63422}
.btn-terra.pulse{animation:softPulse 2.6s infinite}
@keyframes softPulse{0%{box-shadow:0 0 0 0 rgba(194,65,45,.38)}70%{box-shadow:0 0 0 12px rgba(194,65,45,0)}100%{box-shadow:0 0 0 0 rgba(194,65,45,0)}}
.box{padding:12px 13px;border-radius:13px;font-size:13px;margin-top:12px;line-height:1.5}
.box-err{background:var(--terra-soft);border:1px solid rgba(194,65,45,.3);color:#7f1d1d}
.box-ok{background:var(--sage-soft);border:1px solid rgba(27,94,75,.28);color:#14493a}
.box-info{background:var(--amber-soft);border:1px solid rgba(180,83,9,.25);color:#78350f}
.foot{text-align:center;font-size:11px;color:var(--stone);margin-top:15px}
.foot a{color:var(--sage);font-weight:700;text-decoration:none}
</style>
</head>
<body>
<div class="warm-glow"></div>
<div class="wrap">
  <div class="card" id="app">Loading...</div>
  <div class="foot">ParkPlus · Kindness on the road, peace of mind at home · <a href="/">Protect Your Vehicle</a></div>
</div>
<script>
const D=${JSON.stringify(payload)};
const $=id=>document.getElementById(id),root=$("app");
function esc(s){return String(s||"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
async function post(url,body){const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const j=await r.json();return{ok:r.ok,j};}
const heartSvg='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
const shieldSvg='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>';

function render(){
  if(!D.found){
    root.innerHTML='<h1>Sticker Not Found</h1><p class="sub">This QR sticker is not recognized.</p><a class="btn btn-sage" href="/">Visit ParkPlus Store</a>';
    return;
  }
  const isTemp=D.qrType==="temporary";
  const badge=D.status==="expired"?'<span class="pill exp">EXPIRED</span>':isTemp?'<span class="pill temp">TEMPORARY PASS</span>':'<span class="pill perm">HUMAN CARE QR</span>';
  const top='<div class="top"><span>PARKPLUS CARE</span>'+badge+'</div>';

  if(D.status==="expired"){
    root.innerHTML=top+
      '<div class="hud"><div class="heart-badge">'+heartSvg+'</div><div><h1>'+(isTemp?'Temporary QR Expired':'Plan Expired')+'</h1><p class="sub">Validity ended</p></div></div>'+
      '<div class="box box-err"><b>इस QR की समय सीमा समाप्त हो चुकी है।</b><br/>अगर आपको Lifetime Permanent QR चाहिए तो <b>${PERMANENT_CONTACT_NUMBER}</b> पर संपर्क करें।</div>'+
      '<a class="btn btn-sage" href="tel:+91${PERMANENT_CONTACT_NUMBER}">Call ${PERMANENT_CONTACT_NUMBER} for Permanent QR</a>';
    return;
  }

  if(D.status==="unclaimed"&&!isTemp){
    root.innerHTML=top+
      '<div class="hud"><div class="heart-badge sage">'+shieldSvg+'</div><div><h1>Keep Your Family One Call Away</h1><p class="sub">Link your numbers once. So in an emergency—or an accidental wrong park—anyone can reach you or your loved ones kindly.</p></div></div>'+
      '<form id="permForm">'+
      '<label>Vehicle Number *</label><input id="vehicleNumber" required placeholder="MH12AB1234" style="text-transform:uppercase"/>'+
      '<label>Your Mobile Number *</label><input id="mobileNumber" type="tel" required placeholder="10-digit mobile"/>'+
      '<label>Alternate Number</label><input id="altNumber" type="tel" placeholder="Optional backup number"/>'+
      '<label>Waiting Family Member’s Number</label>'+
      '<p class="field-hint">Mother, spouse, or family member—so strangers don’t have to guess who to inform in an accident.</p>'+
      '<input id="emergencyNumber" type="tel" placeholder="Family emergency mobile"/>'+
      '<button type="submit" class="btn btn-sage" style="margin-top:14px;">Save &amp; Protect My Vehicle</button><div id="msg"></div></form>';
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
      '<div class="hud"><div class="heart-badge sage">'+shieldSvg+'</div><div><h1>Activate Temporary Care QR</h1><p class="sub">Auto-expires when your timer ends—ideal for valet or short stops.</p></div></div>'+
      '<form id="tempForm">'+
      '<label>Mobile Number *</label><input id="tMobile" type="tel" required placeholder="10-digit mobile"/>'+
      '<label>Alternate Number</label><input id="tAlt" type="tel" placeholder="Optional"/>'+
      '<label>Expiry Hours *</label>'+
      '<div class="chips" id="hrChips">'+hrs+'</div>'+
      '<input id="tHours" type="number" step="any" min="0.1" max="720" value="4" required/>'+
      '<button type="submit" class="btn btn-sage" style="margin-top:14px;">Start Timed QR</button><div id="msg"></div></form>';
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
    '<div class="hud"><div class="heart-badge">'+heartSvg+'</div><div><h1>Thank you for stopping to help</h1><p class="sub">Whether it is a parking issue or an emergency, one kind call makes all the difference.</p></div></div>'+
    plate+expBox+
    '<div class="moment-box moment-parking">'+
      '<div class="moment-label">Parked Wrong or Blocking Your Way?</div>'+
      '<p class="moment-copy">They may have parked in a hurry without realizing it caused trouble. A polite call resolves it without anger.</p>'+
      '<button class="btn btn-sage" id="callMain">'+(isTemp?'Call Primary Owner':'Call Owner Politely')+'</button>'+
      (D.hasAlt?'<button class="btn btn-soft" id="callAlt">Call Alternate Number</button>':'')+
    '</div>'+
    (D.hasEmergency?
      '<div class="moment-box moment-family">'+
        '<div class="moment-label">Accident or Urgent Emergency?</div>'+
        '<p class="moment-copy">Strangers can’t type to their family—and someone at home can only wait for a call. Please inform them right away.</p>'+
        '<button class="btn btn-terra pulse" id="callEmg">Call Waiting Family Now</button>'+
      '</div>':'')+
    '<div id="callOut"></div>';

  async function dial(targetType){
    const out=$("callOut");
    out.innerHTML='<div class="box box-info">Preparing your call with care...</div>';
    const {ok,j}=await post("/api/q/"+encodeURIComponent(D.id)+"/call",{targetType});
    if(!ok){
      if(j.reason==="expired"){D.status="expired";render();return;}
      out.innerHTML='<div class="box box-err">'+esc(j.error||"Call failed")+'</div>';
      return;
    }
    out.innerHTML='<div class="box box-ok">Ready to connect <a class="btn btn-sage" style="margin-top:8px;" href="'+esc(j.dialUri)+'">Tap to Call Now</a></div>';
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
            <span class="pill ${q.qr_type === 'temporary' ? 'pill-amber' : 'pill-sage'}">${escapeHtml(q.qr_type.toUpperCase())}</span>
          </div>
          <div class="qr-box" id="svgWrap-${escapeHtml(q.id)}">${svg}</div>
          <div class="sc-actions">
            <a class="btn btn-sage btn-sm js-dl-png" data-qrid="${escapeHtml(q.id)}" href="/api/qrs/${encodeURIComponent(q.id)}/download?format=png" download="sticker-${escapeHtml(q.id)}.png">Download PNG</a>
            <a class="btn btn-soft btn-sm" href="/api/qrs/${encodeURIComponent(q.id)}/download?format=svg" download="sticker-${escapeHtml(q.id)}.svg">SVG</a>
            <a class="btn btn-terra btn-sm" href="/q/${encodeURIComponent(q.id)}" target="_blank">Link Family No.</a>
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
    ? '<span class="pill pill-sage">STICKERS READY TO DOWNLOAD</span>'
    : isFailed
      ? '<span class="pill pill-err">PAYMENT NOT VERIFIED</span>'
      : '<span class="pill pill-amber">PAYMENT VERIFICATION PENDING</span>';

  const topSub = isPaid
    ? 'Download PNG / SVG or print your sheet. Scan each sticker once to save your vehicle and your family’s waiting number.'
    : isFailed
      ? 'We could not verify this UPI payment. If money was deducted, please message us on WhatsApp with your Order ID.'
      : 'Thank you for choosing protection and kindness. Wait 2–5 minutes for automatic unlock, or message us on WhatsApp for instant approval.';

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
          <h2 style="margin:12px 0 6px;font-size:22px;font-family:'Fraunces',Georgia,serif;">Waiting for Quick Verification</h2>
          <p style="margin:0 0 18px;font-size:13.5px;color:var(--stone);max-width:520px;line-height:1.55;">
            Order <b>${escapeHtml(order.id)}</b> (${escapeHtml(order.customer_phone || 'No phone')}) is in our verification queue.
            Keep this page open — your QR stickers will unlock <b>automatically</b> as soon as ₹${escapeHtml(totalInr)} is confirmed.
          </p>
          <div class="pending-opts">
            <div class="p-opt">
              <div class="p-opt-tag">OPTION 1 · AUTOMATIC</div>
              <strong>Wait 2–5 Minutes Here</strong>
              <span>This page checks automatically every 4 seconds and unlocks your QRs as soon as approved.</span>
              <button type="button" class="btn btn-sage" style="width:100%;margin-top:auto;" onclick="window.location.reload()">Refresh Status Now</button>
            </div>
            <div class="p-opt p-opt-wa">
              <div class="p-opt-tag" style="color:#15803d;">OPTION 2 · FASTEST APPROVAL</div>
              <strong>Message on WhatsApp</strong>
              <span>Want instant approval? Send your payment screenshot to <b>+91 ${escapeHtml(WHATSAPP_NUMBER)}</b> with your Order ID pre-filled.</span>
              <a class="btn btn-wa" style="width:100%;margin-top:auto;" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener">${waSvg}<span>WhatsApp +91 ${escapeHtml(WHATSAPP_NUMBER)}</span></a>
            </div>
          </div>
          <div id="pollNote" style="margin-top:14px;font-size:11.5px;color:var(--stone);">● Live status active — checking every 4 seconds...</div>
        </div>`
      : `<div class="card pending-card" style="border-color:rgba(194,65,45,.32);">
          <h2 style="margin:0 0 6px;font-size:21px;color:var(--terra);font-family:'Fraunces',Georgia,serif;">Payment Not Verified</h2>
          <p style="margin:0 0 16px;font-size:13.5px;color:var(--stone);max-width:480px;">
            Order <b>${escapeHtml(order.id)}</b> could not be verified. If money was deducted from your UPI app, please message us on WhatsApp with your screenshot &amp; Order ID.
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <a class="btn btn-wa" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener">${waSvg}<span>Message on WhatsApp</span></a>
            <a class="btn btn-sage" href="/">Back to Store</a>
          </div>
        </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Order ${escapeHtml(order.id)} — ${isPaid ? 'Download Your Stickers' : 'Verification Status'}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
<style>
:root{
  --linen:#fbf7f0;
  --sand:#f3ece1;
  --card:#ffffff;
  --border:rgba(116,94,70,.16);
  --ink:#1a222d;
  --stone:#5a554e;
  --sage:#1b5e4b;
  --sage-soft:#e9f3ef;
  --terra:#c2412d;
  --terra-soft:#fdf1ee;
  --amber:#b45309;
  --amber-soft:#fef6e7;
  --wa:#16a34a;
}
*{box-sizing:border-box}
body{
  margin:0;
  font-family:'Plus Jakarta Sans',system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
  background:var(--linen);
  color:var(--ink);
  min-height:100vh;
  padding:20px;
  -webkit-font-smoothing:antialiased;
}
.warm-bg{
  position:fixed;inset:0;z-index:-1;pointer-events:none;
  background:
    radial-gradient(circle at 10% 10%, rgba(217,119,6,.08), transparent 45%),
    radial-gradient(circle at 90% 85%, rgba(27,94,75,.08), transparent 45%);
}
.wrap{max-width:960px;margin:10px auto}
.brand-row{display:flex;align-items:center;gap:10px;margin-bottom:16px;font-weight:800;font-size:15px}
.brand-dot{
  width:32px;height:32px;border-radius:10px;
  background:var(--sage);color:#fff;
  display:grid;place-items:center;font-size:11px;font-weight:900;
}
.topbar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px}
.topbar h1{font-family:'Fraunces',Georgia,serif;letter-spacing:-.02em}
.card{
  background:var(--card);border:1px solid var(--border);
  border-radius:22px;padding:22px;margin-bottom:18px;
  box-shadow:0 16px 38px -18px rgba(45,34,20,.12);
}
.pending-card{text-align:center;display:flex;flex-direction:column;align-items:center;padding:30px 22px;border-color:rgba(180,83,9,.26)}
.v-stepper{
  display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;max-width:520px;
  margin-bottom:20px;background:var(--linen);padding:7px;border-radius:13px;border:1px solid var(--border);
}
.v-step{display:flex;align-items:center;justify-content:center;gap:6px;padding:7px;border-radius:9px;font-size:11.5px;font-weight:700;color:var(--stone)}
.v-step .vn{width:19px;height:19px;border-radius:999px;display:grid;place-items:center;font-size:10px;font-weight:800;background:#e7dfd2;color:var(--ink)}
.v-step.done{color:var(--sage)}
.v-step.done .vn{background:var(--sage-soft);color:var(--sage)}
.v-step.active{background:var(--amber-soft);color:var(--amber)}
.v-step.active .vn{background:var(--amber);color:#fff}
.pending-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;width:100%;max-width:680px;text-align:left}
@media(max-width:640px){.pending-opts{grid-template-columns:1fr}}
.p-opt{background:var(--linen);border:1px solid var(--border);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:8px}
.p-opt-wa{border-color:rgba(22,163,74,.28);background:#f0fdf4}
.p-opt-tag{font-size:10px;font-weight:800;letter-spacing:.7px;color:var(--amber)}
.p-opt strong{font-size:15px}
.p-opt span{font-size:12.5px;color:var(--stone);line-height:1.45;margin-bottom:6px}
.pulse-dot{width:14px;height:14px;border-radius:999px;background:var(--amber);box-shadow:0 0 0 0 rgba(180,83,9,.5);animation:pDot 1.9s infinite}
@keyframes pDot{0%{box-shadow:0 0 0 0 rgba(180,83,9,.5)}70%{box-shadow:0 0 0 14px rgba(180,83,9,0)}100%{box-shadow:0 0 0 0 rgba(180,83,9,0)}}
.pill{display:inline-block;padding:4px 11px;border-radius:999px;font-size:10.5px;font-weight:800;letter-spacing:.4px}
.pill-sage{background:var(--sage-soft);color:var(--sage);border:1px solid rgba(27,94,75,.25)}
.pill-amber{background:var(--amber-soft);color:var(--amber);border:1px solid rgba(180,83,9,.26)}
.pill-err{background:var(--terra-soft);color:var(--terra);border:1px solid rgba(194,65,45,.28)}
.meta-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:4px 0 8px}
.meta-box{background:var(--linen);border:1px solid var(--border);border-radius:13px;padding:12px 14px}
.meta-box .k{font-size:10px;text-transform:uppercase;letter-spacing:.9px;color:var(--stone);font-weight:700}
.meta-box .v{font-size:15px;font-weight:800;margin-top:3px;color:var(--ink)}
.stickers{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px}
.sticker-card{background:var(--card);border:1px solid var(--border);border-radius:20px;padding:16px;text-align:center;box-shadow:0 12px 30px -16px rgba(45,34,20,.1)}
.sc-top{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:700;margin-bottom:10px}
.qr-box{width:220px;margin:0 auto 12px;border-radius:14px;overflow:hidden;box-shadow:0 8px 20px -10px rgba(26,34,45,.15)}
.qr-box svg{width:100%;height:auto;display:block}
.sc-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.btn{border:0;border-radius:12px;padding:10px 15px;font-size:13px;font-weight:700;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;font-family:inherit;transition:transform .15s,background .2s}
.btn:active{transform:scale(.98)}
.btn-sm{padding:7px 11px;font-size:12px;border-radius:9px}
.btn-sage{background:var(--sage);color:#fff}
.btn-sage:hover{background:#14493a}
.btn-terra{background:var(--terra);color:#fff}
.btn-wa{background:var(--wa);color:#fff}
.btn-soft{background:var(--linen);color:var(--ink);border:1px solid var(--border)}
</style>
</head>
<body>
<div class="warm-bg"></div>
<div class="wrap">
  <div class="brand-row"><span class="brand-dot">QR</span><span>ParkPlus · Order Hub</span></div>
  <div class="topbar">
    <div>
      ${topPill}
      <h1 style="margin:8px 0 3px;font-size:26px;">Order ${escapeHtml(order.id)}</h1>
      <div style="font-size:13px;color:var(--stone);max-width:580px;line-height:1.45;">${escapeHtml(topSub)}</div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      ${isPaid ? `<a class="btn btn-sage" href="${printUrl}" target="_blank">Print Full Sheet (PDF)</a>` : ''}
      <a class="btn btn-soft" href="/">Back to Store</a>
    </div>
  </div>

  <div class="card">
    <div class="meta-grid">
      <div class="meta-box"><div class="k">Pack</div><div class="v">${escapeHtml(order.bundle_name)} (${order.quantity} QR)</div></div>
      <div class="meta-box"><div class="k">Amount</div><div class="v" style="color:var(--sage);">${Number(totalInr) === 0 ? '₹0 FREE' : `₹${totalInr}`}</div></div>
      <div class="meta-box"><div class="k">QR Mode</div><div class="v">${escapeHtml(String(order.qr_type || '').toUpperCase())}</div></div>
      <div class="meta-box"><div class="k">Status</div><div class="v">${escapeHtml(statusText)}</div></div>
    </div>
    ${
      order.customer_phone
        ? `<div style="font-size:12.5px;color:var(--stone);margin-top:8px;">Mobile: <b style="color:var(--ink);">${escapeHtml(order.customer_phone)}</b>${order.payment_ref ? ` · Ref: <b style="color:var(--ink);">${escapeHtml(order.payment_ref)}</b>` : ''}</div>`
        : ''
    }
    ${
      order.custom_note
        ? `<div style="font-size:12.5px;color:var(--stone);margin-top:6px;">Custom Requirement: <b style="color:var(--ink);">${escapeHtml(order.custom_note)}</b></div>`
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
<title>Print QR Stickers — ParkPlus</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,Arial,sans-serif;background:#fbf7f0;color:#1a222d}
.bar{position:sticky;top:0;z-index:10;background:#ffffff;border-bottom:1px solid rgba(116,94,70,.2);padding:12px 20px;display:flex;justify-content:space-between;align-items:center}
.bar button{background:#1b5e4b;color:#fff;border:0;border-radius:10px;padding:10px 18px;font-weight:700;cursor:pointer}
.grid{max-width:960px;margin:18px auto;padding:12px;display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.sticker{page-break-inside:avoid}
.sticker svg{width:100%;height:auto;display:block}
@media print{body{background:#fff;color:#000}.bar{display:none}.grid{margin:0;padding:6mm;max-width:none}}
</style>
</head>
<body>
<div class="bar">
  <div><b>ParkPlus Sticker Sheet</b> · ${qrs.length} QR(s) · ${escapeHtml(baseUrl)}</div>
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