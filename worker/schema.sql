-- D1 do Treino. Aplicar com: wrangler d1 execute treino --remote --file=worker/schema.sql
CREATE TABLE IF NOT EXISTS saude (
  id         TEXT PRIMARY KEY,   -- tipo-data (ex.: peso-2026-12-02) ou treinoWatch-<inicio>
  tipo       TEXT NOT NULL,      -- peso, gorduraPct, massaMagra, fcRepouso, vfc, vo2max, passos, energiaAtiva, sono, treinoWatch
  data       TEXT NOT NULL,
  valor      REAL,
  detalhe    TEXT,               -- JSON (treinoWatch: tipo, kcal, fcMedia)
  recebidoEm TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_saude_data ON saude (data);
CREATE INDEX IF NOT EXISTS idx_saude_recebido ON saude (recebidoEm);

-- v0.3: espelho para sincronizar aparelhos (último a gravar vence).
CREATE TABLE IF NOT EXISTS espelho (
  store        TEXT NOT NULL,
  id           TEXT NOT NULL,
  json         TEXT NOT NULL,
  atualizadoEm TEXT NOT NULL,
  PRIMARY KEY (store, id)
);
