/*
 * Treino — Cloudflare Worker.
 *  POST /saude         (Authorization: Bearer TOKEN_SAUDE)  ← Atalho do iPhone grava as amostras do Apple Saúde no D1
 *  GET  /saude?desde=   (mesmo token)                        → o app busca as amostras
 *  GET  /saude/ultimo   (mesmo token)                        → último envio cru, para conferir o Atalho
 *  POST /laudo   {imagem: base64 jpeg}                → Claude Haiku 5.5 lê o laudo de bioimpedância
 *  GET  /        → saúde do serviço
 *  Conta única (05/12/2026): as rotas com senha também aceitam a sessão da conta do Jardim Digital (Supabase Auth),
 *  desde que a conta tenha sido ligada a este Treino:
 *  POST /conta/vincular {sessao}  (Authorization: Bearer TOKEN_SAUDE)  → liga a conta (prova que é o dono: tem a senha)
 *  GET  /conta                    (Authorization: Bearer <sessão>)     → {vinculada, email}
 *  O Atalho do iPhone continua com o TOKEN_SAUDE (atalho não faz login).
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
/* ---------- quem pode entrar: a senha do Atalho ou uma conta ligada ----------
   A sessão é conferida no servidor de contas (função "ia" do Jardim, rota conta/sessao) e guardada por 5 minutos
   na memória. Conta ligada = linha na tabela `contas` do D1. */
const CONTAS_URL = 'https://jlsgozzuoakjfiqzatid.supabase.co/functions/v1/ia';
const MAX_CONTAS = 3;
const sessoes = new Map(); // sessão → { uid, email, ate }
const bearer = (req) => (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
const temSenha = (req, env) => !!env.TOKEN_SAUDE && bearer(req) === env.TOKEN_SAUDE;
async function conferirSessao(env, sessao) {
  if (!sessao || sessao.split('.').length !== 3) return null; // sessão do Supabase é um JWT
  const g = sessoes.get(sessao);
  if (g && g.ate > Date.now()) return g;
  const r = await fetch((env.CONTAS_URL || CONTAS_URL).replace(/\/+$/, '') + '/conta/sessao', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sessao }, body: '{}' });
  if (!r.ok) return null;
  const j = await r.json().catch(() => null);
  if (!j || !j.uid) return null;
  if (sessoes.size > 200) sessoes.clear();
  const u = { uid: j.uid, email: j.email || '', ate: Date.now() + 5 * 60000 };
  sessoes.set(sessao, u);
  return u;
}
async function contaLigada(env, uid) {
  return !!(await env.DB.prepare('SELECT uid FROM contas WHERE uid = ?1').bind(uid).first());
}
async function autorizado(req, env) {
  if (temSenha(req, env)) return true;
  const u = await conferirSessao(env, bearer(req)).catch(() => null);
  return !!u && (await contaLigada(env, u.uid));
}
// Liga a conta ao Treino. Só quem tem a senha do servidor pode ligar.
async function vincularConta(req, env) {
  if (!temSenha(req, env)) return json(req, { erro: 'não autorizado' }, 401);
  const corpo = await req.json().catch(() => ({}));
  const u = await conferirSessao(env, String(corpo.sessao || ''));
  if (!u) return json(req, { erro: 'sessão da conta inválida ou expirada' }, 400);
  if (!(await contaLigada(env, u.uid))) {
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM contas').first();
    if (n && n.n >= MAX_CONTAS) return json(req, { erro: 'limite de contas ligadas atingido' }, 403);
    await env.DB.prepare('INSERT INTO contas (uid, email, criadoEm) VALUES (?1, ?2, ?3)').bind(u.uid, u.email, new Date().toISOString()).run();
  }
  return json(req, { ok: true, vinculada: true, email: u.email });
}
async function verConta(req, env) {
  const u = await conferirSessao(env, bearer(req));
  if (!u) return json(req, { erro: 'não autorizado' }, 401);
  return json(req, { vinculada: await contaLigada(env, u.uid), email: u.email });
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
  return json(req, await gravarVersao(env, atual, d, corpo.aparelho));
}
async function gravarVersao(env, atual, d, aparelho) {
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
      .bind(nova, partes.length, agora, String(aparelho || '').slice(0, 80), resumo),
  ]);
  // guarda só as 10 últimas versões
  await env.DB.batch([
    env.DB.prepare('DELETE FROM dados_partes WHERE versao <= ?1').bind(nova - 10),
    env.DB.prepare('DELETE FROM dados_versoes WHERE versao <= ?1').bind(nova - 10),
  ]);
  return { ok: true, versao: nova, gravadoEm: agora, resumo: JSON.parse(resumo) };
}

/* ---------- Carga pendente ----------
   POST /pendente  (sem senha, até 5 MB)  → guarda UM pacote {sessions, measures, plan, saude...} esperando aplicação.
   POST /pendente/aplicar {hash} (com senha) → confere o SHA-256 do pacote (até 2 h de idade), JUNTA com a versão
        atual (sessões por id ou dia+treino, medidas por id/data, Saúde por dia) e grava nova versão. Apaga o pacote.
   Assim uma carga grande entra sem ninguém digitar a senha no navegador: quem aplica é o GitHub Actions. */
