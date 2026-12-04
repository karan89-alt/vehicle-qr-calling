const zlib = require('node:zlib');
const QRCode = require('qrcode');

// Crisp 5x7 uppercase & 5x7 lowercase pixel bitmaps for authentic retro pixel-art SVG & PNG text
const PIXEL_GLYPHS = {
  ' ': ['000'],
  'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  'M': ['100001', '110011', '101101', '100001', '100001', '100001', '100001'],
  'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  'a': ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
  'e': ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  'm': ['000000', '000000', '110110', '101001', '101001', '101001', '101001'],
  'n': ['00000', '00000', '11110', '10001', '10001', '10001', '10001'],
  'o': ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
  'p': ['00000', '00000', '11110', '10001', '11110', '10000', '10000'],
  'r': ['0000', '0000', '1011', '1100', '1000', '1000', '1000'],
  's': ['0000', '0000', '0111', '1000', '0110', '0001', '1110'],
  't': ['0010', '0010', '1111', '0010', '0010', '0010', '0001'],
  'y': ['00000', '00000', '10001', '10001', '01111', '00001', '01110'],
};

function buildPixelTextPaths(text, centerX, topY, pxW, pxH = pxW) {
  const chars = Array.from(String(text || ''));
  const gap = 1.25;
  let totalUnits = 0;
  for (let i = 0; i < chars.length; i += 1) {
    const g = PIXEL_GLYPHS[chars[i]] || PIXEL_GLYPHS[' '];
    totalUnits += g[0].length + (i < chars.length - 1 ? gap : 0);
  }
  const startX = centerX - (totalUnits * pxW) / 2;
  let curUnits = 0;
  let fgPath = '';
  let outlinePath = '';
  let shadowPath = '';

  const pW = pxW + 0.15;
  const pH = pxH + 0.15;
  const oPad = Math.max(1.5, pxW * 0.42);
  const sOff = Math.max(2, pxW * 0.6);

  for (const ch of chars) {
    const glyph = PIXEL_GLYPHS[ch] || PIXEL_GLYPHS[' '];
    const rows = glyph.length;
    const cols = glyph[0].length;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (glyph[r][c] === '1') {
          const x = startX + (curUnits + c) * pxW;
          const y = topY + r * pxH;
          fgPath += `M${x.toFixed(2)},${y.toFixed(2)}h${pW.toFixed(2)}v${pH.toFixed(2)}h-${pW.toFixed(2)}z`;
          outlinePath += `M${(x - oPad).toFixed(2)},${(y - oPad).toFixed(2)}h${(pxW + oPad * 2).toFixed(2)}v${(pxH + oPad * 2).toFixed(2)}h-${(pxW + oPad * 2).toFixed(2)}z`;
          shadowPath += `M${(x + sOff).toFixed(2)},${(y + sOff).toFixed(2)}h${(pxW + oPad).toFixed(2)}v${(pxH + oPad).toFixed(2)}h-${(pxW + oPad).toFixed(2)}z`;
        }
      }
    }
    curUnits += cols + gap;
  }
  return { fgPath, outlinePath, shadowPath };
}

function isFinderModule(r, c, count) {
  const inTop = r < 7;
  const inBot = r >= count - 7;
  const inLeft = c < 7;
  const inRight = c >= count - 7;
  return (inTop && inLeft) || (inTop && inRight) || (inBot && inLeft);
}

