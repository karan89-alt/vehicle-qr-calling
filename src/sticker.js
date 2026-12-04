const zlib = require('node:zlib');
const QRCode = require('qrcode');

function isFinderModule(r, c, count) {
  const inTop = r < 7;
  const inBot = r >= count - 7;
  const inLeft = c < 7;
  const inRight = c >= count - 7;
  return (inTop && inLeft) || (inTop && inRight) || (inBot && inLeft);
}

function buildQrDataPath(modules, offsetX, offsetY, size) {
  const count = modules.size;
  const cell = size / count;
  let d = '';
  for (let r = 0; r < count; r += 1) {
    for (let c = 0; c < count; c += 1) {
      if (isFinderModule(r, c, count)) continue;
      if (modules.get(r, c)) {
        const x = (offsetX + c * cell).toFixed(2);
        const y = (offsetY + r * cell).toFixed(2);
        const w = (cell + 0.05).toFixed(2);
        d += `M${x},${y}h${w}v${w}h-${w}z`;
      }
    }
  }
  return d;
}

function renderApertureFinderEyeSvg(x, y, eyeSize) {
  const cx = (x + eyeSize / 2).toFixed(2);
  const cy = (y + eyeSize / 2).toFixed(2);
  const outerPad = (eyeSize / 7) * 1.05;
  const whiteSize = eyeSize - outerPad * 2;
  const innerR = ((eyeSize / 7) * 1.55).toFixed(2);
  const bladeR = ((eyeSize / 7) * 1.15).toFixed(2);
  const rxOuter = (eyeSize * 0.16).toFixed(2);
  const rxWhite = (whiteSize * 0.14).toFixed(2);

  // Preserve 7x7 dark border + 5x5 pure white gap + 3x3 dark core with golden shutter iris
  return `
    <g>
      <rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${eyeSize.toFixed(2)}" height="${eyeSize.toFixed(2)}" rx="${rxOuter}" fill="#0f2234"/>
      <rect x="${(x + 1.5).toFixed(2)}" y="${(y + 1.5).toFixed(2)}" width="${(eyeSize - 3).toFixed(2)}" height="${(eyeSize - 3).toFixed(2)}" rx="${rxOuter}" fill="none" stroke="#d4a459" stroke-width="1.4" stroke-opacity="0.72"/>
      <rect x="${(x + outerPad).toFixed(2)}" y="${(y + outerPad).toFixed(2)}" width="${whiteSize.toFixed(2)}" height="${whiteSize.toFixed(2)}" rx="${rxWhite}" fill="#ffffff"/>
      <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#0f2234"/>
      <circle cx="${cx}" cy="${cy}" r="${(Number(innerR) - 1.2).toFixed(2)}" fill="none" stroke="url(#goldBright)" stroke-width="2.1"/>
      <g stroke="#e4b75d" stroke-width="1.45" stroke-linecap="round" opacity="0.92">
        <line x1="${cx}" y1="${(Number(cy) - Number(bladeR)).toFixed(2)}" x2="${(Number(cx) + Number(bladeR) * 0.52).toFixed(2)}" y2="${(Number(cy) - Number(bladeR) * 0.15).toFixed(2)}"/>
        <line x1="${(Number(cx) + Number(bladeR) * 0.86).toFixed(2)}" y1="${(Number(cy) - Number(bladeR) * 0.5).toFixed(2)}" x2="${(Number(cx) + Number(bladeR) * 0.15).toFixed(2)}" y2="${(Number(cy) + Number(bladeR) * 0.5).toFixed(2)}"/>
        <line x1="${(Number(cx) + Number(bladeR) * 0.86).toFixed(2)}" y1="${(Number(cy) + Number(bladeR) * 0.5).toFixed(2)}" x2="${(Number(cx) - Number(bladeR) * 0.35).toFixed(2)}" y2="${(Number(cy) + Number(bladeR) * 0.42).toFixed(2)}"/>
        <line x1="${cx}" y1="${(Number(cy) + Number(bladeR)).toFixed(2)}" x2="${(Number(cx) - Number(bladeR) * 0.52).toFixed(2)}" y2="${(Number(cy) + Number(bladeR) * 0.15).toFixed(2)}"/>
        <line x1="${(Number(cx) - Number(bladeR) * 0.86).toFixed(2)}" y1="${(Number(cy) + Number(bladeR) * 0.5).toFixed(2)}" x2="${(Number(cx) - Number(bladeR) * 0.15).toFixed(2)}" y2="${(Number(cy) - Number(bladeR) * 0.5).toFixed(2)}"/>
        <line x1="${(Number(cx) - Number(bladeR) * 0.86).toFixed(2)}" y1="${(Number(cy) - Number(bladeR) * 0.5).toFixed(2)}" x2="${(Number(cx) + Number(bladeR) * 0.35).toFixed(2)}" y2="${(Number(cy) - Number(bladeR) * 0.42).toFixed(2)}"/>
      </g>
      <circle cx="${cx}" cy="${cy}" r="${(Number(bladeR) * 0.34).toFixed(2)}" fill="#0f2234" stroke="#f5dc9b" stroke-width="1.2"/>
    </g>`;
}

function renderArtDecoCornerSvg(transform) {
  return `
    <g transform="${transform}" stroke="#d9b15e" fill="none" stroke-linecap="square">
      <path d="M16 74 V16 H74" stroke-width="2.4"/>
      <path d="M23 64 V23 H64" stroke-width="1.4" stroke-opacity="0.85"/>
      <path d="M16 44 H34 V16" stroke-width="1.3" stroke-opacity="0.7"/>
      <path d="M23 23 L48 48" stroke-width="1.4" stroke-opacity="0.8"/>
      <rect x="29" y="29" width="12" height="12" stroke-width="1.2" stroke-opacity="0.85"/>
      <polygon points="48,48 53,45 55,50 50,53" fill="#f5dc9b" stroke="none"/>
    </g>`;
}

