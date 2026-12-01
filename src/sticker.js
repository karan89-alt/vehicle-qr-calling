const zlib = require('node:zlib');
const QRCode = require('qrcode');

function escapeXml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[m]));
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

/**
 * Generates a print-ready designed SVG sticker:
 * Red "EMERGENCY?" -> QR -> Black "Inform Owner / Family Members" -> Instruction.
 */
function renderStickerSvg(scanUrl, { id = '', qrType = 'permanent', vehicleNumber = '' } = {}) {
  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const qrPath = buildQrPath(qr.modules, 110, 148, 380);
  const metaParts = [id ? `ID: ${id}` : '', vehicleNumber || '', qrType === 'temporary' ? 'TEMPORARY' : ''].filter(Boolean);
  const metaLine = metaParts.join(' · ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 760" width="600" height="760">
  <rect x="8" y="8" width="584" height="744" rx="34" fill="#ffffff" stroke="#0f172a" stroke-width="6"/>
  <rect x="24" y="24" width="552" height="712" rx="24" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
  <text x="300" y="102" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="900" letter-spacing="1.5" fill="#dc2626">EMERGENCY?</text>
  <rect x="92" y="130" width="416" height="416" rx="18" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
  <path d="${qrPath}" fill="#05070c"/>
  <text x="300" y="606" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="800" fill="#05070c">Inform Owner / Family Members</text>
  <text x="300" y="652" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="600" fill="#475569">Open camera, scan it, call owner / family member.</text>
  <line x1="70" y1="684" x2="530" y2="684" stroke="#e2e8f0" stroke-width="2"/>
  <text x="300" y="714" text-anchor="middle" font-family="monospace" font-size="16" font-weight="700" fill="#64748b">${escapeXml(metaLine || 'SCAN · CALL · INFORM')}</text>
</svg>`;
}

// Crisp 5x7 pixel font for server-side pure-JS PNG generation (zero native deps)
const FONT_5X7 = {
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '?': [0b01110, 0b10001, 0b00001, 0b00010, 0b00100, 0b00000, 0b00100],
  '/': [0b00001, 0b00010, 0b00010, 0b00100, 0b01000, 0b01000, 0b10000],
  ',': [0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b00110, 0b00100],
  '.': [0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b01100, 0b01100],
  '-': [0b00000, 0b00000, 0b00000, 0b11111, 0b00000, 0b00000, 0b00000],
  ':': [0b00000, 0b01100, 0b01100, 0b00000, 0b01100, 0b01100, 0b00000],
  '0': [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
  '1': [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  '2': [0b01110, 0b10001, 0b00001, 0b00110, 0b01000, 0b10000, 0b11111],
  '3': [0b11110, 0b00001, 0b00001, 0b01110, 0b00001, 0b00001, 0b11110],
  '4': [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
  '5': [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
  '6': [0b01110, 0b10000, 0b11110, 0b10001, 0b10001, 0b10001, 0b01110],
  '7': [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
  '8': [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  '9': [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00001, 0b01110],
  'A': [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  'B': [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  'C': [0b01110, 0b10001, 0b10000, 0b10000, 0b10000, 0b10001, 0b01110],
  'D': [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  'E': [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  'F': [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  'G': [0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01110],
  'H': [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  'I': [0b01110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  'J': [0b00111, 0b00010, 0b00010, 0b00010, 0b10010, 0b10010, 0b01100],
  'K': [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  'L': [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  'M': [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  'N': [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  'O': [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  'P': [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  'Q': [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
  'R': [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  'S': [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  'T': [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  'U': [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  'V': [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  'W': [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b11011, 0b10001],
  'X': [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  'Y': [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  'Z': [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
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
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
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

function drawTextCentered(pixels, W, H, text, centerY, scale, r, g, b, gap = 1) {
  const upper = String(text || '').toUpperCase();
  const charW = (5 + gap) * scale;
  const totalW = upper.length * charW - gap * scale;
  let curX = Math.floor((W - totalW) / 2);
  const startY = Math.floor(centerY - (7 * scale) / 2);

  for (const ch of upper) {
    const glyph = FONT_5X7[ch] || FONT_5X7[' '];
    for (let row = 0; row < 7; row += 1) {
      const bits = glyph[row];
      for (let col = 0; col < 5; col += 1) {
        if ((bits >> (4 - col)) & 1) {
          fillRect(pixels, W, H, curX + col * scale, startY + row * scale, scale, scale, r, g, b);
        }
      }
    }
    curX += charW;
  }
}

/**
 * Pure-Node PNG renderer for the designed EMERGENCY? sticker card.
 */
function renderStickerPng(scanUrl, { id = '' } = {}) {
  const W = 600;
  const H = 760;
  const pixels = Buffer.alloc(W * H * 4, 255);

  // Outer dark border + inner subtle border
  fillRect(pixels, W, H, 6, 6, W - 12, H - 12, 15, 23, 42);
  fillRect(pixels, W, H, 12, 12, W - 24, H - 24, 255, 255, 255);
  fillRect(pixels, W, H, 22, 22, W - 44, H - 44, 226, 232, 240);
  fillRect(pixels, W, H, 24, 24, W - 48, H - 48, 255, 255, 255);

  // Top red headline: EMERGENCY?
  drawTextCentered(pixels, W, H, 'EMERGENCY?', 76, 8, 220, 38, 38, 2);

  // Subtle frame around QR
  fillRect(pixels, W, H, 96, 126, 408, 408, 226, 232, 240);
  fillRect(pixels, W, H, 98, 128, 404, 404, 255, 255, 255);

  // QR matrix
  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const count = qr.modules.size;
  const qrSize = 372;
  const cell = Math.floor(qrSize / count);
  const actualQrSize = cell * count;
  const qrOffsetX = Math.floor((W - actualQrSize) / 2);
  const qrOffsetY = 128 + Math.floor((404 - actualQrSize) / 2);

  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.modules.get(row, col)) {
        fillRect(
          pixels,
          W,
          H,
          qrOffsetX + col * cell,
          qrOffsetY + row * cell,
          cell,
          cell,
          5,
          7,
          12
        );
      }
    }
  }

  // Bold black label: INFORM OWNER / FAMILY MEMBERS
  drawTextCentered(pixels, W, H, 'INFORM OWNER / FAMILY MEMBERS', 586, 3, 5, 7, 12, 1);

  // Small instruction line
  drawTextCentered(pixels, W, H, 'OPEN CAMERA, SCAN IT,', 632, 2, 71, 85, 105, 1);
  drawTextCentered(pixels, W, H, 'CALL OWNER / FAMILY MEMBER.', 654, 2, 71, 85, 105, 1);

  // Divider + ID line
  fillRect(pixels, W, H, 70, 686, W - 140, 2, 226, 232, 240);
  drawTextCentered(pixels, W, H, id ? `ID: ${id}` : 'SCAN - CALL - INFORM', 712, 2, 100, 116, 139, 1);

  return encodeRgbaPng(W, H, pixels);
}

module.exports = {
  renderStickerSvg,
  renderStickerPng,
};