function buildQrPath(modules, offsetX, offsetY, size) {
  const count = modules.size;
  const cell = size / count;
  let d = '';
  for (let r = 0; r < count; r += 1) {
    for (let c = 0; c < count; c += 1) {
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

function renderSynthwaveHorizonSvg() {
  // Segmented Synthwave Sunset Sun (centered behind QR right edge & skyline)
  const sunCx = 335;
  const sunCy = 474;
  const sunR = 86;
  const slices = [
    { y: 386, h: 46 },
    { y: 436, h: 14 },
    { y: 454, h: 12 },
    { y: 470, h: 10 },
    { y: 484, h: 9 },
    { y: 497, h: 7 },
    { y: 508, h: 6 },
    { y: 518, h: 5 },
    { y: 527, h: 4 },
  ];
  const sunClipRects = slices.map((s) => `<rect x="240" y="${s.y}" width="190" height="${s.h}"/>`).join('');

  // Retro Pixel City Skyline
  const buildings = [
    [22, 466, 26, 98],
    [48, 488, 22, 76],
    [70, 444, 32, 120],
    [102, 476, 24, 88],
    [126, 456, 28, 108],
    [154, 492, 24, 72],
    [178, 468, 30, 96],
    [208, 498, 26, 66],
    [234, 482, 22, 82],
    [256, 504, 28, 60],
    [284, 488, 26, 76],
    [310, 502, 24, 62],
    [334, 478, 26, 86],
    [360, 460, 28, 104],
    [388, 492, 26, 72],
    [414, 442, 30, 122],
    [444, 472, 24, 92],
    [468, 424, 34, 140],
    [502, 464, 26, 100],
    [528, 484, 24, 80],
    [552, 456, 28, 108],
  ];
  const buildingRects = buildings
    .map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#140736"/>`)
    .join('');

  // Tiny glowing pixel windows on skyline
  let winSvg = '';
  const winColors = ['#ff52e5', '#00f0ff', '#ffd447'];
  buildings.forEach(([bx, by, bw, bh], idx) => {
    for (let wy = by + 8; wy < 548; wy += 9) {
      for (let wx = bx + 5; wx < bx + bw - 7; wx += 7) {
        if ((wx * 7 + wy * 3 + idx) % 5 === 0) {
          const col = winColors[(wx + wy + idx) % winColors.length];
          winSvg += `<rect x="${wx}" y="${wy}" width="4" height="3" fill="${col}" opacity="0.82"/>`;
        }
      }
    }
  });

  // Perspective Neon Cyan Grid Floor (y = 562 .. 692)
  const vpX = 300;
  const vpY = 472;
  const topY = 562;
  const botY = 692;
  let gridLines = `<line x1="20" y1="${topY}" x2="580" y2="${topY}" stroke="#00f0ff" stroke-width="2.2"/>`;
  const hRows = [568, 576, 586, 598, 613, 631, 653, 678];
  for (const hy of hRows) {
    gridLines += `<line x1="20" y1="${hy}" x2="580" y2="${hy}" stroke="#00f0ff" stroke-width="1.35" stroke-opacity="0.85"/>`;
  }
  for (let i = -10; i <= 10; i += 1) {
    const xBot = vpX + i * 54;
    const t = (topY - vpY) / (botY - vpY);
    const xTop = vpX + (xBot - vpX) * t;
    gridLines += `<line x1="${xTop.toFixed(1)}" y1="${topY}" x2="${xBot.toFixed(1)}" y2="${botY}" stroke="#00f0ff" stroke-width="1.45" stroke-opacity="0.85"/>`;
  }

  return `
    <clipPath id="sunSlices">${sunClipRects}</clipPath>
    <circle cx="${sunCx}" cy="${sunCy}" r="${sunR}" fill="url(#synthSun)" clip-path="url(#sunSlices)"/>
    ${buildingRects}
    ${winSvg}
    <rect x="20" y="${topY}" width="560" height="${botY - topY}" fill="#0a0322" opacity="0.92"/>
    <g clip-path="url(#gridClip)">${gridLines}</g>
  `;
}

function renderRetroDeLoreanSvg() {
  // Crisp pixel-styled Synthwave DeLorean Coupe centered on the cyan grid (facing left)
  return `
    <g transform="translate(150, 588)">
      <!-- Neon Underglow & Tire Dust Streaks -->
      <ellipse cx="150" cy="82" rx="134" ry="8" fill="#00f0ff" opacity="0.22"/>
      <rect x="260" y="79" width="46" height="3" fill="#67f7ff" opacity="0.85"/>
      <rect x="275" y="83" width="38" height="2.5" fill="#ff52e5" opacity="0.7"/>
      <rect x="30" y="80" width="34" height="2.5" fill="#67f7ff" opacity="0.8"/>

      <!-- Main Wedge Body Silhouette -->
      <polygon points="8,54 22,42 78,34 128,12 222,12 276,34 294,40 294,62 270,68 30,68 8,62" fill="#1b1446" stroke="#0d0728" stroke-width="3"/>
      <!-- Upper Silver-Lavender Highlight Panel -->
      <polygon points="24,43 80,35 128,15 218,15 268,35 288,42 288,49 20,49" fill="url(#carBody)" stroke="#a5b4fc" stroke-width="1.4"/>
      <!-- Lower Dark Skirt -->
      <polygon points="12,50 290,50 288,61 268,66 32,66 12,61" fill="#312468" stroke="#6366f1" stroke-width="1.2"/>
      <!-- Side Racing Stripe & Door Seam -->
      <rect x="26" y="48" width="254" height="3.5" fill="#93c5fd" opacity="0.9"/>
      <line x1="114" y1="36" x2="112" y2="63" stroke="#1e1b4b" stroke-width="2"/>
      <line x1="196" y1="15" x2="196" y2="63" stroke="#1e1b4b" stroke-width="2"/>
      <!-- Windshield, Side Window & Rear Louvers -->
      <polygon points="88,34 130,17 192,17 192,36 88,36" fill="#0f072e" stroke="#38bdf8" stroke-width="1.4"/>
      <polygon points="98,33 132,20 156,20 144,33" fill="#67e8f9" opacity="0.35"/>
      <line x1="202" y1="18" x2="256" y2="33" stroke="#0f072e" stroke-width="3"/>
      <line x1="208" y1="22" x2="246" y2="33" stroke="#818cf8" stroke-width="1.6"/>
      <line x1="214" y1="26" x2="238" y2="33" stroke="#818cf8" stroke-width="1.6"/>
      <!-- Glowing Front Headlight & Rear Taillight -->
      <rect x="10" y="45" width="14" height="6" fill="#e0fcff" stroke="#00f0ff" stroke-width="1.2"/>
      <rect x="278" y="43" width="14" height="6" fill="#ff3b8d" stroke="#ff9ae2" stroke-width="1.2"/>

      <!-- Front Wheel -->
      <circle cx="66" cy="64" r="19" fill="#0b0520" stroke="#a5b4fc" stroke-width="2.5"/>
      <circle cx="66" cy="64" r="12" fill="#2e236c" stroke="#38bdf8" stroke-width="1.5"/>
      <circle cx="66" cy="64" r="4" fill="#e0e7ff"/>
      <line x1="66" y1="53" x2="66" y2="75" stroke="#c7d2fe" stroke-width="1.4"/>
      <line x1="55" y1="64" x2="77" y2="64" stroke="#c7d2fe" stroke-width="1.4"/>

      <!-- Rear Wheel -->
      <circle cx="236" cy="64" r="19" fill="#0b0520" stroke="#a5b4fc" stroke-width="2.5"/>
      <circle cx="236" cy="64" r="12" fill="#2e236c" stroke="#38bdf8" stroke-width="1.5"/>
      <circle cx="236" cy="64" r="4" fill="#e0e7ff"/>
      <line x1="236" y1="53" x2="236" y2="75" stroke="#c7d2fe" stroke-width="1.4"/>
      <line x1="225" y1="64" x2="247" y2="64" stroke="#c7d2fe" stroke-width="1.4"/>
    </g>`;
}

/**
 * Synthwave Retro Pixel-Art Mantra Happy Homes Sticker SVG (600x800).
 * Both Permanent and Temporary stickers share the exact same Synthwave Pixel-Art layout;
 * only the Access Plaque & bottom pass label change between PERMANENT ACCESS and TEMPORARY ACCESS.
 */
function renderStickerSvg(scanUrl, { qrType = 'permanent' } = {}) {
  const isTemp = qrType === 'temporary';
  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const qrPath = buildQrPath(qr.modules, 76, 266, 212);

  const accessWord = isTemp ? 'TEMPORARY' : 'PERMANENT';
  const accessTitle = isTemp ? 'TEMPORARY ACCESS' : 'PERMANENT ACCESS';
  const passDetail = isTemp ? 'VISITOR PASS • AUTO-EXPIRING' : 'RESIDENT PASS • NO APP NEEDED';

  const brandPx = buildPixelTextPaths('Mantra Happy Homes', 300, 74, 4.6, 4.8);
  const badgeLine1 = buildPixelTextPaths(accessWord, 448, 326, 3.6, 3.9);
  const badgeLine2 = buildPixelTextPaths('ACCESS', 448, 362, 3.8, 4.1);

  // Starfield coordinates
  const stars = [
    [44, 212, 3], [88, 198, 2], [140, 224, 2], [442, 202, 3], [508, 216, 2], [554, 200, 3],
    [42, 342, 2], [38, 405, 3], [546, 256, 2], [562, 398, 3], [488, 240, 2], [358, 226, 2],
    [392, 244, 3], [548, 320, 2], [44, 466, 2], [344, 262, 2], [516, 428, 3],
  ];
  const starSvg = stars
    .map(([x, y, s]) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${s === 3 ? '#fff3a1' : '#9ee8ff'}" opacity="0.88"/>`)
    .join('');

  // Badge top icon: Gold Pixel Clock (Temporary) or Gold Pixel Shield-Check (Permanent)
  const badgeEmblem = isTemp
    ? `<g transform="translate(448, 268)">
        <path d="M-48 8 C-40 -6 -28 -6 -26 4 C-24 12 -32 14 -34 8" fill="none" stroke="#ffd447" stroke-width="4" stroke-linecap="square"/>
        <path d="M48 8 C40 -6 28 -6 26 4 C24 12 32 14 34 8" fill="none" stroke="#ffd447" stroke-width="4" stroke-linecap="square"/>
        <circle cx="0" cy="0" r="24" fill="#1a0936" stroke="#ffd447" stroke-width="5"/>
        <circle cx="0" cy="0" r="18" fill="#d97706" stroke="#fff3a1" stroke-width="2"/>
        <path d="M0 -11 V0 L8 5" fill="none" stroke="#1a0936" stroke-width="4" stroke-linecap="square"/>
      </g>`
    : `<g transform="translate(448, 268)">
        <path d="M-48 8 C-40 -6 -28 -6 -26 4 C-24 12 -32 14 -34 8" fill="none" stroke="#ffd447" stroke-width="4" stroke-linecap="square"/>
        <path d="M48 8 C40 -6 28 -6 26 4 C24 12 32 14 34 8" fill="none" stroke="#ffd447" stroke-width="4" stroke-linecap="square"/>
        <path d="M0 -24 L22 -14 V4 C22 17 11 24 0 28 C-11 24 -22 17 -22 4 V-14 Z" fill="#d97706" stroke="#ffd447" stroke-width="4"/>
        <path d="M-9 2 L-2 9 L10 -6" fill="none" stroke="#fff3a1" stroke-width="4.5" stroke-linecap="square"/>
      </g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <title>Mantra Happy Homes — ${accessTitle}</title>
  <defs>
    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b0322"/>
      <stop offset="48%" stop-color="#1e0945"/>
      <stop offset="72%" stop-color="#43126b"/>
      <stop offset="100%" stop-color="#08031c"/>
    </linearGradient>
    <linearGradient id="goldPixelGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff6b3"/>
      <stop offset="45%" stop-color="#ffc32b"/>
      <stop offset="100%" stop-color="#e36414"/>
    </linearGradient>
    <linearGradient id="plaqueBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#9e540a"/>
      <stop offset="50%" stop-color="#d48418"/>
      <stop offset="100%" stop-color="#8a4407"/>
    </linearGradient>
    <linearGradient id="synthSun" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffe854"/>
      <stop offset="48%" stop-color="#ff6ec7"/>
      <stop offset="100%" stop-color="#9d2be2"/>
    </linearGradient>
    <linearGradient id="carBody" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#c4b5fd"/>
      <stop offset="50%" stop-color="#818cf8"/>
      <stop offset="100%" stop-color="#a78bfa"/>
    </linearGradient>
    <clipPath id="gridClip">
      <rect x="20" y="562" width="560" height="130"/>
    </clipPath>
  </defs>

  <!-- Night Sky Backdrop -->
  <rect x="0" y="0" width="600" height="800" fill="url(#skyGrad)"/>
  ${starSvg}

  <!-- Outer Pixel Neon Magenta Frame -->
  <rect x="8" y="8" width="584" height="784" rx="14" fill="none" stroke="#891d9e" stroke-width="2.5"/>
  <rect x="16" y="16" width="568" height="768" rx="12" fill="none" stroke="#f542d4" stroke-width="4"/>

  <!-- TOP HEADER PANEL -->
  <rect x="28" y="28" width="544" height="148" rx="10" fill="#17093e" stroke="#f542d4" stroke-width="3.5"/>
  <rect x="35" y="35" width="530" height="134" rx="6" fill="none" stroke="#7c249e" stroke-width="1.5"/>
  <!-- Corner Pixel Squares on Header -->
  <g fill="#f542d4">
    <rect x="26" y="26" width="8" height="8"/><rect x="566" y="26" width="8" height="8"/>
    <rect x="26" y="170" width="8" height="8"/><rect x="566" y="170" width="8" height="8"/>
  </g>

  <!-- Eyebrow: SOCIETY PARKING PASS -->
  <polygon points="154,53 160,47 166,53 160,59" fill="#ffd447"/>
  <text x="300" y="57" text-anchor="middle" font-family="'Consolas', 'Courier New', monospace" font-size="14" font-weight="900" letter-spacing="2.4" fill="#fff5d6">SOCIETY PARKING PASS</text>
  <polygon points="434,53 440,47 446,53 440,59" fill="#ffd447"/>

  <!-- Pixel-Art Title: Mantra Happy Homes -->
  <path d="${brandPx.shadowPath}" fill="#0a021a"/>
  <path d="${brandPx.outlinePath}" fill="#2b0c4e"/>
  <path d="${brandPx.fgPath}" fill="url(#goldPixelGrad)"/>

  <!-- Cyan Glowing Pill: SCAN TO REACH - PARKING OR EMERGENCY -->
  <rect x="84" y="122" width="432" height="36" rx="18" fill="#111044" stroke="#00f0ff" stroke-width="2.6"/>
  <rect x="88" y="126" width="424" height="28" rx="14" fill="none" stroke="#80f8ff" stroke-width="0.9" stroke-opacity="0.55"/>
  <text x="300" y="145" text-anchor="middle" font-family="'Consolas', 'Courier New', monospace" font-size="14" font-weight="800" letter-spacing="0.9" fill="#a8f9ff">SCAN TO REACH - PARKING OR EMERGENCY</text>

  <!-- SYNTHWAVE SUN, SKYLINE & PERSPECTIVE GRID -->
  ${renderSynthwaveHorizonSvg()}

  <!-- TILTED RETRO PIXEL WINDOW QR CONTAINER -->
  <g transform="rotate(-7.5 182 372)">
    <!-- Dark Shadow Behind Window -->
    <rect x="46" y="216" width="276" height="304" fill="#060117" opacity="0.65"/>
    <!-- Bright Cyan Pixel Window Frame -->
    <rect x="40" y="210" width="276" height="304" fill="#0d1136" stroke="#00f0ff" stroke-width="6"/>
    <!-- Window Title Bar & Control Boxes (_, □, ×) -->
    <rect x="40" y="210" width="276" height="28" fill="#00d8f0"/>
    <rect x="242" y="215" width="18" height="18" fill="#0d1136" stroke="#00f0ff" stroke-width="1.5"/>
    <rect x="247" y="226" width="8" height="2.5" fill="#00f0ff"/>
    <rect x="265" y="215" width="18" height="18" fill="#0d1136" stroke="#00f0ff" stroke-width="1.5"/>
    <rect x="270" y="220" width="8" height="8" fill="none" stroke="#00f0ff" stroke-width="2"/>
    <rect x="288" y="215" width="18" height="18" fill="#0d1136" stroke="#00f0ff" stroke-width="1.5"/>
    <path d="M293 220 L301 228 M301 220 L293 228" stroke="#00f0ff" stroke-width="2"/>

    <!-- Pure White QR Stage with Corner Brackets -->
    <rect x="52" y="246" width="252" height="252" fill="#ffffff"/>
    <g stroke="#0b0722" stroke-width="3.5" fill="none" stroke-linecap="square">
      <path d="M62 278 V256 H84"/>
      <path d="M272 256 H294 V278"/>
      <path d="M62 466 V488 H84"/>
      <path d="M272 488 H294 V466"/>
    </g>
    <!-- High-Contrast QR Matrix -->
    <path d="${qrPath}" fill="#0b0722"/>
  </g>

  <!-- TILTED PIXEL ACCESS BADGE (TEMPORARY ACCESS / PERMANENT ACCESS) -->
  <g transform="rotate(7.5 448 352)">
    ${badgeEmblem}
    <!-- Ornate Stepped Pixel Plaque -->
    <rect x="330" y="302" width="236" height="106" rx="8" fill="#1a0936"/>
    <rect x="334" y="306" width="228" height="98" rx="6" fill="url(#plaqueBg)" stroke="#ffd447" stroke-width="4.5"/>
    <rect x="341" y="313" width="214" height="84" rx="3" fill="none" stroke="#fff3a1" stroke-width="1.6" stroke-opacity="0.75"/>
    <!-- Pixel Corner Studs -->
    <g fill="#ffd447">
      <rect x="330" y="302" width="10" height="10"/><rect x="556" y="302" width="10" height="10"/>
      <rect x="330" y="398" width="10" height="10"/><rect x="556" y="398" width="10" height="10"/>
    </g>
    <!-- Pixel Text: TEMPORARY / PERMANENT + ACCESS -->
    <path d="${badgeLine1.shadowPath}" fill="#3b1602"/>
    <path d="${badgeLine1.fgPath}" fill="#fff3a1"/>
    <path d="${badgeLine2.shadowPath}" fill="#3b1602"/>
    <path d="${badgeLine2.fgPath}" fill="#fff3a1"/>
    <!-- Bottom Gold Pixel Scroll Flourishes -->
    <g transform="translate(448, 424)" fill="none" stroke="#ffd447" stroke-width="3.5" stroke-linecap="square">
      <path d="M-64 -6 C-50 8 -34 6 -30 -4 C-26 -12 -36 -14 -40 -8"/>
      <path d="M64 -6 C50 8 34 6 30 -4 C26 -12 36 -14 40 -8"/>
      <polygon points="0,-10 9,0 0,10 -9,0" fill="#ffd447" stroke="none"/>
    </g>
  </g>

  <!-- RETRO PIXEL DELOREAN SPORTS CAR -->
  ${renderRetroDeLoreanSvg()}

  <!-- BOTTOM CYAN PIXEL FOOTER BANNER -->
  <rect x="28" y="698" width="544" height="72" rx="8" fill="#0d0c3a" stroke="#00f0ff" stroke-width="3.5"/>
  <rect x="34" y="704" width="532" height="60" rx="5" fill="none" stroke="#f542d4" stroke-width="1.3" stroke-opacity="0.65"/>
  <g fill="#00f0ff">
    <rect x="26" y="696" width="7" height="7"/><rect x="567" y="696" width="7" height="7"/>
    <rect x="26" y="765" width="7" height="7"/><rect x="567" y="765" width="7" height="7"/>
  </g>
  <text x="300" y="727" text-anchor="middle" font-family="'Consolas', 'Courier New', monospace" font-size="15.5" font-weight="900" letter-spacing="1.2" fill="#e6fcff">OPEN CAMERA • SCAN QR • TAP TO CALL</text>
  <text x="300" y="754" text-anchor="middle" font-family="'Consolas', 'Courier New', monospace" font-size="13.5" font-weight="900" letter-spacing="0.9">
    <tspan fill="#ffd447">MANTRA HAPPY HOMES</tspan><tspan fill="#f8fafc"> • ${passDetail}</tspan>
  </text>
</svg>`;
}

// Pure-Node Anti-Aliased Vector-Stroke + Pixel-Art Rasterizer for Server-Side PNG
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

function drawRotatedRect(pixels, W, H, cx, cy, rx0, ry0, rw, rh, angleDeg, r, g, b, alpha = 1) {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = rw / 2;
  const hh = rh / 2;
  const rcx = rx0 + hw;
  const rcy = ry0 + hh;
  const bound = Math.ceil(Math.sqrt(hw * hw + hh * hh)) + 4;
  const worldCx = cx + (rcx - cx) * cos - (rcy - cy) * sin;
  const worldCy = cy + (rcx - cx) * sin + (rcy - cy) * cos;
  const minX = Math.max(0, Math.floor(worldCx - bound));
  const maxX = Math.min(W - 1, Math.ceil(worldCx + bound));
  const minY = Math.max(0, Math.floor(worldCy - bound));
  const maxY = Math.min(H - 1, Math.ceil(worldCy + bound));

  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const lx = cx + dx * cos + dy * sin;
      const ly = cy - dx * sin + dy * cos;
      if (lx >= rx0 && lx <= rx0 + rw && ly >= ry0 && ly <= ry0 + rh) {
        blendPixel(pixels, W, H, x, y, r, g, b, alpha);
      }
    }
  }
}

function drawPixelTextPng(pixels, W, H, text, centerX, topY, pxW, pxH, angleDeg, pivotX, pivotY, topCol, botCol, shadowCol) {
  const chars = Array.from(String(text || ''));
  const gap = 1.25;
  let totalUnits = 0;
  for (let i = 0; i < chars.length; i += 1) {
    const g = PIXEL_GLYPHS[chars[i]] || PIXEL_GLYPHS[' '];
    totalUnits += g[0].length + (i < chars.length - 1 ? gap : 0);
  }
  const startX = centerX - (totalUnits * pxW) / 2;
  let curUnits = 0;

  for (const ch of chars) {
    const glyph = PIXEL_GLYPHS[ch] || PIXEL_GLYPHS[' '];
    const rows = glyph.length;
    const cols = glyph[0].length;
    for (let r = 0; r < rows; r += 1) {
      const t = r / Math.max(1, rows - 1);
      const col = [
        Math.round(topCol[0] * (1 - t) + botCol[0] * t),
        Math.round(topCol[1] * (1 - t) + botCol[1] * t),
        Math.round(topCol[2] * (1 - t) + botCol[2] * t),
      ];
      for (let c = 0; c < cols; c += 1) {
        if (glyph[r][c] === '1') {
          const x = startX + (curUnits + c) * pxW;
          const y = topY + r * pxH;
          if (angleDeg === 0) {
            fillRect(pixels, W, H, x + 2, y + 2, pxW + 1, pxH + 1, ...shadowCol);
            fillRect(pixels, W, H, x, y, pxW, pxH, ...col);
          } else {
            drawRotatedRect(pixels, W, H, pivotX, pivotY, x + 2, y + 2, pxW + 1, pxH + 1, angleDeg, ...shadowCol);
            drawRotatedRect(pixels, W, H, pivotX, pivotY, x, y, pxW, pxH, angleDeg, ...col);
          }
        }
      }
    }
    curUnits += cols + gap;
  }
}

/**
 * Pure-Node Synthwave Retro Pixel-Art PNG sticker renderer (NO QR ID printed on sticker).
 * Matches the Neon Magenta & Cyan Synthwave SVG sticker for both Permanent and Temporary passes.
 */
function renderStickerPng(scanUrl, { qrType = 'permanent' } = {}) {
  const isTemp = qrType === 'temporary';
  const W = 600;
  const H = 800;
  const pixels = Buffer.alloc(W * H * 4, 255);

  // Synthwave Sky Gradient
  for (let y = 0; y < 562; y += 1) {
    const t = y / 562;
    const r = Math.round(11 + t * 48);
    const g = Math.round(3 + t * 14);
    const b = Math.round(34 + t * 72);
    fillRect(pixels, W, H, 0, y, W, 1, r, g, b);
  }
  fillRect(pixels, W, H, 0, 562, W, H - 562, 8, 3, 28);

  // Stars
  for (const [sx, sy, sz] of [[44, 212, 3], [88, 198, 2], [442, 202, 3], [554, 200, 3], [38, 405, 3], [516, 428, 3]]) {
    fillRect(pixels, W, H, sx, sy, sz, sz, 255, 243, 161);
  }

  // Segmented Synthwave Sun
  const sunCx = 335;
  const sunCy = 474;
  const sunR = 86;
  for (let y = 386; y <= 532; y += 1) {
    const band = (y >= 432 && y <= 435) || (y >= 450 && y <= 453) || (y >= 466 && y <= 469) || (y >= 480 && y <= 483) || (y >= 493 && y <= 496) || (y >= 504 && y <= 507) || (y >= 514 && y <= 517);
    if (band) continue;
    const t = (y - 386) / 146;
    const col = [Math.round(255 - t * 90), Math.round(232 - t * 185), Math.round(84 + t * 142)];
    for (let x = sunCx - sunR; x <= sunCx + sunR; x += 1) {
      if ((x - sunCx) ** 2 + (y - sunCy) ** 2 <= sunR * sunR) {
        blendPixel(pixels, W, H, x, y, ...col);
      }
    }
  }

  // Pixel City Skyline
  const buildings = [
    [22, 466, 26, 96], [48, 488, 22, 74], [70, 444, 32, 118], [102, 476, 24, 86],
    [126, 456, 28, 106], [154, 492, 24, 70], [334, 478, 26, 84], [360, 460, 28, 102],
    [414, 442, 30, 120], [444, 472, 24, 90], [468, 424, 34, 138], [502, 464, 26, 98], [552, 456, 28, 106],
  ];
  for (const [bx, by, bw, bh] of buildings) {
    fillRect(pixels, W, H, bx, by, bw, bh, 20, 7, 54);
  }

  // Perspective Cyan Grid Floor
  fillRect(pixels, W, H, 20, 562, 560, 130, 10, 3, 34);
  for (const hy of [562, 568, 576, 586, 598, 613, 631, 653, 678]) {
    drawCapsuleLine(pixels, W, H, 20, hy, 580, hy, 0.7, 0, 240, 255, 0.85);
  }
  for (let i = -10; i <= 10; i += 1) {
    const xBotFull = 300 + i * 54;
    const tTop = (562 - 472) / (692 - 472);
    const xTop = 300 + (xBotFull - 300) * tTop;
    let x2 = xBotFull;
    let y2 = 692;
    if (x2 < 20) {
      y2 = 472 + ((20 - 300) / (xBotFull - 300)) * (692 - 472);
      x2 = 20;
    } else if (x2 > 580) {
      y2 = 472 + ((580 - 300) / (xBotFull - 300)) * (692 - 472);
      x2 = 580;
    }
    if (xTop >= 20 && xTop <= 580 && y2 >= 562) {
      drawCapsuleLine(pixels, W, H, xTop, 562, x2, y2, 0.7, 0, 240, 255, 0.8);
    }
  }

  // Outer Neon Magenta Border
  drawPolyline(pixels, W, H, [[16, 16], [584, 16], [584, 784], [16, 784], [16, 16]], 2.0, 245, 66, 212);

  // Top Header Panel
  fillRoundRect(pixels, W, H, 28, 28, 544, 148, 8, 245, 66, 212);
  fillRoundRect(pixels, W, H, 32, 32, 536, 140, 6, 23, 9, 62);
  drawStrokeText(pixels, W, H, 'SOCIETY PARKING PASS', 300, 50, 9.2, 12.5, 1.2, 255, 245, 214, true);

  // Pixel Title: Mantra Happy Homes
  drawPixelTextPng(pixels, W, H, 'Mantra Happy Homes', 300, 74, 4.6, 4.8, 0, 0, 0, [255, 246, 179], [227, 100, 20], [10, 2, 26]);

  // Cyan Purpose Pill
  fillRoundRect(pixels, W, H, 84, 122, 432, 36, 18, 0, 240, 255);
  fillRoundRect(pixels, W, H, 87, 125, 426, 30, 15, 17, 16, 68);
  drawStrokeText(pixels, W, H, 'SCAN TO REACH - PARKING OR EMERGENCY', 300, 140, 8.2, 11.5, 1.05, 168, 249, 255, true);

  // Tilted Retro Cyan Window QR Container (-7.5 deg)
  const wCx = 182;
  const wCy = 372;
  const wAng = -7.5;
  drawRotatedRect(pixels, W, H, wCx, wCy, 40, 210, 276, 304, wAng, 0, 240, 255);
  drawRotatedRect(pixels, W, H, wCx, wCy, 46, 238, 264, 270, wAng, 13, 17, 54);
  drawRotatedRect(pixels, W, H, wCx, wCy, 52, 246, 252, 252, wAng, 255, 255, 255);

  // Render Rotated QR Matrix into White Stage via inverse affine mapping
  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const count = qr.modules.size;
  const qrSize = 212;
  const qrOx = 76;
  const qrOy = 266;
  const cell = qrSize / count;
  const rad = (wAng * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  for (let y = 220; y <= 525; y += 1) {
    for (let x = 40; x <= 345; x += 1) {
      const dx = x - wCx;
      const dy = y - wCy;
      const lx = wCx + dx * cos + dy * sin;
      const ly = wCy - dx * sin + dy * cos;
      if (lx >= qrOx && lx < qrOx + qrSize && ly >= qrOy && ly < qrOy + qrSize) {
        const c = Math.floor((lx - qrOx) / cell);
        const r = Math.floor((ly - qrOy) / cell);
        if (r >= 0 && r < count && c >= 0 && c < count && qr.modules.get(r, c)) {
          blendPixel(pixels, W, H, x, y, 11, 7, 34);
        }
      }
    }
  }

  // Tilted Access Badge (+7.5 deg)
  const bCx = 448;
  const bCy = 352;
  const bAng = 7.5;
  drawRotatedRect(pixels, W, H, bCx, bCy, 332, 304, 232, 102, bAng, 255, 212, 71);
  drawRotatedRect(pixels, W, H, bCx, bCy, 336, 308, 224, 94, bAng, 196, 118, 16);
  const accessWord = isTemp ? 'TEMPORARY' : 'PERMANENT';
  drawPixelTextPng(pixels, W, H, accessWord, 448, 326, 3.6, 3.9, bAng, bCx, bCy, [255, 243, 161], [255, 212, 71], [59, 22, 2]);
  drawPixelTextPng(pixels, W, H, 'ACCESS', 448, 362, 3.8, 4.1, bAng, bCx, bCy, [255, 243, 161], [255, 212, 71], [59, 22, 2]);

  // Retro DeLorean Sports Car Silhouette (filled body inside roof & hull bounds)
  fillRoundRect(pixels, W, H, 168, 632, 266, 22, 6, 42, 30, 96);
  fillRoundRect(pixels, W, H, 268, 603, 114, 24, 4, 99, 102, 241);
  fillRoundRect(pixels, W, H, 214, 620, 206, 16, 4, 99, 102, 241);
  const carPts = [[158, 642], [172, 630], [228, 622], [278, 600], [372, 600], [426, 622], [444, 628], [444, 650], [420, 656], [180, 656], [158, 650], [158, 642]];
  drawPolyline(pixels, W, H, carPts, 2.0, 165, 180, 252);
  drawPolyline(pixels, W, H, [[238, 622], [280, 605], [342, 605], [342, 624], [238, 624]], 1.4, 56, 189, 248);
  for (const wx of [216, 386]) {
    fillRoundRect(pixels, W, H, wx - 18, 634, 36, 36, 18, 11, 5, 32);
    drawCircleRing(pixels, W, H, wx, 652, 18, 2.5, 165, 180, 252);
    drawCircleRing(pixels, W, H, wx, 652, 11, 1.5, 56, 189, 248);
  }

  // Bottom Cyan Pixel Footer Banner
  fillRoundRect(pixels, W, H, 28, 698, 544, 72, 8, 0, 240, 255);
  fillRoundRect(pixels, W, H, 32, 702, 536, 64, 6, 13, 12, 58);
  drawStrokeText(pixels, W, H, 'OPEN CAMERA - SCAN QR - TAP TO CALL', 300, 722, 9.2, 13, 1.2, 230, 252, 255, true);
  const footLine2 = isTemp
    ? 'MANTRA HAPPY HOMES - VISITOR PASS - AUTO-EXPIRING'
    : 'MANTRA HAPPY HOMES - RESIDENT PASS - NO APP NEEDED';
  drawStrokeText(pixels, W, H, footLine2, 300, 748, 7.6, 11, 1.0, 255, 212, 71, true);

  return encodeRgbaPng(W, H, pixels);
}

module.exports = {
  renderStickerSvg,
  renderStickerPng,
};
