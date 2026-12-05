/*
 * Treino — Cloudflare Worker.
 *  POST /saude         (Authorization: Bearer TOKEN_SAUDE)  ← Atalho do iPhone grava as amostras do Apple Saúde no D1
 *  GET  /saude?desde=   (mesmo token)                        → o app busca as amostras
 *  GET  /saude/ultimo   (mesmo token)                        → último envio cru, para conferir o Atalho
 *  POST /laudo   {imagem: base64 jpeg}                → Claude Haiku 5.5 lê o laudo de bioimpedância
 *  GET  /        → saúde do serviço
 * Segredos: TOKEN_SAUDE, ANTHROPIC_API_KEY. Banco: D1 ligado como DB (ver wrangler.toml e schema.sql).
 */
const MODELO = 'claude-haiku-5-5';
const ORIGENS = ['https://lucascomarela-ctrl.github.io', 'http://localhost', 'null']; // GitHub Pages do app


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

/* ---------- Apple Saúde pelo Atalho do iPhone ----------
   O Atalho manda, para cada dado, listas paralelas (uma linha por amostra):
     <chave>_inicio, <chave>_fim, <chave>_valor, <chave>_fonte  (texto com quebras de linha ou lista JSON)
   Chaves: passos, kcalAtiva, kcalRepouso, exercicioMin, km (agrupadas por dia no Atalho),
           fcRepouso, vfc, vo2max, peso, gorduraPct, massaMagra, sono,
           treinos (extras: treinos_tipo, treinos_kcal, treinos_duracao, treinos_fcMedia).
   Cada amostra vira uma linha em `amostras` (id = chave|início|fonte|valor do sono), sem duplicar. */
