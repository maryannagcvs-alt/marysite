// Caça aos Diamantes: confere que TODAS as 12 fases são passáveis e que a dificuldade sobe de verdade.
// Física do jogo (aventura.js): pulo vy -10,6 com gravidade 0,55 → ~102 px de altura e ~160 px de distância correndo;
// mola joga a -15,5 → ~218 px de altura. As margens abaixo deixam folga para criança jogar.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const CHAO = 312, PULO_ALTURA = 95, PULO_DIST = 140, MOLA_ALTURA = 210;
const ctx = { window: { MaryAppsRegistro: {} }, document: { querySelector: () => ({}) }, Math, performance: { now: () => 0 } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../public/assets/apps/aventura.js', import.meta.url), 'utf8'), ctx);
const nivel = ctx.window.MaryAventuraNivel;
const FASES = Array.from({ length: 12 }, (_, k) => nivel(k));
const chaosDe = N => N.plat.filter(p => p.chao).sort((a, b) => a.x - b.x);
const chaoSob = (N, x0, x1) => chaosDe(N).find(c => x0 >= c.x - 1 && x1 <= c.x + c.w + 1);

FASES.forEach((N, k) => {
  test(`fase ${k + 1}: buracos dá para pular (ou têm plataforma móvel)`, () => {
    const chaos = chaosDe(N), moveis = N.plat.filter(p => p.movel);
    for (let i = 1; i < chaos.length; i++) {
      const ini = chaos[i - 1].x + chaos[i - 1].w, fim = chaos[i].x, vao = fim - ini;
      const ponte = moveis.find(m => Math.abs(m.x0 - ini) <= 4 && Math.abs(m.x0 + m.alcance + m.w - fim) <= 8);
      assert.ok(vao <= PULO_DIST || ponte, `buraco de ${Math.round(vao)} px em x=${Math.round(ini)} sem plataforma móvel`);
      if (ponte) assert.ok(ponte.w >= 70, 'plataforma móvel pequena demais para pousar');
    }
  });
  test(`fase ${k + 1}: toda plataforma no ar é alcançável`, () => {
    const ar = N.plat.filter(p => !p.chao && !p.movel);
    for (const p of ar) {
      const doChao = CHAO - p.y <= PULO_ALTURA;
      const deOutra = ar.some(q => q !== p && q.y > p.y && q.y - p.y <= PULO_ALTURA && Math.max(q.x, p.x) - Math.min(q.x + q.w, p.x + p.w) <= 120);
      const daMola = N.molas.some(m => Math.abs(m.x - p.x) <= 200 && CHAO - p.y <= MOLA_ALTURA);
      assert.ok(doChao || deOutra || daMola, `plataforma em x=${Math.round(p.x)} y=${Math.round(p.y)} inalcançável`);
    }
  });
  test(`fase ${k + 1}: fogo tem chão para pousar dos dois lados`, () => {
    for (const f of N.fogo) {
      const c = chaoSob(N, f.x, f.x + f.w);
      assert.ok(c, `fogo em x=${Math.round(f.x)} fora do chão`);
      assert.ok(f.x - c.x >= 60 && c.x + c.w - (f.x + f.w) >= 60, `fogo em x=${Math.round(f.x)} colado na beira`);
      assert.ok(!N.fogo.some(g => g !== f && Math.abs(g.x - f.x) < 150), `dois fogos colados em x=${Math.round(f.x)}`);
    }
  });
  test(`fase ${k + 1}: inimigos andam só em chão firme`, () => {
    for (const e of N.ini.filter(e => !e.drone)) {
      assert.ok(e.min < e.max, `${e.nome} sem espaço para andar`);
      assert.ok(chaoSob(N, e.min, e.max + e.w), `${e.nome} em x=${Math.round(e.min)} anda fora do chão`);
    }
  });
  // conserto de 30/11 ("não consigo passar da segunda fase"): a patrulha do inimigo passava por cima do balão de missão
  test(`fase ${k + 1}: nenhum inimigo patrulha em cima de balão, coração ou bandeira`, () => {
    const seguros = [...N.baloes.map(b => b.x), ...N.coracoes.map(c => c.x), ...N.bandeiras.map(b => b.x)];
    for (const e of N.ini) for (const s of seguros) assert.ok(e.max + e.w <= s - 70 || e.min >= s + 70, `${e.nome} (${Math.round(e.min)}–${Math.round(e.max)}) passa por cima do ponto x=${Math.round(s)}`);
  });
  test(`fase ${k + 1}: tem coração de fã, checkpoint e fim alcançável`, () => {
    assert.ok(N.coracoes.length >= 1);
    for (const h of N.coracoes) assert.ok(chaoSob(N, h.x - 10, h.x + 10), 'coração fora do chão');
    if (k >= 2) assert.ok(N.bandeiras.length >= 2, 'poucas bandeiras de checkpoint');
    if (N.missoes) assert.equal(N.baloes.length, 4);
    assert.ok(N.loja < N.fim);
  });
});

test('a dificuldade sobe ao longo das fases', () => {
  const perigo = N => (N.ini.length + N.fogo.length * 1.2 + N.plat.filter(p => p.movel).length + N.ini.filter(e => e.troll || e.drone).length * .5) / N.fim * 1000;
  const vel = N => Math.max(...N.ini.filter(e => !e.drone).map(e => Math.abs(e.vx)));
  const media = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
  const p = FASES.map(perigo);
  assert.ok(media(p.slice(8)) >= 2.6 * media(p.slice(0, 4)), `fim (${media(p.slice(8)).toFixed(2)}) não é bem mais difícil que o começo (${media(p.slice(0, 4)).toFixed(2)})`);
  // cada cliente (Corrida + Missões) é mais difícil que o anterior
  for (let c = 1; c < 6; c++) assert.ok(p[2 * c] + p[2 * c + 1] > p[2 * c - 2] + p[2 * c - 1], `cliente ${c + 1} não ficou mais difícil que o ${c}`);
  for (let k = 1; k < 12; k++) assert.ok(vel(FASES[k]) > vel(FASES[k - 1]), `inimigos da fase ${k + 1} não são mais rápidos`);
});

test('cada fase é mais difícil que a anterior (perigos × velocidade dos inimigos)', () => {
  const perigo = N => (N.ini.length + N.fogo.length * 1.2 + N.plat.filter(p => p.movel).length + N.ini.filter(e => e.troll || e.drone).length * .5) / N.fim * 1000;
  const vel = N => Math.max(...N.ini.filter(e => !e.drone).map(e => Math.abs(e.vx)));
  const dif = FASES.map(N => perigo(N) * vel(N));
  for (let k = 1; k < 12; k++) assert.ok(dif[k] > dif[k - 1], `fase ${k + 1} (${dif[k].toFixed(2)}) não ficou mais difícil que a ${k} (${dif[k - 1].toFixed(2)})`);
  for (let k = 1; k < 12; k++) assert.ok(FASES[k].coracoes.length <= FASES[k - 1].coracoes.length, 'corações não podem aumentar');
  assert.ok(vel(FASES[11]) < 4.2, 'inimigo nunca mais rápido que a personagem');
});

test('a fase é montada de novo a cada partida (nada fica marcado de uma partida para outra)', () => {
  const a = nivel(3); a.dia[0].ok = true;
  assert.equal(nivel(3).dia[0].ok, false);
});
