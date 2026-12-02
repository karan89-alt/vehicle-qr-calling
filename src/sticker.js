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
 * Designed Park+ Windshield Sticker SVG (NO QR ID printed on sticker):
 * Warm emotional styling matching the ParkPlus human-care identity:
 * - Top: "NEED TO REACH US?" + "ACCIDENT? CALL FAMILY · WRONG PARKING? CALL KINDLY"
 * - Center: QR code with protective forest-sage viewfinder brackets
 * - Bottom: Two separate boxes: "Call Owner" (Wrong Parking · Kind Help) & "Call Family" (If Accident / Emergency)
 */
function renderStickerSvg(scanUrl, { qrType = 'permanent' } = {}) {
  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const qrPath = buildQrPath(qr.modules, 138, 212, 324);
  const badgeText = qrType === 'temporary' ? 'TEMPORARY CARE PASS · PARKPLUS' : 'NO APP NEEDED · PLEASE BE KIND · PARKPLUS';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <defs>
    <linearGradient id="alertWarm" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#d44d35"/>
      <stop offset="100%" stop-color="#b43420"/>
    </linearGradient>
    <linearGradient id="ownerBox" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1f6b55"/>
      <stop offset="100%" stop-color="#15493a"/>
    </linearGradient>
    <linearGradient id="familyBox" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#c2412d"/>
      <stop offset="100%" stop-color="#962a19"/>
    </linearGradient>
  </defs>

  <!-- Warm Linen Die-Cut Sticker Card -->
  <rect x="10" y="10" width="580" height="780" rx="40" fill="#fbf7f0" stroke="#1a222d" stroke-width="6"/>

  <!-- Top Warm Terracotta Care Header -->
  <rect x="26" y="26" width="548" height="140" rx="28" fill="url(#alertWarm)"/>
  <g transform="translate(56, 48)">
    <path d="M22 39 C22 39 5 27 5 15 C5 9.5 9.5 5 15 5 C18.5 5 21 7 22 9.5 C23 7 25.5 5 29 5 C34.5 5 39 9.5 39 15 C39 27 22 39 22 39 Z" fill="none" stroke="#fff7ed" stroke-width="3.6" stroke-linejoin="round"/>
  </g>
  <text x="328" y="92" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="38" font-weight="900" letter-spacing="0.8" fill="#ffffff">SCAN TO REACH</text>
  <rect x="42" y="114" width="516" height="36" rx="18" fill="rgba(26,34,45,0.28)"/>
  <text x="300" y="137" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="14" font-weight="800" letter-spacing="0.4" fill="#fff7ed">ACCIDENT: CALL FAMILY · WRONG PARKING: CALL POLITELY</text>

  <!-- Forest-Sage Camera Viewfinder Frame Around QR -->
  <g stroke="#1b5e4b" stroke-width="7" stroke-linecap="round" fill="none">
    <path d="M108 232 V194 H146"/>
    <path d="M454 194 H492 V232"/>
    <path d="M108 516 V554 H146"/>
    <path d="M454 554 H492 V516"/>
  </g>
  <rect x="122" y="198" width="356" height="356" rx="18" fill="#ffffff"/>
  <path d="${qrPath}" fill="#1a222d"/>

  <!-- Two Separate Action Boxes: Call Owner (Human Touch) | Call Family (Accident / Waiting Home) -->
  <!-- Box 1: Call Owner -->
  <rect x="26" y="576" width="264" height="128" rx="22" fill="url(#ownerBox)"/>
  <circle cx="158" cy="614" r="21" fill="#fef3c7"/>
  <path d="M164.8 621.5c-1.4 1.4-3.8 1.3-6.7-.2-2.7-1.4-5.7-4.3-7-7-1.4-2.9-1.6-5.3-.2-6.7l1.7-1.7c.6-.6 1.4-.5 1.9.2l2 2.6c.4.6.3 1.3-.2 1.8l-1 1c.9 1.6 2.2 3 3.8 3.8l1-1c.5-.5 1.2-.6 1.8-.2l2.6 2c.6.5.7 1.4.2 1.9l-1.9 1.8z" fill="#15493a"/>
  <text x="158" y="662" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="22" font-weight="900" fill="#ffffff">Call Owner</text>
  <text x="158" y="686" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="12.5" font-weight="700" fill="#fde68a">Wrong Parking · Kind Help</text>

  <!-- Box 2: Call Family -->
  <rect x="310" y="576" width="264" height="128" rx="22" fill="url(#familyBox)"/>
  <circle cx="442" cy="614" r="21" fill="#fff7ed"/>
  <path d="M448.8 621.5c-1.4 1.4-3.8 1.3-6.7-.2-2.7-1.4-5.7-4.3-7-7-1.4-2.9-1.6-5.3-.2-6.7l1.7-1.7c.6-.6 1.4-.5 1.9.2l2 2.6c.4.6.3 1.3-.2 1.8l-1 1c.9 1.6 2.2 3 3.8 3.8l1-1c.5-.5 1.2-.6 1.8-.2l2.6 2c.6.5.7 1.4.2 1.9l-1.9 1.8z" fill="#962a19"/>
  <text x="442" y="662" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="22" font-weight="900" fill="#ffffff">Call Family</text>
  <text x="442" y="686" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="13" font-weight="800" fill="#ffedd5">If Accident · Emergency</text>

  <!-- Bottom Instruction Strip (Zero QR ID) -->
  <rect x="26" y="718" width="548" height="52" rx="18" fill="#efe7da"/>
  <text x="300" y="741" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="13.5" font-weight="800" fill="#1a222d">Open Camera · Scan QR · Someone at Home Cares</text>
  <text x="300" y="759" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="11" font-weight="800" letter-spacing="0.8" fill="#5a554e">${badgeText}</text>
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
  'Y': [[[0.16, 0.06], [0.5, 0.52], [0.84, 0.06]], [[0.5, 0.52], [0.5, 0.94]]],
  '1': [[[0.32, 0.22], [0.52, 0.06], [0.52, 0.94]], [[0.28, 0.94], [0.76, 0.94]]],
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
 * Matches the warm emotional SVG sticker palette.
 */
function renderStickerPng(scanUrl, { qrType = 'permanent' } = {}) {
  const W = 600;
  const H = 800;
  const pixels = Buffer.alloc(W * H * 4, 255);

  // Warm linen card with deep slate frame
  fillRoundRect(pixels, W, H, 10, 10, 580, 780, 38, 26, 34, 45);
  fillRoundRect(pixels, W, H, 16, 16, 568, 768, 33, 251, 247, 240);

  // Top warm terracotta care header
  fillRoundRect(pixels, W, H, 26, 26, 548, 140, 26, 194, 65, 45);
  fillRoundRect(pixels, W, H, 42, 114, 516, 36, 18, 126, 39, 25);

  // Warm heart emblem
  drawCapsuleLine(pixels, W, H, 76, 86, 61, 69, 2.3, 255, 247, 237);
  drawCapsuleLine(pixels, W, H, 61, 69, 67, 57, 2.3, 255, 247, 237);
  drawCapsuleLine(pixels, W, H, 67, 57, 76, 64, 2.3, 255, 247, 237);
  drawCapsuleLine(pixels, W, H, 76, 64, 85, 57, 2.3, 255, 247, 237);
  drawCapsuleLine(pixels, W, H, 85, 57, 91, 69, 2.3, 255, 247, 237);
  drawCapsuleLine(pixels, W, H, 91, 69, 76, 86, 2.3, 255, 247, 237);

  drawStrokeText(pixels, W, H, 'SCAN TO REACH', 326, 74, 22, 36, 3.4, 255, 255, 255, true);
  drawStrokeText(pixels, W, H, 'ACCIDENT: CALL FAMILY - PARKING: KIND CALL', 300, 132, 7.8, 12.5, 1.1, 255, 247, 237, true);

  // Crisp white QR backing + protective forest-sage camera viewfinder brackets
  fillRoundRect(pixels, W, H, 122, 198, 356, 356, 18, 255, 255, 255);
  const bColor = [27, 94, 75];
  drawCapsuleLine(pixels, W, H, 108, 232, 108, 194, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 108, 194, 146, 194, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 454, 194, 492, 194, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 492, 194, 492, 232, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 108, 516, 108, 554, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 108, 554, 146, 554, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 454, 554, 492, 554, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 492, 554, 492, 516, 3.5, ...bColor);

  // Dark slate QR matrix
  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const count = qr.modules.size;
  const qrSize = 324;
  const cell = Math.floor(qrSize / count);
  const actualQrSize = cell * count;
  const qrOffsetX = Math.floor((W - actualQrSize) / 2);
  const qrOffsetY = 212 + Math.floor((324 - actualQrSize) / 2);

  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.modules.get(row, col)) {
        fillRect(pixels, W, H, qrOffsetX + col * cell, qrOffsetY + row * cell, cell, cell, 26, 34, 45);
      }
    }
  }

  // Box 1: Call Owner (Warm Forest-Sage)
  fillRoundRect(pixels, W, H, 26, 576, 264, 128, 22, 27, 94, 75);
  fillRoundRect(pixels, W, H, 137, 593, 42, 42, 21, 254, 243, 199);
  drawCapsuleLine(pixels, W, H, 149, 606, 152, 616, 2.2, 21, 73, 58);
  drawCapsuleLine(pixels, W, H, 152, 616, 164, 622, 2.2, 21, 73, 58);
  drawStrokeText(pixels, W, H, 'CALL OWNER', 158, 658, 13, 19, 1.9, 255, 255, 255, true);
  drawStrokeText(pixels, W, H, 'PARKING - KIND HELP', 158, 684, 8.2, 12, 1.1, 253, 230, 138, true);

  // Box 2: Call Family (Warm Terracotta)
  fillRoundRect(pixels, W, H, 310, 576, 264, 128, 22, 178, 56, 36);
  fillRoundRect(pixels, W, H, 421, 593, 42, 42, 21, 255, 247, 237);
  drawCapsuleLine(pixels, W, H, 433, 606, 436, 616, 2.2, 150, 42, 25);
  drawCapsuleLine(pixels, W, H, 436, 616, 448, 622, 2.2, 150, 42, 25);
  drawStrokeText(pixels, W, H, 'CALL FAMILY', 442, 658, 13, 19, 1.9, 255, 255, 255, true);
  drawStrokeText(pixels, W, H, 'IF ACCIDENT', 442, 684, 9.2, 13, 1.2, 255, 237, 213, true);

  // Bottom warm parchment instruction strip
  fillRoundRect(pixels, W, H, 26, 718, 548, 52, 18, 239, 231, 218);
  drawStrokeText(pixels, W, H, 'OPEN CAMERA - SCAN - 1-TAP KIND CALL', 300, 738, 8.4, 12, 1.2, 26, 34, 45, true);
  const footTag = qrType === 'temporary' ? 'TEMPORARY CARE PASS - PARKPLUS' : 'NO APP NEEDED - KINDNESS - PARKPLUS';
  drawStrokeText(pixels, W, H, footTag, 300, 757, 7.2, 10, 1.0, 90, 85, 78, true);

  return encodeRgbaPng(W, H, pixels);
}

module.exports = {
  renderStickerSvg,
  renderStickerPng,
};
