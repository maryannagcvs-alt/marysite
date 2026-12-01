// Labirinto Viral: roda o código real do jogo (public/assets/apps/labirinto.js) com uma tela de mentira e um "robô"
// que joga sozinho, para garantir que a fase 1 termina e o jogo passa para a fase 2 e a 3 (pedido da Mary em 30/11:
// "não consigo acabar a primeira fase e continuar pra segunda").
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync(new URL('../public/assets/apps/labirinto.js', import.meta.url), 'utf8');

function montarJogo(semente = 1) {
  // Element de mentira: guarda innerHTML, hidden e cliques; querySelector devolve sempre o mesmo elemento por seletor
  class El {
    constructor() { this.hidden = false; this.innerHTML = ''; this.h = {}; this.sel = {}; this.dataset = {}; this.isConnected = true; this.style = {}; this.classList = { add() {}, remove() {}, contains: () => false }; }
    addEventListener(t, f) { (this.h[t] ??= []).push(f); }
    removeEventListener() {}
    querySelector(s) { return (this.sel[s] ??= new El()); }
    querySelectorAll() { return []; }
    focus() {} append() {}
    click() { (this.h.click || []).forEach(f => f({ preventDefault() {} })); }
    getContext() { const p = new Proxy(function () {}, { get: (_, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : p), set: () => true, apply: () => p }); return p; }
  }
  const docH = {};
  let rnd = semente;
  const random = () => { rnd = (rnd * 16807) % 2147483647; return (rnd - 1) / 2147483646; };
  const fila = [], timers = [];
  const ctx = {
    window: { MaryAppsRegistro: {}, MaryAgencia: { fala: () => '', ler: () => ({ seguidores: 0 }), gravar() {}, NENA: '', NANY: '' } },
    document: { querySelector: () => ({}), createElement: () => new El(), head: { append() {} }, hidden: false, addEventListener: (t, f) => { (docH[t] ??= []).push(f); }, removeEventListener: (t, f) => { docH[t] = (docH[t] || []).filter(x => x !== f); } },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    Image: class { complete = false; }, performance: { now: () => 0 },
    requestAnimationFrame: cb => fila.push(cb), cancelAnimationFrame: () => { fila.length = 0; },
    setTimeout: (f, ms) => timers.push(f),
    Math: Object.assign(Object.create(Math), { random }),
  };
  ctx.window.document = ctx.document;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  // o jogo expõe o estado só para o teste (mesma ideia do MaryAventuraNivel da Caça aos Diamantes)
  const corpo = new El();
  ctx.window.MaryAppsRegistro.labirinto.montar({ corpo }, { evento() {} });
  return { ctx, corpo, fila, timers, docH };
}

// robô simples: anda pelo caminho mais curto até a curtida mais perto (inclusive pelo túnel), sem passar perto de chato
// (o chato não dá meia-volta, então o perigo é o caminho que ele tem pela frente); se um chato vem de frente, volta
function robo(J) {
  const C = 19, DS = [[1, 0], [-1, 0], [0, 1], [0, -1]], NOME = { '1,0': 'ArrowRight', '-1,0': 'ArrowLeft', '0,1': 'ArrowDown', '0,-1': 'ArrowUp' };
  return () => {
    const L = J.ctx.window.MaryLabirintoEstado(); if (L.fim) return;
    const { P, grade } = L;
    const parede = (x, y) => { if (y === 9 && (x < 0 || x >= C)) return false; const ch = grade[y]?.[(x + C) % C]; return ch === '#' || ch === undefined; };
    // decide a partir da próxima casinha (a que ela vai alcançar andando na direção atual)
    const prox = (v, d) => (d > 0 ? Math.ceil(v - 1e-6) : d < 0 ? Math.floor(v + 1e-6) : Math.round(v));
    const sx = ((prox(P.x, P.dir[0]) % C) + C) % C, sy = prox(P.y, P.dir[1]);
    const perigo = new Set();
    if (!L.poder) for (const e of L.inimigos) { if (e.casa || e.sai > 0) continue;
      let x = ((prox(e.x, e.dir[0]) % C) + C) % C, y = prox(e.y, e.dir[1]); const f2 = [[x, y, 0]]; const vis = new Set();
      while (f2.length) { const [a, b, d] = f2.shift(); const k = a + ',' + b; if (vis.has(k)) continue; vis.add(k); perigo.add(k); if (d >= 3) continue; for (const [dx, dy] of DS) { let nx = a + dx, ny = b + dy; if (parede(nx, ny)) continue; f2.push([(nx + C) % C, ny, d + 1]); } }
      perigo.add(((Math.round(e.x) % C) + C) % C + ',' + Math.round(e.y)); }
    if (perigo.has(sx + ',' + sy)) { if (P.dir[0] || P.dir[1]) (J.docH.keydown || []).forEach(fn => fn({ key: NOME[[-P.dir[0], -P.dir[1]].join()], target: { closest: () => null }, preventDefault() {}, repeat: false })); return; }
    const pai = new Map([[sx + ',' + sy, null]]), fila = [[sx, sy]];
    while (fila.length) {
      const [x, y] = fila.shift();
      if ('.1234'.includes(grade[y][x])) { if (x === sx && y === sy) return; // a próxima casinha já tem curtida: segue
        let k = x + ',' + y, d; while (pai.get(k)) { [k, d] = pai.get(k); if (k === sx + ',' + sy) break; } (J.docH.keydown || []).forEach(fn => fn({ key: NOME[d.join()], target: { closest: () => null }, preventDefault() {}, repeat: false })); return; }
      for (const [dx, dy] of DS) { let nx = x + dx, ny = y + dy; if (parede(nx, ny)) continue; nx = (nx + C) % C; if (grade[ny][nx] === ' ' && ny >= 8 && ny <= 9 && nx >= 8 && nx <= 10) continue; const k = nx + ',' + ny; if (!pai.has(k) && !perigo.has(k)) { pai.set(k, [x + ',' + y, [dx, dy]]); fila.push([nx, ny]); } }
    }
  };
}

