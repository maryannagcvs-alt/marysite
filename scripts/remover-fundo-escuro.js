// Remove o fundo escuro de um adesivo (preenchendo a partir das bordas), mantendo os traços internos.
// Uso: node scripts/remover-fundo-escuro.js entrada.png saida.png [tamanho_final]
import fs from 'node:fs';
import zlib from 'node:zlib';

const [input, output, sizeArg] = process.argv.slice(2);
const src = fs.readFileSync(input);
let pos = 8, width, height, colorType; const idat = [];
while (pos < src.length) {
  const len = src.readUInt32BE(pos), type = src.toString('ascii', pos + 4, pos + 8), data = src.subarray(pos + 8, pos + 8 + len);
  if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); colorType = data[9]; if (data[8] !== 8 || data[12] !== 0) throw Error('PNG não suportado'); }
  if (type === 'IDAT') idat.push(data);
  pos += 12 + len;
}
const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : (() => { throw Error('tipo de cor não suportado'); })();
const raw = zlib.inflateSync(Buffer.concat(idat)), stride = width * bpp, px = Buffer.alloc(height * stride);
for (let y = 0; y < height; y++) {
  const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
  for (let x = 0; x < stride; x++) {
    const a = x >= bpp ? px[y * stride + x - bpp] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    px[y * stride + x] = (line[x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]) & 255;
  }
}
// Preenchimento a partir das bordas: só pixels escuros conectados ao fundo viram transparentes.
const dark = i => Math.max(px[i * bpp], px[i * bpp + 1], px[i * bpp + 2]) < 60;
const clear = new Uint8Array(width * height), stack = [];
for (let x = 0; x < width; x++) stack.push(x, (height - 1) * width + x);
for (let y = 0; y < height; y++) stack.push(y * width, y * width + width - 1);
while (stack.length) {
  const i = stack.pop();
  if (clear[i] || !dark(i)) continue;
  clear[i] = 1;
  const x = i % width, y = (i / width) | 0;
  if (x > 0) stack.push(i - 1); if (x < width - 1) stack.push(i + 1);
  if (y > 0) stack.push(i - width); if (y < height - 1) stack.push(i + width);
}
// Borda suave: pixels opacos vizinhos do fundo ficam semitransparentes.
let rgba = Buffer.alloc(width * height * 4);
for (let i = 0; i < width * height; i++) {
  rgba[i * 4] = px[i * bpp]; rgba[i * 4 + 1] = px[i * bpp + 1]; rgba[i * 4 + 2] = px[i * bpp + 2];
  rgba[i * 4 + 3] = clear[i] ? 0 : 255;
}
for (let i = 0; i < width * height; i++) {
  if (clear[i]) continue;
  const x = i % width, y = (i / width) | 0;
  const n = [x > 0 && clear[i - 1], x < width - 1 && clear[i + 1], y > 0 && clear[i - width], y < height - 1 && clear[i + width]].filter(Boolean).length;
  if (n) rgba[i * 4 + 3] = 255 - n * 50;
}
// Redução opcional (média de blocos) para um avatar mais leve.
let W = width, H = height;
const target = Number(sizeArg) || 0;
if (target && target < width) {
  const s = width / target, out = Buffer.alloc(target * target * 4);
  for (let y = 0; y < target; y++) for (let x = 0; x < target; x++) {
    let r = 0, g = 0, b = 0, a = 0, n = 0;
    for (let yy = Math.floor(y * s); yy < Math.floor((y + 1) * s); yy++) for (let xx = Math.floor(x * s); xx < Math.floor((x + 1) * s); xx++) {
      const k = (yy * width + xx) * 4, al = rgba[k + 3];
      r += rgba[k] * al; g += rgba[k + 1] * al; b += rgba[k + 2] * al; a += al; n++;
    }
    const o = (y * target + x) * 4;
    out[o] = a ? r / a : 0; out[o + 1] = a ? g / a : 0; out[o + 2] = a ? b / a : 0; out[o + 3] = a / n;
  }
  rgba = out; W = H = target;
}
const lines = Buffer.alloc(H * (W * 4 + 1));
for (let y = 0; y < H; y++) rgba.copy(lines, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = buf => { let c = -1; for (const v of buf) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'ascii'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(output, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(lines, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
console.log(`Pronto: ${output} (${W}x${H})`);
