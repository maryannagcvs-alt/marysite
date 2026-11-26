// Gera public/assets/ma-ry-logo-transparente.png a partir da logo com fundo branco.
// Remove o branco preservando as bordas suaves (anti-aliasing). Uso: node scripts/logo-transparente.js
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const dir = path.join(import.meta.dirname, '..', 'public', 'assets');
const src = fs.readFileSync(path.join(dir, 'ma-ry-logo.png'));

// --- leitura do PNG (8 bits, RGB ou RGBA, sem entrelaçamento) ---
let pos = 8, width, height, colorType; const idat = [];
while (pos < src.length) {
  const len = src.readUInt32BE(pos), type = src.toString('ascii', pos + 4, pos + 8), data = src.subarray(pos + 8, pos + 8 + len);
  if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); colorType = data[9]; if (data[8] !== 8 || data[12] !== 0) throw Error('PNG não suportado'); }
  if (type === 'IDAT') idat.push(data);
  pos += 12 + len;
}
const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : (() => { throw Error('Tipo de cor não suportado'); })();
const raw = zlib.inflateSync(Buffer.concat(idat));
const stride = width * bpp, px = Buffer.alloc(height * stride);
for (let y = 0; y < height; y++) {
  const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
  for (let x = 0; x < stride; x++) {
    const a = x >= bpp ? px[y * stride + x - bpp] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
    px[y * stride + x] = (line[x] + pred) & 255;
  }
}

// --- remove o branco: alfa = quanto o pixel se afasta do branco ---
const out = Buffer.alloc(height * (width * 4 + 1));
for (let y = 0; y < height; y++) {
  out[y * (width * 4 + 1)] = 0;
  for (let x = 0; x < width; x++) {
    const i = y * stride + x * bpp, o = y * (width * 4 + 1) + 1 + x * 4;
    const r = px[i], g = px[i + 1], b = px[i + 2], srcA = bpp === 4 ? px[i + 3] / 255 : 1;
    // Quase branco (ruído de compressão) vira transparente; borda suave entre o branco e a cor da logo.
    const WHITE = 228, INK = 40;
    const m = Math.min(r, g, b);
    const a = m >= WHITE ? 0 : Math.min(1, (WHITE - m) / (WHITE - INK));
    const un = v => Math.max(0, Math.min(255, Math.round((v - WHITE * (1 - a)) / a)));
    if (a === 0) { out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0; continue; }
    out[o] = un(r); out[o + 1] = un(g); out[o + 2] = un(b); out[o + 3] = Math.round(a * srcA * 255);
  }
}

// --- gravação do PNG RGBA ---
const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = buf => { let c = -1; for (const byte of buf) c = crcTable[(c ^ byte) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'ascii'); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(out, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
fs.writeFileSync(path.join(dir, 'ma-ry-logo-transparente.png'), png);
console.log(`Logo transparente criada: ${width}x${height}, ${(png.length / 1024).toFixed(0)} KB`);
