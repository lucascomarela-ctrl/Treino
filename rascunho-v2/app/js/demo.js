/* Dados de exemplo (modo demo). Gerados de forma determinística para o app nunca abrir vazio no teste. */
(function (TR) {
  var EX = [
    ['supino-reto', 'Supino Reto Barra', 'Peitoral', 62], ['supino-incl', 'Supino Inclinado Halteres', 'Peitoral', 26],
    ['militar', 'Desenvolvimento Militar', 'Ombros', 34], ['elev-lat', 'Elevação Lateral Halteres', 'Ombros', 9],
    ['triceps-corda', 'Tríceps Corda', 'Tríceps', 26],
    ['remada', 'Remada Curvada Barra', 'Dorsais', 62], ['puxada', 'Puxada Frente', 'Dorsais', 60],
    ['rosca', 'Rosca Direta Barra', 'Bíceps', 30], ['encolhimento', 'Encolhimento Halteres', 'Trapézio', 30],
    ['agachamento', 'Agachamento Livre', 'Coxa', 80], ['stiff', 'Stiff Barra', 'Glúteo', 72],
    ['leg', 'Leg Press 45', 'Coxa', 200], ['panturrilha', 'Panturrilha em Pé', 'Panturrilha', 60], ['prancha', 'Prancha', 'Abdome', 0]
  ];
  var PLANOS = [
    { id: 'A', letra: 'A', nome: 'Costas e bíceps', ex: ['remada', 'puxada', 'encolhimento', 'rosca'] },
    { id: 'B', letra: 'B', nome: 'Peito, ombros e tríceps', ex: ['supino-reto', 'supino-incl', 'militar', 'elev-lat', 'triceps-corda'] },
    { id: 'C', letra: 'C', nome: 'Pernas e abdome', ex: ['agachamento', 'stiff', 'leg', 'panturrilha', 'prancha'] }
  ];
  function rnd(seed) { var x = Math.sin(seed) * 10000; return x - Math.floor(x); }

  TR.demo = {
    carregar: function () {
      var exs = EX.map(function (e) { return { id: e[0], nome: e[1], grupamento: e[2], tipo: e[0] === 'prancha' ? 'tempo' : 'carga', indice: ['supino-reto', 'remada', 'militar', 'stiff'].indexOf(e[0]) >= 0, demo: true }; });
      var base = {}; EX.forEach(function (e) { base[e[0]] = e[3]; });
      var planos = PLANOS.map(function (p) {
        return { id: p.id, letra: p.letra, nome: p.nome, demo: true, itens: p.ex.map(function (id) { return { exercicioId: id, series: id === 'prancha' ? 3 : 4, reps: id === 'prancha' ? 45 : (id === 'elev-lat' || id === 'triceps-corda' ? 12 : 8) }; }) };
      });
      var sessoes = [], hoje = TR.hoje(), k = 0;
      for (var d = 120; d >= 1; d--) {
        var dia = TR.somaDias(hoje, -d), dow = new Date(dia + 'T12:00:00').getDay();
        if ([1, 3, 5].indexOf(dow) < 0 || rnd(d) < 0.12) continue;
        var plano = PLANOS[k++ % 3], prog = 1 + (120 - d) / 120 * 0.07;
        sessoes.push({
          id: 'demo-s-' + dia, data: dia, academia: 'Prime', planoId: plano.id, demo: true,
          itens: plano.ex.map(function (id) {
            var n = id === 'prancha' ? 3 : 4, alvo = id === 'elev-lat' || id === 'triceps-corda' ? 12 : 8;
            var carga = Math.round(base[id] * prog / 2.5) * 2.5;
            return { exercicioId: id, series: Array.apply(null, Array(n)).map(function (_, i) {
              if (id === 'prancha') return { carga: 0, reps: null, seg: 45 + Math.round(rnd(d + i) * 15), feita: true };
              return { carga: carga, reps: Math.max(alvo - (i > 1 ? Math.round(rnd(d * 7 + i)) : 0), 5), feita: true };
            }) };
          })
        });
      }
      var medidas = [];
      for (var m = 6; m >= 0; m--) {
        var dm = TR.somaDias(hoje, -m * 30 - 3), f = (6 - m) / 6;
        medidas.push({ id: 'demo-m-' + dm, data: dm, origem: m === 0 ? 'laudo' : 'manual', demo: true,
          peso: +(80.1 - f * 1.6).toFixed(1), gorduraPct: +(22.9 - f * 1.8).toFixed(1), massaMagra: +(61.3 + f * 0.6).toFixed(1),
          massaMuscular: m === 0 ? 35.1 : null, aguaPct: m === 0 ? 55.4 : null, gorduraVisceral: m === 0 ? 8 : null, tmb: m === 0 ? 1745 : null,
          perimetria: { braco: +(37.0 + f * 0.9).toFixed(1), ombros: +(116.4 + f * 1.4).toFixed(1), peito: +(103.6 + f).toFixed(1), cintura: +(87.0 - f * 1.7).toFixed(1), coxa: +(57.6 + f * 0.7).toFixed(1) } });
      }
      var saude = [];
      for (var s = 30; s >= 0; s--) {
        var ds = TR.somaDias(hoje, -s);
        saude.push({ id: 'passos-' + ds, tipo: 'passos', data: ds, valor: Math.round(6500 + rnd(s) * 6000), demo: true });
        saude.push({ id: 'energiaAtiva-' + ds, tipo: 'energiaAtiva', data: ds, valor: Math.round(420 + rnd(s + 3) * 380), demo: true });
        saude.push({ id: 'fcRepouso-' + ds, tipo: 'fcRepouso', data: ds, valor: Math.round(58 + rnd(s + 5) * 6), demo: true });
        saude.push({ id: 'vfc-' + ds, tipo: 'vfc', data: ds, valor: Math.round(40 + rnd(s + 9) * 18), demo: true });
        saude.push({ id: 'sono-' + ds, tipo: 'sono', data: ds, valor: +(6 + rnd(s + 11) * 2).toFixed(1), demo: true });
      }
      saude.push({ id: 'vo2max-' + hoje, tipo: 'vo2max', data: hoje, valor: 41.2, demo: true });
      sessoes.slice(-10).forEach(function (se, ix) { saude.push({ id: 'treinoWatch-' + se.data + 'T19:00', tipo: 'treinoWatch', data: se.data + 'T19:00', valor: 68, detalhe: { kcal: 300 + Math.round(rnd(ix + 21) * 80), fcMedia: 118 }, demo: true }); });
      return Promise.all([TR.db.salvarVarios('exercicios', exs), TR.db.salvarVarios('planos', planos), TR.db.salvarVarios('sessoes', sessoes), TR.db.salvarVarios('medidas', medidas), TR.db.salvarVarios('saude', saude)]);
    },
    apagar: function () {
      return Promise.all(['exercicios', 'planos', 'sessoes', 'medidas', 'saude'].map(function (st) {
        return TR.db.todos(st).then(function (l) { return Promise.all(l.filter(function (o) { return o.demo; }).map(function (o) { return TR.db.apagar(st, o.id); })); });
      }));
    }
  };
})(window.TR);