const CHAVES = ['passos', 'kcalAtiva', 'kcalRepouso', 'exercicioMin', 'km', 'fcRepouso', 'vfc', 'vo2max', 'peso', 'gorduraPct', 'massaMagra', 'sono', 'treinos'];
const lista = (v) => {
  if (v == null) return [];
  if (Array.isArray(v)) return v.map((x) => (x == null ? '' : String(x).trim()));
  return String(v).split(/\r?\n/).map((x) => x.trim());
};
async function autorizado(req, env) {
  const auth = req.headers.get('Authorization') || '';
  return !!env.TOKEN_SAUDE && auth === 'Bearer ' + env.TOKEN_SAUDE;
}
async function receberSaude(req, env) {
  if (!(await autorizado(req, env))) return json(req, { erro: 'não autorizado' }, 401);
  const texto = await req.text();
  let corpo;
  try { corpo = JSON.parse(texto); } catch { return json(req, { erro: 'corpo não é JSON' }, 400); }
  // aceita "passos-valor" (hífen) igual a "passos_valor"
  corpo = Object.fromEntries(Object.entries(corpo).map(([k, v]) => [k.trim().replace(/-/g, "_"), v]));
  const agora = new Date().toISOString();
  // guarda o último envio cru (ajuda a conferir o Atalho na primeira vez)
  await env.DB.prepare('INSERT INTO bruto (id, corpo, recebidoEm) VALUES (1, ?1, ?2) ON CONFLICT(id) DO UPDATE SET corpo = excluded.corpo, recebidoEm = excluded.recebidoEm')
    .bind(texto.slice(0, 200000), agora).run();
  const linhas = [];
  const contagem = {};
  for (const k of CHAVES) {
    const ini = lista(corpo[k + '_inicio']);
    if (!ini.length) continue;
    const fim = lista(corpo[k + '_fim']), val = lista(corpo[k + '_valor']), fon = lista(corpo[k + '_fonte']);
    const extra = {};
    for (const x of ['tipo', 'kcal', 'duracao', 'fcMedia', 'km']) { const l = lista(corpo[k + '_' + x]); if (l.length) extra[x] = l; }
    ini.forEach((i, n) => {
      if (!i) return;
      const ex = {};
      for (const x in extra) if (extra[x][n]) ex[x] = extra[x][n];
      const valor = val[n] || '';
      if (!valor && k !== 'treinos') return;
      const fonte = fon[n] || '';
      const id = [k, i, fonte, k === 'sono' ? valor : ''].join('|');
      linhas.push([id, k, i, fim[n] || '', valor, fonte, Object.keys(ex).length ? JSON.stringify(ex) : null, agora]);
      contagem[k] = (contagem[k] || 0) + 1;
    });
  }
  const stmt = env.DB.prepare(
    'INSERT INTO amostras (id, tipo, inicio, fim, valor, fonte, extra, recebidoEm) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8) ' +
    'ON CONFLICT(id) DO UPDATE SET fim = excluded.fim, valor = excluded.valor, extra = excluded.extra, recebidoEm = excluded.recebidoEm'
  );
  for (let i = 0; i < linhas.length; i += 50) await env.DB.batch(linhas.slice(i, i + 50).map((l) => stmt.bind(...l)));
  const exemplo = {};
  for (const l of linhas) if (!exemplo[l[1]]) exemplo[l[1]] = { inicio: l[2], fim: l[3], valor: l[4], fonte: l[5] };
  return json(req, { ok: true, gravados: linhas.length, porTipo: contagem, exemplo });
}
// O app pede as amostras dos dias a partir de `desde` (AAAA-MM-DD). Também pede token: é dado de saúde.
async function enviarSaude(req, env, url) {
  if (!(await autorizado(req, env))) return json(req, { erro: 'não autorizado' }, 401);
  const desde = url.searchParams.get('desde') || '2000-01-01';
  const { results } = await env.DB.prepare('SELECT tipo, inicio, fim, valor, fonte, extra FROM amostras WHERE inicio >= ?1 ORDER BY inicio').bind(desde).all();
  const ult = await env.DB.prepare('SELECT MAX(recebidoEm) AS m FROM amostras').first();
  return json(req, { ultimoEnvio: ult ? ult.m : null, amostras: results.map((r) => ({ ...r, extra: r.extra ? JSON.parse(r.extra) : null })) });
}
async function ultimoEnvio(req, env) {
  if (!(await autorizado(req, env))) return json(req, { erro: 'não autorizado' }, 401);
  const r = await env.DB.prepare('SELECT corpo, recebidoEm FROM bruto WHERE id = 1').first();
  return new Response(r ? `recebido em ${r.recebidoEm}\n\n${r.corpo}` : 'nada recebido ainda', { headers: { 'Content-Type': 'text/plain; charset=utf-8', ...cors(req) } });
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


/* 05/12/2026: dados do app na nuvem (mesmo token do Saúde).
   GET  /dados            → {versao, gravadoEm, dados} da versão atual (ou {vazio:true})
   GET  /dados/versoes    → lista das últimas versões (para restaurar)
   GET  /dados?versao=N   → uma versão antiga
   POST /dados {dados, base, aparelho} → grava nova versão. Se `base` não for a versão atual, responde 409
        com a versão atual, para o aparelho juntar antes de gravar (não apaga treino feito em outro aparelho). */
const PEDACO = 400000;
async function versaoAtual(env) {
  return await env.DB.prepare('SELECT versao, partes, gravadoEm FROM dados_versoes ORDER BY versao DESC LIMIT 1').first();
}
async function lerVersao(env, v) {
  const { results } = await env.DB.prepare('SELECT conteudo FROM dados_partes WHERE versao = ?1 ORDER BY parte').bind(v.versao).all();
  return JSON.parse(results.map((r) => r.conteudo).join(''));
}
async function enviarDados(req, env, url) {
  if (!(await autorizado(req, env))) return json(req, { erro: 'não autorizado' }, 401);
  const pedida = url.searchParams.get('versao');
  const v = pedida
    ? await env.DB.prepare('SELECT versao, partes, gravadoEm FROM dados_versoes WHERE versao = ?1').bind(+pedida).first()
    : await versaoAtual(env);
  if (!v) return json(req, { vazio: true });
  return json(req, { versao: v.versao, gravadoEm: v.gravadoEm, dados: await lerVersao(env, v) });
}
async function listarVersoes(req, env) {
  if (!(await autorizado(req, env))) return json(req, { erro: 'não autorizado' }, 401);
  const { results } = await env.DB.prepare('SELECT versao, gravadoEm, aparelho, resumo FROM dados_versoes ORDER BY versao DESC').all();
  return json(req, { versoes: results.map((r) => ({ ...r, resumo: r.resumo ? JSON.parse(r.resumo) : null })) });
}
async function receberDados(req, env) {
  if (!(await autorizado(req, env))) return json(req, { erro: 'não autorizado' }, 401);
  let corpo;
  try { corpo = await req.json(); } catch { return json(req, { erro: 'corpo não é JSON' }, 400); }
  const d = corpo && corpo.dados;
  if (!d || !Array.isArray(d.sessions)) return json(req, { erro: 'dados sem sessions' }, 400);
  const atual = await versaoAtual(env);
  const base = corpo.base == null ? null : +corpo.base;
  if (atual && base !== atual.versao) {
    return json(req, { conflito: true, versao: atual.versao, gravadoEm: atual.gravadoEm, dados: await lerVersao(env, atual) }, 409);
  }
  const texto = JSON.stringify(d);
  const nova = (atual ? atual.versao : 0) + 1;
  const agora = new Date().toISOString();
  const partes = [];
  for (let i = 0; i < texto.length; i += PEDACO) partes.push(texto.slice(i, i + PEDACO));
  const resumo = JSON.stringify({ sessoes: d.sessions.length, medidas: (d.measures || []).length, bytes: texto.length });
  const ins = env.DB.prepare('INSERT INTO dados_partes (versao, parte, conteudo) VALUES (?1, ?2, ?3)');
  await env.DB.batch([
    ...partes.map((p, i) => ins.bind(nova, i, p)),
    env.DB.prepare('INSERT INTO dados_versoes (versao, partes, gravadoEm, aparelho, resumo) VALUES (?1, ?2, ?3, ?4, ?5)')
      .bind(nova, partes.length, agora, String(corpo.aparelho || '').slice(0, 80), resumo),
  ]);
  // guarda só as 10 últimas versões
  await env.DB.batch([
    env.DB.prepare('DELETE FROM dados_partes WHERE versao <= ?1').bind(nova - 10),
    env.DB.prepare('DELETE FROM dados_versoes WHERE versao <= ?1').bind(nova - 10),
  ]);
  return json(req, { ok: true, versao: nova, gravadoEm: agora });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    try {
      if (url.pathname === '/saude' && req.method === 'POST') return await receberSaude(req, env);
      if (url.pathname === '/saude' && req.method === 'GET') return await enviarSaude(req, env, url);
      if (url.pathname === '/saude/ultimo' && req.method === 'GET') return await ultimoEnvio(req, env);
      if (url.pathname === '/dados' && req.method === 'GET') return await enviarDados(req, env, url);
      if (url.pathname === '/dados' && req.method === 'POST') return await receberDados(req, env);
      if (url.pathname === '/dados/versoes' && req.method === 'GET') return await listarVersoes(req, env);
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
