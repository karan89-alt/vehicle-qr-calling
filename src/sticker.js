const zlib = require('node:zlib');
const QRCode = require('qrcode');

function buildQrPath(modules, offsetX, offsetY, size) {
  const count = modules.size;
  const cell = size / count;
  let d = '';
  for (let r = 0; r < count; r += 1) {
    for (let c = 0; c < count; c += 1) {
      if (modules.get(r, c)) {
        const x = (offsetX + c * cell).toFixed(2);
        const y = (offsetY + r * cell).toFixed(2);
        const w = (cell + 0.04).toFixed(2);
        d += `M${x},${y}h${w}v${w}h-${w}z`;
      }
    }
  }
  return d;
}

/**
 * Designed Mantra Happy Homes Windshield & Visitor Sticker SVG (NO QR ID printed on sticker):
 * Royal Navy (#102638), Champagne Gold (#D4A459), Warm Ivory (#FAF6ED), Care Teal (#267A71),
 * Warm Amber (#C47412), and Soft Coral (#C87562).
 */
function renderStickerSvg(scanUrl, { qrType = 'permanent' } = {}) {
  const isTemp = qrType === 'temporary';
  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const qrPath = buildQrPath(qr.modules, 169, 213, 262);

  const accessText = isTemp ? 'TEMPORARY ACCESS' : 'PERMANENT ACCESS';
  const frameTint = isTemp ? '#FDF4E3' : '#EAF4F2';
  const frameAccent = isTemp ? '#C47412' : '#267A71';
  const ribbonGradId = isTemp ? 'tempRibbon' : 'permRibbon';
  const ribbonStroke = isTemp ? '#FCE3AD' : '#D4A459';
  const footTag = isTemp
    ? 'MANTRA HAPPY HOMES · VISITOR PASS · AUTO-EXPIRING'
    : 'MANTRA HAPPY HOMES · RESIDENT PASS · NO APP NEEDED';
  const footTagColor = isTemp ? '#9E5B0B' : '#1F6A62';

  const accessIcon = isTemp
    ? `<g transform="translate(134, 518)" stroke="#FFF4D6" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <circle cx="12" cy="12" r="9.5"/>
        <polyline points="12 7 12 12 15.5 14"/>
      </g>`
    : `<g transform="translate(134, 518)" stroke="#FCE8B6" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M12 21s7-3.5 7-8.8V5.6L12 3 5 5.6v6.6C5 17.5 12 21 12 21z"/>
        <polyline points="9 12 11.2 14.2 15.4 9.8"/>
      </g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <defs>
    <linearGradient id="cardBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fcf9f2"/>
      <stop offset="100%" stop-color="#f3ecde"/>
    </linearGradient>
    <linearGradient id="navyTop" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0d2030"/>
      <stop offset="52%" stop-color="#193b54"/>
      <stop offset="100%" stop-color="#102739"/>
    </linearGradient>
    <linearGradient id="goldText" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#f9e6b8"/>
      <stop offset="50%" stop-color="#dfa952"/>
      <stop offset="100%" stop-color="#f7e1aa"/>
    </linearGradient>
    <linearGradient id="permRibbon" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1c685f"/>
      <stop offset="100%" stop-color="#2d8479"/>
    </linearGradient>
    <linearGradient id="tempRibbon" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#aa5c09"/>
      <stop offset="100%" stop-color="#db8519"/>
    </linearGradient>
    <linearGradient id="ownerBox" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2e7c73"/>
      <stop offset="100%" stop-color="#1e5c55"/>
    </linearGradient>
    <linearGradient id="familyBox" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#cc7865"/>
      <stop offset="100%" stop-color="#a85947"/>
    </linearGradient>
  </defs>

  <!-- Luxury Die-Cut Sticker Card with Double Border & Filigree Corners -->
  <rect x="10" y="10" width="580" height="780" rx="38" fill="url(#cardBg)" stroke="#102638" stroke-width="6"/>
  <rect x="20" y="20" width="560" height="760" rx="31" fill="none" stroke="#d4a459" stroke-width="1.8" stroke-opacity="0.72"/>

  <!-- Ornate Gold Corner Flourishes -->
  <g stroke="#d4a459" stroke-width="2" fill="none" stroke-linecap="round">
    <path d="M28 54 V34 Q28 28 34 28 H54"/>
    <path d="M546 28 H566 Q572 28 572 34 V54"/>
    <path d="M28 746 V766 Q28 772 34 772 H54"/>
    <path d="M546 772 H566 Q572 772 572 766 V746"/>
  </g>

  <!-- Top Royal Navy & Champagne Gold Society Header -->
  <rect x="26" y="26" width="548" height="148" rx="26" fill="url(#navyTop)"/>
  <rect x="33" y="33" width="534" height="134" rx="21" fill="none" stroke="#d4a459" stroke-width="1.4" stroke-opacity="0.52"/>

  <!-- Subtle Gold Corner Lattice Lines inside Header -->
  <g stroke="#d4a459" stroke-opacity="0.16" stroke-width="1.2" fill="none">
    <circle cx="48" cy="48" r="24"/>
    <circle cx="552" cy="48" r="24"/>
    <line x1="78" y1="50" x2="178" y2="50"/>
    <line x1="422" y1="50" x2="522" y2="50"/>
  </g>

  <!-- Eyebrow & Golden Crest -->
  <polygon points="184,50 189,45 194,50 189,55" fill="#e8c784"/>
  <text x="300" y="54" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="10.5" font-weight="800" letter-spacing="2.6" fill="#e8c784">SOCIETY PARKING PASS</text>
  <polygon points="406,50 411,45 416,50 411,55" fill="#e8c784"/>

  <!-- Decorated Society Name: Mantra Happy Homes -->
  <polygon points="56,88 62,82 68,88 62,94" fill="#d4a459" opacity="0.88"/>
  <polygon points="532,88 538,82 544,88 538,94" fill="#d4a459" opacity="0.88"/>
  <text x="300" y="100" text-anchor="middle" font-family="'Georgia', 'Palatino Linotype', 'Book Antiqua', 'Times New Roman', serif" font-size="37" font-weight="700" letter-spacing="0.6" fill="#07131e" opacity="0.55">Mantra Happy Homes</text>
  <text x="300" y="98" text-anchor="middle" font-family="'Georgia', 'Palatino Linotype', 'Book Antiqua', 'Times New Roman', serif" font-size="37" font-weight="700" letter-spacing="0.6" fill="url(#goldText)">Mantra Happy Homes</text>

  <!-- Sub-header Purpose Pill -->
  <rect x="56" y="117" width="488" height="34" rx="17" fill="rgba(255,255,255,0.10)" stroke="#d4a459" stroke-opacity="0.38" stroke-width="1"/>
  <text x="300" y="139" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="12" font-weight="800" letter-spacing="1.4" fill="#fbf8f1">SCAN TO REACH · PARKING OR EMERGENCY</text>

  <!-- Decorated QR Frame & Viewfinder Brackets -->
  <rect x="114" y="180" width="372" height="324" rx="26" fill="${frameTint}" stroke="${frameAccent}" stroke-opacity="0.28" stroke-width="2"/>
  <g stroke="${frameAccent}" stroke-width="6" stroke-linecap="round" fill="none">
    <path d="M136 220 V188 H168"/>
    <path d="M432 188 H464 V220"/>
    <path d="M136 468 V500 H168"/>
    <path d="M432 500 H464 V468"/>
  </g>
  <g fill="#d4a459">
    <circle cx="126" cy="196" r="2.6"/>
    <circle cx="474" cy="196" r="2.6"/>
    <circle cx="126" cy="492" r="2.6"/>
    <circle cx="474" cy="492" r="2.6"/>
  </g>
  <rect x="150" y="194" width="300" height="300" rx="18" fill="#ffffff" stroke="#102638" stroke-opacity="0.12" stroke-width="1.5"/>
  <path d="${qrPath}" fill="#102638"/>

  <!-- Access Type Ribbon Directly Below QR Code -->
  <line x1="48" y1="530" x2="108" y2="530" stroke="#d4a459" stroke-width="2" stroke-linecap="round"/>
  <polygon points="104,530 109,525 114,530 109,535" fill="#d4a459"/>
  <line x1="492" y1="530" x2="552" y2="530" stroke="#d4a459" stroke-width="2" stroke-linecap="round"/>
  <polygon points="486,530 491,525 496,530 491,535" fill="#d4a459"/>

  <rect x="118" y="508" width="364" height="44" rx="22" fill="url(#${ribbonGradId})" stroke="${ribbonStroke}" stroke-width="2"/>
  ${accessIcon}
  <text x="312" y="536" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="18.5" font-weight="900" letter-spacing="2.2" fill="#ffffff">${accessText}</text>
  <polygon points="458,530 462,525 466,530 462,535" fill="#fce8b6"/>

  <!-- Two Action Call Boxes: Call Owner | Call Family -->
  <rect x="28" y="568" width="262" height="124" rx="22" fill="url(#ownerBox)" stroke="#d4a459" stroke-opacity="0.45" stroke-width="1.4"/>
  <circle cx="159" cy="604" r="21" fill="#fcf9f2"/>
  <path d="M165.8 611.5c-1.4 1.4-3.8 1.3-6.7-.2-2.7-1.4-5.7-4.3-7-7-1.4-2.9-1.6-5.3-.2-6.7l1.7-1.7c.6-.6 1.4-.5 1.9.2l2 2.6c.4.6.3 1.3-.2 1.8l-1 1c.9 1.6 2.2 3 3.8 3.8l1-1c.5-.5 1.2-.6 1.8-.2l2.6 2c.6.5.7 1.4.2 1.9l-1.9 1.8z" fill="#1e5c55"/>
  <text x="159" y="652" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="21.5" font-weight="900" fill="#ffffff">Call Owner</text>
  <text x="159" y="675" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="12.5" font-weight="700" fill="#e4f4f2">Parking · Blocked Way</text>

  <rect x="310" y="568" width="262" height="124" rx="22" fill="url(#familyBox)" stroke="#d4a459" stroke-opacity="0.45" stroke-width="1.4"/>
  <circle cx="441" cy="604" r="21" fill="#ffffff"/>
  <path d="M447.8 611.5c-1.4 1.4-3.8 1.3-6.7-.2-2.7-1.4-5.7-4.3-7-7-1.4-2.9-1.6-5.3-.2-6.7l1.7-1.7c.6-.6 1.4-.5 1.9.2l2 2.6c.4.6.3 1.3-.2 1.8l-1 1c.9 1.6 2.2 3 3.8 3.8l1-1c.5-.5 1.2-.6 1.8-.2l2.6 2c.6.5.7 1.4.2 1.9l-1.9 1.8z" fill="#a85947"/>
  <text x="441" y="652" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="21.5" font-weight="900" fill="#ffffff">Call Family</text>
  <text x="441" y="675" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="12.5" font-weight="800" fill="#fef4f1">In Case of Accident</text>

  <!-- Bottom Society Strip (Zero QR ID) -->
  <rect x="28" y="707" width="544" height="61" rx="18" fill="#ede4d3" stroke="#d4a459" stroke-opacity="0.52" stroke-width="1.2"/>
  <text x="300" y="732" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="13.5" font-weight="800" fill="#102638">Open Camera · Scan QR · Tap to Call</text>
  <text x="300" y="754" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="11" font-weight="800" letter-spacing="1.0" fill="${footTagColor}">${footTag}</text>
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

function fillRect(pixels, W, H, x0, y0, w, h, r, g, b) {
  const xStart = Math.max(0, Math.floor(x0));
  const yStart = Math.max(0, Math.floor(y0));
  const xEnd = Math.min(W, Math.floor(x0 + w));
  const yEnd = Math.min(H, Math.floor(y0 + h));
  for (let y = yStart; y < yEnd; y += 1) {
    for (let x = xStart; x < xEnd; x += 1) {
      const idx = (y * W + x) * 4;
      pixels[idx] = r;
      pixels[idx + 1] = g;
      pixels[idx + 2] = b;
      pixels[idx + 3] = 255;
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

function drawCapsuleLine(pixels, W, H, x1, y1, x2, y2, radius, r, g, b) {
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
        const cov = dist <= radius - 0.5 ? 1 : Math.max(0, Math.min(1, radius + 0.5 - dist));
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

/**
 * Pure-Node anti-aliased PNG sticker renderer (NO QR ID printed on sticker).
 * Matches the Mantra Happy Homes Royal Navy, Champagne Gold, Warm Ivory, Care Teal,
 * Warm Amber, and Soft Coral SVG sticker.
 */
function renderStickerPng(scanUrl, { qrType = 'permanent' } = {}) {
  const isTemp = qrType === 'temporary';
  const W = 600;
  const H = 800;
  const pixels = Buffer.alloc(W * H * 4, 255);

  // Outer Royal Navy frame (#102638) -> Champagne Gold trim (#D4A459) -> Warm Ivory card (#F9F5EC)
  fillRoundRect(pixels, W, H, 10, 10, 580, 780, 38, 16, 38, 56);
  fillRoundRect(pixels, W, H, 16, 16, 568, 768, 33, 212, 164, 89);
  fillRoundRect(pixels, W, H, 19, 19, 562, 762, 31, 249, 245, 236);

  // Top Royal Navy header (#11293C) with Champagne Gold border
  fillRoundRect(pixels, W, H, 26, 26, 548, 148, 26, 212, 164, 89);
  fillRoundRect(pixels, W, H, 28, 28, 544, 144, 24, 17, 41, 60);
  fillRoundRect(pixels, W, H, 56, 117, 488, 34, 17, 30, 61, 84);

  // Decorative Gold lines & diamond studs flanking eyebrow
  drawCapsuleLine(pixels, W, H, 76, 49, 174, 49, 1.1, 212, 164, 89);
  drawCapsuleLine(pixels, W, H, 426, 49, 524, 49, 1.1, 212, 164, 89);
  fillRoundRect(pixels, W, H, 181, 46, 6, 6, 3, 232, 199, 132);
  fillRoundRect(pixels, W, H, 413, 46, 6, 6, 3, 232, 199, 132);
  drawStrokeText(pixels, W, H, 'SOCIETY PARKING PASS', 300, 49, 8.2, 11, 1.05, 232, 199, 132, true);

  // Society Name: MANTRA HAPPY HOMES in Champagne Gold with subtle depth shadow
  drawStrokeText(pixels, W, H, 'MANTRA HAPPY HOMES', 301.5, 89.5, 20.5, 31, 3.0, 7, 19, 30, true);
  drawStrokeText(pixels, W, H, 'MANTRA HAPPY HOMES', 300, 88, 20.5, 31, 2.9, 245, 215, 144, true);

  // Purpose Pill
  drawStrokeText(pixels, W, H, 'SCAN TO REACH - PARKING OR EMERGENCY', 300, 134, 8.6, 13, 1.15, 251, 248, 241, true);

  // Decorated QR Frame + Camera Viewfinder Brackets
  const frameBg = isTemp ? [253, 244, 227] : [234, 244, 242];
  const bColor = isTemp ? [196, 116, 18] : [38, 122, 113];
  fillRoundRect(pixels, W, H, 114, 180, 372, 324, 26, ...frameBg);
  fillRoundRect(pixels, W, H, 150, 194, 300, 300, 18, 255, 255, 255);

  drawCapsuleLine(pixels, W, H, 136, 220, 136, 188, 3.1, ...bColor);
  drawCapsuleLine(pixels, W, H, 136, 188, 168, 188, 3.1, ...bColor);
  drawCapsuleLine(pixels, W, H, 432, 188, 464, 188, 3.1, ...bColor);
  drawCapsuleLine(pixels, W, H, 464, 188, 464, 220, 3.1, ...bColor);
  drawCapsuleLine(pixels, W, H, 136, 468, 136, 500, 3.1, ...bColor);
  drawCapsuleLine(pixels, W, H, 136, 500, 168, 500, 3.1, ...bColor);
  drawCapsuleLine(pixels, W, H, 432, 500, 464, 500, 3.1, ...bColor);
  drawCapsuleLine(pixels, W, H, 464, 500, 464, 468, 3.1, ...bColor);
  fillRoundRect(pixels, W, H, 123, 193, 5.5, 5.5, 2.75, 212, 164, 89);
  fillRoundRect(pixels, W, H, 471, 193, 5.5, 5.5, 2.75, 212, 164, 89);
  fillRoundRect(pixels, W, H, 123, 489, 5.5, 5.5, 2.75, 212, 164, 89);
  fillRoundRect(pixels, W, H, 471, 489, 5.5, 5.5, 2.75, 212, 164, 89);

  // Deep Navy QR matrix
  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const count = qr.modules.size;
  const qrSize = 262;
  const cell = Math.floor(qrSize / count);
  const actualQrSize = cell * count;
  const qrOffsetX = Math.floor((W - actualQrSize) / 2);
  const qrOffsetY = 213 + Math.floor((262 - actualQrSize) / 2);

  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.modules.get(row, col)) {
        fillRect(pixels, W, H, qrOffsetX + col * cell, qrOffsetY + row * cell, cell, cell, 16, 38, 56);
      }
    }
  }

  // Access Type Ribbon Directly Below QR Code
  drawCapsuleLine(pixels, W, H, 48, 530, 108, 530, 1.3, 212, 164, 89);
  drawCapsuleLine(pixels, W, H, 492, 530, 552, 530, 1.3, 212, 164, 89);
  fillRoundRect(pixels, W, H, 105, 526.5, 7, 7, 3.5, 212, 164, 89);
  fillRoundRect(pixels, W, H, 488, 526.5, 7, 7, 3.5, 212, 164, 89);
  const ribBorder = isTemp ? [252, 227, 173] : [212, 164, 89];
  const ribFill = isTemp ? [196, 116, 18] : [35, 115, 106];
  fillRoundRect(pixels, W, H, 118, 508, 364, 44, 22, ...ribBorder);
  fillRoundRect(pixels, W, H, 121, 511, 358, 38, 19, ...ribFill);
  const accessLabel = isTemp ? 'TEMPORARY ACCESS' : 'PERMANENT ACCESS';
  drawStrokeText(pixels, W, H, accessLabel, 300, 530, 14.5, 20, 2.0, 255, 255, 255, true);

  // Box 1: Call Owner (Care Teal)
  fillRoundRect(pixels, W, H, 28, 568, 262, 124, 22, 38, 114, 105);
  fillRoundRect(pixels, W, H, 138, 583, 42, 42, 21, 252, 249, 242);
  drawCapsuleLine(pixels, W, H, 151, 594, 155, 598, 2.8, 30, 92, 85);
  drawCapsuleLine(pixels, W, H, 150, 596, 154, 608, 2.3, 30, 92, 85);
  drawCapsuleLine(pixels, W, H, 154, 608, 166, 613, 2.3, 30, 92, 85);
  drawCapsuleLine(pixels, W, H, 164, 609, 168, 613, 2.8, 30, 92, 85);
  drawStrokeText(pixels, W, H, 'CALL OWNER', 159, 648, 13, 19, 1.9, 255, 255, 255, true);
  drawStrokeText(pixels, W, H, 'PARKING - BLOCKED WAY', 159, 673, 7.6, 11.5, 1.05, 228, 244, 242, true);

  // Box 2: Call Family (Soft Coral)
  fillRoundRect(pixels, W, H, 310, 568, 262, 124, 22, 188, 105, 87);
  fillRoundRect(pixels, W, H, 420, 583, 42, 42, 21, 255, 255, 255);
  drawCapsuleLine(pixels, W, H, 433, 594, 437, 598, 2.8, 168, 89, 71);
  drawCapsuleLine(pixels, W, H, 432, 596, 436, 608, 2.3, 168, 89, 71);
  drawCapsuleLine(pixels, W, H, 436, 608, 448, 613, 2.3, 168, 89, 71);
  drawCapsuleLine(pixels, W, H, 446, 609, 450, 613, 2.8, 168, 89, 71);
  drawStrokeText(pixels, W, H, 'CALL FAMILY', 441, 648, 13, 19, 1.9, 255, 255, 255, true);
  drawStrokeText(pixels, W, H, 'IN CASE OF ACCIDENT', 441, 673, 7.8, 11.5, 1.05, 254, 244, 241, true);

  // Bottom warm parchment instruction strip
  fillRoundRect(pixels, W, H, 28, 707, 544, 61, 18, 237, 228, 211);
  drawStrokeText(pixels, W, H, 'OPEN CAMERA - SCAN - TAP TO CALL', 300, 729, 8.8, 12, 1.2, 16, 38, 56, true);
  const footTag = isTemp
    ? 'MANTRA HAPPY HOMES - VISITOR PASS'
    : 'MANTRA HAPPY HOMES - RESIDENT PASS';
  const footCol = isTemp ? [158, 91, 11] : [31, 106, 98];
  drawStrokeText(pixels, W, H, footTag, 300, 751, 8.2, 11, 1.05, ...footCol, true);

  return encodeRgbaPng(W, H, pixels);
}

module.exports = {
  renderStickerSvg,
  renderStickerPng,
};