async function sha256(txt) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function receberPendente(req, env) {
  const texto = await req.text();
  if (texto.length > 5e6) return json(req, { erro: 'grande demais' }, 413);
  let d;
  try { d = JSON.parse(texto); } catch { return json(req, { erro: 'corpo não é JSON' }, 400); }
  if (!d || !Array.isArray(d.sessions)) return json(req, { erro: 'sem sessions' }, 400);
  const hash = await sha256(texto);
  const partes = [];
  for (let i = 0; i < texto.length; i += PEDACO) partes.push(texto.slice(i, i + PEDACO));
  const ins = env.DB.prepare('INSERT INTO pendente_partes (parte, conteudo) VALUES (?1, ?2)');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM pendente_partes'),
    env.DB.prepare('DELETE FROM pendente_meta'),
    ...partes.map((p, i) => ins.bind(i, p)),
    env.DB.prepare('INSERT INTO pendente_meta (id, partes, hash, recebidoEm) VALUES (1, ?1, ?2, ?3)').bind(partes.length, hash, new Date().toISOString()),
  ]);
  return json(req, { ok: true, hash, sessoes: d.sessions.length, bytes: texto.length });
}
function juntar(atual, novo) {
  const nn = (s) => String(s || '').toLowerCase().trim();
  const chave = (x) => `${x.data}|${nn(x.treinoNome)}`;
  const nSets = (x) => (x.exercicios || []).reduce((a, e) => a + ((e.sets || []).length), 0);
  const res = [], porId = new Map(), porChave = new Map();
  for (const x of [...(atual.sessions || []), ...(novo.sessions || [])]) {
    let i = porId.has(x.id) ? porId.get(x.id) : porChave.get(chave(x));
    if (i === undefined) { i = res.length; res.push(x); } else if (nSets(x) >= nSets(res[i])) res[i] = x;
    porId.set(x.id, i); porChave.set(chave(x), i);
  }
  const mm = new Map();
  for (const x of [...(atual.measures || []), ...(novo.measures || [])]) mm.set(x.id || x.data, x);
  const out = { ...novo, ...atual };
  out.sessions = res.sort((a, b) => String(b.data).localeCompare(String(a.data)));
  out.measures = [...mm.values()].sort((a, b) => String(b.data).localeCompare(String(a.data)));
  out.plan = atual.plan || novo.plan || null;
  out.patches = [...new Set([...(atual.patches || []), ...(novo.patches || [])])];
  const sa = atual.saude, sn = novo.saude;
  if (sn && sn.dias) {
    const s = { ...sn, dias: { ...sn.dias } };
    if (sa && sa.dias) {
      for (const k in sa.dias) s.dias[k] = Object.assign({}, sa.dias[k], sn.dias[k] || {});
      const vis = new Set((sn.treinos || []).map((x) => x.inicio));
      s.treinos = [...(sn.treinos || []), ...(sa.treinos || []).filter((x) => !vis.has(x.inicio))].sort((a, b) => a.inicio.localeCompare(b.inicio));
    }
    const ks = Object.keys(s.dias).sort(); s.de = ks[0]; s.ate = ks[ks.length - 1];
    out.saude = s;
  }
  return out;
}
async function aplicarPendente(req, env) {
  if (!(await autorizado(req, env))) return json(req, { erro: 'não autorizado' }, 401);
  const { hash } = await req.json().catch(() => ({}));
  const meta = await env.DB.prepare('SELECT partes, hash, recebidoEm FROM pendente_meta WHERE id = 1').first();
  if (!meta) return json(req, { erro: 'nada pendente' }, 404);
  if (!hash || (hash !== meta.hash && hash !== 'ultimo')) return json(req, { erro: 'hash não confere', recebidoEm: meta.recebidoEm }, 409);
  if (Date.now() - Date.parse(meta.recebidoEm) > 2 * 3600e3) return json(req, { erro: 'pacote velho' }, 410);
  const { results } = await env.DB.prepare('SELECT conteudo FROM pendente_partes ORDER BY parte').all();
  const novo = JSON.parse(results.map((r) => r.conteudo).join(''));
  const atual = await versaoAtual(env);
  const base = atual ? await lerVersao(env, atual) : {};
  const d = juntar(base, novo);
  const pacote = { sessoes: (novo.sessions || []).length, medidas: (novo.measures || []).length, saudeDias: novo.saude && novo.saude.dias ? Object.keys(novo.saude.dias).length : 0, recebidoEm: meta.recebidoEm };
  const r = await gravarVersao(env, atual, d, 'carga do histórico (Claude)');
  await env.DB.batch([env.DB.prepare('DELETE FROM pendente_partes'), env.DB.prepare('DELETE FROM pendente_meta')]);
  return json(req, { ...r, antes: atual ? { versao: atual.versao } : null, saudeDias: d.saude ? Object.keys(d.saude.dias).length : 0, pacote });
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
      if (url.pathname === '/pendente' && req.method === 'POST') return await receberPendente(req, env);
      if (url.pathname === '/pendente/aplicar' && req.method === 'POST') return await aplicarPendente(req, env);
      if (url.pathname === '/conta/vincular' && req.method === 'POST') return await vincularConta(req, env);
      if (url.pathname === '/conta' && req.method === 'GET') return await verConta(req, env);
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
