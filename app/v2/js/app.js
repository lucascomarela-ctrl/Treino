/* Telas e navegação. */
(function (TR) {
  var $app = document.getElementById('app');
  var estado = { aba: 'treino', exs: [], exMap: {}, planos: [], sessoes: [], medidas: [], saude: [], perfil: null, periodo: 90 };
  var RASCUNHO = 'treino-rascunho';
  var GRUPO_COR = { Peitoral: '#FF8A3D', Ombros: '#F2C14E', 'Tríceps': '#E8A0BF', Dorsais: '#6FB6FF', 'Bíceps': '#8FD3C8', 'Trapézio': '#9AA8FF', Coxa: '#5FD08A', 'Glúteo': '#C59BFF', Panturrilha: '#B8D46A', Abdome: '#D9D2B6', Outros: '#8E8D84' };

  function carregar() {
    return Promise.all(['exercicios', 'planos', 'sessoes', 'medidas', 'saude'].map(TR.db.todos).concat([TR.db.perfil()])).then(function (r) {
      estado.exs = r[0]; estado.exMap = {}; r[0].forEach(function (e) { estado.exMap[e.id] = e; }); TR.m.ex = estado.exMap;
      estado.planos = r[1].sort(function (a, b) { return a.letra.localeCompare(b.letra); });
      estado.sessoes = r[2].sort(function (a, b) { return b.data.localeCompare(a.data); });
      estado.medidas = r[3].sort(function (a, b) { return b.data.localeCompare(a.data); });
      estado.saude = r[4]; estado.perfil = r[5];
    });
  }
  function nomeEx(id) { return (estado.exMap[id] || {}).nome || id; }
  function grupoEx(id) { return (estado.exMap[id] || {}).grupamento || 'Outros'; }
  function toast(msg, acao, fn) {
    var t = document.getElementById('toast');
    t.innerHTML = '<span>' + msg + '</span>' + (acao ? '<button>' + acao + '</button>' : '');
    t.classList.add('on');
    if (acao) t.querySelector('button').onclick = function () { t.classList.remove('on'); fn(); };
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 6000);
  }
  function atualizarXp() {
    return TR.gam.recalcular().then(function (g) {
      document.getElementById('xp-chip').textContent = 'Nv ' + g.nivel.n + ' · ' + TR.fmt(g.xp || g.perfil.xp, 0) + ' XP';
      estado.gam = g;
    });
  }
  // Apagar com desfazer (o app antigo apagava sem confirmação).
  function apagarComDesfazer(store, obj, rotulo) {
    if (!confirm('Apagar ' + rotulo + '?')) return;
    TR.db.apagar(store, obj.id).then(recarregar).then(function () {
      toast(rotulo.charAt(0).toUpperCase() + rotulo.slice(1) + ' apagado.', 'Desfazer', function () { TR.db.salvar(store, obj).then(recarregar); });
    });
  }
  function recarregar() { return carregar().then(atualizarXp).then(render); }

  // ---------- Treino ----------
  function telaTreino() {
    var r = lerRascunho();
    // Rascunho com exercício que não existe mais (ex.: dados de exemplo apagados) é descartado.
    if (r && r.itens && r.itens.some(function (it) { return !estado.exMap[it.exercicioId]; })) { localStorage.removeItem(RASCUNHO); r = null; }
    if (r) return telaSessao(r);
    if (!estado.planos.length) return vazio();
    var ultimaPorPlano = {};
    estado.sessoes.forEach(function (s) { if (s.planoId && !ultimaPorPlano[s.planoId]) ultimaPorPlano[s.planoId] = s; });
    var ultima = estado.sessoes[0], idx = ultima ? estado.planos.findIndex(function (p) { return p.id === ultima.planoId; }) : -1;
    var prox = estado.planos[(idx + 1) % estado.planos.length];
    var seg = TR.semana(TR.hoje()), dias = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
    var feitos = {}; estado.sessoes.forEach(function (s) { feitos[s.data] = true; });
    var h = '<div class="semana">' + dias.map(function (l, i) { var d = TR.somaDias(seg, i); return '<span class="' + (feitos[d] ? 'feito ' : '') + (d === TR.hoje() ? 'hoje' : '') + '">' + l + '</span>'; }).join('') + '</div>';
    h += '<div class="sobre">Escolha o treino de hoje</div>';
    estado.planos.forEach(function (p) {
      var u = ultimaPorPlano[p.id], grupos = [];
      p.itens.forEach(function (it) { var g = grupoEx(it.exercicioId); if (grupos.indexOf(g) < 0) grupos.push(g); });
      h += '<div class="card plano' + (p === prox ? ' prox' : '') + '" data-plano="' + p.id + '"><div class="letra" style="color:' + (GRUPO_COR[grupos[0]] || 'var(--acao)') + '">' + TR.esc(p.letra) + '</div><div style="flex:1"><div style="font-weight:600">' + TR.esc(grupos.join(', ')) + '</div>' +
        '<div class="t3 peq">' + (u ? 'Última: ' + TR.diaLongo(u.data) + ' · ' + TR.fmt(TR.m.tonelagem(u, estado.exMap) / 1000, 1) + ' t' : 'Ainda não feito') + '</div>' +
        (p === prox ? '<div class="peq" style="color:var(--acao)">Próximo da rotação</div>' : '') + '</div></div>';
    });
    $app.innerHTML = h;
    $app.querySelectorAll('[data-plano]').forEach(function (el) { el.onclick = function () { iniciar(el.dataset.plano); }; });
  }
  function vazio() {
    $app.innerHTML = '<div class="card"><h2 class="n" style="margin:0 0 6px">Bem-vindo ao novo Treino</h2><p class="t2">Importe o backup do app antigo em <b>Perfil</b>, ou veja o app funcionando com dados de exemplo.</p>' +
      '<button class="btn-acao btn-full" id="b-demo">Ver com dados de exemplo</button><div style="height:8px"></div><button class="btn-sec btn-full" id="b-imp">Importar backup</button></div>';
    document.getElementById('b-demo').onclick = function () { TR.demo.carregar().then(recarregar); };
    document.getElementById('b-imp').onclick = escolherBackup;
  }

  // ---------- Importar backup ----------
  // iPhone (Safari): o seletor só dispara "change" com o <input> dentro da página, e o filtro
  // accept=".json" deixa o backup cinza quando o iOS não reconhece o tipo. Por isso: input fixo no
  // DOM, sem filtro, leitura por FileReader e aviso em cada etapa (nada falha calado).
  function escolherBackup() {
    var inp = document.getElementById('inp-backup');
    if (!inp) {
      inp = document.createElement('input'); inp.type = 'file'; inp.id = 'inp-backup';
      inp.style.cssText = 'position:fixed;left:-9999px;width:1px;height:1px;opacity:0';
      document.body.appendChild(inp);
      inp.addEventListener('change', function () { var f = inp.files && inp.files[0]; inp.value = ''; if (f) importarArquivo(f); });
    }
    inp.click();
  }
  function lerTexto(f) {
    return new Promise(function (ok, erro) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result || '')); };
      r.onerror = function () { erro(new Error('o aparelho não deixou ler o arquivo')); };
      r.readAsText(f);
    });
  }
  function importarArquivo(f) {
    toast('Lendo ' + TR.esc(f.name) + '…');
    lerTexto(f).then(function (t) {
      var j;
      try { j = JSON.parse(t.replace(/^﻿/, '').replace(/\bNaN\b/g, 'null').replace(/-?\bInfinity\b/g, 'null')); }
      catch (e) { throw new Error('"' + f.name + '" não é um backup .json válido (' + Math.round(f.size / 1024) + ' KB).'); }
      if (!j || (j.app !== 'treino' && !Array.isArray(j.sessions || j.sessoes || j.sessoes_completas)))
        throw new Error('"' + f.name + '" não parece um backup do Treino: não achei a lista de sessões.');
      toast('Importando…');
      // Backup de verdade tira os dados de exemplo (e um treino em andamento feito com eles),
      // para o exemplo nunca servir de referência da última vez nem entrar no XP.
      return TR.demo.apagar().then(function () {
        var rr = lerRascunho();
        if (rr && rr.itens && rr.itens.some(function (it) { var e = estado.exMap[it.exercicioId]; return !e || e.demo; })) localStorage.removeItem(RASCUNHO);
        return TR.db.importar(j);
      });
    }).then(function (r) {
      return recarregar().then(function () {
        estado.aba = 'historico'; render();
        // Resumo com o período e a data do backup: deixa claro na hora se o arquivo escolhido é antigo.
        alert('Backup importado.\n\n' + r.sessoes + ' sessões' + (r.de ? ', de ' + TR.dia(r.de) + '/' + r.de.slice(0, 4) + ' a ' + TR.dia(r.ate) + '/' + r.ate.slice(0, 4) : '') + '\n' + r.medidas + ' medidas' + (r.planos ? '\n' + r.planos + ' treinos do plano' : '') +
          (r.exportadoEm ? '\n\nArquivo exportado em ' + new Date(r.exportadoEm).toLocaleString('pt-BR') + '.' : ''));
      });
    }).catch(function (e) { alert('Não consegui importar.\n\n' + (e && e.message || e)); });
  }
  function iniciar(planoId) {
    var p = estado.planos.find(function (x) { return x.id === planoId; });
    var r = { id: TR.id(), data: TR.hoje(), academia: (estado.sessoes[0] || {}).academia || '', planoId: p.id, inicio: new Date().toISOString(),
      itens: p.itens.map(function (it) {
        var u = TR.m.ultimaVez(estado.sessoes, it.exercicioId);
        return { exercicioId: it.exercicioId, alvo: it.series + '×' + it.reps, series: Array.apply(null, Array(it.series)).map(function (_, i) {
          var s = u && (u.series[i] || u.series[u.series.length - 1]);
          return { carga: s ? s.carga : null, reps: s ? s.reps : it.reps, seg: s ? s.seg : null, feita: false };
        }) };
      }) };
    salvarRascunho(r); render();
  }
  function lerRascunho() { try { return JSON.parse(localStorage.getItem(RASCUNHO)); } catch (e) { return null; } }
  function salvarRascunho(r) { localStorage.setItem(RASCUNHO, JSON.stringify(r)); }
  // ---------- Comparação com a última vez (como no app antigo) ----------
  // Séries efetivas = sem aquecimento. A série N de hoje compara com a série N efetiva da última vez.
  function efetivas(series) { return (series || []).filter(function (s) { return !s.aquecimento; }); }
  function fmtSerie(ex, s) { return ex.tipo === 'tempo' ? (s.seg != null ? s.seg : '–') + 's' : TR.fmt(s.carga) + '×' + (s.reps != null ? s.reps : '–'); }
  // Diferença de uma série contra a mesma série da última vez: carga primeiro; se a carga é igual, reps (ou segundos).
  function difSerie(ex, h, a) {
    if (!h) return '<span class="eq">·</span>';
    if (!a) return '<span class="up">nova</span>';
    var un = (ex.fator || 1) > 1 ? ' placas' : ' kg';
    var dc = (h.carga || 0) - (a.carga || 0);
    if (ex.tipo !== 'tempo' && Math.abs(dc) >= 0.05) return '<span class="' + (dc > 0 ? 'up' : 'down') + '">' + (dc > 0 ? '▲ +' : '▼ −') + TR.fmt(Math.abs(dc)) + un + '</span>';
    var dr = ex.tipo === 'tempo' ? (h.seg || 0) - (a.seg || 0) : (h.reps || 0) - (a.reps || 0);
    if (dr) return '<span class="' + (dr > 0 ? 'up' : 'down') + '">' + (dr > 0 ? '▲ +' : '▼ −') + Math.abs(dr) + (ex.tipo === 'tempo' ? ' s' : Math.abs(dr) === 1 ? ' rep' : ' reps') + '</span>';
    return '<span class="eq">= igual</span>';
  }
  // Variação da série j do item contra a mesma série efetiva da última vez ('' se não marcada).
  function dserHtml(r, it, j) {
    var ex = estado.exMap[it.exercicioId] || {}, s = it.series[j];
    if (!s || !s.feita || s.aquecimento) return '';
    var u = TR.m.ultimaVez(estado.sessoes, it.exercicioId, r.data); if (!u) return '';
    var nr = efetivas(it.series.slice(0, j + 1)).length, a = efetivas(u.series)[nr - 1];
    return difSerie(ex, s, a) + (a ? ' <span class="t3">vs ' + fmtSerie(ex, a) + '</span>' : '');
  }
  function preenchida(ex, s) { return s.carga != null && (ex.tipo === 'tempo' ? s.seg != null : s.reps != null); }
  // Números do exercício: séries efetivas, carga máxima (kg), volume (kg) e melhor e1RM (kg).
  function statsEx(exId, series) {
    var ex = estado.exMap[exId] || {}, ef = efetivas(series).filter(function (s) { return preenchida(ex, s); }).map(function (s) { return Object.assign({}, s, { feita: true }); });
    var f = ex.fator || 1, max = 0;
    ef.forEach(function (s) { max = Math.max(max, (s.carga || 0) * f); });
    return { n: ef.length, max: max, vol: TR.m.tonelagem({ itens: [{ exercicioId: exId, series: ef }] }, estado.exMap), e1: TR.m.melhorE1rm([{ data: '0', itens: [{ exercicioId: exId, series: ef }] }], exId) || 0, ef: ef };
  }
  // ---------- Editar o nome do exercício (no treino em andamento) ----------
  // Três saídas: escolher um exercício que já existe (a comparação passa a usar o histórico dele),
  // renomear este exercício em todo o histórico (o id não muda, então nada se perde) ou criar um novo só para hoje.
  function editarNomeEx(r, i) {
    var it = r.itens[i], atual = estado.exMap[it.exercicioId] || { nome: '' };
    var usos = {}; estado.sessoes.forEach(function (s) { (s.itens || []).forEach(function (x) { usos[x.exercicioId] = (usos[x.exercicioId] || 0) + 1; }); });
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="folha"><h2 class="n" style="margin:0 0 8px">Nome do exercício</h2>' +
      '<input id="n-nome" autocomplete="off" value="' + TR.esc(atual.nome) + '" aria-label="Nome do exercício">' +
      '<div id="n-sug" style="margin-top:6px"></div>' +
      '<div style="height:12px"></div><button class="btn-acao btn-full" id="n-ren">Renomear em todo o histórico</button>' +
      '<div class="t3 peq" style="margin:4px 2px 0">Corrige o nome. As ' + (usos[atual.id] || 0) + ' sessões com este exercício continuam ligadas a ele.</div>' +
      '<div style="height:10px"></div><button class="btn-sec btn-full" id="n-novo">Usar como exercício novo só neste treino</button>' +
      '<div style="height:8px"></div><button class="btn-sec btn-full" id="n-x">Cancelar</button></div>';
    document.body.appendChild(m);
    var inp = m.querySelector('#n-nome'), sug = m.querySelector('#n-sug');
    function trocarPara(id) { it.exercicioId = id; salvarRascunho(r); m.remove(); telaSessao(r); toast('Agora comparando com o histórico de ' + TR.esc(nomeEx(id)) + '.'); }
    function sugerir() {
      var q = TR.chaveEx(inp.value);
      var lista = estado.exs.filter(function (e) { return e.id !== atual.id && (!q || TR.chaveEx(e.nome).indexOf(q) >= 0); })
        .sort(function (a, b) { return (usos[b.id] || 0) - (usos[a.id] || 0); }).slice(0, 6);
      sug.innerHTML = lista.length ? '<div class="t3 peq" style="margin:4px 2px">Ou trocar por um que já existe:</div>' + lista.map(function (e) {
        return '<button class="lista-item" style="width:100%;background:none;text-align:left;min-height:44px" data-ex="' + e.id + '"><span>' + TR.esc(e.nome) + '</span><span class="t3 peq">' + (usos[e.id] || 0) + ' sessões</span></button>';
      }).join('') : '';
      sug.querySelectorAll('[data-ex]').forEach(function (b) { b.onclick = function () { trocarPara(b.dataset.ex); }; });
    }
    inp.oninput = sugerir; sugerir();
    m.querySelector('#n-x').onclick = function () { m.remove(); };
    m.querySelector('#n-ren').onclick = function () {
      var nome = inp.value.trim(); if (!nome) return;
      var igual = estado.exs.find(function (e) { return e.id !== atual.id && TR.chaveEx(e.nome) === TR.chaveEx(nome); });
      if (igual) { if (confirm('Já existe "' + igual.nome + '". Trocar este exercício por ele neste treino?')) trocarPara(igual.id); return; }
      var ex = Object.assign({}, atual, { nome: nome });
      TR.db.salvar('exercicios', ex).then(function () { estado.exMap[ex.id] = ex; estado.exs = estado.exs.map(function (e) { return e.id === ex.id ? ex : e; }); m.remove(); telaSessao(r); toast('Exercício renomeado.'); });
    };
    m.querySelector('#n-novo').onclick = function () {
      var nome = inp.value.trim(); if (!nome) return;
      var igual = estado.exs.find(function (e) { return TR.chaveEx(e.nome) === TR.chaveEx(nome); });
      if (igual) { trocarPara(igual.id); return; }
      var ex = { id: 'ex-' + TR.id(), chave: TR.chaveEx(nome), nome: nome, grupamento: TR.grupoDe(nome), tipo: TR.tipoDe(nome), fator: 1 };
      TR.db.salvar('exercicios', ex).then(function () { estado.exMap[ex.id] = ex; estado.exs.push(ex); trocarPara(ex.id); });
    };
  }

  function concluirExercicio(r, i) {
    var it = r.itens[i], ex = estado.exMap[it.exercicioId] || {};
    var a = statsEx(it.exercicioId, it.series);
    if (!a.n) { toast('Preencha ao menos uma série antes de concluir.'); return; }
    var u = TR.m.ultimaVez(estado.sessoes, it.exercicioId, r.data), b = u ? statsEx(it.exercicioId, u.series) : null;
    if (b && !b.n) b = null;
    var recAnt = TR.m.melhorE1rm(estado.sessoes.filter(function (s) { return s.data < r.data; }), it.exercicioId);
    var novoRec = recAnt && a.e1 > recAnt + 0.05;
    function tile(rot, v, un, base, unD) { return '<div class="kpi"><div class="r">' + rot + '</div><div class="v">' + v + '<small>' + un + '</small></div>' + (b ? TR.delta(base[0], base[1], { un: unD, casas: base[2] }) : '') + '</div>'; }
    var tiles = '<div class="grade2" style="margin-top:12px">' +
      tile('Séries efetivas', a.n, '', [a.n, b && b.n, 0], '') +
      (ex.tipo === 'tempo' ? '' : tile('Carga máxima', TR.fmt(a.max), ' kg', [a.max, b && b.max, 1], ' kg')) +
      tile('Volume', TR.fmt(a.vol / 1000, 2), ' t', [a.vol / 1000, b && b.vol / 1000, 2], ' t') +
      (ex.tipo === 'tempo' ? '' : tile('Melhor e1RM', TR.fmt(a.e1), ' kg', [a.e1, b && b.e1, 1], ' kg')) + '</div>';
    var cmp = '';
    if (b) {
      var efA = efetivas(u.series), n = Math.max(a.ef.length, efA.length);
      cmp = '<div class="sobre">Série a série</div><div class="cmp cab"><span>Série</span><span>Hoje</span><span>' + TR.dia(u.data) + '</span><span>Δ</span></div>';
      for (var k = 0; k < n; k++) cmp += '<div class="cmp"><span class="t3">' + (k + 1) + '</span><b>' + (a.ef[k] ? fmtSerie(ex, a.ef[k]) : '·') + '</b><span class="t2">' + (efA[k] ? fmtSerie(ex, efA[k]) : '·') + '</span>' + (a.ef[k] ? difSerie(ex, a.ef[k], efA[k]) : '<span class="t3">não feita</span>') + '</div>';
    }
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="folha"><div class="t3 peq">' + TR.esc(ex.grupamento || '') + '</div><h2 class="n" style="margin:2px 0 4px">' + TR.esc(ex.nome || '') + '</h2>' +
      '<div class="t2 peq">' + (b ? 'Hoje comparado com ' + TR.diaLongo(u.data) : 'Primeira vez que você registra este exercício') + ((ex.fator || 1) > 1 ? ' · carga em placas (×5 kg)' : '') + '</div>' +
      (novoRec ? '<div class="aviso" style="margin-top:10px">🏆 <b>Novo recorde de e1RM: ' + TR.fmt(a.e1) + ' kg</b><br><span class="peq">o anterior era ' + TR.fmt(recAnt) + ' kg</span></div>' : '') +
      tiles + cmp +
      '<div style="height:14px"></div><button class="btn-acao btn-full" id="c-ok">✓ Concluir</button><div style="height:8px"></div><button class="btn-sec btn-full" id="c-x">Voltar</button></div>';
    document.body.appendChild(m);
    m.querySelector('#c-x').onclick = function () { m.remove(); };
    m.querySelector('#c-ok').onclick = function () {
      it.series.forEach(function (s) { if (preenchida(ex, s)) s.feita = true; });
      it.concluido = true; salvarRascunho(r); m.remove(); telaSessao(r);
      var prox = $app.querySelector('.card.ex:not(.feito)'); if (prox) prox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  }

  function atualizarTotal(r) {
    var el = document.getElementById('tot-sessao'); if (!el) return;
    var tot = 0, feitas = 0; r.itens.forEach(function (it) { it.series.forEach(function (s) { tot++; if (s.feita) feitas++; }); });
    var parcial = { itens: r.itens.map(function (it) { return { exercicioId: it.exercicioId, series: it.series.filter(function (s) { return s.feita; }) }; }) };
    el.textContent = feitas + '/' + tot + ' séries · ' + TR.fmt(TR.m.tonelagem(parcial, estado.exMap) / 1000, 1) + ' t';
  }
  function telaSessao(r) {
    var p = estado.planos.find(function (x) { return x.id === r.planoId; }) || { letra: '?' };
    var tot = 0, feitas = 0; r.itens.forEach(function (it) { it.series.forEach(function (s) { tot++; if (s.feita) feitas++; }); });
    var parcial = { itens: r.itens.map(function (it) { return { exercicioId: it.exercicioId, series: it.series.filter(function (s) { return s.feita; }) }; }) };
    var h = '<div class="painel"><div class="linha"><div><span class="n" style="font-size:26px;font-weight:700;color:var(--acao)">' + TR.esc(p.letra) + '</span> <span class="t2">' + TR.diaLongo(r.data) + (r.academia ? ' · ' + TR.esc(r.academia) : '') + '</span></div>' +
      '<div class="n" id="tot-sessao">' + feitas + '/' + tot + ' séries · ' + TR.fmt(TR.m.tonelagem(parcial, estado.exMap) / 1000, 1) + ' t</div></div><div class="barra" style="margin-top:8px"><i style="width:' + (tot ? feitas / tot * 100 : 0) + '%"></i></div></div>';
    r.itens.forEach(function (it, i) {
      var ex = estado.exMap[it.exercicioId] || {}, iso = ex.tipo === 'tempo';
      var u = TR.m.ultimaVez(estado.sessoes, it.exercicioId, r.data), efU = u ? efetivas(u.series) : [];
      var topo = '<div class="t3 peq">' + TR.esc(grupoEx(it.exercicioId)) + ' · ' + TR.esc(it.alvo || '') + '</div><h3><button class="ext" data-nome="' + i + '" aria-label="Editar nome do exercício">' + TR.esc(nomeEx(it.exercicioId)) + ' <span class="lapis">✎</span></button></h3>';
      if (it.concluido) {
        // Exercício concluído: cartão recolhido com o resumo e a variação de volume contra a última vez.
        var a = statsEx(it.exercicioId, it.series), b = u ? statsEx(it.exercicioId, u.series) : null;
        h += '<div class="card ex feito"><div class="linha"><div>' + topo + '<div class="t2 peq"><span class="n">' + a.ef.map(function (s) { return fmtSerie(ex, s); }).join(' · ') + '</span></div>' +
          '<div class="peq" style="margin-top:4px">✓ ' + a.n + ' séries · ' + TR.fmt(a.vol / 1000, 2) + ' t ' + (b && b.n ? TR.delta(a.vol, b.vol, { pct: true }) + ' <span class="t3">vs ' + TR.dia(u.data) + '</span>' : '') + '</div></div>' +
          '<button class="btn-sec" data-reabrir="' + i + '">Editar</button></div></div>';
        return;
      }
      h += '<div class="card ex">' + topo +
        (u ? '<div class="t2 peq">Última vez · ' + TR.diaLongo(u.data) + ': <span class="n">' + efU.map(function (s) { return fmtSerie(ex, s); }).join(' · ') + '</span></div>' : '');
      var k = 0;
      it.series.forEach(function (s, j) {
        var aq = !!s.aquecimento, nr = aq ? null : ++k;
        h += '<div class="serie' + (aq ? ' aq' : '') + '" data-si="' + i + '-' + j + '"><span class="num">' + (aq ? 'AQ' : nr) + '</span>' +
          (iso ? '<input inputmode="numeric" data-i="' + i + '" data-j="' + j + '" data-c="seg" value="' + (s.seg != null ? s.seg : '') + '" placeholder="seg" aria-label="Segundos">' + '<span class="t3 peq">segundos</span>'
               : '<input inputmode="decimal" data-i="' + i + '" data-j="' + j + '" data-c="carga" value="' + (s.carga != null ? TR.fmt(s.carga) : '') + '" placeholder="' + ((ex.fator || 1) > 1 ? 'placas' : 'kg') + '" aria-label="Carga">' +
                 '<input inputmode="numeric" data-i="' + i + '" data-j="' + j + '" data-c="reps" value="' + (s.reps != null ? s.reps : '') + '" placeholder="reps" aria-label="Repetições">') +
          '<button class="chk' + (s.feita ? ' on' : '') + '" data-i="' + i + '" data-j="' + j + '" aria-label="Série feita">✓</button>' +
          // Série marcada: diferença para a mesma série da última vez.
          (s.feita && !aq && u ? '<div class="dser delta" data-dser="' + i + '-' + j + '">' + dserHtml(r, it, j) + '</div>' : '') + '</div>';
      });
      h += '<div class="linha" style="margin-top:6px"><button class="btn-sec" data-add="' + i + '">+ Série</button><label class="t3 peq" style="margin:0"><input type="checkbox" data-aq="' + i + '" style="width:auto;min-height:0"> 1ª é aquecimento</label></div>' +
        '<button class="btn-acao btn-full" data-concluir="' + i + '" style="margin-top:10px">✓ Concluir exercício</button></div>';
    });
    h += '<button class="btn-acao btn-full" id="b-fim">Finalizar treino</button><div style="height:8px"></div><button class="btn-perigo btn-full" id="b-desc">Descartar treino</button>';
    $app.innerHTML = h;
    $app.querySelectorAll('.serie input').forEach(function (el) {
      // Também depois de marcada (✓): salva a cada dígito e recalcula a variação e o total na hora.
      el.oninput = el.onchange = function () {
        var it = r.itens[el.dataset.i], s = it.series[el.dataset.j]; s[el.dataset.c] = TR.num(el.value); salvarRascunho(r);
        var d = $app.querySelector('[data-dser="' + el.dataset.i + '-' + el.dataset.j + '"]'); if (d) d.innerHTML = dserHtml(r, it, +el.dataset.j);
        atualizarTotal(r);
      };
    });
    $app.querySelectorAll('.chk').forEach(function (el) {
      el.onclick = function () { var s = r.itens[el.dataset.i].series[el.dataset.j]; s.feita = !s.feita; salvarRascunho(r); telaSessao(r); };
    });
    $app.querySelectorAll('[data-add]').forEach(function (el) {
      el.onclick = function () { var l = r.itens[el.dataset.add].series, ult = l[l.length - 1] || {}; l.push({ carga: ult.carga, reps: ult.reps, feita: false }); salvarRascunho(r); telaSessao(r); };
    });
    // Arrastar a série para a direita apaga (com "Desfazer" por 6 s). Toque curto continua normal.
    $app.querySelectorAll('.serie[data-si]').forEach(function (row) {
      var x0 = null, y0 = 0, dx = 0, id = null, horiz = false, arrastou = false;
      row.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button) return; x0 = e.clientX; y0 = e.clientY; dx = 0; horiz = false; arrastou = false; id = e.pointerId; });
      row.addEventListener('pointermove', function (e) {
        if (x0 == null || e.pointerId !== id) return;
        dx = e.clientX - x0; var dy = e.clientY - y0;
        if (!horiz && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5 && dx > 0) { horiz = true; try { row.setPointerCapture(id); } catch (err) {} if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
        if (horiz) { var d = Math.max(0, dx); row.style.transform = 'translateX(' + d + 'px)'; row.classList.toggle('apagar', d > 90); }
      });
      function soltar() {
        if (x0 == null) return; x0 = null; arrastou = horiz;
        if (horiz && dx > 90) {
          var p = row.dataset.si.split('-'), it = r.itens[+p[0]], j = +p[1], tirada = it.series.splice(j, 1)[0];
          salvarRascunho(r); telaSessao(r);
          toast('Série apagada.', 'Desfazer', function () { it.series.splice(j, 0, tirada); salvarRascunho(r); telaSessao(r); });
        } else { row.style.transform = ''; row.classList.remove('apagar'); }
        horiz = false;
      }
      row.addEventListener('pointerup', soltar); row.addEventListener('pointercancel', soltar);
      // depois de um arrasto, não deixa o toque virar clique no ✓
      row.addEventListener('click', function (e) { if (arrastou) { e.stopPropagation(); e.preventDefault(); } }, true);
    });
    $app.querySelectorAll('[data-nome]').forEach(function (el) { el.onclick = function () { editarNomeEx(r, +el.dataset.nome); }; });
    $app.querySelectorAll('[data-concluir]').forEach(function (el) { el.onclick = function () { concluirExercicio(r, +el.dataset.concluir); }; });
    $app.querySelectorAll('[data-reabrir]').forEach(function (el) { el.onclick = function () { r.itens[el.dataset.reabrir].concluido = false; salvarRascunho(r); telaSessao(r); }; });
    $app.querySelectorAll('[data-aq]').forEach(function (el) {
      var s0 = r.itens[el.dataset.aq].series[0]; el.checked = !!(s0 && s0.aquecimento);
      el.onchange = function () { if (s0) { s0.aquecimento = el.checked; salvarRascunho(r); telaSessao(r); } };
    });
    document.getElementById('b-desc').onclick = function () { if (confirm('Descartar o treino em andamento?')) { localStorage.removeItem(RASCUNHO); render(); } };
    document.getElementById('b-fim').onclick = function () { finalizar(r); };
  }
  function finalizar(r) {
    var s = JSON.parse(JSON.stringify(r)); s.fim = new Date().toISOString();
    s.itens = s.itens.map(function (it) { return { exercicioId: it.exercicioId, series: it.series.filter(function (x) { return x.feita; }) }; }).filter(function (it) { return it.series.length; });
    if (!s.itens.length) { alert('Marque ao menos uma série como feita.'); return; }
    var w = TR.saude.treinoDoDia(estado.saude, s.data); if (w) s.watch = { id: w.id, minutos: w.valor, kcal: (w.detalhe || {}).kcal, fcMedia: (w.detalhe || {}).fcMedia };
    var recs = TR.m.recordes(s, estado.sessoes);
    var ant = estado.sessoes.find(function (x) { return x.planoId === s.planoId; });
    TR.db.salvar('sessoes', s).then(function () { localStorage.removeItem(RASCUNHO); return recarregar(); }).then(function () {
      var ton = TR.m.tonelagem(s, estado.exMap);
      toast('Treino salvo · ' + TR.fmt(ton / 1000, 1) + ' t' + (ant ? ' (' + TR.fmt((ton / TR.m.tonelagem(ant, estado.exMap) - 1) * 100, 1) + '% vs último ' + s.planoId + ')' : '') +
        (recs.length ? ' · 🏆 ' + recs.length + ' recorde' + (recs.length > 1 ? 's' : '') : '') + ' · +' + (TR.gam.XP.sessao + recs.length * TR.gam.XP.recorde) + ' XP');
    });
  }

  // ---------- Histórico ----------
  function telaHistorico() {
    if (!estado.sessoes.length) { $app.innerHTML = '<p class="t2">Nenhuma sessão ainda.</p>'; return; }
    var h = '<div class="sobre">' + estado.sessoes.length + ' sessões</div><div class="card">';
    estado.sessoes.slice(0, 60).forEach(function (s) {
      var p = estado.planos.find(function (x) { return x.id === s.planoId; });
      var w = s.watch || TR.saude.treinoDoDia(estado.saude, s.data);
      h += '<div class="lista-item"><div><div><b class="n" style="color:var(--acao)">' + TR.esc(p ? p.letra : (s.planoNome || '–')) + '</b> ' + TR.diaLongo(s.data) + '</div>' +
        '<div class="t3 peq">' + TR.m.seriesFeitas(s) + ' séries · ' + TR.fmt(TR.m.tonelagem(s, estado.exMap) / 1000, 1) + ' t' + (w ? ' · ⌚ ' + ((w.detalhe || w).kcal || '–') + ' kcal' : '') + '</div></div>' +
        '<button class="btn-perigo" data-del="' + s.id + '" aria-label="Apagar sessão">Apagar</button></div>';
    });
    $app.innerHTML = h + '</div>';
    $app.querySelectorAll('[data-del]').forEach(function (el) {
      el.onclick = function () { var s = estado.sessoes.find(function (x) { return x.id === el.dataset.del; }); apagarComDesfazer('sessoes', s, 'treino de ' + TR.dia(s.data)); };
    });
  }

  // ---------- Evolução ----------
  function telaEvolucao() {
    var dias = estado.periodo, per = TR.m.periodo(estado.sessoes, dias, estado.exMap);
    var h = '<div class="semana" style="margin-bottom:8px">' + [30, 90, 365].map(function (d) { return '<span data-per="' + d + '" style="cursor:pointer;padding:10px 0;' + (d === dias ? 'background:var(--acao);color:#1b0f05' : '') + '">' + (d === 365 ? '12m' : d + 'd') + '</span>'; }).join('') + '</div>';
    h += '<div class="t3 peq">' + TR.dia(per.ini) + ' a ' + TR.dia(per.fim) + ' · comparado aos ' + dias + ' dias anteriores</div>';
    h += '<div class="card" style="margin-top:8px"><div class="t2 peq">Tonelagem no período</div><div class="linha"><span class="n" style="font-size:40px;font-weight:600">' + TR.fmt(per.ton / 1000, 1) + ' t</span>' + TR.delta(per.ton, per.base.ton, { pct: true }) + '</div>' +
      TR.grafico(TR.m.serieSemanal(estado.sessoes, Math.max(4, Math.round(dias / 7)), estado.exMap)) + '</div>';
    h += '<div class="grade2"><div class="kpi"><div class="r">Sessões</div><div class="v">' + per.sessoes + '</div>' + TR.delta(per.sessoes, per.base.sessoes, { casas: 0 }) + '</div>' +
      '<div class="kpi"><div class="r">Por semana</div><div class="v">' + TR.fmt(per.porSemana, 1) + '</div>' + TR.delta(per.porSemana, per.base.porSemana) + '</div></div>';
    h += '<div class="sobre">Exercícios-índice · melhor e1RM</div><div class="card">';
    var ind = estado.exs.filter(function (e) { return e.indice; });
    if (!ind.length) ind = estado.exs.slice(0, 4);
    var peso = (estado.medidas.find(function (m) { return m.peso; }) || {}).peso;
    ind.forEach(function (e) {
      var at = TR.m.melhorE1rm(estado.sessoes, e.id, per.ini, per.fim), an = TR.m.melhorE1rm(estado.sessoes, e.id, TR.somaDias(per.ini, -dias), TR.somaDias(per.ini, -1));
      h += '<div class="lista-item"><div><div>' + TR.esc(e.nome) + '</div>' + (peso && at ? '<div class="t3 peq">' + TR.fmt(at / peso, 2) + '× o peso corporal</div>' : '') + '</div><div style="text-align:right"><div class="n" style="font-size:20px">' + TR.fmt(at, 1) + ' kg</div>' + TR.delta(at, an, { pct: true }) + '</div></div>';
    });
    h += '</div>';
    // Volume por grupamento no período.
    var porGrupo = {};
    estado.sessoes.filter(function (s) { return s.data >= per.ini; }).forEach(function (s) {
      (s.itens || []).forEach(function (it) { var g = grupoEx(it.exercicioId); porGrupo[g] = (porGrupo[g] || 0) + TR.m.tonelagem({ itens: [it] }, estado.exMap); });
    });
    var gs = Object.keys(porGrupo).sort(function (a, b) { return porGrupo[b] - porGrupo[a]; }), mx = porGrupo[gs[0]] || 1;
    h += '<div class="sobre">Volume por grupamento</div><div class="card">' + gs.map(function (g) {
      return '<div style="margin:8px 0"><div class="linha peq"><span>' + g + '</span><span class="n">' + TR.fmt(porGrupo[g] / 1000, 1) + ' t</span></div><div class="barra"><i style="width:' + porGrupo[g] / mx * 100 + '%;background:' + (GRUPO_COR[g] || 'var(--acao)') + '"></i></div></div>';
    }).join('') + '</div>';
    $app.innerHTML = h;
    $app.querySelectorAll('[data-per]').forEach(function (el) { el.onclick = function () { estado.periodo = +el.dataset.per; telaEvolucao(); }; });
  }

  // ---------- Corpo ----------
  function telaCorpo() {
    var ms = estado.medidas, ult = ms.find(function (m) { return m.peso; }), ant = ult && ms.find(function (m) { return m.peso && m.data < ult.data; });
    var h = '<div class="linha"><div class="t3 peq">' + ms.length + ' registros' + (ult ? ' · último em ' + TR.dia(ult.data) : '') + '</div><div style="display:flex;gap:8px"><button class="btn-sec" id="b-laudo">📷 Laudo</button><button class="btn-acao" id="b-nova">Novo</button></div></div>';
    if (ult) {
      h += '<div class="t3 peq" style="margin-top:10px">' + (ant ? 'Comparado com ' + TR.dia(ant.data) : '') + '</div><div class="grade" style="margin-top:6px">' +
        kpi('Peso', ult.peso, ' kg', ant && ant.peso, -1) + kpi('Gordura', ult.gorduraPct, ' %', ant && ant.gorduraPct, -1, ' p.p.') + kpi('Massa magra', ult.massaMagra, ' kg', ant && ant.massaMagra, 1) + '</div>';
      var bio = ms.find(function (m) { return m.massaMuscular || m.gorduraVisceral || m.tmb; });
      if (bio) h += '<div class="grade" style="margin-top:8px">' + kpi('Músculo', bio.massaMuscular, ' kg') + kpi('Visceral', bio.gorduraVisceral, '', null, 0, null, 0) + kpi('TMB', bio.tmb, ' kcal', null, 0, null, 0) + '</div><div class="t3 peq" style="margin-top:4px">Bioimpedância de ' + TR.dia(bio.data) + '</div>';
      var serie = ms.filter(function (m) { return m.peso; }).slice().reverse();
      h += '<div class="card" style="margin-top:12px"><div class="t2 peq">Peso</div>' + TR.grafico(serie.map(function (m) { return { x: m.data, y: m.peso }; })) +
        '<div class="t2 peq" style="margin-top:10px">Gordura %</div>' + TR.grafico(serie.map(function (m) { return { x: m.data, y: m.gorduraPct }; }), { cor: 'var(--ouro)' }) + '</div>';
      var DES = { braco: ['Braço', 1], antebraco: ['Antebraço', 1], ombros: ['Ombros', 1], peito: ['Peito', 1], cintura: ['Cintura', -1], abdome: ['Abdome', -1], quadril: ['Quadril', 0], gluteo: ['Glúteo', 1], coxa: ['Coxa', 1], panturrilha: ['Panturrilha', 1] };
      var temFita = function (m) { return m.perimetria && Object.keys(DES).some(function (k) { return m.perimetria[k]; }); };
      var pu = ms.find(temFita), pa = pu && ms.find(function (m) { return temFita(m) && m.data < pu.data; });
      if (pu) {
        h += '<div class="sobre">Perimetria · ' + TR.dia(pu.data) + (pa ? ' vs ' + TR.dia(pa.data) : '') + '</div><div class="card">' + Object.keys(DES).filter(function (k) { return pu.perimetria[k]; }).map(function (k) {
          return '<div class="lista-item"><span>' + DES[k][0] + '</span><span><span class="n">' + TR.fmt(pu.perimetria[k], 1) + ' cm</span> ' + (pa ? TR.delta(pu.perimetria[k], pa.perimetria[k], { desejo: DES[k][1] }) : '') + '</span></div>';
        }).join('') + '<div class="t3 peq">Verde é a direção desejada: braço e ombro subindo, cintura descendo.</div></div>';
      }
    }
    // Apple Saúde
    var rs = TR.saude.resumo(estado.saude), ks = Object.keys(rs);
    h += '<div class="sobre">Apple Saúde</div>';
    if (ks.length) {
      h += '<div class="grade2">' + ks.map(function (k) { var t = TR.saude.TIPOS[k], r = rs[k]; return '<div class="kpi"><div class="r">' + t.nome + '</div><div class="v">' + TR.fmt(r.ultimo.valor, t.casas) + '<small>' + t.un + '</small></div>' + (r.media7 != null ? TR.delta(r.ultimo.valor, r.media7, { desejo: t.desejo, casas: t.casas, un: t.un }) + ' <span class="t3 peq">vs 7d</span>' : '') + '</div>'; }).join('') + '</div>';
    } else h += '<div class="aviso">Nenhum dado do iPhone ainda. Configure o Atalho em Perfil → Apple Saúde.</div>';
    h += '<div class="sobre">Registros</div><div class="card">' + ms.slice(0, 30).map(function (m) {
      return '<div class="lista-item"><div><div>' + TR.esc(TR.dia(m.data)) + ' <span class="tag">' + ({ saude: 'Saúde', laudo: 'laudo', manual: 'manual', importado: 'importado' }[m.origem] || m.origem) + '</span></div><div class="t3 peq">' +
        [m.peso && TR.fmt(m.peso, 1) + ' kg', m.gorduraPct && TR.fmt(m.gorduraPct, 1) + '%', m.perimetria && Object.keys(m.perimetria).some(function (k) { return m.perimetria[k]; }) && '+ fitas'].filter(Boolean).join(' · ') + '</div></div><button class="btn-perigo" data-delm="' + m.id + '">Apagar</button></div>';
    }).join('') + '</div>';
    $app.innerHTML = h;
    document.getElementById('b-nova').onclick = function () { formMedida({}); };
    document.getElementById('b-laudo').onclick = lerLaudo;
    $app.querySelectorAll('[data-delm]').forEach(function (el) { el.onclick = function () { apagarComDesfazer('medidas', ms.find(function (m) { return m.id === el.dataset.delm; }), 'registro de medidas'); }; });
  }
  function kpi(r, v, un, base, desejo, unDelta, casas) {
    return '<div class="kpi"><div class="r">' + r + '</div><div class="v">' + TR.fmt(v, casas === undefined ? 1 : casas) + '<small>' + un + '</small></div>' + (base != null ? TR.delta(v, base, { desejo: desejo, un: unDelta || un }) : '') + '</div>';
  }
  function lerLaudo() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.capture = 'environment';
    inp.onchange = function () {
      if (!inp.files[0]) return; toast('Lendo o laudo…');
      TR.ia.lerLaudo(inp.files[0]).then(function (d) { d.origem = 'laudo'; formMedida(d, d.demo ? 'Modo demo: valores de exemplo. Ligue o Worker em Perfil para ler a foto de verdade.' : 'Confira os valores lidos antes de salvar.'); })
        .catch(function (e) { alert('Não consegui ler o laudo: ' + e.message); });
    };
    inp.click();
  }
  function formMedida(d, aviso) {
    var CAMPOS = [['peso', 'Peso (kg)'], ['gorduraPct', 'Gordura (%)'], ['massaMagra', 'Massa magra (kg)'], ['massaMuscular', 'Massa muscular (kg)'], ['aguaPct', 'Água (%)'], ['gorduraVisceral', 'Gordura visceral'], ['tmb', 'TMB (kcal)']];
    var PER = [['braco', 'Braço'], ['ombros', 'Ombros'], ['peito', 'Peito'], ['cintura', 'Cintura'], ['quadril', 'Quadril'], ['gluteo', 'Glúteo'], ['coxa', 'Coxa'], ['panturrilha', 'Panturrilha']];
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="folha"><h2 class="n" style="margin:0">Novo registro</h2>' + (aviso ? '<div class="aviso">' + aviso + '</div>' : '') +
      '<label>Data</label><input type="date" id="f-data" value="' + TR.hoje() + '"><div class="grade2">' +
      CAMPOS.map(function (c) { return '<div><label>' + c[1] + '</label><input inputmode="decimal" data-f="' + c[0] + '" value="' + (d[c[0]] != null ? TR.fmt(d[c[0]], 1) : '') + '"></div>'; }).join('') + '</div>' +
      '<div class="sobre">Fita (cm)</div><div class="grade2">' + PER.map(function (c) { return '<div><label>' + c[1] + '</label><input inputmode="decimal" data-p="' + c[0] + '"></div>'; }).join('') + '</div>' +
      '<div style="height:14px"></div><button class="btn-acao btn-full" id="f-ok">Salvar</button><div style="height:8px"></div><button class="btn-sec btn-full" id="f-x">Cancelar</button></div>';
    document.body.appendChild(m);
    m.querySelector('#f-x').onclick = function () { m.remove(); };
    m.querySelector('#f-ok').onclick = function () {
      var o = { id: TR.id(), data: m.querySelector('#f-data').value, origem: d.origem || 'manual', perimetria: {} };
      m.querySelectorAll('[data-f]').forEach(function (i) { o[i.dataset.f] = TR.num(i.value); });
      m.querySelectorAll('[data-p]').forEach(function (i) { o.perimetria[i.dataset.p] = TR.num(i.value); });
      if (o.peso && estado.perfil.alturaCm) o.imc = +(o.peso / Math.pow(estado.perfil.alturaCm / 100, 2)).toFixed(1);
      TR.db.salvar('medidas', o).then(function () { m.remove(); return recarregar(); }).then(function () { toast('Medidas salvas · +' + (o.origem === 'laudo' ? TR.gam.XP.laudo : TR.gam.XP.medida) + ' XP'); });
    };
  }

  // ---------- Perfil ----------
  function telaPerfil() {
    var g = estado.gam, nv = g.nivel, p = estado.perfil;
    var h = '<div class="card"><div class="linha"><div><div class="t3 peq">Nível ' + nv.n + '</div><div class="n" style="font-size:28px;font-weight:700">' + nv.nome + '</div></div><div class="n ouro" style="font-size:22px">' + TR.fmt(nv.xp, 0) + ' XP</div></div>' +
      '<div class="barra" style="margin-top:10px"><i style="width:' + nv.pct * 100 + '%;background:var(--ouro)"></i></div><div class="t3 peq" style="margin-top:4px">' + (nv.prox ? 'Faltam ' + TR.fmt(nv.prox - nv.xp, 0) + ' XP para o próximo nível' : 'Nível máximo') + ' · sequência: ' + (p.sequencia || 0) + ' semana(s)</div></div>';
    h += '<div class="sobre">Conquistas</div><div class="card">' + TR.gam.CONQ.map(function (c) { var ok = p.conquistas.indexOf(c.id) >= 0; return '<div class="conq' + (ok ? '' : ' off') + '"><div class="ic">' + c.ic + '</div><div><div>' + c.nome + '</div><div class="t3 peq">' + c.desc + '</div></div></div>'; }).join('') + '</div>';
    h += '<div class="sobre">Ajustes</div><div class="card"><label>Meta de treinos por semana</label><input inputmode="numeric" id="p-meta" value="' + (p.metaSemanal || 3) + '">' +
      '<label>Altura (cm)</label><input inputmode="numeric" id="p-alt" value="' + (p.alturaCm || '') + '">' +
      '<label>URL do Worker (servidor do app)</label><input id="p-url" placeholder="https://treino.<conta>.workers.dev" value="' + TR.esc(p.workerUrl || '') + '"><div style="height:10px"></div><button class="btn-sec btn-full" id="p-salvar">Salvar ajustes</button></div>';
    h += '<div class="sobre">Apple Saúde</div><div class="card"><p class="t2 peq" style="margin-top:0">Um Atalho no iPhone lê o Saúde (Watch, balança) todo dia e envia ao Worker. Passo a passo em <b>docs/INTEGRACOES.md</b>.' +
      (p.ultimaSaude ? ' Última busca: ' + TR.dia(p.ultimaSaude) + '.' : '') + '</p><button class="btn-acao btn-full" id="p-sync">Buscar dados do Saúde agora</button></div>';
    h += '<div class="sobre">Backup</div><div class="card"><button class="btn-sec btn-full" id="p-imp">Importar backup (app antigo ou novo)</button><div style="height:8px"></div><button class="btn-sec btn-full" id="p-exp">Exportar backup .json</button>' +
      (estado.sessoes.some(function (s) { return s.demo; }) ? '<div style="height:8px"></div><button class="btn-perigo btn-full" id="p-demo">Apagar dados de exemplo</button>' : '') + '</div>';
    $app.innerHTML = h;
    document.getElementById('p-salvar').onclick = function () {
      p.metaSemanal = TR.num(document.getElementById('p-meta').value) || 3; p.alturaCm = TR.num(document.getElementById('p-alt').value); p.workerUrl = document.getElementById('p-url').value.trim();
      TR.db.salvarPerfil(p).then(recarregar).then(function () { toast('Ajustes salvos.'); });
    };
    document.getElementById('p-sync').onclick = function () {
      TR.saude.sincronizar().then(function (r) { toast(r.demo ? 'Sem Worker configurado: preencha a URL acima.' : r.novos + ' registros recebidos do Saúde.'); return recarregar(); })
        .catch(function (e) { toast('Falhou: ' + e.message); });
    };
    document.getElementById('p-exp').onclick = function () {
      TR.db.exportar().then(function (o) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = 'treino-backup-' + TR.hoje() + '.json'; a.click(); });
    };
    document.getElementById('p-imp').onclick = escolherBackup;
    var bd = document.getElementById('p-demo'); if (bd) bd.onclick = function () { if (confirm('Apagar todos os dados de exemplo?')) TR.demo.apagar().then(recarregar); };
  }

  // ---------- Navegação ----------
  var TITULOS = { treino: 'Registrar treino', historico: 'Histórico', evolucao: 'Evolução', corpo: 'Corpo', perfil: 'Perfil' };
  function render() {
    document.querySelectorAll('#abas button').forEach(function (b) { b.classList.toggle('ativa', b.dataset.aba === estado.aba); });
    document.getElementById('titulo').textContent = TITULOS[estado.aba];
    ({ treino: telaTreino, historico: telaHistorico, evolucao: telaEvolucao, corpo: telaCorpo, perfil: telaPerfil })[estado.aba]();
    $app.scrollTop = 0;
  }
  document.querySelectorAll('#abas button').forEach(function (b) { b.onclick = function () { estado.aba = b.dataset.aba; render(); }; });
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js');
  recarregar();
})(window.TR);
