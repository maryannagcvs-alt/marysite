// Pinball da Ma Ry: simula partidas nas 5 mesas para conferir que a física é justa
// (a bola não atravessa paredes, não fica presa, a palheta rebate e as missões dão para cumprir).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = { window: {}, document: undefined, Math, performance: { now: () => 0 } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../public/assets/apps/pinball.js', import.meta.url), 'utf8'), ctx);
const P = ctx.window.MaryPinballMotor;
const DT = 1 / 720;
let semente = 7; const rnd = () => (semente = (semente * 1103515245 + 12345) % 2147483648) / 2147483648; // sorteio repetível

// "Jogadora automática": aperta a palheta quando a bola chega perto dela.
function jogarSozinha(m, segundos, { palhetas = true } = {}) {
  const trilha = { minX: 999, maxX: -999, minY: 999, naCampo: false, maiorParada: 0 };
  let parada = 0;
  for (let i = 0; i < segundos * 720 && !m.fim; i++) {
    const b = m.bola;
    if (b.naCanaleta) { m.carregando = true; P.avancar(m, .3 + rnd() * .7); P.lancar(m); continue; }
    // bate quando a bola está no meio/ponta da palheta (como uma pessoa faria)
    if (palhetas) for (const f of m.flips) { const d = (b.x - f.p[0]) * Math.sign(Math.cos(f.desc)); f.apertada = b.y > f.p[1] - 45 && d > 10 + rnd() * f.L * .5 && d < f.L + 6; }
    P.passo(m, DT);
    if (!b.naCanaleta && m.buraco.preso <= 0) {
      assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y), 'bola virou NaN');
      trilha.minX = Math.min(trilha.minX, b.x); trilha.maxX = Math.max(trilha.maxX, b.x); trilha.minY = Math.min(trilha.minY, b.y);
      if (b.x < 340 && b.y < 500) trilha.naCampo = true;
      parada = Math.hypot(b.vx, b.vy) < 6 && !m.flips.some(f => f.apertada) ? parada + DT : 0;
      trilha.maiorParada = Math.max(trilha.maiorParada, parada);
    }
  }
  return trilha;
}

test('são 5 mesas, todas cor-de-rosa, com 4 missões e dificuldade subindo', () => {
  assert.equal(P.MESAS.length, 5);
  P.MESAS.forEach((t, i) => {
    assert.equal(t.missoes.length, 4, t.nome);
    const [r, g, b] = t.cores.fundo[1].match(/\w\w/g).map(h => parseInt(h, 16));
    assert.ok(r > g && r >= b * .9, t.nome + ': fundo tem que puxar para o rosa');
    if (i) {
      const a = P.MESAS[i - 1];
      assert.ok(t.grav > a.grav && t.salva <= a.salva && t.chuteBumper > a.chuteBumper, t.nome + ' tem que ser mais difícil que ' + a.nome);
    }
  });
});

P.MESAS.forEach((mesa, idx) => {
  test(`${mesa.nome}: lançamento forte leva a bola para o campo`, () => {
    const m = P.criarMundo(idx);
    m.carregando = true; P.avancar(m, 1); P.lancar(m);
    let chegou = false;
    for (let i = 0; i < 720 * 3; i++) { P.passo(m, DT); if (m.bola.x < 340 && m.bola.y < 400) { chegou = true; break; } }
    assert.ok(chegou, 'a bola não saiu da canaleta');
  });

  test(`${mesa.nome}: 6 minutos de jogo sem atravessar parede nem travar`, () => {
    const m = P.criarMundo(idx); m.bolas = 999;
    const t = jogarSozinha(m, 360);
    assert.ok(t.minX >= P.R - 1 && t.maxX <= P.W - P.R + 1 && t.minY >= P.R, `bola saiu da mesa: x ${t.minX.toFixed(1)}..${t.maxX.toFixed(1)}, y mín ${t.minY.toFixed(1)}`);
    assert.ok(t.naCampo, 'a bola nunca chegou ao campo');
    assert.ok(t.maiorParada < 3.5, 'bola ficou parada ' + t.maiorParada.toFixed(1) + ' s');
    assert.ok(m.pontos > 0 && m.contas !== undefined);
  });

  test(`${mesa.nome}: sem mexer nas palhetas, a bola sempre acaba caindo (sem loop infinito)`, () => {
    const m = P.criarMundo(idx);
    jogarSozinha(m, 600, { palhetas: false });
    assert.ok(m.fim, 'as 3 bolas deveriam ter caído em 10 minutos');
  });

  test(`${mesa.nome}: as missões dão para cumprir jogando`, () => {
    let melhor = 0;
    for (let k = 0; k < 4 && melhor < 2; k++) { const m = P.criarMundo(idx); m.bolas = 999; jogarSozinha(m, 600); melhor = Math.max(melhor, m.missao); }
    assert.ok(melhor >= 2, 'a jogadora automática só cumpriu ' + melhor + ' missões em 10 minutos');
  });
});

test('palheta levantada rebate a bola para cima', () => {
  const m = P.criarMundo(0);
  const f0 = m.flips[0]; Object.assign(m.bola, { naCanaleta: false, x: f0.p[0] + f0.L * .6, y: f0.p[1] - 60, vx: 0, vy: 200 });
  let subiu = false;
  for (let i = 0; i < 720 * 2; i++) {
    m.flips[0].apertada = m.bola.y > f0.p[1] - 25;
    P.passo(m, DT);
    if (m.bola.vy < -600) { subiu = true; break; }
  }
  assert.ok(subiu, 'a palheta não jogou a bola para cima');
});

test('TILT: 3 empurrões seguidos travam as palhetas; bola salva no começo não gasta bola', () => {
  const m = P.criarMundo(0);
  m.carregando = true; P.avancar(m, .5); P.lancar(m); P.avancar(m, .2);
  P.empurrar(m, 0); P.empurrar(m, 500); assert.equal(m.tilt, false);
  P.empurrar(m, 900); assert.equal(m.tilt, true);
  const m2 = P.criarMundo(0);
  Object.assign(m2.bola, { naCanaleta: false, x: 200, y: P.H + 5, vx: 0, vy: 900 }); m2.tempoBola = 1;
  P.avancar(m2, .2);
  assert.equal(m2.bolas, 3, 'bola salva não deveria gastar bola');
  assert.ok(m2.bola.naCanaleta);
});
