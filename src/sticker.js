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
 * - Top: "EMERGENCY???" + "SCAN IF: ACCIDENT · NO PARKING · BLOCKED GATE ???"
 * - Center: QR code with camera reticle brackets
 * - Bottom: Two separate boxes: "Call to Owner" & "Call to Family (If Emergency)"
 */
function renderStickerSvg(scanUrl, { qrType = 'permanent' } = {}) {
  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const qrPath = buildQrPath(qr.modules, 138, 212, 324);
  const badgeText = qrType === 'temporary' ? 'TEMPORARY PASS · PARKPLUS' : 'NO APP NEEDED · PARKPLUS';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <defs>
    <linearGradient id="alertRed" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ef4444"/>
      <stop offset="100%" stop-color="#b91c1c"/>
    </linearGradient>
    <linearGradient id="ownerBox" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#05070c"/>
    </linearGradient>
    <linearGradient id="familyBox" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#991b1b"/>
      <stop offset="100%" stop-color="#7f1d1d"/>
    </linearGradient>
  </defs>

  <!-- Crisp White Die-Cut Sticker Card -->
  <rect x="10" y="10" width="580" height="780" rx="40" fill="#ffffff" stroke="#0f172a" stroke-width="6"/>

  <!-- Top Crimson Alert Header -->
  <rect x="26" y="26" width="548" height="140" rx="28" fill="url(#alertRed)"/>
  <g transform="translate(64, 48)">
    <path d="M22 4 L42 38 L2 38 Z" fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>
    <line x1="22" y1="16" x2="22" y2="26" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
    <circle cx="22" cy="32" r="2.3" fill="#ffffff"/>
  </g>
  <text x="328" y="96" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="48" font-weight="900" letter-spacing="1.2" fill="#ffffff">EMERGENCY???</text>
  <rect x="44" y="114" width="512" height="36" rx="18" fill="rgba(5,7,12,0.3)"/>
  <text x="300" y="137" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="14.5" font-weight="800" letter-spacing="0.5" fill="#fef2f2">SCAN IF: ACCIDENT · NO PARKING · BLOCKED GATE ???</text>

  <!-- Camera Viewfinder Frame Around QR -->
  <g stroke="#2563eb" stroke-width="7" stroke-linecap="round" fill="none">
    <path d="M108 232 V194 H146"/>
    <path d="M454 194 H492 V232"/>
    <path d="M108 516 V554 H146"/>
    <path d="M454 554 H492 V516"/>
  </g>
  <rect x="122" y="198" width="356" height="356" rx="16" fill="#ffffff"/>
  <path d="${qrPath}" fill="#05070c"/>

  <!-- Two Separate Action Boxes: Call to Owner | Call to Family (If Emergency) -->
  <!-- Box 1: Call to Owner -->
  <rect x="26" y="576" width="264" height="128" rx="22" fill="url(#ownerBox)"/>
  <circle cx="158" cy="614" r="21" fill="#c4ff00"/>
  <path d="M164.8 621.5c-1.4 1.4-3.8 1.3-6.7-.2-2.7-1.4-5.7-4.3-7-7-1.4-2.9-1.6-5.3-.2-6.7l1.7-1.7c.6-.6 1.4-.5 1.9.2l2 2.6c.4.6.3 1.3-.2 1.8l-1 1c.9 1.6 2.2 3 3.8 3.8l1-1c.5-.5 1.2-.6 1.8-.2l2.6 2c.6.5.7 1.4.2 1.9l-1.9 1.8z" fill="#05070c"/>
  <text x="158" y="662" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="22" font-weight="900" fill="#ffffff">Call to Owner</text>
  <text x="158" y="686" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="12.5" font-weight="700" fill="#93c5fd">Parking · Blocked Gate</text>

  <!-- Box 2: Call to Family (If Emergency) -->
  <rect x="310" y="576" width="264" height="128" rx="22" fill="url(#familyBox)"/>
  <circle cx="442" cy="614" r="21" fill="#ffffff"/>
  <path d="M448.8 621.5c-1.4 1.4-3.8 1.3-6.7-.2-2.7-1.4-5.7-4.3-7-7-1.4-2.9-1.6-5.3-.2-6.7l1.7-1.7c.6-.6 1.4-.5 1.9.2l2 2.6c.4.6.3 1.3-.2 1.8l-1 1c.9 1.6 2.2 3 3.8 3.8l1-1c.5-.5 1.2-.6 1.8-.2l2.6 2c.6.5.7 1.4.2 1.9l-1.9 1.8z" fill="#b91c1c"/>
  <text x="442" y="662" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="22" font-weight="900" fill="#ffffff">Call to Family</text>
  <text x="442" y="686" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="13" font-weight="800" fill="#fde68a">If Emergency</text>

  <!-- Bottom Instruction Strip (Zero QR ID) -->
  <rect x="26" y="718" width="548" height="52" rx="18" fill="#f1f5f9"/>
  <text x="300" y="741" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="13.5" font-weight="800" fill="#0f172a">Open Phone Camera · Scan QR · 1-Tap Private Call</text>
  <text x="300" y="759" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="11" font-weight="800" letter-spacing="0.8" fill="#64748b">${badgeText}</text>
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
 */
function renderStickerPng(scanUrl, { qrType = 'permanent' } = {}) {
  const W = 600;
  const H = 800;
  const pixels = Buffer.alloc(W * H * 4, 255);

  // White card with dark navy frame
  fillRoundRect(pixels, W, H, 10, 10, 580, 780, 38, 15, 23, 42);
  fillRoundRect(pixels, W, H, 16, 16, 568, 768, 33, 255, 255, 255);

  // Top crimson alert header
  fillRoundRect(pixels, W, H, 26, 26, 548, 140, 26, 220, 38, 38);
  fillRoundRect(pixels, W, H, 42, 114, 516, 36, 18, 130, 16, 22);

  // Hazard triangle icon
  drawCapsuleLine(pixels, W, H, 76, 54, 96, 88, 2.2, 255, 255, 255);
  drawCapsuleLine(pixels, W, H, 96, 88, 56, 88, 2.2, 255, 255, 255);
  drawCapsuleLine(pixels, W, H, 56, 88, 76, 54, 2.2, 255, 255, 255);
  drawCapsuleLine(pixels, W, H, 76, 66, 76, 77, 2.0, 255, 255, 255);
  drawCapsuleLine(pixels, W, H, 76, 82, 76, 83, 2.0, 255, 255, 255);

  drawStrokeText(pixels, W, H, 'EMERGENCY???', 326, 74, 26, 42, 3.8, 255, 255, 255, true);
  drawStrokeText(pixels, W, H, 'SCAN IF: ACCIDENT - NO PARKING - BLOCKED GATE ???', 300, 132, 7.8, 13, 1.1, 254, 242, 242, true);

  // Blue camera viewfinder brackets
  const bColor = [37, 99, 235];
  drawCapsuleLine(pixels, W, H, 108, 232, 108, 194, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 108, 194, 146, 194, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 454, 194, 492, 194, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 492, 194, 492, 232, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 108, 516, 108, 554, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 108, 554, 146, 554, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 454, 554, 492, 554, 3.5, ...bColor);
  drawCapsuleLine(pixels, W, H, 492, 554, 492, 516, 3.5, ...bColor);

  // QR matrix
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
        fillRect(pixels, W, H, qrOffsetX + col * cell, qrOffsetY + row * cell, cell, cell, 5, 7, 12);
      }
    }
  }

  // Box 1: Call to Owner
  fillRoundRect(pixels, W, H, 26, 576, 264, 128, 22, 11, 16, 32);
  fillRoundRect(pixels, W, H, 137, 593, 42, 42, 21, 196, 255, 0);
  drawCapsuleLine(pixels, W, H, 149, 606, 152, 616, 2.2, 5, 7, 12);
  drawCapsuleLine(pixels, W, H, 152, 616, 164, 622, 2.2, 5, 7, 12);
  drawStrokeText(pixels, W, H, 'CALL TO OWNER', 158, 658, 12.5, 19, 1.9, 255, 255, 255, true);
  drawStrokeText(pixels, W, H, 'PARKING - GATE', 158, 684, 8.5, 12, 1.1, 147, 197, 253, true);

  // Box 2: Call to Family (If Emergency)
  fillRoundRect(pixels, W, H, 310, 576, 264, 128, 22, 145, 24, 24);
  fillRoundRect(pixels, W, H, 421, 593, 42, 42, 21, 255, 255, 255);
  drawCapsuleLine(pixels, W, H, 433, 606, 436, 616, 2.2, 185, 28, 28);
  drawCapsuleLine(pixels, W, H, 436, 616, 448, 622, 2.2, 185, 28, 28);
  drawStrokeText(pixels, W, H, 'CALL TO FAMILY', 442, 658, 12.5, 19, 1.9, 255, 255, 255, true);
  drawStrokeText(pixels, W, H, 'IF EMERGENCY', 442, 684, 9.2, 13, 1.2, 253, 230, 138, true);

  // Bottom instruction strip
  fillRoundRect(pixels, W, H, 26, 718, 548, 52, 18, 241, 245, 249);
  drawStrokeText(pixels, W, H, 'OPEN CAMERA - SCAN QR - 1-TAP CALL', 300, 738, 8.8, 12, 1.2, 15, 23, 42, true);
  const footTag = qrType === 'temporary' ? 'TEMPORARY PASS - PARKPLUS' : 'NO APP NEEDED - PARKPLUS';
  drawStrokeText(pixels, W, H, footTag, 300, 757, 7.2, 10, 1.0, 100, 116, 139, true);

  return encodeRgbaPng(W, H, pixels);
}

module.exports = {
  renderStickerSvg,
  renderStickerPng,
};
