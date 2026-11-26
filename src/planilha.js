// Leitura de CSV e da primeira aba de planilhas .xlsx, sem dependências.
// Usado para importar bancos de perguntas e catálogos na MA RY City.
import zlib from 'node:zlib';

/** CSV com vírgula ou ponto e vírgula (Excel em português usa ";"). Aspas duplas como no padrão. */
export function lerCsv(texto) {
  const t = String(texto).replace(/^﻿/, '');
  const primeira = t.split(/\r?\n/, 1)[0] || '';
  const sep = (primeira.match(/;/g) || []).length > (primeira.match(/,/g) || []).length ? ';' : ',';
  const linhas = []; let linha = []; let campo = ''; let aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      linha.push(campo); campo = '';
      if (linha.some(v => v.trim())) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some(v => v.trim())) linhas.push(linha);
  return linhas;
}

function arquivosZip(buf) {
  // procura o "fim do diretório central" e lê as entradas
  let fim = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { fim = i; break; }
  if (fim < 0) throw new Error('Planilha inválida.');
  const total = buf.readUInt16LE(fim + 10);
  let p = buf.readUInt32LE(fim + 16);
  const out = new Map();
  for (let n = 0; n < total && n < 2000; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const metodo = buf.readUInt16LE(p + 10), comp = buf.readUInt32LE(p + 20), tamNome = buf.readUInt16LE(p + 28);
    const tamExtra = buf.readUInt16LE(p + 30), tamComent = buf.readUInt16LE(p + 32), local = buf.readUInt32LE(p + 42);
    const nome = buf.subarray(p + 46, p + 46 + tamNome).toString('utf8');
    out.set(nome, () => {
      const ini = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const dados = buf.subarray(ini, ini + comp);
      if (metodo === 0) return dados;
      if (metodo === 8) return zlib.inflateRawSync(dados, { maxOutputLength: 50 * 1024 * 1024 });
      throw new Error('Compressão de planilha não suportada.');
    });
    p += 46 + tamNome + tamExtra + tamComent;
  }
  return out;
}
const xml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
const colunaIndice = ref => { let n = 0; for (const c of ref.replace(/\d+/g, '')) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };

/** Primeira aba de um .xlsx como matriz de textos. */
export function lerXlsx(buf) {
  const zip = arquivosZip(buf);
  const compartilhadas = [];
  if (zip.has('xl/sharedStrings.xml')) {
    const s = zip.get('xl/sharedStrings.xml')().toString('utf8');
    for (const m of s.matchAll(/<si>([\s\S]*?)<\/si>/g)) compartilhadas.push(xml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join('')));
  }
  const aba = [...zip.keys()].filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  if (!aba) throw new Error('A planilha não tem abas.');
  const folha = zip.get(aba)().toString('utf8');
  const linhas = [];
  for (const r of folha.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const linha = [];
    for (const c of r[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = (c[1].match(/r="([A-Z]+\d+)"/) || [])[1];
      const tipo = (c[1].match(/t="(\w+)"/) || [])[1];
      const corpo = c[2] || '';
      let v = (corpo.match(/<v>([\s\S]*?)<\/v>/) || [])[1] ?? '';
      if (tipo === 's') v = compartilhadas[+v] ?? '';
      else if (tipo === 'inlineStr') v = [...corpo.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => xml(x[1])).join('');
      else v = xml(v);
      linha[ref ? colunaIndice(ref) : linha.length] = v;
    }
    const cheia = Array.from(linha, v => v ?? '');
    if (cheia.some(v => String(v).trim())) linhas.push(cheia);
  }
  return linhas;
}

/** Detecta o formato pelo conteúdo e devolve objetos usando a primeira linha como cabeçalho. */
export function lerTabela(buf, nome = '') {
  const ehZip = buf.subarray(0, 4).toString('hex') === '504b0304';
  const linhas = ehZip ? lerXlsx(buf) : lerCsv(buf.toString('utf8'));
  if (!linhas.length) return [];
  const cab = linhas[0].map(h => String(h).trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '_'));
  return linhas.slice(1, 5001).map(l => Object.fromEntries(cab.map((h, i) => [h, String(l[i] ?? '').trim()]).filter(([h]) => h)));
}
