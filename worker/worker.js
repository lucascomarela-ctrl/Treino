/*
 * Treino — Cloudflare Worker.
 *  POST /saude   (Authorization: Bearer TOKEN_SAUDE)  ← Atalho do iPhone grava os dados do Apple Saúde no D1
 *  GET  /saude?desde=AAAA-MM-DD                       → o app busca o que chegou
 *  POST /laudo   {imagem: base64 jpeg}                → Claude Haiku 5.5 lê o laudo de bioimpedância
 *  GET  /        → saúde do serviço
 * Segredos: TOKEN_SAUDE, ANTHROPIC_API_KEY. Banco: D1 ligado como DB (ver wrangler.toml e schema.sql).
 */
const MODELO = 'claude-haiku-5-5';
const ORIGENS = ['https://lucascomarela-ctrl.github.io', 'http://localhost', 'null']; // GitHub Pages do app

const LISTAS = ['peso', 'gorduraPct', 'massaMagra', 'fcRepouso', 'vfc', 'vo2max', 'passos', 'energiaAtiva', 'sono'];

function cors(req) {
  const o = req.headers.get('Origin') || 'null';
  const ok = ORIGENS.some((x) => o === x || o.startsWith(x + ':'));
  return {
    'Access-Control-Allow-Origin': ok ? o : ORIGENS[0],
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  };
}
const json = (req, obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } });

// Número que pode vir com vírgula do Atalhos em português.
function num(v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (v == null) return null;
  let s = String(v).trim().replace(/\s/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return isFinite(n) ? n : null;
}

async function receberSaude(req, env) {
  const auth = req.headers.get('Authorization') || '';
  if (!env.TOKEN_SAUDE || auth !== 'Bearer ' + env.TOKEN_SAUDE) return json(req, { erro: 'não autorizado' }, 401);
  const corpo = await req.json();
  const linhas = [];
  for (const tipo of LISTAS) {
    for (const r of corpo[tipo] || []) {
      const valor = num(r.valor);
      if (valor == null || !r.data) continue;
      const dia = String(r.data).slice(0, 10);
      linhas.push({ id: `${tipo}-${dia}`, tipo, data: dia, valor, detalhe: null });
    }
  }
  for (const t of corpo.treinos || []) {
    if (!t.inicio) continue;
    const min = t.fim ? Math.round((new Date(t.fim) - new Date(t.inicio)) / 60000) : num(t.minutos);
    linhas.push({ id: `treinoWatch-${t.inicio}`, tipo: 'treinoWatch', data: String(t.inicio).slice(0, 16), valor: min,
      detalhe: JSON.stringify({ tipo: t.tipo || null, kcal: num(t.kcal), fcMedia: num(t.fcMedia) }) });
  }
  const agora = new Date().toISOString();
  const stmt = env.DB.prepare(
    'INSERT INTO saude (id, tipo, data, valor, detalhe, recebidoEm) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ' +
    'ON CONFLICT(id) DO UPDATE SET valor = excluded.valor, detalhe = excluded.detalhe, recebidoEm = excluded.recebidoEm'
  );
  if (linhas.length) await env.DB.batch(linhas.map((l) => stmt.bind(l.id, l.tipo, l.data, l.valor, l.detalhe, agora)));
  return json(req, { ok: true, gravados: linhas.length });
}

async function enviarSaude(req, env, url) {
  const desde = url.searchParams.get('desde') || '2000-01-01';
  const { results } = await env.DB.prepare('SELECT tipo, data, valor, detalhe FROM saude WHERE recebidoEm >= ?1 OR data >= ?1 ORDER BY data').bind(desde).all();
  return json(req, { registros: results.map((r) => ({ ...r, detalhe: r.detalhe ? JSON.parse(r.detalhe) : null })) });
}

async function lerLaudo(req, env) {
  const { imagem } = await req.json();
  if (!imagem || imagem.length > 2_000_000) return json(req, { erro: 'imagem ausente ou grande demais' }, 400);
  if (!env.ANTHROPIC_API_KEY) return json(req, { demo: true, peso: 78.2, gorduraPct: 20.8, massaMagra: 61.9, massaMuscular: 35.1, aguaPct: 55.4, gorduraVisceral: 8, tmb: 1745, imc: 24.1 });
  const prompt =
    'Esta é a foto de um laudo de bioimpedância (InBody ou similar) ou da tela do app de uma balança. ' +
    'Extraia só o que estiver escrito, sem estimar. Responda apenas JSON com as chaves: ' +
    'data (AAAA-MM-DD ou null), peso (kg), gorduraPct (%), massaGorda (kg), massaMagra (kg), massaMuscular (kg de massa muscular esquelética), ' +
    'aguaPct (%), gorduraVisceral (nível), tmb (kcal), imc. Use null no que não aparecer. Números com ponto decimal.';
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODELO, max_tokens: 400,
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imagem } },
        { type: 'text', text: prompt },
      ] }],
    }),
  });
  if (!r.ok) return json(req, { erro: 'IA respondeu ' + r.status }, 502);
  const out = await r.json();
  const texto = (out.content || []).map((c) => c.text || '').join('');
  const m = texto.match(/\{[\s\S]*\}/);
  if (!m) return json(req, { erro: 'resposta sem JSON' }, 502);
  return json(req, JSON.parse(m[0]));
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    try {
      if (url.pathname === '/saude' && req.method === 'POST') return await receberSaude(req, env);
      if (url.pathname === '/saude' && req.method === 'GET') return await enviarSaude(req, env, url);
      if (url.pathname === '/laudo' && req.method === 'POST') return await lerLaudo(req, env);
      if (url.pathname === '/') return json(req, { app: 'treino', ok: true });
      return json(req, { erro: 'rota não encontrada' }, 404);
    } catch (e) {
      return json(req, { erro: String(e.message || e) }, 500);
    }
  },
  // v0.3: resumo semanal no domingo 20h (Brasília = 23h UTC). Ver docs/ROADMAP.md.
  async scheduled(evento, env, ctx) {},
};
