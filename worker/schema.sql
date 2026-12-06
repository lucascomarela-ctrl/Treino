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

-- 04/12/2026: amostras cruas do Apple Saúde enviadas pelo Atalho do iPhone (o app resume por dia).
CREATE TABLE IF NOT EXISTS amostras (
  id         TEXT PRIMARY KEY,   -- tipo|inicio|fonte|valor(só sono)
  tipo       TEXT NOT NULL,      -- passos, kcalAtiva, kcalRepouso, exercicioMin, km, fcRepouso, vfc, vo2max, peso, gorduraPct, massaMagra, sono, treinos
  inicio     TEXT NOT NULL,      -- ISO 8601 do Atalho (ex.: 2026-12-04T07:00:00-03:00)
  fim        TEXT,
  valor      TEXT,               -- como veio (pode ter vírgula; sono vem como texto: Núcleo, Profundo, REM...)
  fonte      TEXT,
  extra      TEXT,               -- JSON (treinos: tipo, kcal, duracao, fcMedia)
  recebidoEm TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_amostras_inicio ON amostras (inicio);
CREATE TABLE IF NOT EXISTS bruto (id INTEGER PRIMARY KEY, corpo TEXT, recebidoEm TEXT);

-- 05/12/2026: todos os dados do app (treinos, medidas, plano, saúde resumida) guardados na nuvem.
-- Cada gravação é uma versão; o JSON é partido em pedaços de 500 mil caracteres. Ficam as 10 últimas versões.
CREATE TABLE IF NOT EXISTS dados_partes (versao INTEGER NOT NULL, parte INTEGER NOT NULL, conteudo TEXT NOT NULL, PRIMARY KEY (versao, parte));
CREATE TABLE IF NOT EXISTS dados_versoes (versao INTEGER PRIMARY KEY, partes INTEGER NOT NULL, gravadoEm TEXT NOT NULL, aparelho TEXT, resumo TEXT);
-- carga pendente (05/12/2026): o navegador deposita, só um pedido com a senha aplica (confere o hash)
CREATE TABLE IF NOT EXISTS pendente_partes (parte INTEGER PRIMARY KEY, conteudo TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pendente_meta (id INTEGER PRIMARY KEY, partes INTEGER NOT NULL, hash TEXT NOT NULL, recebidoEm TEXT NOT NULL);

-- 05/12/2026: contas (Supabase Auth do Jardim Digital) ligadas a este Treino. Ver /conta/vincular no worker.js.
CREATE TABLE IF NOT EXISTS contas (
  uid      TEXT PRIMARY KEY,   -- id do usuário no Supabase Auth
  email    TEXT,
  criadoEm TEXT NOT NULL
);
