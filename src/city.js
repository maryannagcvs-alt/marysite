// MA RY City: briefing interativo da Área do Cliente.
// O mapa, os prédios e as imagens são dados; as perguntas moram no banco (city_questions) e passam pelo motor
// central (city-motor.js). Nenhuma pergunta é fixa no frontend.
import fs from 'node:fs';
import { criarClienteOpenAI } from './ia-openai.js';
import path from 'node:path';
import { iaLigada } from './ia-config.js';
import { CITY_BUILDINGS, CITY_QUESTIONS, CITY_ROUTES } from './city-catalog.js';
import { CITY_BANCO_V2, CITY_REGRAS, APRESENTACAO } from './city-banco.js';
import * as motor from './city-motor.js';
import { newId, now, audit } from './db.js';
import { requireProject, loadProject, saveProject } from './projects.js';
import { fail, readBody, sendHtml, sendJson, sendFile } from './http.js';
import { saveUpload, uploadPath, IMAGES, MB } from './storage.js';
import { lerTabela } from './planilha.js';

const json = (value, fallback = null) => { try { return value === null || value === undefined ? fallback : JSON.parse(value); } catch { return fallback; } };
const text = (value, max = 4000) => String(value ?? '').trim().slice(0, max);
const serviceIds = value => [...new Set((Array.isArray(value) ? value : []).map(Number).filter(v => Number.isInteger(v) && v >= 0 && v <= 4))];
const pointList = value => Array.isArray(value) && value.length <= 50 && value.every(p => Array.isArray(p) && p.length === 2 && p.every(v => Number.isFinite(v) && v >= 0 && v <= 100)) ? value : null;
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// ordem da especificação da fundadora: é também a ordem em que os locais abrem
const JORNADA = ['prefeitura', 'boutique', 'cafeteria', 'mercado', 'banco', 'estudio', 'lanhouse', 'fabrica', 'investigacao', 'sede'];
const SEGMENTOS = { comercio: 'Comércio', moda: 'Moda', alimentacao: 'Alimentação', industria: 'Indústria', servicos: 'Serviços', saude: 'Saúde', beleza: 'Beleza', advocacia: 'Advocacia', educacao: 'Educação', imobiliario: 'Mercado imobiliário', tecnologia: 'Tecnologia', autonomo: 'Autônomo', criador: 'Criador de conteúdo', infoprodutor: 'Infoprodutor' };
const GAVETAS = { fatos: 'Fatos fornecidos pelo cliente', importados: 'Informações importadas', comprovados: 'Dados comprovados', preferencias: 'Preferências', hipoteses: 'Hipóteses do empresário', interpretacoes: 'Interpretações da IA', pendencias: 'Informações pendentes', contradicoes: 'Contradições', recomendacoes: 'Recomendações estratégicas', fora: 'Não se aplica ou reservado' };

// colunas novas (v2) — criadas uma vez, com verificação
const COLUNAS = {
  city_questions: { semantic_key: 'TEXT', category: "TEXT NOT NULL DEFAULT ''", subcategory: "TEXT NOT NULL DEFAULT ''", intro: "TEXT NOT NULL DEFAULT ''",
    min_select: 'INTEGER NOT NULL DEFAULT 0', max_select: 'INTEGER NOT NULL DEFAULT 0', segments_json: "TEXT NOT NULL DEFAULT '[]'",
    depends_json: "TEXT NOT NULL DEFAULT '[]'", branches_json: "TEXT NOT NULL DEFAULT '[]'", followups_json: "TEXT NOT NULL DEFAULT '[]'",
    guidance: "TEXT NOT NULL DEFAULT ''", examples_json: "TEXT NOT NULL DEFAULT '[]'", weight: 'INTEGER NOT NULL DEFAULT 3',
    sensitivity: "TEXT NOT NULL DEFAULT 'interna'", nature: "TEXT NOT NULL DEFAULT 'fato'", specials_json: "TEXT NOT NULL DEFAULT '[]'",
    ask_evidence: 'INTEGER NOT NULL DEFAULT 0', config_json: "TEXT NOT NULL DEFAULT '{}'", journeys_json: "TEXT NOT NULL DEFAULT '[]'",
    deleted_at: 'TEXT', origin: "TEXT NOT NULL DEFAULT 'v1'" },
  city_answers: { semantic_key: 'TEXT', special: 'TEXT', other_text: "TEXT NOT NULL DEFAULT ''", evidence: 'TEXT', note: "TEXT NOT NULL DEFAULT ''" },
  city_answer_history: { semantic_key: 'TEXT', special: 'TEXT', other_text: "TEXT NOT NULL DEFAULT ''", evidence: 'TEXT', note: "TEXT NOT NULL DEFAULT ''" }
};

const ENTRADAS_ANTIGAS = { prefeitura: [19, 77], boutique: [69, 53], cafeteria: [49, 48], mercado: [30, 51], banco: [88, 36], estudio: [66, 31], lanhouse: [90, 54], fabrica: [40, 34], investigacao: [12, 48], sede: [83, 84] };
const ROTAS_ANTIGAS = [{
  prefeitura: [[35, 73], [27, 75], [19, 77]], boutique: [[59, 62], [66, 55], [69, 53]], cafeteria: [[50, 62], [49, 48]], mercado: [[40, 62], [32, 55], [30, 51]],
  banco: [[65, 55], [78, 42], [88, 36]], estudio: [[58, 52], [64, 36], [66, 31]], lanhouse: [[69, 61], [80, 55], [90, 54]], fabrica: [[49, 52], [44, 39], [40, 34]],
  investigacao: [[37, 58], [23, 52], [12, 48]], sede: [[65, 75], [78, 82], [83, 84]]
}, { // manhã de 25/11
  prefeitura: [[50, 78], [40, 79], [30, 80], [22, 79], [19, 77]], boutique: [[50, 78], [61, 78], [66, 72], [67, 63], [69, 54]],
  cafeteria: [[50, 78], [43, 76], [38, 70], [38, 61], [43, 54], [49, 50]], mercado: [[50, 78], [40, 79], [34, 73], [32, 64], [31, 56], [30, 52]],
  banco: [[50, 78], [61, 78], [66, 72], [66, 63], [69, 54]], estudio: [[50, 78], [61, 78], [66, 72], [67, 63], [62, 55], [61, 45], [61, 36]],
  lanhouse: [[50, 78], [61, 78], [66, 72], [67, 63], [72, 56]], fabrica: [[50, 78], [40, 79], [34, 73], [32, 64], [31, 56], [39, 54], [39, 43]],
  investigacao: [[50, 78], [40, 79], [34, 73], [32, 64], [30, 52], [25, 52]], sede: [[50, 78], [62, 78], [72, 81]]
}];

