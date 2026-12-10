const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const QRCode = require('qrcode');

const ASSETS_DIR = path.join(__dirname, 'assets');
const TEMPLATE_JPG_PATH = path.join(ASSETS_DIR, 'sticker-template.jpg');
const TEMPLATE_PNG_PATH = path.join(ASSETS_DIR, 'sticker-template.png');

const TEMPLATE_JPG_DATA_URI = `data:image/jpeg;base64,${fs.readFileSync(TEMPLATE_JPG_PATH).toString('base64')}`;

let cachedTemplateRgba = null;

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePngToRgba(pngBuf) {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i += 1) {
    if (pngBuf[i] !== sig[i]) throw new Error('Invalid PNG signature');
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  while (offset < pngBuf.length) {
    const length = pngBuf.readUInt32BE(offset);
    const type = pngBuf.toString('ascii', offset + 4, offset + 8);
    const data = pngBuf.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }

  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`Unsupported template PNG format: depth=${bitDepth} color=${colorType}`);
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const raw = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    const filter = inflated[rowStart];
    const outStart = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const val = inflated[rowStart + 1 + x];
      const a = x >= bpp ? raw[outStart + x - bpp] : 0;
      const b = y > 0 ? raw[outStart - stride + x] : 0;
      const c = y > 0 && x >= bpp ? raw[outStart - stride + x - bpp] : 0;
      let recon = val;
      if (filter === 1) recon = (val + a) & 0xff;
      else if (filter === 2) recon = (val + b) & 0xff;
      else if (filter === 3) recon = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) recon = (val + paethPredictor(a, b, c)) & 0xff;
      raw[outStart + x] = recon;
    }
  }

  const rgba = Buffer.alloc(width * height * 4);
  if (bpp === 4) {
    raw.copy(rgba);
  } else {
    for (let i = 0, j = 0; i < raw.length; i += 3, j += 4) {
      rgba[j] = raw[i];
      rgba[j + 1] = raw[i + 1];
      rgba[j + 2] = raw[i + 2];
      rgba[j + 3] = 255;
    }
  }
  return { width, height, rgba };
}

function getTemplateRgba() {
  if (!cachedTemplateRgba) {
    cachedTemplateRgba = decodePngToRgba(fs.readFileSync(TEMPLATE_PNG_PATH));
  }
  return cachedTemplateRgba;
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
 * Renders the user-provided Mantra Happy Homes composite sticker SVG (935x1024),
 * keeping the exact artwork layout intact and swapping only the dynamic QR matrix inside the golden frame.
 */
function renderStickerSvg(scanUrl, { qrType = 'permanent' } = {}) {
  const isTemp = qrType === 'temporary';
  const accessLabel = isTemp ? 'TEMPORARY ACCESS' : 'PERMANENT ACCESS';
  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const qrSize = 196;
  const qrOffsetX = 509;
  const qrOffsetY = 365;
  const qrPath = buildQrPath(qr.modules, qrOffsetX, qrOffsetY, qrSize);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 935 1024" width="935" height="1024">
  <title>Mantra Happy Homes — ${accessLabel}</title>
  <desc>MANTRA HAPPY HOMES · ${accessLabel} · Scan to Connect</desc>
  <image href="${TEMPLATE_JPG_DATA_URI}" x="0" y="0" width="935" height="1024" preserveAspectRatio="xMidYMid meet"/>
  <rect x="498" y="358" width="219" height="210" rx="10" fill="#ffffff"/>
  <path d="${qrPath}" fill="#0a0a0a"/>
</svg>`;
}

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

/**
 * Pure-Node PNG sticker renderer compositing each unique QR code cleanly
 * inside the golden frame of the Mantra Happy Homes composite template.
 */
function renderStickerPng(scanUrl) {
  const tpl = getTemplateRgba();
  const W = tpl.width;
  const H = tpl.height;
  const pixels = Buffer.from(tpl.rgba);

  // Ensure pure white quiet stage inside golden frame
  fillRect(pixels, W, H, 500, 360, 215, 206, 255, 255, 255);

  const qr = QRCode.create(scanUrl, { errorCorrectionLevel: 'M' });
  const count = qr.modules.size;
  const cell = Math.floor(200 / count);
  const actualSize = cell * count;
  const ox = Math.round(607.5 - actualSize / 2);
  const oy = Math.round(463 - actualSize / 2);

  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.modules.get(row, col)) {
        fillRect(pixels, W, H, ox + col * cell, oy + row * cell, cell, cell, 10, 10, 10);
      }
    }
  }

  return encodeRgbaPng(W, H, pixels);
}

module.exports = {
  renderStickerSvg,
  renderStickerPng,
};
