CREATE TABLE IF NOT EXISTS city_buildings (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, subtitle TEXT NOT NULL, guide TEXT NOT NULL,
 services_json TEXT NOT NULL, x REAL NOT NULL, y REAL NOT NULL, w REAL NOT NULL, h REAL NOT NULL,
 entrance_json TEXT NOT NULL, route_json TEXT NOT NULL DEFAULT '[]', interior TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS city_questions (
 id TEXT PRIMARY KEY, building_id TEXT NOT NULL REFERENCES city_buildings(id),
 version INTEGER NOT NULL DEFAULT 1, position INTEGER NOT NULL, prompt TEXT NOT NULL,
 help TEXT NOT NULL DEFAULT '', type TEXT NOT NULL, options_json TEXT NOT NULL DEFAULT 'null',
 condition_json TEXT NOT NULL DEFAULT 'null', services_json TEXT NOT NULL,
 required INTEGER NOT NULL DEFAULT 1, active INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS city_questions_building ON city_questions(building_id, position);
CREATE TABLE IF NOT EXISTS city_question_versions (
 question_id TEXT NOT NULL, version INTEGER NOT NULL, snapshot_json TEXT NOT NULL,
 changed_at TEXT NOT NULL, changed_by TEXT, PRIMARY KEY(question_id, version)
);
CREATE TABLE IF NOT EXISTS city_answers (
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 client_id TEXT REFERENCES users(id), question_id TEXT NOT NULL REFERENCES city_questions(id),
 question_version INTEGER NOT NULL, building_id TEXT NOT NULL, service_ids_json TEXT NOT NULL,
 answer_json TEXT NOT NULL, actor_id TEXT NOT NULL REFERENCES users(id),
 source TEXT NOT NULL DEFAULT 'cliente', validation_state TEXT NOT NULL DEFAULT 'pendente',
 answered_at TEXT NOT NULL, PRIMARY KEY(project_id, question_id)
);
CREATE INDEX IF NOT EXISTS city_answers_project ON city_answers(project_id, building_id);
CREATE TABLE IF NOT EXISTS city_answer_history (
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 client_id TEXT REFERENCES users(id), question_id TEXT NOT NULL, question_version INTEGER NOT NULL,
 building_id TEXT NOT NULL, service_ids_json TEXT NOT NULL, answer_json TEXT NOT NULL,
 actor_id TEXT NOT NULL REFERENCES users(id), source TEXT NOT NULL,
 validation_state TEXT NOT NULL, answered_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS city_answer_history_project ON city_answer_history(project_id, answered_at);
CREATE TABLE IF NOT EXISTS city_attachments (
 upload_id TEXT PRIMARY KEY REFERENCES uploads(id), project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 client_id TEXT REFERENCES users(id), question_id TEXT NOT NULL REFERENCES city_questions(id), created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS city_attachments_project ON city_attachments(project_id,question_id);
CREATE TABLE IF NOT EXISTS city_stage_state (
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 building_id TEXT NOT NULL REFERENCES city_buildings(id), state TEXT NOT NULL,
 updated_at TEXT NOT NULL, actor_id TEXT NOT NULL REFERENCES users(id),
 PRIMARY KEY(project_id, building_id)
);
CREATE TABLE IF NOT EXISTS city_settings (
 key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL
);
