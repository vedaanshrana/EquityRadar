const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const publicDir = path.resolve(__dirname, '../apps/web/public');
fs.mkdirSync(publicDir, { recursive: true });

// Minimalist EquityRadar SVG icon: concentric radar rings, sweep ray, and center blip
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" rx="112" fill="#2B4C9A"/>
  <circle cx="256" cy="256" r="160" fill="none" stroke="#FFFFFF" stroke-opacity="0.30" stroke-width="24"/>
  <circle cx="256" cy="256" r="100" fill="none" stroke="#FFFFFF" stroke-opacity="0.60" stroke-width="24"/>
  <line x1="256" y1="256" x2="369" y2="143" stroke="#FFFFFF" stroke-width="26" stroke-linecap="round"/>
  <circle cx="332" cy="180" r="18" fill="#FFFFFF"/>
  <circle cx="256" cy="256" r="24" fill="#FFFFFF"/>
</svg>`;

fs.writeFileSync(path.join(publicDir, 'icon.svg'), svg, 'utf8');
fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svg, 'utf8');

function blend(bg, fg, alpha) {
  return Math.round(bg * (1 - alpha) + fg * alpha);
}

// Generate valid PNG buffer with anti-aliased EquityRadar concentric radar mark
function createPng(size, bgR, bgG, bgB, fgR, fgG, fgB) {
  const width = size;
  const height = size;
  const rowBytes = 1 + width * 4;
  const raw = Buffer.alloc(rowBytes * height);

  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const radius = size * 0.22;

  const outerR = size * (160 / 512);
  const innerR = size * (100 / 512);
  const ringHalfW = size * (12 / 512);
  const centerR = size * (24 / 512);
  const blipR = size * (18 / 512);
  const blipX = size * (332 / 512);
  const blipY = size * (180 / 512);
  const rayX1 = size * (256 / 512);
  const rayY1 = size * (256 / 512);
  const rayX2 = size * (369 / 512);
  const rayY2 = size * (143 / 512);
  const rayHalfW = size * (13 / 512);

  const rayDx = rayX2 - rayX1;
  const rayDy = rayY2 - rayY1;
  const rayLenSq = rayDx * rayDx + rayDy * rayDy;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowBytes;
    raw[rowOffset] = 0;

    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;

      // Rounded rect background mask
      const dx = Math.max(0, radius - x, x - (width - 1 - radius));
      const dy = Math.max(0, radius - y, y - (height - 1 - radius));
      if (dx * dx + dy * dy > radius * radius) {
        raw[pxOffset] = 0;
        raw[pxOffset + 1] = 0;
        raw[pxOffset + 2] = 0;
        raw[pxOffset + 3] = 0;
        continue;
      }

      const dCenter = Math.hypot(x - cx, y - cy);
      let alpha = 0;

      // Outer ring (opacity 0.30)
      if (Math.abs(dCenter - outerR) <= ringHalfW) {
        alpha = Math.max(alpha, 0.30);
      }
      // Inner ring (opacity 0.60)
      if (Math.abs(dCenter - innerR) <= ringHalfW) {
        alpha = Math.max(alpha, 0.60);
      }
      // Sweep ray segment
      const t = Math.max(0, Math.min(1, ((x - rayX1) * rayDx + (y - rayY1) * rayDy) / rayLenSq));
      const projX = rayX1 + t * rayDx;
      const projY = rayY1 + t * rayDy;
      if (Math.hypot(x - projX, y - projY) <= rayHalfW) {
        alpha = 1;
      }
      // Center dot and signal blip
      if (dCenter <= centerR || Math.hypot(x - blipX, y - blipY) <= blipR) {
        alpha = 1;
      }

      raw[pxOffset] = blend(bgR, fgR, alpha);
      raw[pxOffset + 1] = blend(bgG, fgG, alpha);
      raw[pxOffset + 2] = blend(bgB, fgB, alpha);
      raw[pxOffset + 3] = 255;
    }
  }

  const compressed = zlib.deflateSync(raw);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;
  ihdrData[9] = 6;
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  return Buffer.concat([sig, makeChunk('IHDR', ihdrData), makeChunk('IDAT', compressed), makeChunk('IEND', Buffer.alloc(0))]);
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBody = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(calcCrc(crcBody), 0);
  return Buffer.concat([len, crcBody, crc]);
}

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c;
}

function calcCrc(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

// Royal Blue #2B4C9A: 43, 76, 154 | White #FFFFFF: 255, 255, 255
fs.writeFileSync(path.join(publicDir, 'icon-192.png'), createPng(192, 43, 76, 154, 255, 255, 255));
fs.writeFileSync(path.join(publicDir, 'icon-512.png'), createPng(512, 43, 76, 154, 255, 255, 255));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), createPng(180, 43, 76, 154, 255, 255, 255));

console.log('EquityRadar icons generated successfully in', publicDir);
