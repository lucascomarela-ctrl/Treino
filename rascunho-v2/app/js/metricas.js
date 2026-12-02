/* Regras de cálculo. Tudo exato no aparelho; nada disso vai para a IA. */
(function (TR) {
  // Séries que contam: feitas, sem aquecimento, com carga e reps (ou segundos, nos exercícios por tempo).
  function seriesValidas(item) {
    return (item.series || []).filter(function (s) { return s.feita !== false && !s.aquecimento && s.carga != null && (s.reps != null || s.seg != null); });
  }
  // Mapa de exercícios carregado pelo app em TR.m.ex. Placas: carga × fator (1 placa = 5 kg).
  function exDe(id, exMap) { return (exMap && exMap[id]) || TR.m.ex[id] || {}; }
  function kg(it, s, exMap) { return (s.carga || 0) * (exDe(it.exercicioId, exMap).fator || 1); }
  TR.m = {
    ex: {},
    // Tonelagem (kg), regra do app antigo: sem aquecimento; placas × 5; exercício por tempo = kg × minutos.
    tonelagem: function (sessao, exMap) {
      var t = 0;
      (sessao.itens || []).forEach(function (it) {
        var tempo = exDe(it.exercicioId, exMap).tipo === 'tempo';
        seriesValidas(it).forEach(function (s) { t += kg(it, s, exMap) * (tempo ? (s.seg || 0) / 60 : (s.reps || 0)); });
      });
      return t;
    },
    seriesFeitas: function (sessao) { var n = 0; (sessao.itens || []).forEach(function (it) { n += seriesValidas(it).length; }); return n; },
    // Epley, limitado a 15 reps (instruções do projeto Treino). Exercício por tempo não entra.
    e1rm: function (carga, reps) { if (!carga || !reps || reps > 15) return null; return reps === 1 ? carga : carga * (1 + reps / 30); },
    melhorE1rm: function (sessoes, exercicioId, desde, ate) {
      var melhor = null;
      sessoes.forEach(function (s) {
        if (desde && s.data < desde) return; if (ate && s.data > ate) return;
        (s.itens || []).forEach(function (it) {
          if (it.exercicioId !== exercicioId) return;
          seriesValidas(it).forEach(function (sr) { if (exDe(it.exercicioId).tipo === 'tempo') return; var e = TR.m.e1rm(kg(it, sr), sr.reps); if (e && (!melhor || e > melhor)) melhor = e; });
        });
      });
      return melhor;
    },
    // Última execução de um exercício (para preencher a carga da última vez).
    ultimaVez: function (sessoes, exercicioId, antesDe) {
      var ord = sessoes.slice().sort(function (a, b) { return b.data.localeCompare(a.data); });
      for (var i = 0; i < ord.length; i++) {
        if (antesDe && ord[i].data >= antesDe) continue;
        var it = (ord[i].itens || []).find(function (x) { return x.exercicioId === exercicioId; });
        if (it && seriesValidas(it).length) return { data: ord[i].data, series: seriesValidas(it) };
      }
      return null;
    },
    volumeExercicio: function (series) { return series.reduce(function (a, s) { return a + (s.carga || 0) * (s.reps || 0); }, 0); },
    // Recorde nesta sessão? Compara com todo o histórico anterior.
    recordes: function (sessao, sessoes) {
      var r = [];
      (sessao.itens || []).forEach(function (it) {
        var agora = TR.m.melhorE1rm([sessao], it.exercicioId);
        var antes = TR.m.melhorE1rm(sessoes.filter(function (s) { return s.id !== sessao.id && s.data <= sessao.data; }), it.exercicioId);
        if (agora && antes && agora > antes + 0.01) r.push({ exercicioId: it.exercicioId, e1rm: agora, antes: antes });
      });
      return r;
    },
    periodo: function (sessoes, dias, exMap, fim) {
      fim = fim || TR.hoje();
      var ini = TR.somaDias(fim, -dias + 1), iniAnt = TR.somaDias(ini, -dias), fimAnt = TR.somaDias(ini, -1);
      function soma(a, b) { var l = sessoes.filter(function (s) { return s.data >= a && s.data <= b; }); return { n: l.length, ton: l.reduce(function (x, s) { return x + TR.m.tonelagem(s, exMap); }, 0) }; }
      var at = soma(ini, fim), an = soma(iniAnt, fimAnt);
      return { ini: ini, fim: fim, sessoes: at.n, ton: at.ton, porSemana: at.n / (dias / 7), base: { sessoes: an.n, ton: an.ton, porSemana: an.n / (dias / 7) } };
    },
    // Tonelagem por semana (últimas n semanas) para o gráfico.
    serieSemanal: function (sessoes, n, exMap) {
      var seg = TR.semana(TR.hoje()), out = [];
      for (var i = n - 1; i >= 0; i--) {
        var a = TR.somaDias(seg, -7 * i), b = TR.somaDias(a, 6);
        out.push({ x: a, y: sessoes.filter(function (s) { return s.data >= a && s.data <= b; }).reduce(function (t, s) { return t + TR.m.tonelagem(s, exMap); }, 0) / 1000 });
      }
      return out;
    }
  };

  // Gráfico de linha simples em SVG (sem biblioteca).
  TR.grafico = function (pontos, opts) {
    opts = opts || {};
    var p = pontos.filter(function (q) { return q.y != null; });
    if (p.length < 2) return '<p class="t3 peq">Poucos registros para o gráfico.</p>';
    var W = 340, H = 120, m = 8;
    var ys = p.map(function (q) { return q.y; }), min = Math.min.apply(0, ys), max = Math.max.apply(0, ys);
    if (max === min) { max += 1; min -= 1; }
    var pts = p.map(function (q, i) { return [m + i * (W - 2 * m) / (p.length - 1), H - m - (q.y - min) / (max - min) * (H - 2 * m)]; });
    var d = pts.map(function (xy, i) { return (i ? 'L' : 'M') + xy[0].toFixed(1) + ' ' + xy[1].toFixed(1); }).join(' ');
    var cor = opts.cor || 'var(--acao)';
    var ult = pts[pts.length - 1];
    return '<svg class="graf" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><path d="' + d + '" fill="none" stroke="' + cor + '" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>' +
      '<circle cx="' + ult[0] + '" cy="' + ult[1] + '" r="4" fill="' + cor + '"/></svg>' +
      '<div class="linha t3 peq"><span>' + TR.dia(p[0].x) + '</span><span>' + TR.dia(p[p.length - 1].x) + '</span></div>';
  };
})(window.TR);
