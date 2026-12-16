// Pontos MA RY: os joguinhos do site acumulam pontos na conta da pessoa (membro ou cliente).
// Os pontos podem virar desconto para fechar parceria com a MA RY, mas quem decide o valor do desconto é a Mary,
// na hora da proposta (as agentes não sabem nem prometem preço). Como o jogo roda no navegador, cada jogo tem
// limite de pontos por partida e por dia, para ninguém "fabricar" pontos.
import { fail, readBody, sendJson } from './http.js';
import { newId, now } from './db.js';

export const JOGOS_PONTOS = {
  stop: { nome: 'Stop MA RY', porPartida: 80, porDia: 240 },
  forca: { nome: 'Forca MA RY', porPartida: 40, porDia: 200 },
  amigas: { nome: 'Jogo das Amigas', porPartida: 50, porDia: 150 },
  milhao: { nome: 'Milhão de Lembranças', porPartida: 60, porDia: 180 },
  campo: { nome: 'Campo Minado', porPartida: 40, porDia: 120 },
  anos00: { nome: 'Gabaritei os Anos 00', porPartida: 30, porDia: 60 },
  dance: { nome: 'Glitter Dance', porPartida: 30, porDia: 90 },
  duelo: { nome: 'Duelo de Algoritmos', porPartida: 60, porDia: 180 },
  navinha: { nome: 'Ma Ry Space', porPartida: 60, porDia: 180 },
  pinball: { nome: 'Pinball da Ma Ry', porPartida: 60, porDia: 180 },
};

export function createPontos({ db }) {
  db.exec(`CREATE TABLE IF NOT EXISTS pontos (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, jogo TEXT NOT NULL,
    pontos INTEGER NOT NULL, criado_em TEXT NOT NULL)`);
  const saldo = uid => db.prepare('SELECT COALESCE(SUM(pontos),0) s FROM pontos WHERE user_id = ?').get(uid).s;

  async function handle(ctx, route, id) {
    if (route !== 'pontos') return false;
    const { req, res, user } = ctx, ok = d => sendJson(res, 200, d);
    if (req.method === 'GET' && !id) {
      if (!user) return ok({ conta: false, saldo: 0, jogos: JOGOS_PONTOS });
      const porJogo = db.prepare('SELECT jogo, SUM(pontos) s, COUNT(*) n FROM pontos WHERE user_id = ? GROUP BY jogo').all(user.id);
      return ok({ conta: true, saldo: saldo(user.id), porJogo, jogos: JOGOS_PONTOS });
    }
    if (req.method === 'POST' && !id) {
      if (!user) fail(401, 'Entre ou crie sua conta para guardar os pontos.');
      const b = await readBody(req, 4 * 1024);
      const jogo = JOGOS_PONTOS[String(b.jogo || '')]; if (!jogo) fail(400, 'Jogo desconhecido.');
      let n = Math.floor(Number(b.pontos) || 0); if (n <= 0) return ok({ ganhou: 0, saldo: saldo(user.id) });
      n = Math.min(n, jogo.porPartida);
      const hoje = new Date().toISOString().slice(0, 10);
      const jaHoje = db.prepare('SELECT COALESCE(SUM(pontos),0) s FROM pontos WHERE user_id = ? AND jogo = ? AND substr(criado_em,1,10) = ?').get(user.id, b.jogo, hoje).s;
      n = Math.max(0, Math.min(n, jogo.porDia - jaHoje));
      if (n) db.prepare('INSERT INTO pontos (id, user_id, jogo, pontos, criado_em) VALUES (?, ?, ?, ?, ?)').run(newId(), user.id, String(b.jogo), n, now());
      return ok({ ganhou: n, saldo: saldo(user.id), limiteDoDia: n === 0 && jaHoje >= jogo.porDia });
    }
    if (id === 'admin' && req.method === 'GET') {
      if (user?.role !== 'admin') fail(403, 'Acesso restrito à MA RY.');
      return ok({ items: db.prepare('SELECT u.email, u.name, u.role, SUM(p.pontos) s FROM pontos p JOIN users u ON u.id = p.user_id GROUP BY p.user_id ORDER BY s DESC LIMIT 200').all() });
    }
    fail(404, 'Endereço não encontrado.');
  }
  return { handle, saldo };
}
