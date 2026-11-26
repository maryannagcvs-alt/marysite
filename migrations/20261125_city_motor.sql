-- MA RY City · motor de perguntas v2 (25/11/2026)
-- As colunas novas de city_questions, city_answers e city_answer_history são criadas em src/city.js
-- (verificando PRAGMA table_info), porque o SQLite não aceita "ADD COLUMN IF NOT EXISTS".

-- preferências do cliente por projeto: modo rápido ou detalhado, onde parou
CREATE TABLE IF NOT EXISTS city_project_prefs (
 project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
 mode TEXT NOT NULL DEFAULT 'rapido', last_building TEXT, last_question TEXT,
 submitted_at TEXT, updated_at TEXT NOT NULL
);

-- pedidos de complemento que a Mary faz ao cliente
CREATE TABLE IF NOT EXISTS city_requests (
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 question_id TEXT, building_id TEXT, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'aberto',
 created_by TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL, resolved_at TEXT
);
CREATE INDEX IF NOT EXISTS city_requests_project ON city_requests(project_id, status);

-- interpretações (IA ou Mary), hipóteses e recomendações do dossiê; nunca viram fato sem validação
CREATE TABLE IF NOT EXISTS city_insights (
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 kind TEXT NOT NULL, building_id TEXT, text TEXT NOT NULL, origin TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'proposta', created_by TEXT REFERENCES users(id), created_at TEXT NOT NULL,
 reviewed_by TEXT REFERENCES users(id), reviewed_at TEXT
);
CREATE INDEX IF NOT EXISTS city_insights_project ON city_insights(project_id, kind);

-- registro das importações de banco de perguntas (JSON, CSV ou planilha)
CREATE TABLE IF NOT EXISTS city_imports (
 id TEXT PRIMARY KEY, format TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL,
 skipped INTEGER NOT NULL, actor_id TEXT REFERENCES users(id), created_at TEXT NOT NULL
);