function inserirPergunta(db, q, origin, stamp) {
  db.prepare(`INSERT OR IGNORE INTO city_questions (id,building_id,version,position,prompt,help,type,options_json,condition_json,services_json,required,active,updated_at,
    semantic_key,category,subcategory,intro,min_select,max_select,segments_json,depends_json,branches_json,followups_json,guidance,examples_json,weight,sensitivity,nature,specials_json,ask_evidence,config_json,journeys_json,origin)
    VALUES (?,?,1,?,?,'',?,?,?,?,?,1,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(q.id, q.building, q.position, q.prompt, q.type, JSON.stringify(q.options), JSON.stringify(q.condition), JSON.stringify(q.services), q.required ? 1 : 0, stamp,
      q.key, q.category, q.subcategory, q.intro, q.min, q.max, JSON.stringify(q.segments), JSON.stringify(q.depends), JSON.stringify(q.branches), JSON.stringify(q.followups),
      q.guidance, JSON.stringify(q.examples), q.weight, q.sensitivity, q.nature, JSON.stringify(q.specials), q.askEvidence ? 1 : 0, JSON.stringify(q.config), JSON.stringify(q.journeys), origin);
}

export const MAPA_V2 = '/assets/city/mapa-v2.png';
// posição de cada prédio na arte nova (% da imagem 1672×941): x, y, largura, altura
const POSICOES_MAPA_V2 = {
  investigacao: [1.2, 22.8, 21.8, 20.2], fabrica: [27.2, 9.6, 20.9, 16.5], mercado: [23.9, 25, 15.9, 20.7], cafeteria: [42.5, 26, 14, 18],
  boutique: [61.6, 28.7, 15.5, 21.3], banco: [11.4, 39.9, 15, 17.5], prefeitura: [14, 58, 18.8, 18.6], lanhouse: [12.9, 73.3, 12.9, 18.6],
  estudio: [63.4, 67, 11.4, 17], sede: [76, 50, 24, 41.4]
};

// [id, nomes antigos, nome novo, subtítulo novo, subtítulos antigos]
const NOMES_MARY_CITY = [
  ['prefeitura', ['Prefeitura'], 'Mary Hall', 'Registro empresarial', ['Registro empresarial']],
  ['boutique', ['Boutique'], 'Mary Boutique', 'Identidade da marca', ['Identidade da marca']],
  ['cafeteria', ['Cafeteria'], 'Mary Café', 'Público-alvo', ['Público-alvo']],
  ['mercado', ['Mercado'], 'Mary Market', 'Produtos e serviços', ['Produtos e serviços']],
  ['banco', ['Banco'], 'Mary Bank', 'Estratégia comercial', ['Estratégia comercial']],
  ['estudio', ['Estúdio de TV'], 'Mary Studio', 'Social media', ['Social media']],
  ['lanhouse', ['Lan House'], 'Mary Lan House', 'Sites e lojas virtuais', ['Sites e lojas virtuais']],
  ['fabrica', ['Fábrica'], 'Mary Factory', 'Soluções e automações', ['Sistemas e automações']],
  ['investigacao', ['Delegacia', 'Investigação'], 'Mary Case', 'Investigação e diagnóstico', ['Investigação estratégica', 'Investigação de mercado']],
  ['sede', ['Sede MA RY', 'Agência da MA RY'], 'Sede MA RY', 'Conclusão e validação', ['Conclusão e validação']]
];

function migrate(db) {
  const dir = path.join(import.meta.dirname, '..', 'migrations');
  db.exec(fs.readFileSync(path.join(dir, '20261124_ma_ry_city.sql'), 'utf8'));
  const addedRouteColumn = !db.prepare('PRAGMA table_info(city_buildings)').all().some(c => c.name === 'route_json');
  if (addedRouteColumn) db.exec("ALTER TABLE city_buildings ADD COLUMN route_json TEXT NOT NULL DEFAULT '[]'");
  const stamp = now();
  const insertBuilding = db.prepare(`INSERT OR IGNORE INTO city_buildings
    (id,name,subtitle,guide,services_json,x,y,w,h,entrance_json,route_json,interior,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const b of CITY_BUILDINGS) insertBuilding.run(b.id, b.name, b.subtitle, b.guide, JSON.stringify(b.services), b.x, b.y, b.w, b.h, JSON.stringify(b.entrance), JSON.stringify(CITY_ROUTES[b.id] || []), b.interior, stamp);
  if (addedRouteColumn) for (const b of CITY_BUILDINGS) db.prepare("UPDATE city_buildings SET route_json=? WHERE id=? AND route_json='[]'").run(JSON.stringify(CITY_ROUTES[b.id] || []), b.id);
  for (const b of CITY_BUILDINGS) db.prepare('UPDATE city_buildings SET interior=? WHERE id=? AND interior=?').run(b.interior, b.id, b.interior.replace(/\.webp$/, '.png'));
  // trajetos de 24/11 (curtos) → trajetos de 25/11 (saem da praça); só troca se a Mary não editou
  for (const versao of ROTAS_ANTIGAS) for (const [id, antiga] of Object.entries(versao)) if (CITY_ROUTES[id])
    db.prepare('UPDATE city_buildings SET route_json=? WHERE id=? AND route_json=?').run(JSON.stringify(CITY_ROUTES[id]), id, JSON.stringify(antiga));
  // portas revisadas em 25/11 (tarde): a entrada passa a ser o fim do trajeto
  for (const b of CITY_BUILDINGS) if (ENTRADAS_ANTIGAS[b.id])
    db.prepare('UPDATE city_buildings SET entrance_json=? WHERE id=? AND entrance_json=?').run(JSON.stringify(b.entrance), b.id, JSON.stringify(ENTRADAS_ANTIGAS[b.id]));
  const insertV1 = db.prepare(`INSERT OR IGNORE INTO city_questions (id,building_id,position,prompt,type,options_json,condition_json,services_json,required,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)`);
  for (const q of CITY_QUESTIONS) insertV1.run(q.id, q.building, q.position, q.prompt, q.type, JSON.stringify(q.options), JSON.stringify(q.condition), JSON.stringify(q.services), q.required ? 1 : 0, stamp);
  db.prepare("INSERT OR IGNORE INTO city_settings (key,value,updated_at) VALUES ('map','/assets/city/mapa-v1.webp',?)").run(stamp);
  db.prepare("UPDATE city_settings SET value='/assets/city/mapa-v1.webp' WHERE key='map' AND value='/assets/city/mapa-v1.png'").run();
  // 01/12/2026: arte nova da The Mary City (placas pintadas). Só troca se o mapa ainda for o padrão antigo
  // (um mapa enviado pela Mary fica); junto, os prédios vão para onde estão desenhados na arte.
  if (db.prepare("UPDATE city_settings SET value=?, updated_at=? WHERE key='map' AND value='/assets/city/mapa-v1.webp'").run(MAPA_V2, stamp).changes) {
    const pos = db.prepare('UPDATE city_buildings SET x=?, y=?, w=?, h=?, entrance_json=?, updated_at=? WHERE id=?');
    for (const [id, [x, y, w, h]] of Object.entries(POSICOES_MAPA_V2)) pos.run(x, y, w, h, JSON.stringify([+(x + w / 2).toFixed(1), +(y + h).toFixed(1)]), stamp, id);
  }

  // ---- v2: motor de perguntas ----
  db.exec(fs.readFileSync(path.join(dir, '20261125_city_motor.sql'), 'utf8'));
  for (const [tabela, cols] of Object.entries(COLUNAS)) {
    const existentes = new Set(db.prepare(`PRAGMA table_info(${tabela})`).all().map(c => c.name));
    for (const [nome, tipo] of Object.entries(cols)) if (!existentes.has(nome)) db.exec(`ALTER TABLE ${tabela} ADD COLUMN ${nome} ${tipo}`);
  }
  db.exec('CREATE INDEX IF NOT EXISTS city_questions_key ON city_questions(semantic_key)');
  const versao = Number(db.prepare("SELECT value FROM city_settings WHERE key='banco_versao'").get()?.value || 1);
  db.exec('BEGIN IMMEDIATE');
  try {
    // perguntas do banco inicial que ainda não existem entram; as editadas ou apagadas pela Mary não são tocadas
    for (const q of CITY_BANCO_V2) inserirPergunta(db, q, 'v2', stamp);
    // perguntas do banco inicial que a Mary nunca editou (origem v2, versão 1) acompanham as correções do código
    const atualizar = db.prepare(`UPDATE city_questions SET building_id=?,position=?,prompt=?,type=?,options_json=?,condition_json=?,services_json=?,required=?,
      semantic_key=?,category=?,subcategory=?,intro=?,min_select=?,max_select=?,segments_json=?,depends_json=?,branches_json=?,followups_json=?,guidance=?,examples_json=?,
      weight=?,sensitivity=?,nature=?,specials_json=?,ask_evidence=?,config_json=?,journeys_json=? WHERE id=? AND origin='v2' AND version=1 AND deleted_at IS NULL`);
    for (const q of CITY_BANCO_V2) atualizar.run(q.building, q.position, q.prompt, q.type, JSON.stringify(q.options), JSON.stringify(q.condition), JSON.stringify(q.services), q.required ? 1 : 0,
      q.key, q.category, q.subcategory, q.intro, q.min, q.max, JSON.stringify(q.segments), JSON.stringify(q.depends), JSON.stringify(q.branches), JSON.stringify(q.followups), q.guidance,
      JSON.stringify(q.examples), q.weight, q.sensitivity, q.nature, JSON.stringify(q.specials), q.askEvidence ? 1 : 0, JSON.stringify(q.config), JSON.stringify(q.journeys), q.id);
    if (versao < 2) {
      // a primeira versão (perguntas abertas) sai da jornada, mas continua no banco: as respostas antigas ficam preservadas
      const ids = CITY_QUESTIONS.map(q => q.id);
      db.prepare(`UPDATE city_questions SET active=0, updated_at=? WHERE id IN (${ids.map(() => '?').join(',')})`).run(stamp, ...ids);
      db.prepare("UPDATE city_buildings SET name='Sede MA RY', updated_at=? WHERE id='sede' AND name='Agência da MA RY'").run(stamp);
      db.prepare("UPDATE city_buildings SET subtitle='Investigação estratégica', updated_at=? WHERE id='investigacao' AND subtitle='Investigação de mercado'").run(stamp);
      db.prepare("UPDATE city_buildings SET name='Delegacia', updated_at=? WHERE id='investigacao' AND name<>'Delegacia'").run(stamp);
      db.prepare("UPDATE city_buildings SET guide='Delegada de Mercado', updated_at=? WHERE id='investigacao' AND guide='Investigadora de Mercado'").run(stamp);
      db.prepare("INSERT INTO city_settings(key,value,updated_at) VALUES('banco_versao','2',?) ON CONFLICT(key) DO UPDATE SET value='2',updated_at=excluded.updated_at").run(stamp);
    }
    // 01/12/2026: nomes "Mary ..." da arte da The Mary City enviada pela fundadora. Só troca o que ainda tem o nome antigo
    // (se ela renomeou algum prédio pelo editor, fica como ela deixou).
    for (const [id, antigos, nome, sub, subAntigos] of NOMES_MARY_CITY) {
      db.prepare(`UPDATE city_buildings SET name=?, updated_at=? WHERE id=? AND name IN (${antigos.map(() => '?').join(',')})`).run(nome, stamp, id, ...antigos);
      db.prepare(`UPDATE city_buildings SET subtitle=?, updated_at=? WHERE id=? AND subtitle IN (${subAntigos.map(() => '?').join(',')})`).run(sub, stamp, id, ...subAntigos);
    }
    db.exec('COMMIT');
  } catch (error) { db.exec('ROLLBACK'); throw error; }
}

function buildings(db) {
  return db.prepare('SELECT * FROM city_buildings WHERE active = 1 ORDER BY rowid').all().map(row => ({
    id: row.id, name: row.name, subtitle: row.subtitle, guide: row.guide, services: json(row.services_json, []),
    x: row.x, y: row.y, w: row.w, h: row.h, entrance: json(row.entrance_json, [50, 50]), route: json(row.route_json, []), interior: row.interior,
    welcome: APRESENTACAO[row.id] || ''
  })).sort((a, b) => (JORNADA.indexOf(a.id) + 1 || 99) - (JORNADA.indexOf(b.id) + 1 || 99));
}
function rowToQ(row) {
  return {
    id: row.id, key: row.semantic_key || row.id, building: row.building_id, version: row.version, position: row.position, prompt: row.prompt,
    help: row.help, type: row.type, options: json(row.options_json, []) || [], condition: json(row.condition_json), services: json(row.services_json, []),
    required: Boolean(row.required), active: Boolean(row.active), category: row.category || '', subcategory: row.subcategory || '', intro: row.intro || '',
    min: row.min_select || 0, max: row.max_select || 0, segments: json(row.segments_json, []), depends: json(row.depends_json, []),
    branches: json(row.branches_json, []), followups: json(row.followups_json, []), guidance: row.guidance || row.help || '', examples: json(row.examples_json, []),
    weight: row.weight ?? 3, sensitivity: row.sensitivity || 'interna', nature: row.nature || 'fato', specials: json(row.specials_json, []),
    askEvidence: Boolean(row.ask_evidence), config: json(row.config_json, {}) || {}, journeys: json(row.journeys_json, []),
    deleted: Boolean(row.deleted_at), origin: row.origin || 'v1', updatedAt: row.updated_at
  };
}
function questions(db, { inactive = false, deleted = false } = {}) {
  return db.prepare(`SELECT * FROM city_questions WHERE (active=1 OR ?=1) AND (deleted_at IS NULL OR ?=1) ORDER BY building_id, position`)
    .all(inactive ? 1 : 0, deleted ? 1 : 0).map(rowToQ);
}
function answers(db, projectId) {
  const result = {};
  for (const row of db.prepare('SELECT * FROM city_answers WHERE project_id=?').all(projectId))
    result[row.question_id] = { value: json(row.answer_json), version: row.question_version, updatedAt: row.answered_at, source: row.source,
      validation: row.validation_state, special: row.special || null, other: row.other_text || '', evidence: row.evidence || null, note: row.note || '',
      key: row.semantic_key, building: row.building_id };
  return result;
}
function attachments(db, projectId) {
  return Object.fromEntries(db.prepare(`SELECT ca.upload_id,u.name,u.type,u.size FROM city_attachments ca JOIN uploads u ON u.id=ca.upload_id WHERE ca.project_id=?`).all(projectId)
    .map(row => [row.upload_id, { name: row.name, type: row.type, size: row.size, url: '/api/cidade/anexo/' + encodeURIComponent(projectId) + '/' + encodeURIComponent(row.upload_id) }]));
}
function asAsset(value, projectId) {
  return value?.startsWith('upload:') ? '/api/cidade/arte/' + encodeURIComponent(projectId) + '/' + encodeURIComponent(value.slice(7)) :
    value?.startsWith('/assets/city/') ? value : '/assets/city/' + String(value || '');
}
function prefs(db, projectId) {
  return db.prepare('SELECT * FROM city_project_prefs WHERE project_id=?').get(projectId) || { mode: 'rapido' };
}
function nomesOpcoes(qs) {
  const nomes = {};
  for (const q of qs) for (const o of q.options || []) if (o && typeof o === 'object') nomes[(q.key || q.id) + ':' + o.id] = o.label;
  return nomes;
}

/** Resolve, para cada pergunta da jornada, o que depende do perfil: opções condicionais, ranking a partir de outra resposta, linhas da matriz e textos. */
function resolver(q, ctx, todas, nomes) {
  const out = { ...q };
  out.options = q.options.filter(o => !o.when || motor.avaliar(o.when, ctx)).map(({ when, ...o }) => o);
  const origem = k => todas.find(x => x.key === k && ctx.perfil[k]?.questionId === x.id) || todas.find(x => x.key === k);
  if (q.config.from) {
    const src = origem(q.config.from), sel = ctx.perfil[q.config.from]?.value;
    out.options = (Array.isArray(sel) ? sel : []).map(id => src?.options.find(o => o.id === id) || { id, label: id });
  }
  if (q.config.rowsFrom) {
    const src = origem(q.config.rowsFrom), sel = ctx.perfil[q.config.rowsFrom]?.value;
    out.config = { ...q.config, rows: (Array.isArray(sel) ? sel : []).filter(id => id !== 'nada').map(id => src?.options.find(o => o.id === id) || { id, label: id }) };
  }
  out.prompt = motor.preencherTexto(q.prompt, ctx.perfil, nomes);
  out.intro = motor.preencherTexto(q.intro, ctx.perfil, nomes);
  return out;
}

function snapshot(db, project, admin = false) {
  const bs = buildings(db), todas = questions(db).map(motor.normalizar), as = answers(db, project.row.id), services = serviceIds(project.data.services);
  // a fundadora quer sempre o modo detalhado (todas as perguntas que se aplicam)
  const pr = prefs(db, project.row.id), mode = 'detalhado';
  const j = motor.jornada(todas, as, { services, mode, buildings: bs });
  const ctx = { perfil: j.perfil, services, segmento: j.segmento, porId: as };
  const nomes = nomesOpcoes(todas);
  const lista = j.perguntas.map(q => resolver(q, ctx, todas, nomes));
  const prog = motor.progresso(lista, as, bs);
  const stages = Object.fromEntries(db.prepare('SELECT building_id,state FROM city_stage_state WHERE project_id=?').all(project.row.id).map(s => [s.building_id, s.state]));
  const state = {};
  for (const b of bs) {
    const ativo = b.services.some(id => services.includes(id));
    const p = prog.byBuilding[b.id];
    const completo = p.required === p.done;
    state[b.id] = !ativo ? 'nao_aplicavel' :
      stages[b.id] === 'aguardando_validacao' && completo ? 'aguardando_validacao' :
      stages[b.id] === 'concluido' && completo ? 'concluido' :
      stages[b.id] === 'aguardando_informacao' ? 'aguardando_informacao' :
      completo && p.total ? 'pronto' : p.answered ? 'em_andamento' : 'nao_iniciado';
  }
  // desbloqueio em sequência: um local só abre quando todas as perguntas obrigatórias do anterior estão respondidas
  // ("Não sei" e as outras opções especiais contam como resposta: ninguém é obrigado a inventar)
  const liberaDepois = {};
  let pendente = null;
  for (const b of bs) {
    if (state[b.id] === 'nao_aplicavel') continue;
    if (pendente) { liberaDepois[b.id] = pendente.name; state[b.id] = 'bloqueado'; continue; }
    const p = prog.byBuilding[b.id];
    if (p.done < p.required) pendente = b;
  }
  const regras = motor.contradicoes(CITY_REGRAS, ctx);
  const pedidos = db.prepare("SELECT id,question_id AS questionId,building_id AS building,message,created_at AS createdAt FROM city_requests WHERE project_id=? AND status='aberto' ORDER BY created_at").all(project.row.id);
  const insights = db.prepare("SELECT id,kind,building_id AS building,text,origin,status,created_at AS createdAt FROM city_insights WHERE project_id=? AND status<>'rejeitada' ORDER BY created_at").all(project.row.id);
  const proximo = bs.find(b => !['concluido', 'nao_aplicavel', 'aguardando_validacao', 'bloqueado'].includes(state[b.id]) && b.id !== 'sede' && prog.byBuilding[b.id].total)
    || (state.sede !== 'nao_aplicavel' && !['aguardando_validacao', 'concluido'].includes(state.sede) ? bs.find(b => b.id === 'sede') : null);
  return {
    project: { id: project.row.id, title: project.data.title, services, sample: Boolean(project.row.sample), submitted: Boolean(pr.submitted_at) },
    buildings: bs.map(b => ({ ...b, interiorUrl: asAsset(b.interior, project.row.id) })),
    questions: lista, answers: as, attachments: attachments(db, project.row.id), state, progress: prog, mode,
    resume: { building: pr.last_building || null, question: pr.last_question || null }, next: proximo?.id || null, unlockAfter: liberaDepois,
    profile: { segmento: j.segmento, segmentoNome: SEGMENTOS[j.segmento] || '', nome: j.perfil['empresa.nome']?.value || '' },
    signals: regras, requests: pedidos, insights,
    especiais: motor.ESPECIAIS, evidencias: motor.EVIDENCIAS, tipos: motor.TIPOS,
    map: asAsset(db.prepare("SELECT value FROM city_settings WHERE key='map'").get()?.value, project.row.id), admin,
    ai: Boolean(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY), nany: iaLigada() // Nena/Nany na cidade só com a chave ASSISTENTES_LIGADAS
  };
}

function dossier(db, project, admin, building = null) {
  const s = snapshot(db, project, admin);
  const todas = questions(db, { inactive: true, deleted: true }).map(motor.normalizar);
  const porId = new Map(todas.map(q => [q.id, q]));
  const gavetas = Object.fromEntries(Object.keys(GAVETAS).map(k => [k, []]));
  const secoes = [];
  for (const b of s.buildings) {
    if (s.state[b.id] === 'nao_aplicavel' || (building && b.id !== building)) continue;
    const entradas = [];
    for (const q of s.questions.filter(q => q.building === b.id)) {
      const a = s.answers[q.id] || (q.reused ? s.answers[q.reused.from] : null);
      const g = motor.respondida(a) ? motor.gaveta(q, a) : (q.required && q.inMode ? 'pendencias' : null);
      if (!g) continue;
      const e = { building: b.name, buildingId: b.id, questionId: q.id, key: q.key, category: q.category, question: q.prompt, type: q.type,
        answer: motor.textoResposta(q, a), raw: a?.value ?? null, special: a?.special || null, evidence: a?.evidence || null,
        source: a?.source || null, reusedFrom: q.reused ? porId.get(q.reused.from)?.building : null, sensitivity: q.sensitivity,
        updatedAt: a?.updatedAt || null, drawer: g, attachment: typeof a?.value === 'string' && a.value.startsWith('upload:') ? s.attachments[a.value.slice(7)] || null : null };
      entradas.push(e);
      gavetas[g].push(e);
    }
    secoes.push({ building: b.name, buildingId: b.id, status: s.state[b.id], entries: entradas });
  }
  for (const r of s.requests) gavetas.pendencias.push({ building: s.buildings.find(b => b.id === r.building)?.name || '', question: 'Pedido de complemento da MA RY', answer: r.message, drawer: 'pendencias' });
  for (const r of s.signals) (r.kind === 'contradicao' ? gavetas.contradicoes : gavetas.recomendacoes).push({ question: r.kind === 'sinal' ? 'Sinal de atenção (regra automática)' : r.kind === 'recomendacao' ? 'Recomendação (regra automática)' : 'Contradição (regra automática)', answer: r.text, keys: r.keys });
  for (const i of s.insights) (i.kind === 'ia' ? gavetas.interpretacoes : i.kind === 'hipotese' ? gavetas.hipoteses : gavetas.recomendacoes)
    .push({ building: s.buildings.find(b => b.id === i.building)?.name || '', question: (i.kind === 'ia' ? 'Interpretação da Nany' : 'Nota da MA RY') + (i.status === 'validada' ? ' · validada pelo cliente' : i.status === 'proposta' ? ' · aguardando validação' : ''), answer: i.text, status: i.status });
  // respostas da primeira versão da cidade (perguntas desativadas) continuam no dossiê
  const ativas = new Set(s.questions.map(q => q.id));
  const legado = Object.entries(s.answers).filter(([id, a]) => !ativas.has(id) && !s.questions.some(q => q.reused?.from === id) && motor.respondida(a) && (!building || porId.get(id)?.building === building))
    .map(([id, a]) => ({ building: s.buildings.find(b => b.id === porId.get(id)?.building)?.name || '', question: porId.get(id)?.prompt || id, answer: motor.textoResposta(porId.get(id), a), version: a.version, updatedAt: a.updatedAt }));
  const p = s.answers, perfil = {};
  for (const q of s.questions) { const a = p[q.id] || (q.reused ? p[q.reused.from] : null); if (motor.respondida(a) && q.weight >= 4 && q.sensitivity !== 'financeira') perfil[q.key] = { label: q.prompt, value: motor.textoResposta(q, a) }; }
  return { project: s.project, generatedAt: now(), building: building ? s.buildings.find(b => b.id === building)?.name : null,
    progress: { done: s.progress.done, total: s.progress.total, percent: s.progress.percent }, profile: s.profile, perfil,
    labels: GAVETAS, drawers: gavetas, sections: secoes, legacy: legado,
    note: 'Fatos são o que o cliente informou. Hipóteses e percepções não são tratadas como fato. Interpretações da IA só valem depois de validadas pelo cliente. Contradições e recomendações automáticas vêm de regras fixas, sem IA.' };
}

const csvCel = v => { const s = String(v ?? ''); return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function dossieCsv(d) {
  const linhas = [['Estabelecimento', 'Gaveta', 'Categoria', 'Pergunta', 'Chave', 'Resposta', 'Evidência', 'Origem', 'Atualizado em']];
  for (const [g, itens] of Object.entries(d.drawers)) for (const e of itens)
    linhas.push([e.building || '', d.labels[g], e.category || '', e.question, e.key || '', e.answer, e.evidence ? motor.EVIDENCIAS[e.evidence] || e.evidence : '', e.reusedFrom ? 'Reaproveitada de ' + e.reusedFrom : e.source || '', e.updatedAt || '']);
  for (const e of d.legacy) linhas.push([e.building, 'Respostas da versão anterior', '', e.question, '', e.answer, '', 'versão ' + e.version, e.updatedAt]);
  return '﻿' + linhas.map(l => l.map(csvCel).join(';')).join('\r\n');
}
function dossieHtml(d) {
  const sec = (t, itens) => itens.length ? `<section><h2>${escapeHtml(t)} <small>(${itens.length})</small></h2><table><tbody>${itens.map(e => `<tr><th>${e.building ? `<span>${escapeHtml(e.building)}</span>` : ''}${escapeHtml(e.question)}</th><td>${escapeHtml(e.answer || '—')}${e.evidence ? `<em>${escapeHtml(motor.EVIDENCIAS[e.evidence] || '')}</em>` : ''}${e.reusedFrom ? `<em>reaproveitada de ${escapeHtml(e.reusedFrom)}</em>` : ''}</td></tr>`).join('')}</tbody></table></section>` : '';
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Dossiê · ${escapeHtml(d.project.title)}</title>
<style>body{font:14px/1.5 system-ui,sans-serif;color:#2b1030;background:#fff;max-width:960px;margin:24px auto;padding:0 16px}h1{color:#B03D9F;margin:0}header{border-bottom:4px solid #FB0790;padding-bottom:12px;margin-bottom:16px}
h2{background:#FEFFC7;border-left:6px solid #FB0790;padding:6px 10px;font-size:16px}h2 small{color:#B03D9F}table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:6px 8px;border-bottom:1px solid #f3d3e8}
th{width:42%;font-weight:600}th span{display:block;font-size:11px;color:#B03D9F;text-transform:uppercase;letter-spacing:.04em}em{display:block;color:#8a5a86;font-size:12px}.note{color:#6b4a68;font-size:12px}@media print{h2{break-after:avoid}tr{break-inside:avoid}}</style>
<header><h1>Dossiê estratégico${d.building ? ' · ' + escapeHtml(d.building) : ''}</h1><p><strong>${escapeHtml(d.project.title)}</strong> · ${escapeHtml(d.profile.nome || '')} ${d.profile.segmentoNome ? '· ' + escapeHtml(d.profile.segmentoNome) : ''} · ${d.progress.percent}% das respostas necessárias · gerado em ${new Date(d.generatedAt).toLocaleString('pt-BR')}</p><p class="note">${escapeHtml(d.note)}</p></header>
${Object.entries(d.labels).map(([g, t]) => sec(t, d.drawers[g])).join('')}${sec('Respostas da versão anterior da cidade', d.legacy)}</html>`;
}

function validarCondicaoOuFalhar(c, nome) { if (!motor.condicaoValida(c)) fail(400, `Condição inválida em "${nome}". Veja os exemplos de condição.`); }
const parseJsonCampo = (v, fallback, nome) => {
  if (v === undefined || v === null || v === '') return fallback;
  if (typeof v !== 'string') return v;
  if (!/^\s*[[{]/.test(v) && !/^\s*(null|true|false)\s*$/.test(v)) return v; // texto simples (planilha): quem chama decide
  try { return JSON.parse(v); } catch { fail(400, `O campo "${nome}" precisa ser JSON válido.`); }
};

/** Normaliza uma pergunta vinda do admin ou de importação. Lança erro amigável. */
function perguntaDeEntrada(db, b, existente) {
  const building = text(b.building ?? existente?.building, 80);
  if (!db.prepare('SELECT 1 FROM city_buildings WHERE id=?').get(building)) fail(400, 'Estabelecimento inválido: ' + building);
  const type = text(b.type ?? existente?.type, 30);
  if (!motor.TIPOS[type] && !['features', 'preference', 'conversation'].includes(type)) fail(400, 'Tipo inválido: ' + type);
  const prompt = text(b.prompt ?? existente?.prompt, 500);
  if (!prompt) fail(400, 'Escreva o texto da pergunta.');
  let options = parseJsonCampo(b.options, existente?.options || [], 'alternativas');
  if (typeof options === 'string') options = options.split(/\n|\|/);
  options = (Array.isArray(options) ? options : []).map((o, i) => {
    if (typeof o === 'string') { const [id, label, emoji = '', desc = ''] = o.includes('=') ? o.split('=').map(s => s.trim()) : [null, o.trim()]; const l = label || id; return { id: text(id || l.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'op' + i, 60), label: text(l, 160), emoji: text(emoji, 8), desc: text(desc, 200) }; }
    const out = { id: text(o.id ?? i, 60), label: text(o.label ?? o.id, 160), emoji: text(o.emoji, 8), desc: text(o.desc, 200), group: text(o.group, 60), image: /^(\/(?!\/)[\w\-./?=&%~]*|https:\/\/[\w\-./?=&%~:]+)$/.test(text(o.image, 300)) ? text(o.image, 300) : '' };
    if (o.when) { validarCondicaoOuFalhar(o.when, 'condição da alternativa'); out.when = o.when; }
    return out;
  }).filter(o => o.id && o.label);
  if (options.length > 80) fail(400, 'Muitas alternativas (máximo 80).');
  if (new Set(options.map(o => o.id)).size !== options.length) fail(400, 'Há alternativas com o mesmo identificador.');
  const condition = parseJsonCampo(b.condition, existente?.condition ?? null, 'condições');
  validarCondicaoOuFalhar(condition, 'condições de exibição');
  const branches = parseJsonCampo(b.branches, existente?.branches || [], 'ramificações');
  if (!Array.isArray(branches) || branches.some(r => !r || !Array.isArray(r.show) || !motor.condicaoValida(r.if))) fail(400, 'Ramificações inválidas. Use [{"if": condição, "show": ["id"]}].');
  const config = parseJsonCampo(b.config, existente?.config || {}, 'configuração');
  if (typeof config !== 'object' || Array.isArray(config)) fail(400, 'Configuração inválida.');
  const lista = (v, f, n) => { const x = parseJsonCampo(v, f, n); return (Array.isArray(x) ? x : String(x).split(/[,\n]/)).map(s => text(s, 120)).filter(Boolean); };
  const services = b.services === undefined ? (existente?.services || [0, 1, 2, 3, 4]) : serviceIds(typeof b.services === 'string' ? b.services.split(/[,;\s]+/).map(Number) : b.services);
  if (!services.length) fail(400, 'Escolha pelo menos um serviço.');
  const especiais = lista(b.specials, existente?.specials || [], 'opções especiais').filter(s => motor.ESPECIAIS[s]);
  const num = (v, f, min, max) => { const n = v === undefined || v === '' ? f : Number(v); return Number.isInteger(n) && n >= min && n <= max ? n : f; };
  const bool = (v, f) => v === undefined ? f : v === true || v === 1 || ['1', 'true', 'sim', 'on'].includes(String(v).toLowerCase());
  return {
    building, type, prompt, options, condition, branches, config, services,
    key: text(b.key ?? existente?.key, 120) || null, category: text(b.category ?? existente?.category, 120), subcategory: text(b.subcategory ?? existente?.subcategory, 120),
    intro: text(b.intro ?? existente?.intro, 600), guidance: text(b.guidance ?? existente?.guidance, 1000),
    examples: lista(b.examples, existente?.examples || [], 'exemplos'), segments: lista(b.segments, existente?.segments || [], 'segmentos'),
    depends: lista(b.depends, existente?.depends || [], 'dependências'), followups: lista(b.followups, existente?.followups || [], 'perguntas complementares'),
    journeys: lista(b.journeys, existente?.journeys || [], 'jornadas'), specials: especiais,
    min: num(b.min, existente?.min || 0, 0, 80), max: num(b.max, existente?.max || 0, 0, 80),
    weight: num(b.weight, existente?.weight ?? 3, 1, 5), position: num(b.position, existente?.position ?? 0, 0, 99999),
    sensitivity: ['publica', 'interna', 'confidencial', 'financeira'].includes(b.sensitivity) ? b.sensitivity : existente?.sensitivity || 'interna',
    nature: ['fato', 'preferencia', 'hipotese', 'percepcao'].includes(b.nature) ? b.nature : existente?.nature || 'fato',
    askEvidence: bool(b.askEvidence, existente?.askEvidence || false), required: bool(b.required, existente?.required ?? true), active: bool(b.active, existente?.active ?? true)
  };
}

/** Grava a pergunta com versionamento: a versão anterior vai para city_question_versions; respostas antigas guardam a versão em que foram dadas. */
function salvarPergunta(db, id, q, userId, origin) {
  const atual = db.prepare('SELECT * FROM city_questions WHERE id=?').get(id);
  const stamp = now(), version = (atual?.version || 0) + 1;
  if (atual) db.prepare('INSERT OR REPLACE INTO city_question_versions(question_id,version,snapshot_json,changed_at,changed_by) VALUES (?,?,?,?,?)').run(id, atual.version, JSON.stringify(rowToQ(atual)), stamp, userId);
  db.prepare(`INSERT INTO city_questions(id,building_id,version,position,prompt,help,type,options_json,condition_json,services_json,required,active,updated_at,
      semantic_key,category,subcategory,intro,min_select,max_select,segments_json,depends_json,branches_json,followups_json,guidance,examples_json,weight,sensitivity,nature,specials_json,ask_evidence,config_json,journeys_json,origin,deleted_at)
    VALUES (?,?,?,?,?,'',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NULL)
    ON CONFLICT(id) DO UPDATE SET building_id=excluded.building_id,version=excluded.version,position=excluded.position,prompt=excluded.prompt,type=excluded.type,
      options_json=excluded.options_json,condition_json=excluded.condition_json,services_json=excluded.services_json,required=excluded.required,active=excluded.active,updated_at=excluded.updated_at,
      semantic_key=excluded.semantic_key,category=excluded.category,subcategory=excluded.subcategory,intro=excluded.intro,min_select=excluded.min_select,max_select=excluded.max_select,
      segments_json=excluded.segments_json,depends_json=excluded.depends_json,branches_json=excluded.branches_json,followups_json=excluded.followups_json,guidance=excluded.guidance,
      examples_json=excluded.examples_json,weight=excluded.weight,sensitivity=excluded.sensitivity,nature=excluded.nature,specials_json=excluded.specials_json,ask_evidence=excluded.ask_evidence,
      config_json=excluded.config_json,journeys_json=excluded.journeys_json,deleted_at=NULL`)
    .run(id, q.building, version, q.position, q.prompt, q.type, JSON.stringify(q.options), JSON.stringify(q.condition), JSON.stringify(q.services), q.required ? 1 : 0, q.active ? 1 : 0, stamp,
      q.key || id, q.category, q.subcategory, q.intro, q.min, q.max, JSON.stringify(q.segments), JSON.stringify(q.depends), JSON.stringify(q.branches), JSON.stringify(q.followups), q.guidance,
      JSON.stringify(q.examples), q.weight, q.sensitivity, q.nature, JSON.stringify(q.specials), q.askEvidence ? 1 : 0, JSON.stringify(q.config), JSON.stringify(q.journeys), atual?.origin || origin);
  return version;
}

function exportarBanco(db) {
  return questions(db, { inactive: true }).map(q => ({ id: q.id, key: q.key, building: q.building, category: q.category, subcategory: q.subcategory, position: q.position,
    prompt: q.prompt, intro: q.intro, type: q.type, options: q.options, min: q.min, max: q.max, required: q.required, services: q.services, segments: q.segments,
    condition: q.condition, depends: q.depends, branches: q.branches, followups: q.followups, guidance: q.guidance, examples: q.examples, weight: q.weight,
    sensitivity: q.sensitivity, nature: q.nature, specials: q.specials, askEvidence: q.askEvidence, config: q.config, journeys: q.journeys, version: q.version, active: q.active }));
}
const CSV_COLS = ['id', 'key', 'building', 'category', 'subcategory', 'position', 'prompt', 'intro', 'type', 'options', 'min', 'max', 'required', 'services', 'segments', 'condition', 'depends', 'branches', 'followups', 'guidance', 'examples', 'weight', 'sensitivity', 'nature', 'specials', 'askEvidence', 'config', 'journeys', 'active'];
function bancoCsv(lista) {
  const cel = v => typeof v === 'object' && v !== null ? JSON.stringify(v) : v;
  return '﻿' + [CSV_COLS, ...lista.map(q => CSV_COLS.map(c => cel(q[c])))].map(l => l.map(csvCel).join(';')).join('\r\n');
}
/** Converte linhas de CSV/planilha em perguntas (os nomes de coluna aceitam o export e alguns apelidos em português). */
function linhasParaPerguntas(linhas) {
  const ap = { pergunta: 'prompt', texto: 'prompt', estabelecimento: 'building', predio: 'building', tipo: 'type', alternativas: 'options', opcoes: 'options', chave: 'key',
    categoria: 'category', subcategoria: 'subcategory', ordem: 'position', obrigatoria: 'required', servicos: 'services', segmentos: 'segments', condicao: 'condition', condicoes: 'condition',
    peso: 'weight', sensibilidade: 'sensitivity', natureza: 'nature', especiais: 'specials', orientacao: 'guidance', exemplos: 'examples', introducao: 'intro', ativa: 'active', ramificacoes: 'branches', dependencias: 'depends' };
  return linhas.map(l => { const o = {}; for (const [k, v] of Object.entries(l)) { const kk = ap[k] || CSV_COLS.find(c => c.toLowerCase() === k.replace(/_/g, '').toLowerCase()) || k; if (v !== '') o[kk] = v; } return o; });
}

function notificar(db, userId, titulo, textoMsg, projetoId) {
  try {
    if (db.prepare("SELECT 1 FROM notificacoes WHERE user_id=? AND titulo=? AND lida=0 AND IFNULL(projeto_id,'')=IFNULL(?,'')").get(userId, titulo, projetoId)) return;
    db.prepare('INSERT INTO notificacoes (id,user_id,titulo,texto,janela,projeto_id,criado) VALUES (?,?,?,?,?,?,?)').run(newId(), userId, titulo.slice(0, 160), textoMsg.slice(0, 500), 'cidade', projetoId, now());
  } catch { /* tabela de notificações ainda não criada neste banco */ }
}

function page(projectId, title, embed) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>The Mary City · ${escapeHtml(title)}</title><link rel="icon" href="/assets/city/mary-city-icone.png" type="image/png">
    <link rel="stylesheet" href="/assets/city/city.css"><link rel="stylesheet" href="/assets/city/city-perguntas.css"><link rel="stylesheet" href="/assets/city/city-cinema.css"><link rel="stylesheet" href="/assets/city/city-academia.css"><link rel="stylesheet" href="/assets/city/city-escola.css"><link rel="stylesheet" href="/assets/city/city-copiadora.css"></head>
    <body${embed ? ' class="city-embed"' : ''}><div id="city-app" data-project="${escapeHtml(projectId)}"${embed ? ' data-embed="1"' : ''}><p class="city-loading" role="status">Abrindo The Mary City…</p></div>
    <script src="/assets/city/city-perguntas.js" defer></script><script src="/assets/city/city.js" defer></script></body></html>`;
}
function paginaEscolha(projetos, embed, admin = false) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Mary City</title>
    <link rel="icon" href="/assets/city/mary-city-icone.png" type="image/png"><link rel="stylesheet" href="/assets/city/city.css"><link rel="stylesheet" href="/assets/city/city-perguntas.css"></head>
    <body${embed ? ' class="city-embed"' : ''}><main class="city-loading city-escolha"><h1><img class="city-escolha-logo" src="/assets/city/mary-city-logo.webp" alt="The Mary City"></h1>${admin ? '<p><button type="button" class="city-pill strong" id="abrir-mary-os">🏙️ MA RY OS · Central de Administração</button></p>' : ''}${projetos.length ? `<p>Escolha o projeto para entrar na cidade.</p><div class="cq-escolha">${projetos.map(p => `<a class="city-pill strong" href="/cliente/cidade?projeto=${encodeURIComponent(p.id)}${embed ? '&janela=1' : ''}">${escapeHtml(p.title)}</a>`).join('')}</div>` : '<p>Nenhum projeto disponível nesta conta ainda. Assim que a MA RY criar o seu projeto, a cidade abre aqui.</p>'}</main>${admin ? '<script src="/assets/city/city-os.js" defer></script><script>document.getElementById("abrir-mary-os").addEventListener("click",()=>window.MaryCityOS.open())</script>' : ''}</body></html>`;
}

function criarIA(aiClient) {
  if (aiClient) return aiClient;
  const openai = criarClienteOpenAI(); if (openai) return openai; // chave da OpenAI tem preferência
  if (!process.env.ANTHROPIC_API_KEY) return null;
  let cliente = null;
  return { messages: { create: async params => { if (!cliente) { const { default: Anthropic } = await import('@anthropic-ai/sdk'); cliente = new Anthropic(); } return cliente.messages.create(params); } } };
}

export function createCity(db, dataDir, { aiClient } = {}) {
  migrate(db);
  const ia = () => criarIA(aiClient);

  function gravarResposta(projectId, p, q, servicos, { value, special, other, evidence, note }, actor, source) {
    const stamp = now(), asJson = JSON.stringify(value), services = JSON.stringify(q.services.filter(id => servicos.includes(id)));
    const prior = db.prepare('SELECT answer_json,special,other_text,evidence,note FROM city_answers WHERE project_id=? AND question_id=?').get(projectId, q.id);
    if (prior && prior.answer_json === asJson && (prior.special || null) === (special || null) && (prior.other_text || '') === (other || '') && (prior.evidence || null) === (evidence || null) && (prior.note || '') === (note || '')) return false;
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(`INSERT INTO city_answers(project_id,client_id,question_id,question_version,building_id,service_ids_json,answer_json,actor_id,source,validation_state,answered_at,semantic_key,special,other_text,evidence,note)
        VALUES (?,?,?,?,?,?,?,?,?,'pendente',?,?,?,?,?,?)
        ON CONFLICT(project_id,question_id) DO UPDATE SET question_version=excluded.question_version,service_ids_json=excluded.service_ids_json,answer_json=excluded.answer_json,
        actor_id=excluded.actor_id,source=excluded.source,validation_state='pendente',answered_at=excluded.answered_at,semantic_key=excluded.semantic_key,special=excluded.special,
        other_text=excluded.other_text,evidence=excluded.evidence,note=excluded.note`)
        .run(projectId, p.row.client_id, q.id, q.version, q.building, services, asJson, actor, source, stamp, q.key, special || null, other || '', evidence || null, note || '');
      db.prepare(`INSERT INTO city_answer_history(id,project_id,client_id,question_id,question_version,building_id,service_ids_json,answer_json,actor_id,source,validation_state,answered_at,semantic_key,special,other_text,evidence,note)
        VALUES (?,?,?,?,?,?,?,?,?,?,'pendente',?,?,?,?,?,?)`)
        .run(newId(), projectId, p.row.client_id, q.id, q.version, q.building, services, asJson, actor, source, stamp, q.key, special || null, other || '', evidence || null, note || '');
      db.prepare("UPDATE city_requests SET status='respondido', resolved_at=? WHERE project_id=? AND question_id=? AND status='aberto'").run(stamp, projectId, q.id);
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    return true;
  }
  function upsertStage(projectId, building, state, actorId) {
    db.prepare(`INSERT INTO city_stage_state(project_id,building_id,state,updated_at,actor_id) VALUES (?,?,?,?,?)
      ON CONFLICT(project_id,building_id) DO UPDATE SET state=excluded.state,updated_at=excluded.updated_at,actor_id=excluded.actor_id`).run(projectId, building, state, now(), actorId);
  }
  function setPrefs(projectId, campos) {
    const atual = prefs(db, projectId);
    const n = { mode: atual.mode || 'rapido', last_building: atual.last_building || null, last_question: atual.last_question || null, submitted_at: atual.submitted_at || null, ...campos };
    db.prepare(`INSERT INTO city_project_prefs(project_id,mode,last_building,last_question,submitted_at,updated_at) VALUES (?,?,?,?,?,?)
      ON CONFLICT(project_id) DO UPDATE SET mode=excluded.mode,last_building=excluded.last_building,last_question=excluded.last_question,submitted_at=excluded.submitted_at,updated_at=excluded.updated_at`)
      .run(projectId, n.mode, n.last_building, n.last_question, n.submitted_at, now());
  }

  return { snapshot: (p, admin) => snapshot(db, p, admin), async handle(ctx) {
    const { req, res, user, url } = ctx;
    const pathName = url.pathname;
    const embed = url.searchParams.get('janela') === '1';
    if (pathName === '/cliente/cidade') {
      if (!user) fail(401, 'Entre na Área do Cliente.');
      if (embed) { // a cidade abre numa janela do MA RY OS: só o próprio site pode enquadrá-la
        res.setHeader('X-Frame-Options', 'SAMEORIGIN');
        const csp = String(res.getHeader('Content-Security-Policy') || '');
        if (csp) res.setHeader('Content-Security-Policy', csp.includes('frame-ancestors') ? csp.replace(/frame-ancestors [^;]*/, "frame-ancestors 'self'") : csp + "; frame-ancestors 'self'");
      }
      const id = url.searchParams.get('projeto');
      if (!id) {
        const lista = user.role === 'admin' ? db.prepare('SELECT id,title FROM projects ORDER BY sample DESC, created_at DESC').all()
          : db.prepare('SELECT id,title FROM projects WHERE client_id=? AND sample=0 ORDER BY created_at DESC').all(user.id);
        if (lista.length === 1) { const p = requireProject(db, user, lista[0].id); sendHtml(res, 200, page(p.row.id, p.data.title, embed), { 'Cache-Control': 'no-store' }); return true; }
        sendHtml(res, 200, paginaEscolha(lista, embed, user.role === 'admin'), { 'Cache-Control': 'no-store' }); return true;
      }
      const p = requireProject(db, user, id);
      sendHtml(res, 200, page(p.row.id, p.data.title, embed), { 'Cache-Control': 'no-store' });
      return true;
    }
    if (!pathName.startsWith('/api/cidade/')) return false;
    if (!user) fail(401, 'Entre na Área do Cliente.');
    const parts = pathName.slice('/api/cidade/'.length).split('/').filter(Boolean).map(decodeURIComponent);
    const method = req.method;
    const admin = user.role === 'admin';
    if (parts[0] === 'arte') {
      if (method !== 'GET') fail(405, 'Método inválido.');
      requireProject(db, user, parts[1]);
      const row = db.prepare("SELECT * FROM uploads WHERE id=? AND kind='city_asset'").get(parts[2] || '');
      if (!row) fail(404, 'Imagem não encontrada.');
      sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true, privateCache: true });
      return true;
    }
    if (parts[0] === 'anexo') {
      if (method !== 'GET') fail(405, 'Método inválido.');
      requireProject(db, user, parts[1]);
      const row = db.prepare('SELECT u.* FROM city_attachments ca JOIN uploads u ON u.id=ca.upload_id WHERE ca.project_id=? AND ca.upload_id=?').get(parts[1], parts[2] || '');
      if (!row) fail(404, 'Anexo não encontrado.');
      sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true, privateCache: true });
      return true;
    }
    if (parts[0] === 'admin') {
      if (!admin) fail(403, 'Acesso restrito à MA RY.');
      return handleAdmin(parts.slice(1), method, req, res, url, user);
    }
    const projectId = parts[0], p = requireProject(db, user, projectId);
    if (method === 'GET' && parts.length === 1) { sendJson(res, 200, snapshot(db, p, admin)); return true; }
    if (method === 'GET' && parts[1] === 'dossie') {
      const predio = url.searchParams.get('predio') || null, formato = url.searchParams.get('formato') || 'json';
      const d = dossier(db, p, admin, predio);
      const nome = 'dossie-' + (p.data.title || 'projeto').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 40) + (predio ? '-' + predio : '');
      audit(db, user.id, 'city_dossie', projectId + ':' + (predio || 'completo') + ':' + formato);
      if (formato === 'csv') { res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${nome}.csv"`, 'Cache-Control': 'no-store' }); res.end(dossieCsv(d)); return true; }
      if (formato === 'html') { sendHtml(res, 200, dossieHtml(d), { 'Cache-Control': 'no-store', 'Content-Disposition': `inline; filename="${nome}.html"` }); return true; }
      if (formato === 'download') { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="${nome}.json"`, 'Cache-Control': 'no-store' }); res.end(JSON.stringify(d, null, 2)); return true; }
      sendJson(res, 200, d); return true;
    }
    if (method !== 'POST') fail(405, 'Método inválido.');
    if (p.row.sample && !admin) fail(403, 'Projeto de demonstração.');
    if (parts[1] === 'anexo') {
      const body = await readBody(req, 13 * MB), questionId = text(body.fields?.questionId, 100);
      if (!body.multipart || !body.files?.file) fail(400, 'Selecione um arquivo.');
      const q = snapshot(db, p, admin).questions.find(item => item.id === questionId);
      if (!q || q.type !== 'file') fail(400, 'Pergunta de anexo inválida.');
      const up = saveUpload(db, dataDir, { kind: 'city_attachment', owner: user.id, file: body.files.file, allowed: [...IMAGES, 'application/pdf'], maxBytes: 12 * MB });
      db.prepare('INSERT INTO city_attachments(upload_id,project_id,client_id,question_id,created_at) VALUES(?,?,?,?,?)').run(up.id, projectId, p.row.client_id, questionId, now());
      audit(db, user.id, 'city_anexo', projectId + ':' + questionId);
      sendJson(res, 200, { ok: true, id: up.id, name: up.name }); return true;
    }
    if (parts[1] === 'importar') {
      const body = await readBody(req, 6 * MB), questionId = text(body.fields?.questionId, 120);
      if (!body.multipart || !body.files?.file) fail(400, 'Selecione a planilha.');
      const q = snapshot(db, p, admin).questions.find(item => item.id === questionId);
      if (!q || q.type !== 'records' || !q.config.import) fail(400, 'Esta pergunta não aceita importação.');
      let linhas;
      try { linhas = lerTabela(body.files.file.data, body.files.file.name); } catch (e) { fail(400, 'Não consegui ler a planilha. Envie CSV ou Excel (.xlsx).'); }
      const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_');
      const campos = q.config.fields;
      const registros = linhas.slice(0, 200).map(l => {
        const r = {};
        for (const f of campos) {
          const col = Object.keys(l).find(k => [norm(f.id), norm(f.label)].includes(norm(k)) || norm(f.label).startsWith(norm(k)));
          let v = col ? l[col] : '';
          if (v && f.options) { const o = f.options.find(o => norm(o.label) === norm(v) || o.id === v); v = o ? o.id : ''; }
          if (v) r[f.id] = v;
        }
        return r;
      }).filter(r => Object.keys(r).length);
      if (!registros.length) fail(400, 'Nenhuma linha reconhecida. Use cabeçalhos como: ' + campos.map(f => f.label).join(', ') + '.');
      const atual = snapshot(db, p, admin).answers[q.id]?.value;
      const value = motor.validarResposta(q, [...(Array.isArray(atual) ? atual : []), ...registros].slice(0, 200));
      gravarResposta(projectId, p, q, serviceIds(p.data.services), { value, evidence: 'importado' }, user.id, 'importado');
      audit(db, user.id, 'city_importar', projectId + ':' + q.id + ':' + registros.length);
      sendJson(res, 200, { ok: true, imported: registros.length }); return true;
    }
    const b = await readBody(req);
    if (parts[1] === 'resposta') {
      const state = snapshot(db, p, admin), q = state.questions.find(item => item.id === b.questionId);
      if (!q) fail(404, 'Pergunta indisponível nesta jornada.');
      if (!admin && state.state[q.building] === 'bloqueado') fail(409, `Este local abre quando você terminar ${state.unlockAfter[q.building]}.`);
      const special = b.special ? text(b.special, 30) : null, other = text(b.other, 500), note = text(b.note, 1000);
      let evidence = b.evidence ? text(b.evidence, 20) : null;
      if (evidence && !['acho', 'observo', 'dados'].includes(evidence)) fail(400, 'Evidência inválida.');
      let value;
      try { value = motor.validarResposta(q, b.value, special, other); } catch (e) { fail(e.status || 400, e.message); }
      if (q.type === 'file' && value && !db.prepare('SELECT 1 FROM city_attachments WHERE upload_id=? AND project_id=? AND question_id=?').get(value.replace(/^upload:/, ''), projectId, q.id)) fail(400, 'Anexo inválido para este projeto.');
      const limpar = value === null && !special && !note;
      if (limpar) {
        const tinha = db.prepare('SELECT 1 FROM city_answers WHERE project_id=? AND question_id=?').get(projectId, q.id);
        if (tinha) {
          db.prepare('DELETE FROM city_answers WHERE project_id=? AND question_id=?').run(projectId, q.id);
          db.prepare(`INSERT INTO city_answer_history(id,project_id,client_id,question_id,question_version,building_id,service_ids_json,answer_json,actor_id,source,validation_state,answered_at,semantic_key,special)
            VALUES (?,?,?,?,?,?,'[]','null',?,?,'removida',?,?,NULL)`).run(newId(), projectId, p.row.client_id, q.id, q.version, q.building, user.id, admin ? 'admin' : 'cliente', now(), q.key);
        }
      } else gravarResposta(projectId, p, q, state.project.services, { value, special, other, evidence, note }, user.id, admin ? 'admin' : 'cliente');
      if (!admin) setPrefs(projectId, { last_building: q.building, last_question: q.id }); // a visita da MA RY não muda o ponto de retomada do cliente
      sendJson(res, 200, { ok: true, state: snapshot(db, p, admin) }); return true;
    }
    if (parts[1] === 'modo') {
      const mode = 'detalhado'; // só existe o modo detalhado
      setPrefs(projectId, { mode });
      audit(db, user.id, 'city_modo', projectId + ':' + mode);
      sendJson(res, 200, { ok: true, state: snapshot(db, p, admin) }); return true;
    }
    if (parts[1] === 'posicao') {
      const building = text(b.building, 80), question = text(b.question, 120) || null;
      if (!buildings(db).some(x => x.id === building)) fail(400, 'Estabelecimento inválido.');
      if (!admin) setPrefs(projectId, { last_building: building, last_question: question });
      sendJson(res, 200, { ok: true }); return true;
    }
    if (parts[1] === 'etapa') {
      const building = text(b.building, 80), state = snapshot(db, p, admin);
      if (state.state[building] === 'nao_aplicavel' || !state.buildings.some(v => v.id === building)) fail(400, 'Estabelecimento fora da jornada.');
      if (!admin && state.state[building] === 'bloqueado' && b.action === 'complete') fail(409, `Este local abre quando você terminar ${state.unlockAfter[building]}.`);
      if (b.action === 'skip') upsertStage(projectId, building, 'aguardando_informacao', user.id);
      else if (b.action === 'complete') {
        const pb = state.progress.byBuilding[building];
        if (pb.done < pb.required) fail(409, 'Ainda faltam respostas neste local. Você pode marcar "Não sei" ou "Preciso de orientação" quando não tiver a informação.');
        if (building === 'sede') {
          const conf = state.questions.find(q => q.key === 'sede.confirmacao');
          if (conf && state.answers[conf.id]?.value !== 'autorizo') fail(409, 'Confirme a revisão para enviar.');
          setPrefs(projectId, { submitted_at: now() });
          const atual = loadProject(db, projectId);
          if (atual && !atual.data.submitted) { atual.data.submitted = true; (atual.data.history ||= []).push({ at: now(), actor: user.id, text: 'Briefing enviado pela MA RY City' }); saveProject(db, projectId, atual.data); }
          for (const a of db.prepare("SELECT id FROM users WHERE role='admin'").all()) notificar(db, a.id, 'Briefing da MA RY City enviado', `${p.data.title}: o cliente revisou e enviou o briefing.`, projectId);
        }
        upsertStage(projectId, building, building === 'sede' ? 'aguardando_validacao' : 'concluido', user.id);
      } else fail(400, 'Ação inválida.');
      audit(db, user.id, 'city_etapa', projectId + ':' + building + ':' + b.action);
      sendJson(res, 200, { ok: true, state: snapshot(db, p, admin) }); return true;
    }
    if (parts[1] === 'insight') {
      const row = db.prepare('SELECT * FROM city_insights WHERE id=? AND project_id=?').get(text(b.id, 80), projectId);
      if (!row) fail(404, 'Interpretação não encontrada.');
      const status = b.status === 'validada' ? 'validada' : b.status === 'rejeitada' ? 'rejeitada' : null;
      if (!status) fail(400, 'Escolha validar ou rejeitar.');
      db.prepare('UPDATE city_insights SET status=?,reviewed_by=?,reviewed_at=? WHERE id=?').run(status, user.id, now(), row.id);
      audit(db, user.id, 'city_insight', projectId + ':' + row.id + ':' + status);
      sendJson(res, 200, { ok: true, state: snapshot(db, p, admin) }); return true;
    }
    if (parts[1] === 'nany') {
      // só aqui a IA entra: interpretar respostas abertas. Tudo o mais (filtros, ramos, progresso) é lógica comum.
      const client = ia();
      if (!client) fail(409, 'A interpretação por IA está desligada neste site (sem chave configurada). As outras ajudas da Nany funcionam normalmente.');
      const state = snapshot(db, p, admin);
      const building = text(b.building, 80) || null;
      const abertas = state.questions.filter(q => (!building || q.building === building) && ['long', 'short', 'list'].includes(q.type) && motor.respondida(state.answers[q.id]))
        .map(q => `- ${q.prompt}\n  Resposta: ${motor.textoResposta(q, state.answers[q.id])}`).slice(0, 30);
      if (!abertas.length) fail(409, 'Ainda não há respostas abertas para interpretar.');
      const contexto = state.questions.filter(q => q.weight >= 4 && motor.respondida(state.answers[q.id]) && q.sensitivity !== 'financeira').slice(0, 25)
        .map(q => `- ${q.prompt}: ${motor.textoResposta(q, state.answers[q.id])}`);
      let resposta;
      try {
        resposta = await client.messages.create({ model: 'claude-opus-5-5', max_tokens: 700,
          system: 'Você é a Nany, guia da MA RY City (briefing de uma agência de marketing e tecnologia). Leia as respostas abertas de um cliente e escreva de 2 a 4 interpretações curtas, em português do Brasil, cada uma começando com "Pelo que você contou," e terminando com uma pergunta de confirmação. Não invente fatos, números ou nomes que não estejam nas respostas. Responda só com as interpretações, uma por linha.',
          messages: [{ role: 'user', content: `Contexto já confirmado:\n${contexto.join('\n')}\n\nRespostas abertas:\n${abertas.join('\n')}` }] });
      } catch { fail(502, 'A Nany não conseguiu interpretar agora. Tente mais tarde.'); }
      try { const dia = new Date().toISOString().slice(0, 10); db.prepare('INSERT INTO uso_ia (dia, mensagens) VALUES (?, 1) ON CONFLICT(dia) DO UPDATE SET mensagens = mensagens + 1').run(dia); } catch { /* contador opcional */ }
      const linhas = (resposta?.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n').split('\n').map(s => s.replace(/^[-•\d.\s]+/, '').trim()).filter(s => s.length > 10).slice(0, 4);
      for (const l of linhas) db.prepare("INSERT INTO city_insights(id,project_id,kind,building_id,text,origin,status,created_by,created_at) VALUES (?,?,'ia',?,?,'nany','proposta',?,?)").run(newId(), projectId, building, l.slice(0, 1000), user.id, now());
      audit(db, user.id, 'city_nany_ia', projectId);
      sendJson(res, 200, { ok: true, created: linhas.length, state: snapshot(db, p, admin) }); return true;
    }
    fail(404, 'Ação não encontrada.');
  } };

  async function handleAdmin(parts, method, req, res, url, user) {
    const acao = parts[0] || '';
    if (method === 'GET') {
      if (acao === 'historico') {
        const p = requireProject(db, user, url.searchParams.get('projeto'));
        const history = db.prepare(`SELECT h.question_id,h.question_version,h.answer_json,h.source,h.validation_state,h.answered_at,h.special,h.other_text,h.evidence,
          q.prompt,q.building_id,u.name AS actor_name,u.email AS actor_email,u.role AS actor_role FROM city_answer_history h JOIN city_questions q ON q.id=h.question_id
          LEFT JOIN users u ON u.id=h.actor_id WHERE h.project_id=? ORDER BY h.answered_at DESC LIMIT 400`).all(p.row.id)
          .map(row => ({ ...row, answer: motor.textoResposta(rowToQ({ ...db.prepare('SELECT * FROM city_questions WHERE id=?').get(row.question_id) }), { value: json(row.answer_json), special: row.special, other: row.other_text }) }));
        sendJson(res, 200, { history }); return true;
      }
      if (acao === 'versoes') {
        const id = text(url.searchParams.get('pergunta'), 120);
        const versions = db.prepare('SELECT v.version,v.changed_at,v.snapshot_json,u.name,u.email FROM city_question_versions v LEFT JOIN users u ON u.id=v.changed_by WHERE question_id=? ORDER BY version DESC').all(id)
          .map(v => ({ version: v.version, changedAt: v.changed_at, by: v.name || v.email || '', snapshot: json(v.snapshot_json) }));
        const respostas = db.prepare('SELECT question_version AS version, COUNT(*) AS n FROM city_answers WHERE question_id=? GROUP BY question_version').all(id);
        sendJson(res, 200, { versions, answersByVersion: respostas }); return true;
      }
      if (acao === 'projetos') {
        const lista = db.prepare('SELECT p.id,p.title,p.sample,p.client_id,u.name,u.email FROM projects p LEFT JOIN users u ON u.id=p.client_id ORDER BY p.sample, p.created_at DESC').all().map(r => {
          const pj = loadProject(db, r.id), s = snapshot(db, pj, true);
          return { id: r.id, title: r.title, sample: Boolean(r.sample), client: r.name || r.email || '', progress: { done: s.progress.done, total: s.progress.total, percent: s.progress.percent },
            submitted: s.project.submitted, requests: s.requests.length, signals: s.signals.filter(x => x.kind === 'contradicao').length,
            pendentes: Object.values(s.answers).filter(a => ['nao_sei', 'nao_definido', 'orientacao'].includes(a.special)).length, state: s.state };
        });
        sendJson(res, 200, { projects: lista }); return true;
      }
      if (acao === 'exportar') {
        const formato = url.searchParams.get('formato') || 'json', lista = exportarBanco(db);
        audit(db, user.id, 'city_exportar_banco', formato);
        if (formato === 'csv') { res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="mary-city-perguntas.csv"' }); res.end(bancoCsv(lista)); return true; }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="mary-city-perguntas.json"' }); res.end(JSON.stringify({ versao: 2, exportadoEm: now(), perguntas: lista }, null, 2)); return true;
      }
      sendJson(res, 200, { buildings: buildings(db), questions: questions(db, { inactive: true, deleted: url.searchParams.get('lixeira') === '1' }),
        map: db.prepare("SELECT value FROM city_settings WHERE key='map'").get()?.value, tipos: motor.TIPOS, ordemTipos: motor.ORDEM_TIPOS, especiais: motor.ESPECIAIS,
        servicos: motor.SERVICOS_NOMES, segmentos: SEGMENTOS, regras: CITY_REGRAS, naturezas: motor.NATUREZAS, sensibilidade: motor.SENSIBILIDADE });
      return true;
    }
    if (method !== 'POST') fail(405, 'Método inválido.');
    if (acao === 'arte') {
      const body = await readBody(req, 8 * MB);
      if (!body.multipart || !body.files?.file) fail(400, 'Envie uma imagem.');
      const target = text(body.fields?.target, 60);
      if (target !== 'map' && !db.prepare('SELECT 1 FROM city_buildings WHERE id=?').get(target)) fail(400, 'Destino inválido.');
      const up = saveUpload(db, dataDir, { kind: 'city_asset', owner: user.id, file: body.files.file, allowed: IMAGES, maxBytes: 7 * MB });
      if (target === 'map') db.prepare("UPDATE city_settings SET value=?,updated_at=? WHERE key='map'").run('upload:' + up.id, now());
      else db.prepare('UPDATE city_buildings SET interior=?,updated_at=? WHERE id=?').run('upload:' + up.id, now(), target);
      audit(db, user.id, 'city_arte', target);
      sendJson(res, 200, { ok: true, id: up.id }); return true;
    }
    if (acao === 'importar') {
      const body = await readBody(req, 6 * MB);
      if (!body.multipart || !body.files?.file) fail(400, 'Envie um arquivo JSON, CSV ou Excel.');
      const buf = body.files.file.data, aplicar = body.fields?.aplicar === '1';
      let entrada, formato;
      const inicio = buf.subarray(0, 64).toString('utf8').replace(/^﻿/, '').trim();
      if (inicio.startsWith('{') || inicio.startsWith('[')) {
        formato = 'json';
        let j; try { j = JSON.parse(buf.toString('utf8').replace(/^﻿/, '')); } catch { fail(400, 'JSON inválido.'); }
        entrada = Array.isArray(j) ? j : j.perguntas || j.questions || [];
      } else {
        formato = buf.subarray(0, 4).toString('hex') === '504b0304' ? 'xlsx' : 'csv';
        try { entrada = linhasParaPerguntas(lerTabela(buf)); } catch { fail(400, 'Não consegui ler a planilha.'); }
      }
      if (!Array.isArray(entrada) || !entrada.length) fail(400, 'Nenhuma pergunta encontrada no arquivo.');
      if (entrada.length > 2000) fail(400, 'Arquivo grande demais (máximo 2.000 perguntas).');
      const relatorio = { formato, novas: 0, atualizadas: 0, iguais: 0, erros: [] };
      const preparadas = [];
      entrada.forEach((item, i) => {
        try {
          const id = text(item.id, 120) || ('imp.' + (text(item.key, 100) || newId().slice(0, 8)));
          if (!/^[\w.:\-]{2,120}$/.test(id)) throw Object.assign(new Error('Identificador inválido: ' + id), { status: 400 });
          const atual = db.prepare('SELECT * FROM city_questions WHERE id=?').get(id);
          const q = perguntaDeEntrada(db, item, atual ? rowToQ(atual) : null);
          const antes = atual ? JSON.stringify(perguntaDeEntrada(db, {}, rowToQ(atual))) : null;
          if (antes === JSON.stringify(q)) relatorio.iguais++; else if (atual) relatorio.atualizadas++; else relatorio.novas++;
          if (antes !== JSON.stringify(q)) preparadas.push([id, q]);
        } catch (e) { relatorio.erros.push(`Linha ${i + 1}: ${e.message}`); }
      });
      if (aplicar) {
        if (relatorio.erros.length) fail(400, 'Corrija os erros antes de aplicar: ' + relatorio.erros.slice(0, 5).join(' · '));
        db.exec('BEGIN IMMEDIATE');
        try { for (const [id, q] of preparadas) salvarPergunta(db, id, q, user.id, 'import'); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
        db.prepare('INSERT INTO city_imports(id,format,created,updated,skipped,actor_id,created_at) VALUES (?,?,?,?,?,?,?)').run(newId(), formato, relatorio.novas, relatorio.atualizadas, relatorio.iguais, user.id, now());
        audit(db, user.id, 'city_importar_banco', `${formato}:${relatorio.novas}+${relatorio.atualizadas}`);
      }
      sendJson(res, 200, { ok: true, aplicado: aplicar, ...relatorio }); return true;
    }
    const b = await readBody(req, 512 * 1024);
    if (acao === 'novo-predio') {
      const id = text(b.id, 60), name = text(b.name, 100), subtitle = text(b.subtitle, 120), guide = text(b.guide, 100), services = serviceIds(b.services);
      const x = Number(b.x), y = Number(b.y), w = Number(b.w), h = Number(b.h), entrance = pointList([b.entrance]), route = pointList(b.route || []);
      if (!/^[a-z0-9-]{3,60}$/.test(id) || !name || !subtitle || !guide || !services.length || !entrance || !route ||
        [x, y, w, h].some(v => !Number.isFinite(v)) || x < 0 || y < 0 || w < 3 || h < 3 || x + w > 100 || y + h > 100) fail(400, 'Dados do estabelecimento inválidos.');
      if (db.prepare('SELECT 1 FROM city_buildings WHERE id=?').get(id)) fail(409, 'Este estabelecimento já existe.');
      db.prepare(`INSERT INTO city_buildings(id,name,subtitle,guide,services_json,x,y,w,h,entrance_json,route_json,interior,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(id, name, subtitle, guide, JSON.stringify(services), x, y, w, h, JSON.stringify(b.entrance), JSON.stringify(route), 'sede.webp', now());
      audit(db, user.id, 'city_novo_predio', id); sendJson(res, 200, { ok: true, id }); return true;
    }
    if (acao === 'predio') {
      const id = text(b.id, 80), row = db.prepare('SELECT * FROM city_buildings WHERE id=?').get(id);
      if (!row) fail(404, 'Estabelecimento não encontrado.');
      const x = Number(b.x), y = Number(b.y), w = Number(b.w), h = Number(b.h);
      if ([x, y, w, h].some(v => !Number.isFinite(v)) || x < 0 || y < 0 || w < 3 || h < 3 || x + w > 100 || y + h > 100) fail(400, 'Área clicável inválida.');
      const entrance = Array.isArray(b.entrance) ? b.entrance.map(Number) : [];
      if (entrance.length !== 2 || entrance.some(v => !Number.isFinite(v) || v < 0 || v > 100)) fail(400, 'Entrada inválida.');
      const route = pointList(b.route === undefined ? json(row.route_json, []) : b.route);
      if (!route) fail(400, 'Trajetória inválida.');
      const name = b.name === undefined ? row.name : text(b.name, 100), subtitle = b.subtitle === undefined ? row.subtitle : text(b.subtitle, 120),
        guide = b.guide === undefined ? row.guide : text(b.guide, 100), services = b.services === undefined ? json(row.services_json, []) : serviceIds(b.services);
      if (!name || !subtitle || !guide || !services.length) fail(400, 'Dados do estabelecimento inválidos.');
      db.prepare('UPDATE city_buildings SET name=?,subtitle=?,guide=?,services_json=?,x=?,y=?,w=?,h=?,entrance_json=?,route_json=?,updated_at=? WHERE id=?')
        .run(name, subtitle, guide, JSON.stringify(services), x, y, w, h, JSON.stringify(entrance), JSON.stringify(route), now(), id);
      audit(db, user.id, 'city_predio', id); sendJson(res, 200, { ok: true }); return true;
    }
    if (acao === 'pergunta') {
      let id = text(b.id, 120);
      const atual = id ? db.prepare('SELECT * FROM city_questions WHERE id=?').get(id) : null;
      if (id && !atual && !/^[\w.:\-]{2,120}$/.test(id)) fail(400, 'Identificador inválido. Use letras, números, ponto ou hífen.');
      const q = perguntaDeEntrada(db, b, atual ? rowToQ(atual) : null);
      if (!id) id = (q.key && !db.prepare('SELECT 1 FROM city_questions WHERE id=?').get(q.key)) ? q.key : (q.building + '.' + newId().slice(0, 8));
      if (!q.position) q.position = (db.prepare('SELECT MAX(position) AS m FROM city_questions WHERE building_id=?').get(q.building)?.m || 0) + 10;
      db.exec('BEGIN IMMEDIATE');
      let version;
      try { version = salvarPergunta(db, id, q, user.id, 'admin'); audit(db, user.id, 'city_pergunta', id + ':v' + version); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
      sendJson(res, 200, { ok: true, id, version }); return true;
    }
    if (acao === 'pergunta-acao') {
      const id = text(b.id, 120), row = db.prepare('SELECT * FROM city_questions WHERE id=?').get(id);
      if (!row) fail(404, 'Pergunta não encontrada.');
      const stamp = now();
      if (b.action === 'desativar' || b.action === 'ativar') db.prepare('UPDATE city_questions SET active=?,updated_at=? WHERE id=?').run(b.action === 'ativar' ? 1 : 0, stamp, id);
      else if (b.action === 'excluir') db.prepare('UPDATE city_questions SET deleted_at=?,active=0,updated_at=? WHERE id=?').run(stamp, stamp, id);
      else if (b.action === 'restaurar') db.prepare('UPDATE city_questions SET deleted_at=NULL,updated_at=? WHERE id=?').run(stamp, id);
      else if (b.action === 'duplicar') {
        const q = rowToQ(row), novo = id.replace(/(\.copia\d*)?$/, '') + '.copia' + Math.floor(Math.random() * 1000);
        salvarPergunta(db, novo, { ...perguntaDeEntrada(db, {}, q), key: novo, position: q.position + 1, active: false }, user.id, 'admin');
        audit(db, user.id, 'city_pergunta_duplicar', id + '>' + novo); sendJson(res, 200, { ok: true, id: novo }); return true;
      } else if (b.action === 'mover') {
        const destino = text(b.building, 80);
        if (!db.prepare('SELECT 1 FROM city_buildings WHERE id=?').get(destino)) fail(400, 'Estabelecimento inválido.');
        const q = rowToQ(row);
        const pos = (db.prepare('SELECT MAX(position) AS m FROM city_questions WHERE building_id=?').get(destino)?.m || 0) + 10;
        salvarPergunta(db, id, { ...perguntaDeEntrada(db, {}, q), building: destino, position: pos }, user.id, 'admin');
      } else fail(400, 'Ação inválida.');
      audit(db, user.id, 'city_pergunta_' + b.action, id);
      sendJson(res, 200, { ok: true }); return true;
    }
    if (acao === 'reordenar') {
      const building = text(b.building, 80), ids = Array.isArray(b.ids) ? b.ids.map(x => text(x, 120)) : [];
      if (!ids.length || ids.length > 1000) fail(400, 'Lista inválida.');
      db.exec('BEGIN IMMEDIATE');
      try { ids.forEach((id, i) => db.prepare("UPDATE city_questions SET position=?,updated_at=?,origin=CASE WHEN origin='v2' THEN 'v2-editada' ELSE origin END WHERE id=? AND building_id=?").run((i + 1) * 10, now(), id, building)); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
      audit(db, user.id, 'city_reordenar', building + ':' + ids.length);
      sendJson(res, 200, { ok: true }); return true;
    }
    if (acao === 'simular') {
      // jornada de mentira: serviços e respostas escolhidos pela Mary, sem gravar nada
      const services = serviceIds(b.services), bs = buildings(db), todas = questions(db).map(motor.normalizar);
      const respostas = {};
      for (const [k, v] of Object.entries(b.answers || {}).slice(0, 200)) { const q = todas.find(x => x.key === k); if (q) respostas[q.id] = { value: v, updatedAt: now(), key: k }; }
      const j = motor.jornada(todas, respostas, { services, mode: b.mode === 'detalhado' ? 'detalhado' : 'rapido', buildings: bs });
      const prog = motor.progresso(j.perguntas, respostas, bs);
      const porPredio = bs.filter(x => x.services.some(s => services.includes(s))).map(x => ({ id: x.id, name: x.name,
        questions: j.perguntas.filter(q => q.building === x.id).map(q => ({ id: q.id, key: q.key, prompt: q.prompt, type: q.type, inMode: q.inMode, conditional: Boolean(q.condition || q.segments.length || q.depends.length), reused: Boolean(q.reused) })) }));
      sendJson(res, 200, { ok: true, buildings: porPredio, total: j.perguntas.length, inMode: j.perguntas.filter(q => q.inMode).length, minutes: prog.minutes, segmento: j.segmento }); return true;
    }
    if (acao === 'complemento') {
      const p = requireProject(db, user, text(b.projectId, 100)), message = text(b.message, 1000);
      if (!message) fail(400, 'Escreva o que precisa ser complementado.');
      const questionId = text(b.questionId, 120) || null, building = text(b.building, 80) || (questionId ? db.prepare('SELECT building_id FROM city_questions WHERE id=?').get(questionId)?.building_id : null);
      if (!building || !db.prepare('SELECT 1 FROM city_buildings WHERE id=?').get(building)) fail(400, 'Escolha o estabelecimento.');
      db.prepare("INSERT INTO city_requests(id,project_id,question_id,building_id,message,status,created_by,created_at) VALUES (?,?,?,?,?,'aberto',?,?)").run(newId(), p.row.id, questionId, building, message, user.id, now());
      upsertStage(p.row.id, building, 'aguardando_informacao', user.id);
      if (p.row.client_id) notificar(db, p.row.client_id, 'A MA RY pediu um complemento na cidade', message, p.row.id);
      audit(db, user.id, 'city_complemento', p.row.id + ':' + building);
      sendJson(res, 200, { ok: true }); return true;
    }
    if (acao === 'evidencia') {
      const p = requireProject(db, user, text(b.projectId, 100)), questionId = text(b.questionId, 120);
      const ev = ['comprovado', 'dados', 'acho', 'observo'].includes(b.evidence) ? b.evidence : null;
      if (!ev) fail(400, 'Evidência inválida.');
      const r = db.prepare('UPDATE city_answers SET evidence=?, validation_state=? WHERE project_id=? AND question_id=?').run(ev, ev === 'comprovado' ? 'validada' : 'pendente', p.row.id, questionId);
      if (!r.changes) fail(404, 'Resposta não encontrada.');
      audit(db, user.id, 'city_evidencia', p.row.id + ':' + questionId + ':' + ev);
      sendJson(res, 200, { ok: true }); return true;
    }
    if (acao === 'nota') {
      const p = requireProject(db, user, text(b.projectId, 100)), t = text(b.text, 1000);
      const kind = ['recomendacao', 'hipotese'].includes(b.kind) ? b.kind : null;
      if (!kind || !t) fail(400, 'Escolha o tipo e escreva a nota.');
      db.prepare("INSERT INTO city_insights(id,project_id,kind,building_id,text,origin,status,created_by,created_at) VALUES (?,?,?,?,?,'mary','validada',?,?)").run(newId(), p.row.id, kind, text(b.building, 80) || null, t, user.id, now());
      audit(db, user.id, 'city_nota', p.row.id + ':' + kind);
      sendJson(res, 200, { ok: true }); return true;
    }
    if (acao === 'validar') {
      const p = requireProject(db, user, text(b.projectId, 100)), building = text(b.building, 80);
      if (!db.prepare('SELECT 1 FROM city_buildings WHERE id=?').get(building)) fail(400, 'Estabelecimento inválido.');
      const state = ['concluido', 'aguardando_informacao', 'em_andamento'].includes(b.state) ? b.state : null;
      if (!state) fail(400, 'Estado inválido.');
      if (state === 'concluido') {
        const pb = snapshot(db, p, true).progress.byBuilding[building];
        if (pb && pb.done < pb.required) fail(409, 'Há respostas necessárias pendentes neste local.');
      }
      upsertStage(p.row.id, building, state, user.id);
      audit(db, user.id, 'city_validar', p.row.id + ':' + building + ':' + state);
      sendJson(res, 200, { ok: true }); return true;
    }
    fail(404, 'Ação não encontrada.');
  }
}

/** Para a Central MA RY OS: respostas do briefing de um projeto, com origem e data (somente leitura). */
export function cityPerfil(db, projectId) {
  const project = loadProject(db, projectId);
  if (!project) return null;
  const d = dossier(db, project, true);
  const respostas = [];
  for (const s of d.sections) for (const e of s.entries) if (e.drawer !== 'pendencias') respostas.push({ local: e.building, pergunta: e.question, resposta: e.answer, especial: e.special, origem: e.source || 'cliente (The Mary City)', atualizado: e.updatedAt, gaveta: e.drawer, chave: e.key });
  return { progresso: d.progress, respostas, pendencias: (d.drawers.pendencias || []).length, aviso: d.note };
}