// joga até chegar na faseAlvo. chatosEmCasa: os chatos ficam presos em casa (isola a regra de vitória e de troca de fase)
function jogarAte(faseAlvo, { chatosEmCasa = true, semente = 1 } = {}) {
  const J = montarJogo(semente);
  J.corpo.querySelector('[data-ir]').click(); // "Jogar"
  const passo = robo(J); let agora = 0; const fases = [{ fase: 1, vidas: 3 }];
  for (let q = 0; q < 60 * 60 * 20; q++) {
    const L = J.ctx.window.MaryLabirintoEstado();
    if (L.fim) { if (/te pegaram/.test(J.corpo.querySelector('.lb-overlay').innerHTML)) return { fases, perdeu: true, curtidas: L.curtidas }; J.timers.splice(0).forEach(fn => fn()); }
    const L2 = J.ctx.window.MaryLabirintoEstado();
    if (L2.fase !== fases.at(-1).fase) { fases.push({ fase: L2.fase, vidas: L2.vidas, curtidas: L2.curtidas }); if (L2.fase >= faseAlvo) return { fases, perdeu: false }; }
    if (chatosEmCasa) for (const e of L2.inimigos) e.sai = 999;
    passo();
    const fl = J.fila.splice(0); agora += 1000 / 60; fl.forEach(cb => cb(agora));
  }
  return { fases, tempo: true };
}

test('labirinto: todas as curtidas dá para pegar (nenhuma presa fora do caminho)', () => {
  const J = montarJogo();
  J.corpo.querySelector('[data-ir]').click();
  const L = J.ctx.window.MaryLabirintoEstado();
  assert.equal(L.curtidas, L.grade.flat().filter(c => c === '.').length);
});

test('labirinto: pegando todas as curtidas a fase 1 termina e o jogo passa para a fase 2 e a 3 (+1 vida em cada)', () => {
  const r = jogarAte(4);
  assert.ok(!r.perdeu && !r.tempo, JSON.stringify(r));
  assert.deepEqual(r.fases.map(f => f.fase), [1, 2, 3, 4]);
  assert.deepEqual(r.fases.map(f => f.vidas), [3, 4, 5, 5]);
  for (const f of r.fases.slice(1)) assert.equal(f.curtidas, 126, 'a fase nova começa com o labirinto cheio de curtidas');
});

test('labirinto: com os chatos soltos, a fase 1 é vencível e a dificuldade sobe aos poucos', () => {
  // mesmo robô simples, 8 partidas com sorte diferente. Antes do conserto ele só passava da fase 1 em 4 de 8.
  const res = [1, 2, 3, 4, 5, 6, 7, 8].map(semente => jogarAte(4, { chatosEmCasa: false, semente }));
  const chegou = n => res.filter(r => r.fases.some(f => f.fase >= n)).length;
  assert.ok(chegou(2) >= 7, 'passou da fase 1 só em ' + chegou(2) + ' de 8');
  assert.ok(chegou(3) >= 5, 'chegou na fase 3 só em ' + chegou(3) + ' de 8');
  assert.ok(chegou(4) < 8, 'fase 3 fácil demais: o robô simples nunca perde');
});

test('labirinto: os chatos ficam mais rápidos aos poucos e dispersam menos a cada fase', () => {
  const J = montarJogo();
  const { velChato, ciclos, saida } = J.ctx.window.MaryLabirintoRegras;
  for (let f = 2; f <= 8; f++) {
    assert.ok(velChato(f) >= velChato(f - 1), 'velocidade caiu na fase ' + f);
    assert.ok(velChato(f) < 1.1, 'chato mais rápido que a Mary na fase ' + f);
    assert.ok(ciclos(f)[0][0] <= ciclos(f - 1)[0][0], 'dispersar ficou mais longo na fase ' + f);
    assert.ok(saida(f, 3) <= saida(f - 1, 3), 'chatos saem de casa mais devagar na fase ' + f);
  }
  assert.ok(velChato(1) / 1.1 < 0.75, 'na fase 1 o chato tem que ser bem mais lento que a Mary');
});
