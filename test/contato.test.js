import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ocultarContato, OCULTO } from '../src/contato.js';

test('esconde site, @, telefone e e-mail dos depoimentos e recados', () => {
  assert.equal(ocultarContato('Me segue @lojadaana'), `Me segue ${OCULTO}`);
  assert.equal(ocultarContato('Visita www.loja.com.br'), `Visita ${OCULTO}`);
  assert.equal(ocultarContato('Site: anaflores.com.br/catalogo'), `Site: ${OCULTO}`);
  assert.equal(ocultarContato('https://exemplo.com/oi ótimo'), `${OCULTO} ótimo`);
  assert.equal(ocultarContato('Zap (34) 99999-1234'), `Zap ${OCULTO}`);
  assert.equal(ocultarContato('ana@gmail.com'), OCULTO);
});

test('não mexe em texto comum', () => {
  for (const t of ['Trabalho.Me ajudou demais em 2023, nota 10!', 'Recomendo muito, R$ 1.500 bem gastos', 'Amei a MA RY 💗']) assert.equal(ocultarContato(t), t);
});
