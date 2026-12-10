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
        ownerName: qr.owner_name || '',
        vehicleNumber: qr.vehicle_number || '',
        flatNumber: qr.flat_number || '',
        residentType: qr.resident_type || '',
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
<title>Mantra Happy Homes — Smart Parking Access</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet"/>
<style>
:root{
  --navy:#102638;
  --navy-mid:#183850;
  --cream:#F6F3EC;
  --cream-alt:#EFEAE0;
  --teal:#267A71;
  --teal-dark:#1B5B54;
  --teal-soft:#E7F4F1;
  --gold:#D4A459;
  --gold-bright:#F5D999;
  --gold-soft:#FDF4E2;
  --amber:#C47412;
  --amber-dark:#9F5B0B;
  --coral:#C87562;
  --coral-soft:#FAEEEC;
  --white:#FFFFFF;
  --ink-body:#3A4B58;
  --muted:#60707C;
  --border:rgba(16,38,56,.12);
}
*{box-sizing:border-box}
body{
  margin:0;
  font-family:'Inter',system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
  background:
    radial-gradient(circle at 88% 8%, rgba(212,164,89,.18), transparent 42%),
    radial-gradient(circle at 12% 92%, rgba(38,122,113,.13), transparent 45%),
    var(--cream);
  color:var(--navy);
  padding:18px;
  min-height:100vh;
  display:flex;
  align-items:center;
  justify-content:center;
  overflow-x:hidden;
  -webkit-font-smoothing:antialiased;
}
.wrap{width:100%;max-width:460px}
.card{
  background:var(--white);
  border-radius:28px;
  overflow:hidden;
  border:1.5px solid rgba(212,164,89,.45);
  box-shadow:0 26px 58px -20px rgba(16,38,56,.24), 0 0 0 4px rgba(255,255,255,.55);
}
.society-banner{
  position:relative;
  background:linear-gradient(135deg,#0D2030 0%,#193B54 55%,#102739 100%);
  padding:22px 20px 28px;
  text-align:center;
  border-bottom:2px solid rgba(212,164,89,.55);
}
.society-banner::before{
  content:'';
  position:absolute;
  inset:8px;
  border:1px solid rgba(212,164,89,.32);
  border-radius:18px;
  pointer-events:none;
}
.soc-eyebrow{
  display:inline-flex;
  align-items:center;
  gap:8px;
  font-family:'Plus Jakarta Sans',sans-serif;
  font-size:10px;
  font-weight:800;
  letter-spacing:.22em;
  text-transform:uppercase;
  color:#E8C784;
  margin-bottom:6px;
}
.soc-name{
  font-family:'Playfair Display',Georgia,'Times New Roman',serif;
  font-size:29px;
  font-weight:800;
  line-height:1.15;
  margin:0;
  letter-spacing:.01em;
  background:linear-gradient(90deg,#FCE9BA 0%,#DFA852 50%,#F8DF9F 100%);
  -webkit-background-clip:text;
  -webkit-text-fill-color:transparent;
  color:#F5D999;
}
.soc-sub{
  font-size:11.5px;
  color:rgba(251,248,241,.78);
  margin-top:6px;
  letter-spacing:.03em;
}
.access-ribbon-wrap{
  display:flex;
  justify-content:center;
  margin-top:-17px;
  position:relative;
  z-index:2;
  padding:0 16px;
}
.access-ribbon{
  display:inline-flex;
  align-items:center;
  gap:8px;
  padding:7px 18px;
  border-radius:999px;
  font-family:'Plus Jakarta Sans',sans-serif;
  font-size:11.5px;
  font-weight:800;
  letter-spacing:.12em;
  text-transform:uppercase;
  box-shadow:0 8px 18px -6px rgba(16,38,56,.32);
}
.access-ribbon.perm{
  background:linear-gradient(135deg,#1C685F,#2D8479);
  color:#FFFFFF;
  border:1.5px solid #D4A459;
}
.access-ribbon.temp{
  background:linear-gradient(135deg,#AA5C09,#DB8519);
  color:#FFFFFF;
  border:1.5px solid #FCE3AD;
}
.access-ribbon.exp{
  background:linear-gradient(135deg,#A84432,#C87562);
  color:#FFFFFF;
  border:1.5px solid #FAD3CB;
}
.card-body{padding:20px 22px 24px}
.hud{display:flex;align-items:flex-start;gap:13px;margin-bottom:14px}
.heart-badge{
  width:46px;height:46px;border-radius:14px;
  background:var(--coral-soft);border:1px solid rgba(200,117,98,.3);
  color:var(--coral);display:grid;place-items:center;flex-shrink:0;
}
.heart-badge.teal{background:var(--teal-soft);border-color:rgba(38,122,113,.28);color:var(--teal)}
.heart-badge.amber{background:var(--gold-soft);border-color:rgba(196,116,18,.35);color:var(--amber)}
h1{
  font-family:'Plus Jakarta Sans',system-ui,sans-serif;
  font-size:20px;font-weight:800;margin:0;letter-spacing:-.02em;line-height:1.22;color:var(--navy);
}
.sub{font-size:13px;color:var(--ink-body);margin:4px 0 0;line-height:1.5}
.plate-card{
  display:flex;
  align-items:stretch;
  background:#FAF8F2;
  border:2px solid var(--navy);
  border-radius:14px;
  overflow:hidden;
  margin:14px 0 10px;
  box-shadow:0 6px 14px -8px rgba(16,38,56,.22);
}
.plate-ind{
  background:#15428B;
  color:#FFFFFF;
  font-family:'Plus Jakarta Sans',sans-serif;
  font-size:10px;
  font-weight:800;
  letter-spacing:.08em;
  padding:8px 9px;
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:2px;
}
.plate-ind-dot{width:8px;height:8px;border-radius:999px;border:1.5px solid #93C5FD}
.plate-num{
  flex:1;
  font-size:23px;
  font-weight:900;
  letter-spacing:2.4px;
  font-family:'Plus Jakarta Sans',monospace;
  color:var(--navy);
  padding:10px 14px;
  text-align:center;
}
.info-strip{
  display:flex;
  flex-wrap:wrap;
  gap:8px;
  margin:10px 0 12px;
}
.info-chip{
  flex:1 1 130px;
  background:var(--cream);
  border:1px solid rgba(212,164,89,.4);
  border-radius:12px;
  padding:9px 11px;
}
.info-chip-k{
  font-family:'Plus Jakarta Sans',sans-serif;
  font-size:9.5px;
  font-weight:800;
  text-transform:uppercase;
  letter-spacing:.08em;
  color:var(--muted);
}
.info-chip-v{
  font-size:13.5px;
  font-weight:700;
  color:var(--navy);
  margin-top:2px;
  word-break:break-word;
}
.role-tag{
  display:inline-flex;
  align-items:center;
  gap:5px;
  padding:4px 10px;
  border-radius:999px;
  font-family:'Plus Jakarta Sans',sans-serif;
  font-size:11px;
  font-weight:800;
}
.role-tag.owner{background:var(--teal-soft);color:var(--teal-dark);border:1px solid rgba(38,122,113,.28)}
.role-tag.tenant{background:var(--gold-soft);color:var(--amber-dark);border:1px solid rgba(212,164,89,.45)}
.timer{
  display:flex;justify-content:space-between;align-items:center;
  background:var(--gold-soft);border:1px solid rgba(212,164,89,.48);color:var(--amber-dark);
  padding:10px 12px;border-radius:12px;font-size:12px;font-weight:700;margin:10px 0 14px;
}
.moment-box{border-radius:18px;padding:15px;margin-top:14px}
.moment-parking{background:var(--teal-soft);border:1px solid rgba(38,122,113,.24)}
.moment-family{background:var(--coral-soft);border:1px solid rgba(200,117,98,.3)}
.moment-label{font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px}
.moment-parking .moment-label{color:var(--teal-dark)}
.moment-family .moment-label{color:#9F5444}
.moment-copy{font-size:12.5px;color:var(--ink-body);line-height:1.48;margin:0 0 10px}
.grid-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
@media(max-width:420px){.grid-2{grid-template-columns:1fr}}
label{
  display:block;font-family:'Plus Jakarta Sans',sans-serif;
  font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;
  margin:11px 0 5px;color:var(--navy);
}
.opt-tag{color:var(--muted);font-weight:600;text-transform:none;letter-spacing:0}
.field-hint{font-size:11.5px;color:var(--muted);margin:3px 0 0;line-height:1.4}
input,select{
  width:100%;padding:11px 13px;background:#FAF8F3;
  border:1.5px solid rgba(16,38,56,.18);border-radius:12px;
  color:var(--navy);font-size:14.5px;outline:none;font-family:inherit;
  transition:border-color .18s,box-shadow .18s,background .18s;
}
select{
  appearance:none;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23102638' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
  background-repeat:no-repeat;
  background-position:right 12px center;
  padding-right:36px;
  cursor:pointer;
}
input:focus,select:focus{border-color:var(--teal);box-shadow:0 0 0 3px rgba(38,122,113,.15);background:var(--white)}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 8px}
.chip{
  border:1px solid var(--border);background:var(--cream);color:var(--navy);
  border-radius:999px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;
  transition:all .15s;
}
.chip.sel{background:var(--amber);color:var(--white);border-color:var(--amber)}
.btn{
  width:100%;border:0;border-radius:14px;padding:13px 16px;
  font-family:'Plus Jakarta Sans',sans-serif;font-size:14.5px;font-weight:800;
  cursor:pointer;margin-top:8px;display:flex;align-items:center;justify-content:center;gap:8px;
  text-decoration:none;transition:background .2s,transform .15s;
}
.btn:active{transform:scale(.99)}
.btn-teal{background:linear-gradient(135deg,#1F6D64,#2B847A);color:var(--white);box-shadow:0 10px 22px -8px rgba(38,122,113,.48)}
.btn-teal:hover{background:linear-gradient(135deg,#195952,#247168)}
.btn-amber{background:linear-gradient(135deg,#AE600A,#D98318);color:var(--white);box-shadow:0 10px 22px -8px rgba(196,116,18,.48)}
.btn-amber:hover{background:linear-gradient(135deg,#935008,#C47412)}
.btn-soft{background:var(--white);color:var(--navy);border:1px solid var(--border)}
.btn-coral{background:linear-gradient(135deg,#B86452,#CA7A68);color:var(--white);box-shadow:0 8px 20px -8px rgba(200,117,98,.48)}
.btn-coral:hover{background:linear-gradient(135deg,#9E5141,#B26554)}
.box{padding:12px 13px;border-radius:13px;font-size:13px;margin-top:12px;line-height:1.5}
.box-err{background:var(--coral-soft);border:1px solid rgba(200,117,98,.38);color:#7A3B2E}
.box-ok{background:var(--teal-soft);border:1px solid rgba(38,122,113,.28);color:var(--teal-dark)}
.box-info{background:var(--gold-soft);border:1px solid rgba(212,164,89,.4);color:#8A6228}
.foot{text-align:center;font-size:11.5px;color:var(--muted);margin-top:15px}
.foot a{color:var(--teal);font-weight:700;text-decoration:none}
</style>
</head>
<body>
<div class="wrap">
  <div class="card" id="app">Loading...</div>
  <div class="foot">Mantra Happy Homes · Powered by AROHA Care · <a href="/society">Society Portal</a></div>
</div>
<script>
const D=${JSON.stringify(payload)};
const $=id=>document.getElementById(id),root=$("app");
function esc(s){return String(s||"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
async function post(url,body){const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const j=await r.json();return{ok:r.ok,j};}
const heartSvg='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
const shieldSvg='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>';
const clockSvg='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
const shieldTiny='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>';
const clockTiny='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';

function societyHeader(ribbonHtml){
  return '<div class="society-banner">'+
    '<div class="soc-eyebrow"><span>✦</span><span>Society Parking Pass</span><span>✦</span></div>'+
    '<div class="soc-name">Mantra Happy Homes</div>'+
    '<div class="soc-sub">Safe · Courteous · Privacy-First Gate Access</div>'+
  '</div>'+
  '<div class="access-ribbon-wrap">'+ribbonHtml+'</div>';
}

function render(){
  if(!D.found){
    root.innerHTML=societyHeader('<span class="access-ribbon exp">INVALID STICKER</span>')+
      '<div class="card-body"><h1>Sticker Not Found</h1><p class="sub">This QR sticker is not recognized.</p><a class="btn btn-teal" href="/society">Visit Society Portal</a></div>';
    return;
  }
  const isTemp=D.qrType==="temporary";
  const ribbon=D.status==="expired"
    ?'<span class="access-ribbon exp">EXPIRED ACCESS</span>'
    :isTemp
      ?'<span class="access-ribbon temp">'+clockTiny+'<span>TEMPORARY ACCESS</span></span>'
      :'<span class="access-ribbon perm">'+shieldTiny+'<span>PERMANENT ACCESS</span></span>';
  const top=societyHeader(ribbon);

  if(D.status==="expired"){
    root.innerHTML=top+
      '<div class="card-body">'+
      '<div class="hud"><div class="heart-badge">'+heartSvg+'</div><div><h1>'+(isTemp?'Temporary Pass Expired':'Plan Expired')+'</h1><p class="sub">Validity ended for this Mantra Happy Homes pass</p></div></div>'+
      '<div class="box box-err"><b>इस QR की समय सीमा समाप्त हो चुकी है।</b><br/>अगर आपको Lifetime Permanent QR चाहिए तो <b>${PERMANENT_CONTACT_NUMBER}</b> पर संपर्क करें।</div>'+
      '<a class="btn btn-teal" href="tel:+91${PERMANENT_CONTACT_NUMBER}">Call ${PERMANENT_CONTACT_NUMBER} for Permanent QR</a>'+
      '</div>';
    return;
  }

  if(D.status==="unclaimed"&&!isTemp){
    root.innerHTML=top+
      '<div class="card-body">'+
      '<div class="hud"><div class="heart-badge teal">'+shieldSvg+'</div><div><h1>Activate Permanent Access</h1><p class="sub">Register your Mantra Happy Homes resident &amp; vehicle details so neighbours or guards can reach you politely.</p></div></div>'+
      '<form id="permForm">'+
      '<label for="ownerName">Your Name *</label><input id="ownerName" required maxlength="80" placeholder="e.g. Rajesh Sharma" autocomplete="name"/>'+
      '<label for="vehicleNumber">Vehicle No. *</label><input id="vehicleNumber" required maxlength="24" placeholder="e.g. MH12AB1234" style="text-transform:uppercase;font-weight:700;letter-spacing:1px"/>'+
      '<label for="flatNumber">Flat / Villa No. *</label><input id="flatNumber" required maxlength="40" placeholder="e.g. B-402 or Villa 14"/>'+
      '<div class="grid-2">'+
        '<div><label for="mobileNumber">Mob. No. *</label><input id="mobileNumber" type="tel" required placeholder="10-digit mobile"/></div>'+
        '<div><label for="altNumber">Alt No. *</label><input id="altNumber" type="tel" required placeholder="Backup / family no."/></div>'+
      '</div>'+
      '<p class="field-hint">Alternate number helps if your primary phone is unreachable during parking or emergency.</p>'+
      '<label for="residentType">Are you Tenant or Flat / Villa Owner? *</label>'+
      '<select id="residentType" required>'+
        '<option value="" disabled selected>Select Tenant or Flat / Villa Owner</option>'+
        '<option value="owner">Flat / Villa Owner</option>'+
        '<option value="tenant">Tenant</option>'+
      '</select>'+
      '<button type="submit" class="btn btn-teal" style="margin-top:16px;">Activate Permanent Access</button><div id="msg"></div></form>'+
      '</div>';
    $("permForm").onsubmit=async e=>{
      e.preventDefault();
      const body={
        ownerName:$("ownerName").value,
        vehicleNumber:$("vehicleNumber").value,
        flatNumber:$("flatNumber").value,
        mobileNumber:$("mobileNumber").value,
        altNumber:$("altNumber").value,
        residentType:$("residentType").value
      };
      const {ok,j}=await post("/api/q/"+encodeURIComponent(D.id)+"/activate-permanent",body);
      if(!ok){$("msg").innerHTML='<div class="box box-err">'+esc(j.error||"Activation failed")+'</div>';return;}
      D.status="active";
      D.ownerName=j.qr.owner_name;
      D.vehicleNumber=j.qr.vehicle_number;
      D.flatNumber=j.qr.flat_number;
      D.residentType=j.qr.resident_type;
      D.hasAlt=j.qr.has_alt;
      D.hasEmergency=j.qr.has_emergency;
      render();
    };
    return;
  }

  if(D.status==="unclaimed"&&isTemp){
    const hrs=[1,2,4,8,12,24,48].map(h=>'<span class="chip'+(h===4?' sel':'')+'" data-h="'+h+'">'+h+'h</span>').join('');
    root.innerHTML=top+
      '<div class="card-body">'+
      '<div class="hud"><div class="heart-badge amber">'+clockSvg+'</div><div><h1>Activate Temporary Access</h1><p class="sub">Visitor pass for Mantra Happy Homes. Auto-expires automatically when timer ends.</p></div></div>'+
      '<form id="tempForm">'+
      '<label for="tVehicleNumber">Vehicle No. *</label><input id="tVehicleNumber" required maxlength="24" placeholder="e.g. MH12AB1234" style="text-transform:uppercase;font-weight:700;letter-spacing:1px"/>'+
      '<div class="grid-2">'+
        '<div><label for="tMobile">Mob. No. *</label><input id="tMobile" type="tel" required placeholder="10-digit mobile"/></div>'+
        '<div><label for="tAlt">Alt No. <span class="opt-tag">(Optional)</span></label><input id="tAlt" type="tel" placeholder="Optional"/></div>'+
      '</div>'+
      '<label for="tFlatNumber">Flat / Villa No. <span class="opt-tag">(Optional)</span></label><input id="tFlatNumber" maxlength="40" placeholder="Optional — e.g. Visiting B-402"/>'+
      '<label for="tHours">Expiry Hours *</label>'+
      '<div class="chips" id="hrChips">'+hrs+'</div>'+
      '<input id="tHours" type="number" step="any" min="0.1" max="720" value="4" required/>'+
      '<button type="submit" class="btn btn-amber" style="margin-top:16px;">Activate Temporary Access</button><div id="msg"></div></form>'+
      '</div>';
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
        vehicleNumber:$("tVehicleNumber").value,
        mobileNumber:$("tMobile").value,
        altNumber:$("tAlt").value,
        flatNumber:$("tFlatNumber").value,
        durationHours:Number($("tHours").value)
      };
      const {ok,j}=await post("/api/q/"+encodeURIComponent(D.id)+"/activate-temporary",body);
      if(!ok){$("msg").innerHTML='<div class="box box-err">'+esc(j.error||"Activation failed")+'</div>';return;}
      D.status="active";
      D.vehicleNumber=j.qr.vehicle_number;
      D.flatNumber=j.qr.flat_number;
      D.hasAlt=j.qr.has_alt;
      D.expiresAt=j.qr.expires_at;
      render();
    };
    return;
  }

  const plate=D.vehicleNumber
    ?'<div class="plate-card"><div class="plate-ind"><span class="plate-ind-dot"></span><span>IND</span></div><div class="plate-num">'+esc(D.vehicleNumber)+'</div></div>'
    :"";

  const chips=[];
  if(D.ownerName){
    chips.push('<div class="info-chip"><div class="info-chip-k">Resident Name</div><div class="info-chip-v">'+esc(D.ownerName)+'</div></div>');
  }
  if(D.flatNumber){
    chips.push('<div class="info-chip"><div class="info-chip-k">'+(isTemp?'Visiting Flat / Villa':'Flat / Villa No.')+'</div><div class="info-chip-v">'+esc(D.flatNumber)+'</div></div>');
  }
  if(D.residentType){
    const isOwner=D.residentType==="owner";
    chips.push('<div class="info-chip"><div class="info-chip-k">Resident Status</div><div class="info-chip-v"><span class="role-tag '+(isOwner?'owner':'tenant')+'">'+(isOwner?'Flat / Villa Owner':'Tenant')+'</span></div></div>');
  }
  const infoStrip=chips.length?'<div class="info-strip">'+chips.join("")+'</div>':"";
  const expBox=D.expiresAt?'<div class="timer"><span>TEMPORARY PASS VALID UNTIL</span><span>'+esc(new Date(D.expiresAt).toLocaleString())+'</span></div>':"";

  root.innerHTML=top+
    '<div class="card-body">'+
    '<div class="hud"><div class="heart-badge">'+heartSvg+'</div><div><h1>Mantra Happy Homes Access</h1><p class="sub">Choose a contact option below. Private phone numbers stay hidden until you tap to call.</p></div></div>'+
    plate+infoStrip+expBox+
    '<div class="moment-box moment-parking">'+
      '<div class="moment-label">Parking Issue or Blocked Way?</div>'+
      '<p class="moment-copy">One polite call helps resolve colony parking smoothly.</p>'+
      '<button class="btn btn-teal" id="callMain">'+(isTemp?'Call Primary':'Call Owner Politely')+'</button>'+
      (D.hasAlt?'<button class="btn btn-soft" id="callAlt">Call Alternate Number</button>':'')+
    '</div>'+
    (D.hasEmergency?
      '<div class="moment-box moment-family">'+
        '<div class="moment-label">Accident or Need Family Contact?</div>'+
        '<p class="moment-copy">Someone at home may be waiting to hear from them. Tap below to call their saved family contact.</p>'+
        '<button class="btn btn-coral" id="callEmg">Call Waiting Family Now</button>'+
      '</div>':'')+
    '<div id="callOut"></div>'+
    '</div>';

  async function dial(targetType){
    const out=$("callOut");
    out.innerHTML='<div class="box box-info">Preparing dialer...</div>';
    const {ok,j}=await post("/api/q/"+encodeURIComponent(D.id)+"/call",{targetType});
    if(!ok){
      if(j.reason==="expired"){D.status="expired";render();return;}
      out.innerHTML='<div class="box box-err">'+esc(j.error||"Call failed")+'</div>';
      return;
    }
    out.innerHTML='<div class="box box-ok">Dialer ready <a class="btn btn-teal" style="margin-top:8px;" href="'+esc(j.dialUri)+'">Tap to Call Now</a></div>';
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
            <span class="pill ${q.qr_type === 'temporary' ? 'pill-gold' : 'pill-teal'}">${escapeHtml(q.qr_type === 'temporary' ? 'TEMPORARY ACCESS' : 'PERMANENT ACCESS')}</span>
          </div>
          <div class="qr-box" id="svgWrap-${escapeHtml(q.id)}">${svg}</div>
          <div class="sc-actions">
            <a class="btn btn-teal btn-sm js-dl-png" data-qrid="${escapeHtml(q.id)}" href="/api/qrs/${encodeURIComponent(q.id)}/download?format=png" download="sticker-${escapeHtml(q.id)}.png">Download PNG</a>
            <a class="btn btn-soft btn-sm" href="/api/qrs/${encodeURIComponent(q.id)}/download?format=svg" download="sticker-${escapeHtml(q.id)}.svg">SVG</a>
            <a class="btn btn-coral btn-sm" href="/q/${encodeURIComponent(q.id)}" target="_blank">Activate QR</a>
          </div>
        </div>
      `);
    }
  }

  const totalInr = (order.total_cents / 100).toFixed(0);
  const printUrl = `/print?orderId=${encodeURIComponent(order.id)}&token=${encodeURIComponent(order.access_token)}`;
  const statusUrl = `/api/orders/${encodeURIComponent(order.id)}/status?token=${encodeURIComponent(order.access_token)}`;
  const waMessage = `Hi! I have paid ₹${totalInr} via UPI for AROHA Order ${order.id} (${order.bundle_name}). My Mobile: ${order.customer_phone || 'N/A'}${order.payment_ref ? ` | Ref: ${order.payment_ref}` : ''}. Please approve and unlock my QR stickers.`;
  const waUrl = `https://wa.me/${WHATSAPP_E164}?text=${encodeURIComponent(waMessage)}`;
  const waSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.27-1.64a11.9 11.9 0 0 0 5.79 1.48h.01c6.57 0 11.92-5.34 11.92-11.92 0-3.18-1.24-6.17-3.47-8.44zm-8.46 18.34h-.01a9.89 9.89 0 0 1-5.04-1.38l-.36-.22-3.72.98.99-3.63-.24-.37a9.9 9.9 0 0 1-1.52-5.28c0-5.46 4.44-9.9 9.91-9.9 2.65 0 5.14 1.03 7.01 2.91a9.84 9.84 0 0 1 2.9 7c0 5.46-4.45 9.89-9.92 9.89zm5.43-7.41c-.3-.15-1.76-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.88.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35z"/></svg>';

  const topPill = isPaid
    ? '<span class="pill pill-teal">STICKERS READY TO DOWNLOAD</span>'
    : isFailed
      ? '<span class="pill pill-err">PAYMENT NOT VERIFIED</span>'
      : '<span class="pill pill-gold">PAYMENT VERIFICATION PENDING</span>';

  const isSocietyOrder = String(order.bundle_id || '').startsWith('society_');
  const backUrl = isSocietyOrder ? '/society' : '/';
  const backLabel = isSocietyOrder ? 'Back to Society Page' : 'Back to Store';

  const topSub = isPaid
    ? order.qr_type === 'temporary'
      ? 'Mantra Happy Homes Temporary Access stickers ready. Scan each QR once to enter vehicle number, mobile, optional alternate/flat number, and active hours.'
      : 'Mantra Happy Homes Permanent Access stickers ready. Scan each QR once to save name, vehicle number, flat/villa number, mobile, alternate number, and owner/tenant status.'
    : isFailed
      ? 'We could not verify this UPI payment. If money was deducted, message us on WhatsApp with your Order ID.'
      : 'Your payment confirmation is received. Wait 2–5 minutes for automatic unlock, or message us on WhatsApp for instant approval.';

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
          <h2 style="margin:12px 0 6px;font-size:21px;font-family:'Plus Jakarta Sans',sans-serif;">Waiting for Quick Verification</h2>
          <p style="margin:0 0 18px;font-size:13.5px;color:var(--ink-body);max-width:520px;line-height:1.55;">
            Order <b>${escapeHtml(order.id)}</b> (${escapeHtml(order.customer_phone || 'No phone')}) is in our verification queue.
            Keep this page open — your QR stickers will unlock <b>automatically</b> as soon as ₹${escapeHtml(totalInr)} is confirmed.
          </p>
          <div class="pending-opts">
            <div class="p-opt">
              <div class="p-opt-tag">OPTION 1 · AUTOMATIC</div>
              <strong>Wait 2–5 Minutes Here</strong>
              <span>This page checks automatically every 4 seconds and unlocks your QRs as soon as approved.</span>
              <button type="button" class="btn btn-teal" style="width:100%;margin-top:auto;" onclick="window.location.reload()">Refresh Status Now</button>
            </div>
            <div class="p-opt p-opt-wa">
              <div class="p-opt-tag" style="color:#15803d;">OPTION 2 · FASTEST APPROVAL</div>
              <strong>Message on WhatsApp</strong>
              <span>Want instant approval? Send your payment screenshot to <b>+91 ${escapeHtml(WHATSAPP_NUMBER)}</b> with your Order ID pre-filled.</span>
              <a class="btn btn-wa" style="width:100%;margin-top:auto;" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener">${waSvg}<span>WhatsApp +91 ${escapeHtml(WHATSAPP_NUMBER)}</span></a>
            </div>
          </div>
          <div id="pollNote" style="margin-top:14px;font-size:11.5px;color:var(--muted);">● Live status active — checking every 4 seconds...</div>
        </div>`
      : `<div class="card pending-card" style="border-color:rgba(200,121,103,.38);">
          <h2 style="margin:0 0 6px;font-size:21px;color:#9F5444;font-family:'Plus Jakarta Sans',sans-serif;">Payment Not Verified</h2>
          <p style="margin:0 0 16px;font-size:13.5px;color:var(--ink-body);max-width:480px;">
            Order <b>${escapeHtml(order.id)}</b> could not be verified. If money was deducted from your UPI app, please message us on WhatsApp with your screenshot &amp; Order ID.
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <a class="btn btn-wa" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener">${waSvg}<span>Message on WhatsApp</span></a>
            <a class="btn btn-teal" href="/">Back to Store</a>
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
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet"/>
<style>
:root{
  --navy:#142B3B;
  --cream:#F6F3EC;
  --teal:#347D75;
  --teal-dark:#28645D;
  --teal-soft:#E8F3F1;
  --gold:#D5A968;
  --gold-soft:#F9F1E3;
  --coral:#C87967;
  --coral-soft:#FAEEEC;
  --white:#FFFFFF;
  --ink-body:#3A4B58;
  --muted:#60707C;
  --border:rgba(20,43,59,.12);
  --wa:#16a34a;
}
*{box-sizing:border-box}
body{
  margin:0;
  font-family:'Inter',system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
  background:var(--cream);
  color:var(--navy);
  min-height:100vh;
  padding:20px;
  -webkit-font-smoothing:antialiased;
}
.wrap{max-width:960px;margin:10px auto}
.brand-row{display:flex;align-items:center;gap:10px;margin-bottom:16px;font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:16px}
.brand-dot{width:32px;height:32px;border-radius:10px;background:var(--navy);color:var(--white);display:grid;place-items:center;font-size:11px;font-weight:900}
.topbar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px}
.topbar h1{font-family:'Plus Jakarta Sans',sans-serif;letter-spacing:-.02em}
.card{
  background:var(--white);border:1px solid var(--border);
  border-radius:22px;padding:22px;margin-bottom:18px;
  box-shadow:0 16px 38px -18px rgba(20,43,59,.12);
}
.pending-card{text-align:center;display:flex;flex-direction:column;align-items:center;padding:30px 22px;border-color:rgba(213,169,104,.4)}
.v-stepper{
  display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;max-width:520px;
  margin-bottom:20px;background:var(--cream);padding:7px;border-radius:13px;border:1px solid var(--border);
}
.v-step{display:flex;align-items:center;justify-content:center;gap:6px;padding:7px;border-radius:9px;font-size:11.5px;font-weight:700;color:var(--muted)}
.v-step .vn{width:19px;height:19px;border-radius:999px;display:grid;place-items:center;font-size:10px;font-weight:800;background:#E2DCD0;color:var(--navy)}
.v-step.done{color:var(--teal)}
.v-step.done .vn{background:var(--teal-soft);color:var(--teal)}
.v-step.active{background:var(--gold-soft);color:#8A6228}
.v-step.active .vn{background:var(--gold);color:var(--white)}
.pending-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;width:100%;max-width:680px;text-align:left}
@media(max-width:640px){.pending-opts{grid-template-columns:1fr}}
.p-opt{background:var(--cream);border:1px solid var(--border);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:8px}
.p-opt-wa{border-color:rgba(22,163,74,.28);background:#f0fdf4}
.p-opt-tag{font-size:10px;font-weight:800;letter-spacing:.7px;color:#8A6228}
.p-opt strong{font-size:15px}
.p-opt span{font-size:12.5px;color:var(--ink-body);line-height:1.45;margin-bottom:6px}
.pulse-dot{width:12px;height:12px;border-radius:999px;background:var(--gold)}
.pill{display:inline-block;padding:4px 11px;border-radius:999px;font-family:'Plus Jakarta Sans',sans-serif;font-size:10.5px;font-weight:800;letter-spacing:.4px}
.pill-teal{background:var(--teal-soft);color:var(--teal);border:1px solid rgba(52,125,117,.25)}
.pill-gold{background:var(--gold-soft);color:#8A6228;border:1px solid rgba(213,169,104,.4)}
.pill-err{background:var(--coral-soft);color:#9F5444;border:1px solid rgba(200,121,103,.35)}
.meta-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:4px 0 8px}
.meta-box{background:var(--cream);border:1px solid var(--border);border-radius:13px;padding:12px 14px}
.meta-box .k{font-size:10px;text-transform:uppercase;letter-spacing:.9px;color:var(--muted);font-weight:700}
.meta-box .v{font-size:15px;font-weight:800;margin-top:3px;color:var(--navy)}
.stickers{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px}
.sticker-card{background:var(--white);border:1px solid var(--border);border-radius:20px;padding:16px;text-align:center;box-shadow:0 12px 30px -16px rgba(20,43,59,.1)}
.sc-top{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:700;margin-bottom:10px}
.qr-box{width:225px;margin:0 auto 12px;border-radius:14px;overflow:hidden;box-shadow:0 8px 20px -10px rgba(20,43,59,.15)}
.qr-box svg{width:100%;height:auto;display:block}
.sc-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.btn{border:0;border-radius:999px;padding:10px 16px;font-family:'Plus Jakarta Sans',sans-serif;font-size:13px;font-weight:700;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;transition:background .2s}
.btn-sm{padding:7px 11px;font-size:12px;border-radius:10px}
.btn-teal{background:var(--teal);color:var(--white)}
.btn-teal:hover{background:var(--teal-dark)}
.btn-coral{background:var(--coral);color:var(--white)}
.btn-wa{background:var(--wa);color:var(--white)}
.btn-soft{background:var(--cream);color:var(--navy);border:1px solid var(--border)}
</style>
</head>
<body>
<div class="wrap">
  <div class="brand-row"><span class="brand-dot">QR</span><span>Mantra Happy Homes · AROHA Order Hub</span></div>
  <div class="topbar">
    <div>
      ${topPill}
      <h1 style="margin:8px 0 3px;font-size:25px;">Order ${escapeHtml(order.id)}</h1>
      <div style="font-size:13px;color:var(--ink-body);max-width:580px;line-height:1.45;">${escapeHtml(topSub)}</div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      ${isPaid ? `<a class="btn btn-teal" href="${printUrl}" target="_blank">Print Full Sheet (PDF)</a>` : ''}
      <a class="btn btn-soft" href="${backUrl}">${backLabel}</a>
    </div>
  </div>

  <div class="card">
    <div class="meta-grid">
      <div class="meta-box"><div class="k">Pack</div><div class="v">${escapeHtml(order.bundle_name)} (${order.quantity} QR)</div></div>
      <div class="meta-box"><div class="k">Amount</div><div class="v" style="color:var(--teal);">${Number(totalInr) === 0 ? '₹0 FREE' : `₹${totalInr}`}</div></div>
      <div class="meta-box"><div class="k">QR Mode</div><div class="v">${escapeHtml(String(order.qr_type || '').toUpperCase())}</div></div>
      <div class="meta-box"><div class="k">Status</div><div class="v">${escapeHtml(statusText)}</div></div>
    </div>
    ${
      order.customer_phone
        ? `<div style="font-size:12.5px;color:var(--ink-body);margin-top:8px;">Mobile: <b style="color:var(--navy);">${escapeHtml(order.customer_phone)}</b>${order.payment_ref ? ` · Ref: <b style="color:var(--navy);">${escapeHtml(order.payment_ref)}</b>` : ''}</div>`
        : ''
    }
    ${
      order.custom_note
        ? `<div style="font-size:12.5px;color:var(--ink-body);margin-top:6px;">Custom Requirement: <b style="color:var(--navy);">${escapeHtml(order.custom_note)}</b></div>`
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
      const vb = svgEl.viewBox && svgEl.viewBox.baseVal;
      const canvas = document.createElement('canvas');
      canvas.width = vb && vb.width ? Math.round(vb.width * 2) : 1870;
      canvas.height = vb && vb.height ? Math.round(vb.height * 2) : 2048;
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
<title>Print QR Stickers — Mantra Happy Homes · AROHA</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,Arial,sans-serif;background:#F6F3EC;color:#142B3B}
.bar{position:sticky;top:0;z-index:10;background:#ffffff;border-bottom:1px solid rgba(20,43,59,.14);padding:12px 20px;display:flex;justify-content:space-between;align-items:center}
.bar button{background:#347D75;color:#fff;border:0;border-radius:999px;padding:10px 18px;font-weight:700;cursor:pointer}
.grid{max-width:960px;margin:18px auto;padding:12px;display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.sticker{page-break-inside:avoid}
.sticker svg{width:100%;height:auto;display:block}
@media print{body{background:#fff;color:#000}.bar{display:none}.grid{margin:0;padding:6mm;max-width:none}}
</style>
</head>
<body>
<div class="bar">
  <div><b>Mantra Happy Homes · AROHA Sticker Sheet</b> · ${qrs.length} QR(s) · ${escapeHtml(baseUrl)}</div>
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
