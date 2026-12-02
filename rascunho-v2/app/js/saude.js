/* Dados do Apple Saúde / Fitness. O Atalho do iPhone grava no Worker; o app busca aqui. */
(function (TR) {
  var TIPOS = {
    passos: { nome: 'Passos', un: '', casas: 0, desejo: 1 },
    energiaAtiva: { nome: 'Energia ativa', un: ' kcal', casas: 0, desejo: 1 },
    fcRepouso: { nome: 'FC de repouso', un: ' bpm', casas: 0, desejo: -1 },
    vfc: { nome: 'VFC', un: ' ms', casas: 0, desejo: 1 },
    vo2max: { nome: 'VO₂ máx.', un: '', casas: 1, desejo: 1 },
    sono: { nome: 'Sono', un: ' h', casas: 1, desejo: 1 }
  };

  TR.saude = {
    TIPOS: TIPOS,
    // Busca o que chegou no Worker desde a última vez e grava no IndexedDB.
    sincronizar: function () {
      return TR.db.perfil().then(function (p) {
        var url = (p.workerUrl || '').replace(/\/+$/, '');
        if (!url) return { demo: true, novos: 0 };
        var desde = p.ultimaSaude || TR.somaDias(TR.hoje(), -60);
        return fetch(url + '/saude?desde=' + encodeURIComponent(desde))
          .then(function (r) { if (!r.ok) throw new Error('Worker respondeu ' + r.status); return r.json(); })
          .then(function (j) { return TR.saude.gravar(j.registros || [], p); });
      });
    },
    // registros: [{tipo, data, valor, detalhe}]. Peso/gordura/magra viram medidas de origem "saude".
    gravar: function (registros, p) {
      var corpo = {}, outros = [];
      registros.forEach(function (r) {
        var dia = String(r.data).slice(0, 10);
        if (r.tipo === 'peso' || r.tipo === 'gorduraPct' || r.tipo === 'massaMagra') {
          corpo[dia] = corpo[dia] || { id: 'sau-med-' + dia, data: dia, origem: 'saude' };
          corpo[dia][r.tipo] = TR.num(r.valor);
        } else {
          outros.push({ id: r.tipo + '-' + (r.tipo === 'treinoWatch' ? r.data : dia), tipo: r.tipo, data: r.tipo === 'treinoWatch' ? r.data : dia, valor: TR.num(r.valor), detalhe: r.detalhe || null });
        }
      });
      var meds = Object.keys(corpo).map(function (k) { return corpo[k]; });
      return Promise.all([TR.db.salvarVarios('saude', outros), TR.db.salvarVarios('medidas', meds)]).then(function () {
        p.ultimaSaude = TR.hoje();
        return TR.db.salvarPerfil(p).then(function () { return { novos: outros.length + meds.length }; });
      });
    },
    // Último valor e média dos 7 dias anteriores, por tipo.
    resumo: function (saude) {
      var out = {};
      Object.keys(TIPOS).forEach(function (t) {
        var l = saude.filter(function (s) { return s.tipo === t && s.valor != null; }).sort(function (a, b) { return b.data.localeCompare(a.data); });
        if (!l.length) return;
        var ant = l.slice(1, 8), media = ant.length ? ant.reduce(function (a, s) { return a + s.valor; }, 0) / ant.length : null;
        out[t] = { ultimo: l[0], media7: media };
      });
      return out;
    },
    // Treino do Watch que casa com a sessão (mesmo dia).
    treinoDoDia: function (saude, dia) {
      return saude.find(function (s) { return s.tipo === 'treinoWatch' && String(s.data).slice(0, 10) === dia; }) || null;
    }
  };
})(window.TR);
