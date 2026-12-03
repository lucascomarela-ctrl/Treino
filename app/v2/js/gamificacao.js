/* XP, níveis, sequência semanal e conquistas. */
(function (TR) {
  var NIVEIS = [
    { nome: 'Iniciante', xp: 0 }, { nome: 'Frequentador', xp: 500 }, { nome: 'Constante', xp: 1500 },
    { nome: 'Forte', xp: 4000 }, { nome: 'Atleta', xp: 9000 }, { nome: 'Lenda', xp: 18000 }
  ];
  var XP = { sessao: 50, recorde: 30, medida: 20, laudo: 30, meta: 100, semanaCheia: 40 };
  var CONQ = [
    { id: 'primeira', ic: '🏁', nome: 'Primeiro treino', desc: 'Salvou a primeira sessão', ok: function (c) { return c.sessoes >= 1; } },
    { id: 's25', ic: '🔥', nome: '25 sessões', desc: '25 treinos registrados', ok: function (c) { return c.sessoes >= 25; } },
    { id: 's100', ic: '💯', nome: '100 sessões', desc: '100 treinos registrados', ok: function (c) { return c.sessoes >= 100; } },
    { id: 'seq4', ic: '📅', nome: 'Mês firme', desc: '4 semanas seguidas batendo a meta', ok: function (c) { return c.sequencia >= 4; } },
    { id: 'seq12', ic: '🗓️', nome: 'Trimestre firme', desc: '12 semanas seguidas', ok: function (c) { return c.sequencia >= 12; } },
    { id: 'ton100', ic: '🏗️', nome: '100 toneladas', desc: 'Somou 100 t levantadas', ok: function (c) { return c.tonTotal >= 100000; } },
    { id: 'pc1', ic: '⚖️', nome: 'Supino = peso corporal', desc: 'e1RM do supino ≥ seu peso', ok: function (c) { return c.supinoPc >= 1; } },
    { id: 'corpo', ic: '📏', nome: 'De olho no corpo', desc: '6 registros de medidas', ok: function (c) { return c.medidas >= 6; } },
    { id: 'relogio', ic: '⌚', nome: 'Pulso conectado', desc: 'Recebeu dados do Apple Saúde', ok: function (c) { return c.saude >= 1; } }
  ];

  TR.gam = {
    XP: XP, CONQ: CONQ,
    nivel: function (xp) {
      var i = 0; while (i + 1 < NIVEIS.length && xp >= NIVEIS[i + 1].xp) i++;
      var prox = NIVEIS[i + 1];
      return { n: i + 1, nome: NIVEIS[i].nome, xp: xp, prox: prox ? prox.xp : null, pct: prox ? (xp - NIVEIS[i].xp) / (prox.xp - NIVEIS[i].xp) : 1 };
    },
    // Semanas seguidas (até a passada, e a atual se já bateu) com sessões ≥ meta.
    sequencia: function (sessoes, meta) {
      var porSem = {}; sessoes.forEach(function (s) { var k = TR.semana(s.data); porSem[k] = (porSem[k] || 0) + 1; });
      var seg = TR.semana(TR.hoje()), n = 0;
      if ((porSem[seg] || 0) >= meta) n++;
      for (var w = TR.somaDias(seg, -7); (porSem[w] || 0) >= meta; w = TR.somaDias(w, -7)) n++;
      return n;
    },
    // Recalcula XP e conquistas a partir dos dados (determinístico: não depende de histórico de eventos).
    recalcular: function () {
      return Promise.all([TR.db.todos('sessoes'), TR.db.todos('medidas'), TR.db.todos('saude'), TR.db.todos('exercicios'), TR.db.perfil()]).then(function (r) {
        var sessoes = r[0], medidas = r[1], saude = r[2], exs = r[3], p = r[4];
        var exMap = {}; exs.forEach(function (e) { exMap[e.id] = e; });
        var tonTotal = 0, rec = 0;
        sessoes.slice().sort(function (a, b) { return a.data.localeCompare(b.data); }).forEach(function (s, i, arr) {
          tonTotal += TR.m.tonelagem(s, exMap);
          rec += TR.m.recordes(s, arr.slice(0, i)).length;
        });
        var porSem = {}; sessoes.forEach(function (s) { var k = TR.semana(s.data); porSem[k] = (porSem[k] || 0) + 1; });
        var semanasCheias = Object.keys(porSem).filter(function (k) { return porSem[k] >= (p.metaSemanal || 3); }).length;
        var laudos = medidas.filter(function (m) { return m.origem === 'laudo'; }).length;
        var xp = sessoes.length * XP.sessao + rec * XP.recorde + (medidas.length - laudos) * XP.medida + laudos * XP.laudo + semanasCheias * XP.semanaCheia;
        var peso = medidas.slice().sort(function (a, b) { return b.data.localeCompare(a.data); }).find(function (m) { return m.peso; });
        var sup = exs.find(function (e) { return /supino reto/i.test(e.nome); });
        var ctx = {
          sessoes: sessoes.length, sequencia: TR.gam.sequencia(sessoes, p.metaSemanal || 3), tonTotal: tonTotal, medidas: medidas.length,
          saude: saude.length, supinoPc: sup && peso ? (TR.m.melhorE1rm(sessoes, sup.id) || 0) / peso.peso : 0
        };
        p.xp = xp; p.sequencia = ctx.sequencia;
        p.conquistas = CONQ.filter(function (c) { return c.ok(ctx); }).map(function (c) { return c.id; });
        return TR.db.salvarPerfil(p).then(function () { return { perfil: p, ctx: ctx, nivel: TR.gam.nivel(xp) }; });
      });
    }
  };
})(window.TR);
