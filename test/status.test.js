import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maryOnline } from '../src/pages.js';

// Horários em São Paulo (UTC-3): 13:00Z = 10h, 20:59Z = 17h59, 21:00Z = 18h
test('status online de segunda a sexta, das 10h às 18h (horário de São Paulo)', () => {
  assert.equal(maryOnline(new Date('2026-11-23T12:59:00Z')).online, false, 'segunda 9h59');
  assert.equal(maryOnline(new Date('2026-11-23T13:00:00Z')).online, true, 'segunda 10h');
  assert.equal(maryOnline(new Date('2026-11-23T20:59:00Z')).online, true, 'segunda 17h59');
  assert.equal(maryOnline(new Date('2026-11-23T21:00:00Z')).online, false, 'segunda 18h');
  assert.equal(maryOnline(new Date('2026-11-21T15:00:00Z')).online, false, 'sábado 12h');
  assert.equal(maryOnline(new Date('2026-11-21T15:00:00Z')).weekend, true);
});

test('política de privacidade é pública e usa os dados cadastrados da MA RY', async () => {
  const { privacidadeHtml } = await import('../src/privacidade.js');
  const html = privacidadeHtml({ nome: 'Empresa <Teste>', tipo: 'pj', documento: '00.000.000/0001-00', email: 'contato@exemplo.com', cidade: 'Uberaba', uf: 'MG' }, { retencaoDias: 90 });
  assert.match(html, /Empresa &lt;Teste&gt;/);
  assert.match(html, /mailto:contato@exemplo\.com/);
  assert.match(html, /até <strong>90 dias<\/strong>/);
  assert.doesNotMatch(privacidadeHtml({}), /undefined/);
});

test('playlist oficial: só aceita links de playlist do YouTube ou do Spotify', async () => {
  const { playlistDe } = await import('../src/api.js');
  assert.deepEqual(playlistDe('https://open.spotify.com/playlist/0KqoqdykwXwfvumtqAf3fK?si=abc'), { servico: 'spotify', tipo: 'playlist', id: '0KqoqdykwXwfvumtqAf3fK' });
  assert.deepEqual(playlistDe('https://open.spotify.com/intl-pt/album/4aawyAB9vmqN3uQ7FjRGTy'), { servico: 'spotify', tipo: 'album', id: '4aawyAB9vmqN3uQ7FjRGTy' });
  assert.deepEqual(playlistDe('https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG'), { servico: 'youtube', tipo: 'playlist', id: 'PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG' });
  for (const ruim of ['http://open.spotify.com/playlist/0KqoqdykwXwfvumtqAf3fK', 'https://evil.com/playlist?list=PLx0sYbCqOb8TBPRdm', 'https://www.youtube.com/watch?v=abc', 'javascript:alert(1)', 'https://open.spotify.com/track/abc"><script>'])
    assert.equal(playlistDe(ruim), null, ruim);
});