function renderSideDecoWingSvg(xCenter, mirror = false) {
  const dir = mirror ? -1 : 1;
  return `
    <g transform="translate(${xCenter}, 340) scale(${dir}, 1)" fill="none" stroke="#c89e4e">
      <!-- Vertical circuit/Art-Deco stems -->
      <path d="M0 -88 V-32 L14 -18 V18 L0 32 V88" stroke-width="1.3" stroke-opacity="0.75"/>
      <path d="M-12 -64 V-24 L-2 -14" stroke-width="1.1" stroke-opacity="0.55"/>
      <path d="M-12 64 V24 L-2 14" stroke-width="1.1" stroke-opacity="0.55"/>
      <path d="M14 -56 V-28 L24 -18" stroke-width="1.0" stroke-opacity="0.55"/>
      <path d="M14 56 V28 L24 18" stroke-width="1.0" stroke-opacity="0.55"/>
      <circle cx="0" cy="-91" r="2.6" fill="#d9b15e" stroke="none"/>
      <circle cx="0" cy="91" r="2.6" fill="#d9b15e" stroke="none"/>
      <circle cx="-12" cy="-67" r="2.2" fill="#d9b15e" stroke="none"/>
      <circle cx="-12" cy="67" r="2.2" fill="#d9b15e" stroke="none"/>
      <circle cx="14" cy="-59" r="2.0" fill="#d9b15e" stroke="none"/>
      <circle cx="14" cy="59" r="2.0" fill="#d9b15e" stroke="none"/>
      <!-- Nested Art Deco Diamonds -->
      <polygon points="0,-28 24,0 0,28 -24,0" stroke-width="1.5" stroke-opacity="0.9"/>
      <polygon points="0,-18 15,0 0,18 -15,0" stroke-width="1.2" stroke-opacity="0.8"/>
      <polygon points="0,-8 7,0 0,8 -7,0" fill="#d9b15e" fill-opacity="0.4" stroke-width="1"/>
      <line x1="24" y1="0" x2="36" y2="0" stroke-width="1.4" stroke-opacity="0.85"/>
    </g>`;
}

/**
 * Art Deco Luxury Mantra Happy Homes Windshield & Visitor Sticker SVG (600x800).
 * Matches the Royal Midnight Navy, Champagne Gold, Warm Ivory, Octagonal SCAN ME Frame,
 * Winged Access Ribbon, and Golden Car Silhouette layout.
 */
function renderStickerSvg(scanUrl, { qrType = 'permanent' } = {}) {
  const isTemp = qrType === 'temporary';
  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const count = qr.modules.size;
  const qrSize = 228;
  const qrOffsetX = 186;
  const qrOffsetY = 226;
  const cell = qrSize / count;
  const eyeSize = cell * 7;

  const qrDataPath = buildQrDataPath(qr.modules, qrOffsetX, qrOffsetY, qrSize);
  const topLeftEye = renderApertureFinderEyeSvg(qrOffsetX, qrOffsetY, eyeSize);
  const topRightEye = renderApertureFinderEyeSvg(qrOffsetX + (count - 7) * cell, qrOffsetY, eyeSize);
  const bottomLeftEye = renderApertureFinderEyeSvg(qrOffsetX, qrOffsetY + (count - 7) * cell, eyeSize);

  const accessText = isTemp ? 'TEMPORARY ACCESS' : 'PERMANENT ACCESS';
  const plaqueGrad = isTemp ? 'tempPlaque' : 'permPlaque';
  const footLine2 = isTemp
    ? 'MANTRA HAPPY HOMES • VISITOR PASS • AUTO-EXPIRING'
    : 'MANTRA HAPPY HOMES • RESIDENT PASS • NO APP NEEDED';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <title>Mantra Happy Homes — ${accessText}</title>
  <defs>
    <linearGradient id="navyBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#081624"/>
      <stop offset="50%" stop-color="#102940"/>
      <stop offset="100%" stop-color="#091828"/>
    </linearGradient>
    <radialGradient id="topGlow" cx="50%" cy="55%" r="55%">
      <stop offset="0%" stop-color="#224a6b" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#091828" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="creamPanel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fcf8ee"/>
      <stop offset="50%" stop-color="#f7efde"/>
      <stop offset="100%" stop-color="#efe3c9"/>
    </linearGradient>
    <radialGradient id="qrGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
      <stop offset="65%" stop-color="#fdf7e7" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#efe3c9" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="goldBright" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#f7e2a8"/>
      <stop offset="30%" stop-color="#dfaf57"/>
      <stop offset="50%" stop-color="#fff2c9"/>
      <stop offset="72%" stop-color="#d29c42"/>
      <stop offset="100%" stop-color="#f5dc99"/>
    </linearGradient>
    <linearGradient id="goldVert" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff0c0"/>
      <stop offset="55%" stop-color="#d7a349"/>
      <stop offset="100%" stop-color="#a87626"/>
    </linearGradient>
    <linearGradient id="pillSteel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#293d50"/>
      <stop offset="50%" stop-color="#192837"/>
      <stop offset="100%" stop-color="#0f1b26"/>
    </linearGradient>
    <linearGradient id="silverBezel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4e5d6c"/>
      <stop offset="25%" stop-color="#dbe4ec"/>
      <stop offset="50%" stop-color="#394959"/>
      <stop offset="75%" stop-color="#d4a459"/>
      <stop offset="100%" stop-color="#22303e"/>
    </linearGradient>
    <linearGradient id="bezelInner" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f0eae0"/>
      <stop offset="50%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#e9e0cf"/>
    </linearGradient>
    <linearGradient id="tempPlaque" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#87480a"/>
      <stop offset="48%" stop-color="#d48422"/>
      <stop offset="100%" stop-color="#96500c"/>
    </linearGradient>
    <linearGradient id="permPlaque" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f4e47"/>
      <stop offset="48%" stop-color="#248074"/>
      <stop offset="100%" stop-color="#135750"/>
    </linearGradient>
    <linearGradient id="wingLeft" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0%" stop-color="#dfc07b" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#f8ebd0" stop-opacity="0.15"/>
    </linearGradient>
    <linearGradient id="wingRight" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#dfc07b" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#f8ebd0" stop-opacity="0.15"/>
    </linearGradient>
  </defs>

  <!-- Full Card Midnight Navy Canvas -->
  <rect x="0" y="0" width="600" height="800" fill="url(#navyBg)"/>
  <rect x="22" y="22" width="556" height="152" fill="url(#topGlow)"/>

  <!-- Middle Warm Ivory Art Deco Panel -->
  <rect x="22" y="172" width="556" height="394" fill="url(#creamPanel)"/>
  <circle cx="300" cy="340" r="210" fill="url(#qrGlow)"/>

  <!-- Outer & Inner Metallic Gold Double Borders -->
  <rect x="8" y="8" width="584" height="784" fill="none" stroke="#c89e4e" stroke-width="1.4" stroke-opacity="0.75"/>
  <rect x="16" y="16" width="568" height="768" fill="none" stroke="url(#goldBright)" stroke-width="2.2"/>
  <rect x="22" y="22" width="556" height="756" fill="none" stroke="#d4a459" stroke-width="1" stroke-opacity="0.55"/>

  <!-- Four Art Deco Stepped Corner Brackets -->
  ${renderArtDecoCornerSvg('')}
  ${renderArtDecoCornerSvg('translate(600, 0) scale(-1, 1)')}
  ${renderArtDecoCornerSvg('translate(0, 800) scale(1, -1)')}
  ${renderArtDecoCornerSvg('translate(600, 800) scale(-1, -1)')}

  <!-- TOP HEADER: SOCIETY PARKING PASS + MANTRA HAPPY HOMES + PILL -->
  <g stroke="#d4a459" stroke-width="1.2" fill="none" opacity="0.88">
    <path d="M106 42 H152 C159 42 162 35 169 37.5 C174 39.5 170 46.5 163 46.5 C157 46.5 156 42 161 42"/>
    <path d="M494 42 H448 C441 42 438 35 431 37.5 C426 39.5 430 46.5 437 46.5 C443 46.5 444 42 439 42"/>
  </g>
  <text x="300" y="46.5" text-anchor="middle" font-family="'Georgia', 'Palatino Linotype', 'Times New Roman', serif" font-size="12.5" font-weight="700" letter-spacing="2.0" fill="#f3e6c8">SOCIETY PARKING PASS</text>

  <!-- Glowing 4-Point Stars Flanking Society Name -->
  <g fill="#fff0c0">
    <path d="M42 68 L45 78.5 L55.5 81.5 L45 84.5 L42 95 L39 84.5 L28.5 81.5 L39 78.5 Z"/>
    <path d="M58 95 L59.4 99.5 L64 101 L59.4 102.4 L58 107 L56.6 102.4 L52 101 L56.6 99.5 Z" opacity="0.85"/>
    <path d="M558 68 L561 78.5 L571.5 81.5 L561 84.5 L558 95 L555 84.5 L544.5 81.5 L555 78.5 Z"/>
    <path d="M542 95 L543.4 99.5 L548 101 L543.4 102.4 L542 107 L540.6 102.4 L536 101 L540.6 99.5 Z" opacity="0.85"/>
  </g>

  <!-- Society Name: MANTRA HAPPY HOMES -->
  <text x="301.5" y="95.5" text-anchor="middle" font-family="'Georgia', 'Palatino Linotype', 'Book Antiqua', 'Times New Roman', serif" font-size="32.5" font-weight="700" letter-spacing="0.8" fill="#040b12" opacity="0.72">MANTRA HAPPY HOMES</text>
  <text x="300" y="94" text-anchor="middle" font-family="'Georgia', 'Palatino Linotype', 'Book Antiqua', 'Times New Roman', serif" font-size="32.5" font-weight="700" letter-spacing="0.8" fill="url(#goldBright)">MANTRA HAPPY HOMES</text>

  <!-- Metallic Purpose Pill -->
  <rect x="74" y="114" width="452" height="36" rx="18" fill="url(#pillSteel)" stroke="#cbd5e1" stroke-width="1.8" stroke-opacity="0.75"/>
  <rect x="78" y="118" width="444" height="28" rx="14" fill="none" stroke="#d4a459" stroke-width="0.9" stroke-opacity="0.5"/>
  <text x="300" y="137" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="13" font-weight="700" letter-spacing="1.0" fill="#f8fafc">SCAN TO REACH - PARKING OR EMERGENCY</text>

  <!-- Top-to-Middle Divider Bar -->
  <line x1="22" y1="171" x2="578" y2="171" stroke="url(#goldBright)" stroke-width="2"/>
  <line x1="22" y1="175" x2="578" y2="175" stroke="#102638" stroke-width="1.2"/>

  <!-- MIDDLE PANEL SIDE GEOMETRIC WINGS -->
  ${renderSideDecoWingSvg(66, false)}
  ${renderSideDecoWingSvg(534, true)}

  <!-- OCTAGONAL METALLIC BEZEL AROUND QR -->
  <polygon points="146,184 454,184 476,206 476,474 454,496 146,496 124,474 124,206" fill="#0d2134" stroke="url(#silverBezel)" stroke-width="4.5"/>
  <polygon points="151,190 449,190 469,210 469,470 449,490 151,490 131,470 131,210" fill="url(#bezelInner)" stroke="#b89149" stroke-width="1.5"/>
  <polygon points="155,195 445,195 464,214 464,466 445,485 155,485 136,466 136,214" fill="none" stroke="#8a99a8" stroke-width="1" stroke-opacity="0.6"/>

  <!-- Bezel Corner Rivets -->
  <g fill="#1d354d" stroke="#d4a459" stroke-width="0.8">
    <circle cx="147" cy="206" r="2.6"/>
    <circle cx="453" cy="206" r="2.6"/>
    <circle cx="147" cy="474" r="2.6"/>
    <circle cx="453" cy="474" r="2.6"/>
  </g>

  <!-- Top & Bottom SCAN ME Labels inside Octagonal Bezel -->
  <g fill="#102638">
    <polygon points="227,207 235,202 235,212"/>
    <polygon points="237,207 245,202 245,212"/>
    <text x="300" y="211.5" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="12.5" font-weight="900" letter-spacing="1.6">SCAN ME</text>
    <polygon points="363,202 371,207 363,212"/>
    <polygon points="353,202 361,207 353,212"/>

    <polygon points="227,474 235,469 235,479"/>
    <polygon points="237,474 245,469 245,479"/>
    <text x="300" y="478.5" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="12.5" font-weight="900" letter-spacing="1.6">SCAN ME</text>
    <polygon points="363,469 371,474 363,479"/>
    <polygon points="353,469 361,474 353,479"/>
  </g>

  <!-- Pure White QR Square Stage + High-Contrast QR + Aperture Eyes -->
  <rect x="172" y="218" width="256" height="244" rx="10" fill="#ffffff" stroke="#102638" stroke-opacity="0.16" stroke-width="1.2"/>
  <path d="${qrDataPath}" fill="#0f2234"/>
  ${topLeftEye}
  ${topRightEye}
  ${bottomLeftEye}

  <!-- WINGED ACCESS PLAQUE DIRECTLY BELOW QR -->
  <g>
    <!-- Feathered Golden Wings Left & Right -->
    <path d="M138 522 C110 518 76 510 54 504 C74 517 98 523 136 527 Z" fill="url(#wingLeft)"/>
    <path d="M138 529 C112 529 84 524 64 520 C84 530 108 534 136 534 Z" fill="url(#wingLeft)"/>
    <path d="M138 536 C116 539 94 538 78 535 C96 543 116 544 138 542 Z" fill="url(#wingLeft)"/>

    <path d="M462 522 C490 518 524 510 546 504 C526 517 502 523 464 527 Z" fill="url(#wingRight)"/>
    <path d="M462 529 C488 529 516 524 536 520 C516 530 492 534 464 534 Z" fill="url(#wingRight)"/>
    <path d="M462 536 C484 539 506 538 522 535 C504 543 484 544 462 542 Z" fill="url(#wingRight)"/>

    <!-- Ornate Stepped / Scalloped Access Plaque -->
    <path d="M148 509 L282 509 Q300 502 318 509 L452 509 Q464 509 466 521 L466 539 Q464 551 452 551 L318 551 Q300 558 282 551 L148 551 Q136 551 134 539 L134 521 Q136 509 148 509 Z"
      fill="url(#${plaqueGrad})" stroke="url(#goldBright)" stroke-width="2.4"/>
    <path d="M151 513 L283 513 Q300 507 317 513 L449 513 Q459 513 461 523 L461 537 Q459 547 449 547 L317 547 Q300 553 283 547 L151 547 Q141 547 139 537 L139 523 Q141 513 151 513 Z"
      fill="none" stroke="#fff2c9" stroke-width="0.9" stroke-opacity="0.55"/>
    <circle cx="154" cy="530" r="2.5" fill="#fff2c9"/>
    <circle cx="446" cy="530" r="2.5" fill="#fff2c9"/>
    <text x="300" y="537" text-anchor="middle" font-family="'Georgia', 'Palatino Linotype', 'Times New Roman', serif" font-size="19.5" font-weight="700" letter-spacing="1.6" fill="#ffffff">${accessText}</text>
  </g>

  <!-- Middle-to-Bottom Divider Bar -->
  <line x1="22" y1="566" x2="578" y2="566" stroke="url(#goldBright)" stroke-width="2.4"/>
  <line x1="22" y1="571" x2="578" y2="571" stroke="#c89e4e" stroke-width="1" stroke-opacity="0.65"/>

  <!-- BOTTOM LUXURY CAR SHOWCASE PANEL -->
  <rect x="34" y="580" width="532" height="122" rx="10" fill="#081623" stroke="#c89e4e" stroke-width="1.3" stroke-opacity="0.72"/>
  <rect x="40" y="586" width="520" height="110" rx="7" fill="none" stroke="#c89e4e" stroke-width="0.9" stroke-opacity="0.4"/>

  <!-- Art Deco Radiating Geometric Linework Behind Car -->
  <g stroke="#c89e4e" stroke-opacity="0.28" fill="none" stroke-width="1.1">
    <path d="M40 696 C78 656 100 620 116 586"/>
    <path d="M40 676 C68 644 88 614 102 586"/>
    <path d="M40 652 C60 630 74 608 86 586"/>
    <path d="M560 696 C522 656 500 620 484 586"/>
    <path d="M560 676 C532 644 512 614 498 586"/>
    <path d="M560 652 C540 630 526 608 514 586"/>
    <polygon points="104,641 142,603 180,641 142,679"/>
    <polygon points="116,641 142,615 168,641 142,667"/>
    <polygon points="420,641 458,603 496,641 458,679"/>
    <polygon points="432,641 458,615 484,641 458,667"/>
    <line x1="58" y1="686" x2="542" y2="686" stroke-opacity="0.45"/>
    <line x1="88" y1="692" x2="512" y2="692" stroke-opacity="0.28"/>
  </g>

  <!-- Sleek Golden Line-Art Sedan Silhouette -->
  <g fill="none" stroke="url(#goldVert)" stroke-linecap="round" stroke-linejoin="round">
    <!-- Main Outer Body Contour -->
    <path d="M168 666 L160 662 C156 654 157 643 163 637 L171 633 C196 616 232 606 276 606 C322 606 356 621 384 633 L426 639 C439 642 444 650 442 661 L430 666" stroke-width="2.8"/>
    <path d="M229 666 L367 666" stroke-width="2.6"/>
    <!-- Window Glass Sweep & Pillar -->
    <path d="M196 634 C222 616 254 612 288 612 C320 612 346 621 364 633 Z" stroke-width="2.1"/>
    <line x1="278" y1="612" x2="275" y2="633" stroke-width="1.8"/>
    <!-- Sculpted Side Door Flow Lines -->
    <path d="M225 650 C266 641 312 643 356 652" stroke-width="1.6" stroke-opacity="0.85"/>
    <path d="M236 658 C275 653 314 655 349 660" stroke-width="1.2" stroke-opacity="0.7"/>
    <!-- Headlight & Taillight Accents -->
    <path d="M412 644 L436 646 L429 652 Z" fill="#f7e2a8" stroke-width="1"/>
    <path d="M163 644 L177 642 L173 648 Z" fill="#f7e2a8" stroke-width="1"/>
    <!-- Front & Rear Alloy Wheels -->
    <circle cx="204" cy="665" r="22" fill="#081623" stroke="url(#goldVert)" stroke-width="3.2"/>
    <circle cx="204" cy="665" r="14.5" stroke-width="1.8"/>
    <circle cx="204" cy="665" r="4.5" fill="#e6be6c" stroke="none"/>
    <line x1="204" y1="651" x2="204" y2="679" stroke-width="1.3"/>
    <line x1="191.5" y1="658" x2="216.5" y2="672" stroke-width="1.3"/>
    <line x1="191.5" y1="672" x2="216.5" y2="658" stroke-width="1.3"/>

    <circle cx="392" cy="665" r="22" fill="#081623" stroke="url(#goldVert)" stroke-width="3.2"/>
    <circle cx="392" cy="665" r="14.5" stroke-width="1.8"/>
    <circle cx="392" cy="665" r="4.5" fill="#e6be6c" stroke="none"/>
    <line x1="392" y1="651" x2="392" y2="679" stroke-width="1.3"/>
    <line x1="379.5" y1="658" x2="404.5" y2="672" stroke-width="1.3"/>
    <line x1="379.5" y1="672" x2="404.5" y2="658" stroke-width="1.3"/>
  </g>

  <!-- Home + Keyhole Shield Badge above Car -->
  <g transform="translate(415, 594)">
    <circle cx="19" cy="19" r="20" fill="#0b1d2e" stroke="#d4a459" stroke-width="1.5" stroke-opacity="0.85"/>
    <path d="M6 18 L19 7 L32 18 V30 H6 Z" fill="#d9ad56"/>
    <circle cx="19" cy="18.5" r="2.7" fill="#0b1d2e"/>
    <path d="M17.7 20.5 L20.3 20.5 L21.1 26.5 L16.9 26.5 Z" fill="#0b1d2e"/>
  </g>

  <!-- BOTTOM FOOTER TEXT (ZERO QR ID) -->
  <polygon points="118,722 122,718 126,722 122,726" fill="#d4a459"/>
  <text x="300" y="726" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="13.5" font-weight="700" letter-spacing="1.4" fill="#f3e6c8">OPEN CAMERA  •  SCAN QR  •  TAP TO CALL</text>
  <polygon points="474,722 478,718 482,722 478,726" fill="#d4a459"/>

  <line x1="66" y1="739" x2="534" y2="739" stroke="#d4a459" stroke-width="1.1" stroke-opacity="0.55"/>
  <text x="300" y="761" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="12" font-weight="800" letter-spacing="1.1" fill="#e8c375">${footLine2}</text>
</svg>`;
}

// Pure-Node Anti-Aliased Vector-Stroke Rasterizer for Server-Side PNG
const STROKE_FONT = {
  ' ': [],
  '?': [[[0.18, 0.22], [0.22, 0.08], [0.5, 0.04], [0.78, 0.12], [0.8, 0.34], [0.5, 0.54], [0.5, 0.72]], [[0.5, 0.92], [0.5, 0.95]]],
  '!': [[[0.5, 0.05], [0.5, 0.7]], [[0.5, 0.91], [0.5, 0.95]]],
  '.': [[[0.5, 0.9], [0.5, 0.94]]],
  ',': [[[0.54, 0.85], [0.44, 1.02]]],
  ':': [[[0.5, 0.28], [0.5, 0.34]], [[0.5, 0.72], [0.5, 0.78]]],
  '/': [[[0.8, 0.06], [0.2, 0.94]]],
  '-': [[[0.2, 0.52], [0.8, 0.52]]],
  '+': [[[0.5, 0.28], [0.5, 0.76]], [[0.24, 0.52], [0.76, 0.52]]],
  '·': [[[0.5, 0.48], [0.5, 0.53]]],
  '•': [[[0.5, 0.48], [0.5, 0.53]]],
  'A': [[[0.12, 0.94], [0.5, 0.06], [0.88, 0.94]], [[0.25, 0.64], [0.75, 0.64]]],
  'B': [[[0.18, 0.06], [0.18, 0.94]], [[0.18, 0.06], [0.64, 0.06], [0.8, 0.18], [0.8, 0.36], [0.64, 0.48], [0.18, 0.48]], [[0.64, 0.48], [0.84, 0.6], [0.84, 0.82], [0.66, 0.94], [0.18, 0.94]]],
  'C': [[[0.84, 0.22], [0.68, 0.06], [0.36, 0.06], [0.16, 0.24], [0.16, 0.76], [0.36, 0.94], [0.68, 0.94], [0.84, 0.78]]],
  'D': [[[0.18, 0.06], [0.18, 0.94], [0.58, 0.94], [0.84, 0.76], [0.84, 0.24], [0.58, 0.06], [0.18, 0.06]]],
  'E': [[[0.82, 0.06], [0.2, 0.06], [0.2, 0.94], [0.82, 0.94]], [[0.2, 0.48], [0.72, 0.48]]],
  'F': [[[0.82, 0.06], [0.2, 0.06], [0.2, 0.94]], [[0.2, 0.48], [0.72, 0.48]]],
  'G': [[[0.82, 0.22], [0.66, 0.06], [0.34, 0.06], [0.16, 0.24], [0.16, 0.76], [0.34, 0.94], [0.72, 0.94], [0.84, 0.78], [0.84, 0.52], [0.54, 0.52]]],
  'H': [[[0.18, 0.06], [0.18, 0.94]], [[0.82, 0.06], [0.82, 0.94]], [[0.18, 0.48], [0.82, 0.48]]],
  'I': [[[0.3, 0.06], [0.7, 0.06]], [[0.5, 0.06], [0.5, 0.94]], [[0.3, 0.94], [0.7, 0.94]]],
  'J': [[[0.26, 0.06], [0.76, 0.06]], [[0.64, 0.06], [0.64, 0.74], [0.5, 0.94], [0.28, 0.94], [0.16, 0.78]]],
  'K': [[[0.18, 0.06], [0.18, 0.94]], [[0.82, 0.06], [0.2, 0.52], [0.84, 0.94]]],
  'L': [[[0.2, 0.06], [0.2, 0.94], [0.82, 0.94]]],
  'M': [[[0.14, 0.94], [0.14, 0.06], [0.5, 0.62], [0.86, 0.06], [0.86, 0.94]]],
  'N': [[[0.18, 0.94], [0.18, 0.06], [0.82, 0.94], [0.82, 0.06]]],
  'O': [[[0.5, 0.06], [0.78, 0.14], [0.86, 0.5], [0.78, 0.86], [0.5, 0.94], [0.22, 0.86], [0.14, 0.5], [0.22, 0.14], [0.5, 0.06]]],
  'P': [[[0.18, 0.94], [0.18, 0.06], [0.66, 0.06], [0.84, 0.18], [0.84, 0.42], [0.66, 0.54], [0.18, 0.54]]],
  'Q': [[[0.5, 0.06], [0.78, 0.14], [0.86, 0.5], [0.78, 0.86], [0.5, 0.94], [0.22, 0.86], [0.14, 0.5], [0.22, 0.14], [0.5, 0.06]], [[0.56, 0.68], [0.86, 0.96]]],
  'R': [[[0.18, 0.94], [0.18, 0.06], [0.66, 0.06], [0.82, 0.18], [0.82, 0.4], [0.66, 0.52], [0.18, 0.52]], [[0.54, 0.52], [0.84, 0.94]]],
  'S': [[[0.8, 0.2], [0.64, 0.06], [0.34, 0.06], [0.18, 0.2], [0.2, 0.4], [0.78, 0.56], [0.82, 0.78], [0.64, 0.94], [0.34, 0.94], [0.16, 0.8]]],
  'T': [[[0.14, 0.06], [0.86, 0.06]], [[0.5, 0.06], [0.5, 0.94]]],
  'U': [[[0.18, 0.06], [0.18, 0.74], [0.34, 0.94], [0.66, 0.94], [0.82, 0.74], [0.82, 0.06]]],
  'V': [[[0.16, 0.06], [0.5, 0.94], [0.84, 0.06]]],
  'W': [[[0.1, 0.06], [0.28, 0.94], [0.5, 0.4], [0.72, 0.94], [0.9, 0.06]]],
  'X': [[[0.16, 0.06], [0.84, 0.94]], [[0.84, 0.06], [0.16, 0.94]]],
  'Y': [[[0.16, 0.06], [0.5, 0.52], [0.84, 0.06]], [[0.5, 0.52], [0.5, 0.94]]],
  'Z': [[[0.16, 0.06], [0.84, 0.06], [0.16, 0.94], [0.84, 0.94]]],
  '0': [[[0.5, 0.06], [0.78, 0.16], [0.84, 0.5], [0.78, 0.84], [0.5, 0.94], [0.22, 0.84], [0.16, 0.5], [0.22, 0.16], [0.5, 0.06]], [[0.24, 0.78], [0.76, 0.22]]],
  '1': [[[0.32, 0.22], [0.52, 0.06], [0.52, 0.94]], [[0.28, 0.94], [0.76, 0.94]]],
  '2': [[[0.2, 0.22], [0.36, 0.06], [0.66, 0.06], [0.82, 0.2], [0.8, 0.4], [0.18, 0.94], [0.84, 0.94]]],
  '3': [[[0.2, 0.14], [0.38, 0.06], [0.66, 0.06], [0.82, 0.22], [0.8, 0.38], [0.46, 0.48], [0.8, 0.58], [0.84, 0.78], [0.66, 0.94], [0.34, 0.94], [0.18, 0.82]]],
  '4': [[[0.68, 0.94], [0.68, 0.06], [0.16, 0.64], [0.86, 0.64]]],
  '5': [[[0.8, 0.06], [0.24, 0.06], [0.2, 0.44], [0.62, 0.44], [0.84, 0.58], [0.82, 0.82], [0.64, 0.94], [0.32, 0.94], [0.18, 0.82]]],
  '6': [[[0.78, 0.16], [0.62, 0.06], [0.34, 0.06], [0.18, 0.24], [0.16, 0.76], [0.34, 0.94], [0.68, 0.94], [0.84, 0.78], [0.82, 0.56], [0.64, 0.46], [0.2, 0.46]]],
  '7': [[[0.16, 0.06], [0.84, 0.06], [0.36, 0.94]]],
  '8': [[[0.5, 0.06], [0.76, 0.14], [0.78, 0.34], [0.5, 0.46], [0.22, 0.34], [0.24, 0.14], [0.5, 0.06]], [[0.5, 0.46], [0.82, 0.6], [0.82, 0.82], [0.66, 0.94], [0.34, 0.94], [0.18, 0.82], [0.18, 0.6], [0.5, 0.46]]],
  '9': [[[0.82, 0.52], [0.36, 0.52], [0.18, 0.38], [0.18, 0.18], [0.34, 0.06], [0.66, 0.06], [0.84, 0.22], [0.84, 0.76], [0.66, 0.94], [0.36, 0.94], [0.22, 0.84]]],
};

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodeRgbaPng(width, height, pixels) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0;
    pixels.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function blendPixel(pixels, W, H, x, y, r, g, b, a = 1) {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const idx = (y * W + x) * 4;
  if (a >= 0.999) {
    pixels[idx] = r;
    pixels[idx + 1] = g;
    pixels[idx + 2] = b;
    pixels[idx + 3] = 255;
    return;
  }
  const inv = 1 - a;
  pixels[idx] = Math.round(pixels[idx] * inv + r * a);
  pixels[idx + 1] = Math.round(pixels[idx + 1] * inv + g * a);
  pixels[idx + 2] = Math.round(pixels[idx + 2] * inv + b * a);
  pixels[idx + 3] = 255;
}

function fillRect(pixels, W, H, x0, y0, w, h, r, g, b, alpha = 1) {
  const xStart = Math.max(0, Math.floor(x0));
  const yStart = Math.max(0, Math.floor(y0));
  const xEnd = Math.min(W, Math.floor(x0 + w));
  const yEnd = Math.min(H, Math.floor(y0 + h));
  for (let y = yStart; y < yEnd; y += 1) {
    for (let x = xStart; x < xEnd; x += 1) {
      blendPixel(pixels, W, H, x, y, r, g, b, alpha);
    }
  }
}

function fillRoundRect(pixels, W, H, x0, y0, w, h, rad, r, g, b, alpha = 1) {
  const xStart = Math.max(0, Math.floor(x0));
  const yStart = Math.max(0, Math.floor(y0));
  const xEnd = Math.min(W, Math.ceil(x0 + w));
  const yEnd = Math.min(H, Math.ceil(y0 + h));
  const radSq = rad * rad;
  for (let y = yStart; y < yEnd; y += 1) {
    for (let x = xStart; x < xEnd; x += 1) {
      const cx = x < x0 + rad ? x0 + rad : x > x0 + w - rad ? x0 + w - rad : x;
      const cy = y < y0 + rad ? y0 + rad : y > y0 + h - rad ? y0 + h - rad : y;
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= radSq) {
        blendPixel(pixels, W, H, x, y, r, g, b, alpha);
      }
    }
  }
}

function fillChamferRect(pixels, W, H, x0, y0, w, h, cut, r, g, b, alpha = 1) {
  const xStart = Math.max(0, Math.floor(x0));
  const yStart = Math.max(0, Math.floor(y0));
  const xEnd = Math.min(W, Math.ceil(x0 + w));
  const yEnd = Math.min(H, Math.ceil(y0 + h));
  for (let y = yStart; y < yEnd; y += 1) {
    for (let x = xStart; x < xEnd; x += 1) {
      const dx = Math.min(x - x0, x0 + w - x);
      const dy = Math.min(y - y0, y0 + h - y);
      if (dx + dy >= cut) {
        blendPixel(pixels, W, H, x, y, r, g, b, alpha);
      }
    }
  }
}

function drawCapsuleLine(pixels, W, H, x1, y1, x2, y2, radius, r, g, b, alpha = 1) {
  const minX = Math.max(0, Math.floor(Math.min(x1, x2) - radius - 1));
  const maxX = Math.min(W - 1, Math.ceil(Math.max(x1, x2) + radius + 1));
  const minY = Math.max(0, Math.floor(Math.min(y1, y2) - radius - 1));
  const maxY = Math.min(H - 1, Math.ceil(Math.max(y1, y2) + radius + 1));
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      let t = lenSq === 0 ? 0 : ((x - x1) * vx + (y - y1) * vy) / lenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      const dx = x - (x1 + t * vx);
      const dy = y - (y1 + t * vy);
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= radius + 0.8) {
        const cov = (dist <= radius - 0.5 ? 1 : Math.max(0, Math.min(1, radius + 0.5 - dist))) * alpha;
        blendPixel(pixels, W, H, x, y, r, g, b, cov);
      }
    }
  }
}

function drawPolyline(pixels, W, H, pts, radius, r, g, b, alpha = 1) {
  for (let i = 0; i < pts.length - 1; i += 1) {
    drawCapsuleLine(pixels, W, H, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], radius, r, g, b, alpha);
  }
}

function drawCircleRing(pixels, W, H, cx, cy, rad, thickness, r, g, b, alpha = 1) {
  const minX = Math.max(0, Math.floor(cx - rad - thickness - 2));
  const maxX = Math.min(W - 1, Math.ceil(cx + rad + thickness + 2));
  const minY = Math.max(0, Math.floor(cy - rad - thickness - 2));
  const maxY = Math.min(H - 1, Math.ceil(cy + rad + thickness + 2));
  const half = thickness / 2;
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dist = Math.abs(Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) - rad);
      if (dist <= half + 0.8) {
        const cov = (dist <= half - 0.4 ? 1 : Math.max(0, Math.min(1, half + 0.5 - dist))) * alpha;
        blendPixel(pixels, W, H, x, y, r, g, b, cov);
      }
    }
  }
}

function drawStrokeText(pixels, W, H, text, x, y, charW, charH, strokeR, r, g, b, centered = true) {
  const str = String(text || '').toUpperCase();
  const advance = charW * 1.18;
  const totalW = str.length * advance - charW * 0.18;
  let curX = centered ? x - totalW / 2 : x;
  const topY = y - charH / 2;

  for (const ch of str) {
    const paths = STROKE_FONT[ch] || [];
    for (const poly of paths) {
      for (let i = 0; i < poly.length - 1; i += 1) {
        const [px1, py1] = poly[i];
        const [px2, py2] = poly[i + 1];
        drawCapsuleLine(
          pixels,
          W,
          H,
          curX + px1 * charW,
          topY + py1 * charH,
          curX + px2 * charW,
          topY + py2 * charH,
          strokeR,
          r,
          g,
          b
        );
      }
    }
    curX += advance;
  }
}

function drawPngCornerBracket(pixels, W, H, sx, sy, ox, oy) {
  const tx = (x) => (sx > 0 ? ox + x : ox - x);
  const ty = (y) => (sy > 0 ? oy + y : oy - y);
  drawPolyline(pixels, W, H, [[tx(0), ty(58)], [tx(0), ty(0)], [tx(58), ty(0)]], 1.2, 223, 178, 91);
  drawPolyline(pixels, W, H, [[tx(7), ty(48)], [tx(7), ty(7)], [tx(48), ty(7)]], 0.8, 212, 164, 89, 0.85);
  drawPolyline(pixels, W, H, [[tx(7), ty(7)], [tx(32), ty(32)]], 0.8, 212, 164, 89, 0.8);
  drawPolyline(pixels, W, H, [[tx(13), ty(13)], [tx(25), ty(13)], [tx(25), ty(25)], [tx(13), ty(25)], [tx(13), ty(13)]], 0.7, 212, 164, 89, 0.85);
}

function drawPngEye(pixels, W, H, x, y, eyeSize) {
  const outerPad = Math.max(3, Math.round(eyeSize / 7));
  fillRoundRect(pixels, W, H, x, y, eyeSize, eyeSize, Math.round(eyeSize * 0.16), 15, 34, 52);
  fillRoundRect(pixels, W, H, x + outerPad, y + outerPad, eyeSize - outerPad * 2, eyeSize - outerPad * 2, Math.round(eyeSize * 0.1), 255, 255, 255);
  const cx = x + eyeSize / 2;
  const cy = y + eyeSize / 2;
  const rCore = (eyeSize / 7) * 1.55;
  fillRoundRect(pixels, W, H, cx - rCore, cy - rCore, rCore * 2, rCore * 2, rCore, 15, 34, 52);
  drawCircleRing(pixels, W, H, cx, cy, rCore - 1.2, 2.0, 228, 183, 93);
  const br = rCore * 0.72;
  drawCapsuleLine(pixels, W, H, cx, cy - br, cx + br * 0.5, cy - br * 0.15, 0.8, 228, 183, 93);
  drawCapsuleLine(pixels, W, H, cx + br * 0.85, cy, cx - br * 0.15, cy + br * 0.5, 0.8, 228, 183, 93);
  drawCapsuleLine(pixels, W, H, cx - br * 0.85, cy, cx + br * 0.15, cy - br * 0.5, 0.8, 228, 183, 93);
}

/**
 * Pure-Node anti-aliased Art Deco PNG sticker renderer (NO QR ID printed on sticker).
 * Matches the Royal Midnight Navy, Champagne Gold, Warm Ivory, Octagonal SCAN ME Frame,
 * Winged Access Plaque, and Golden Car Silhouette SVG sticker.
 */
function renderStickerPng(scanUrl, { qrType = 'permanent' } = {}) {
  const isTemp = qrType === 'temporary';
  const W = 600;
  const H = 800;
  const pixels = Buffer.alloc(W * H * 4, 255);

  // Full Midnight Navy Background
  fillRect(pixels, W, H, 0, 0, W, H, 11, 27, 43);

  // Middle Warm Ivory Panel
  fillRect(pixels, W, H, 22, 172, 556, 394, 248, 240, 223);

  // Outer & Inner Gold Double Borders + Art Deco Corner Brackets
  drawPolyline(pixels, W, H, [[8, 8], [592, 8], [592, 792], [8, 792], [8, 8]], 0.9, 200, 158, 78, 0.78);
  drawPolyline(pixels, W, H, [[16, 16], [584, 16], [584, 784], [16, 784], [16, 16]], 1.2, 226, 182, 95);
  drawPngCornerBracket(pixels, W, H, 1, 1, 16, 16);
  drawPngCornerBracket(pixels, W, H, -1, 1, 584, 16);
  drawPngCornerBracket(pixels, W, H, 1, -1, 16, 784);
  drawPngCornerBracket(pixels, W, H, -1, -1, 584, 784);

  // Top Header: Scroll Lines + SOCIETY PARKING PASS + Stars + MANTRA HAPPY HOMES + Pill
  drawCapsuleLine(pixels, W, H, 118, 42, 180, 42, 0.8, 212, 164, 89);
  drawCapsuleLine(pixels, W, H, 420, 42, 482, 42, 0.8, 212, 164, 89);
  drawStrokeText(pixels, W, H, 'SOCIETY PARKING PASS', 300, 42, 8.6, 12, 1.0, 243, 230, 200, true);

  // 4-point Stars flanking society name
  for (const sx of [46, 554]) {
    drawCapsuleLine(pixels, W, H, sx, 68, sx, 96, 1.4, 255, 240, 192);
    drawCapsuleLine(pixels, W, H, sx - 14, 82, sx + 14, 82, 1.4, 255, 240, 192);
    fillRoundRect(pixels, W, H, sx - 3.5, 78.5, 7, 7, 3.5, 255, 248, 224);
  }

  // MANTRA HAPPY HOMES
  drawStrokeText(pixels, W, H, 'MANTRA HAPPY HOMES', 301.5, 84.5, 20, 31, 3.0, 4, 11, 18, true);
  drawStrokeText(pixels, W, H, 'MANTRA HAPPY HOMES', 300, 83, 20, 31, 2.8, 245, 215, 144, true);

  // Metallic Purpose Pill
  fillRoundRect(pixels, W, H, 74, 114, 452, 36, 18, 195, 206, 218);
  fillRoundRect(pixels, W, H, 76, 116, 448, 32, 16, 26, 42, 57);
  drawStrokeText(pixels, W, H, 'SCAN TO REACH - PARKING OR EMERGENCY', 300, 132, 8.4, 12, 1.05, 248, 250, 252, true);

  // Gold Divider Bar
  fillRect(pixels, W, H, 22, 171, 556, 3, 223, 175, 87);

  // Side Art Deco Diamond Wings in Middle Panel
  for (const [cx, dir] of [[66, 1], [534, -1]]) {
    drawPolyline(pixels, W, H, [[cx, 256], [cx, 310], [cx + dir * 12, 322], [cx + dir * 12, 358], [cx, 370], [cx, 424]], 0.7, 200, 158, 78, 0.75);
    drawPolyline(pixels, W, H, [[cx, 314], [cx + 22, 340], [cx, 366], [cx - 22, 340], [cx, 314]], 0.85, 200, 158, 78, 0.9);
    drawPolyline(pixels, W, H, [[cx, 324], [cx + 13, 340], [cx, 356], [cx - 13, 340], [cx, 324]], 0.7, 200, 158, 78, 0.75);
  }

  // Octagonal Metallic Bezel around QR
  fillChamferRect(pixels, W, H, 124, 184, 352, 312, 22, 200, 188, 160);
  fillChamferRect(pixels, W, H, 128, 188, 344, 304, 20, 15, 34, 52);
  fillChamferRect(pixels, W, H, 132, 192, 336, 296, 18, 240, 234, 220);

  // Top & Bottom SCAN ME Labels
  drawStrokeText(pixels, W, H, 'SCAN ME', 300, 205, 8.4, 11, 1.1, 16, 38, 56, true);
  drawStrokeText(pixels, W, H, 'SCAN ME', 300, 474, 8.4, 11, 1.1, 16, 38, 56, true);

  // Crisp White QR Stage
  fillRoundRect(pixels, W, H, 172, 218, 256, 244, 10, 255, 255, 255);

  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const count = qr.modules.size;
  const qrSize = 228;
  const cell = Math.floor(qrSize / count);
  const actualQrSize = cell * count;
  const qrOffsetX = Math.floor((W - actualQrSize) / 2);
  const qrOffsetY = 226 + Math.floor((228 - actualQrSize) / 2);

  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (isFinderModule(row, col, count)) continue;
      if (qr.modules.get(row, col)) {
        fillRect(pixels, W, H, qrOffsetX + col * cell, qrOffsetY + row * cell, cell, cell, 15, 34, 52);
      }
    }
  }
  const eyeSize = cell * 7;
  drawPngEye(pixels, W, H, qrOffsetX, qrOffsetY, eyeSize);
  drawPngEye(pixels, W, H, qrOffsetX + (count - 7) * cell, qrOffsetY, eyeSize);
  drawPngEye(pixels, W, H, qrOffsetX, qrOffsetY + (count - 7) * cell, eyeSize);

  // Winged Access Plaque Directly Below QR
  drawCapsuleLine(pixels, W, H, 64, 514, 132, 526, 2.5, 223, 192, 123, 0.7);
  drawCapsuleLine(pixels, W, H, 76, 528, 132, 533, 2.2, 223, 192, 123, 0.7);
  drawCapsuleLine(pixels, W, H, 468, 526, 536, 514, 2.5, 223, 192, 123, 0.7);
  drawCapsuleLine(pixels, W, H, 468, 533, 524, 528, 2.2, 223, 192, 123, 0.7);

  const ribFill = isTemp ? [196, 116, 18] : [28, 108, 98];
  fillRoundRect(pixels, W, H, 132, 507, 336, 46, 16, 232, 192, 112);
  fillRoundRect(pixels, W, H, 135, 510, 330, 40, 14, ...ribFill);
  const accessLabel = isTemp ? 'TEMPORARY ACCESS' : 'PERMANENT ACCESS';
  drawStrokeText(pixels, W, H, accessLabel, 300, 530, 14, 19, 1.9, 255, 255, 255, true);

  // Divider into Bottom Car Showcase Panel
  fillRect(pixels, W, H, 22, 566, 556, 3, 223, 175, 87);

  // Car Showcase Box + Art Deco Linework
  drawPolyline(pixels, W, H, [[34, 580], [566, 580], [566, 702], [34, 702], [34, 580]], 0.9, 200, 158, 78, 0.7);
  drawPolyline(pixels, W, H, [[40, 586], [560, 586], [560, 696], [40, 696], [40, 586]], 0.6, 200, 158, 78, 0.4);
  drawPolyline(pixels, W, H, [[104, 641], [142, 603], [180, 641], [142, 679], [104, 641]], 0.7, 200, 158, 78, 0.35);
  drawPolyline(pixels, W, H, [[420, 641], [458, 603], [496, 641], [458, 679], [420, 641]], 0.7, 200, 158, 78, 0.35);
  drawCapsuleLine(pixels, W, H, 62, 687, 538, 687, 0.8, 200, 158, 78, 0.45);

  // Sleek Golden Line-Art Sedan Silhouette
  drawPolyline(
    pixels,
    W,
    H,
    [
      [168, 665],
      [158, 658],
      [162, 639],
      [194, 620],
      [234, 609],
      [280, 606],
      [328, 613],
      [378, 632],
      [428, 639],
      [441, 648],
      [438, 662],
      [428, 665],
    ],
    1.8,
    228,
    182,
    92
  );
  drawCapsuleLine(pixels, W, H, 229, 665, 367, 665, 1.6, 228, 182, 92);
  drawPolyline(
    pixels,
    W,
    H,
    [[198, 634], [234, 616], [284, 612], [326, 617], [362, 633], [198, 634]],
    1.2,
    228,
    182,
    92
  );
  drawCapsuleLine(pixels, W, H, 278, 612, 275, 633, 1.1, 228, 182, 92);
  drawPolyline(pixels, W, H, [[226, 650], [282, 643], [354, 652]], 1.0, 212, 164, 89, 0.85);

  // Twin Alloy Wheels
  for (const wx of [204, 392]) {
    fillRoundRect(pixels, W, H, wx - 21, 644, 42, 42, 21, 8, 22, 35);
    drawCircleRing(pixels, W, H, wx, 665, 21, 3.0, 228, 182, 92);
    drawCircleRing(pixels, W, H, wx, 665, 13.5, 1.5, 228, 182, 92);
    drawCapsuleLine(pixels, W, H, wx, 652, wx, 678, 0.9, 228, 182, 92);
    drawCapsuleLine(pixels, W, H, wx - 11, 658, wx + 11, 672, 0.9, 228, 182, 92);
    drawCapsuleLine(pixels, W, H, wx - 11, 672, wx + 11, 658, 0.9, 228, 182, 92);
  }

  // Home Keyhole Emblem at Top Right of Car
  fillRoundRect(pixels, W, H, 415, 595, 36, 36, 18, 11, 29, 46);
  drawCircleRing(pixels, W, H, 433, 613, 18, 1.4, 212, 164, 89);
  fillRoundRect(pixels, W, H, 424, 610, 18, 14, 2, 228, 182, 92);
  drawPolyline(pixels, W, H, [[421, 612], [433, 602], [445, 612]], 1.8, 228, 182, 92);

  // Footer Instructions & Society Tag
  drawStrokeText(pixels, W, H, 'OPEN CAMERA - SCAN QR - TAP TO CALL', 300, 723, 8.6, 12, 1.1, 243, 230, 200, true);
  drawCapsuleLine(pixels, W, H, 66, 739, 534, 739, 0.7, 212, 164, 89, 0.55);
  const footTag = isTemp
    ? 'MANTRA HAPPY HOMES - VISITOR PASS - AUTO-EXPIRING'
    : 'MANTRA HAPPY HOMES - RESIDENT PASS - NO APP NEEDED';
  drawStrokeText(pixels, W, H, footTag, 300, 757, 7.6, 11, 0.95, 232, 195, 117, true);

  return encodeRgbaPng(W, H, pixels);
}

module.exports = {
  renderStickerSvg,
  renderStickerPng,
};
