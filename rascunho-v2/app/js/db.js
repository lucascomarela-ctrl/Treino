/* Armazenamento local (IndexedDB). Ao mudar o formato: subir DB_VERSAO e migrar em onupgradeneeded. */
(function (TR) {
  var DB_NOME = 'treino', DB_VERSAO = 1;
  var STORES = ['exercicios', 'planos', 'sessoes', 'medidas', 'saude', 'metas', 'perfil'];
  var conexao = null;

  function abrir() {
    if (conexao) return Promise.resolve(conexao);
    return new Promise(function (ok, erro) {
      var req = indexedDB.open(DB_NOME, DB_VERSAO);
      req.onupgradeneeded = function () {
        var db = req.result;
        STORES.forEach(function (s) { if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' }); });
      };
      req.onsuccess = function () { conexao = req.result; ok(conexao); };
      req.onerror = function () { erro(req.error); };
    });
  }
  function tx(store, modo, fn) {
    return abrir().then(function (db) {
      return new Promise(function (ok, erro) {
        var t = db.transaction(store, modo), s = t.objectStore(store), r = fn(s);
        t.oncomplete = function () { ok(r instanceof IDBRequest ? r.result : r); };
        t.onerror = function () { erro(t.error); };
      });
    });
  }

  TR.db = {
    todos: function (store) { return tx(store, 'readonly', function (s) { return s.getAll(); }); },
    um: function (store, id) { return tx(store, 'readonly', function (s) { return s.get(id); }); },
    salvar: function (store, obj) { if (!obj.id) obj.id = TR.id(); return tx(store, 'readwrite', function (s) { s.put(obj); return obj; }).then(function () { return obj; }); },
    salvarVarios: function (store, lista) { return tx(store, 'readwrite', function (s) { lista.forEach(function (o) { if (!o.id) o.id = TR.id(); s.put(o); }); return lista; }); },
    apagar: function (store, id) { return tx(store, 'readwrite', function (s) { s.delete(id); }); },
    limparTudo: function () { return Promise.all(STORES.map(function (st) { return tx(st, 'readwrite', function (s) { s.clear(); }); })); },

    perfil: function () {
      return TR.db.um('perfil', 'eu').then(function (p) {
        return p || { id: 'eu', xp: 0, conquistas: [], metaSemanal: 3, alturaCm: null, workerUrl: '', ultimaSaude: null };
      });
    },
    salvarPerfil: function (p) { p.id = 'eu'; return TR.db.salvar('perfil', p); },

    exportar: function () {
      return Promise.all(STORES.map(function (s) { return TR.db.todos(s); })).then(function (r) {
        var o = { app: 'treino', versao: DB_VERSAO, exportadoEm: new Date().toISOString() };
        STORES.forEach(function (s, i) { o[s] = r[i]; });
        return o;
      });
    },

    // Importa backup do app novo ou do app antigo (index.html único). Não duplica.
    importar: function (json) {
      if (json.app === 'treino') {
        return Promise.all(STORES.map(function (s) { return json[s] && json[s].length ? TR.db.salvarVarios(s, json[s]) : null; }))
          .then(function () { return { sessoes: (json.sessoes || []).length, medidas: (json.medidas || []).length }; });
      }
      return TR.db.importarAntigo(json);
    },

    // Backup do app antigo "Diário de Treino" (app: "gym-tracker", repositório lucascomarela-ctrl/Treino):
    //   sessions: [{id, data, academia, treinoNome: "Treino B: Coxa…", exercicios: [{nome, sets: [{carga, reps, warm}]}]}]
    //   measures: [{data, peso, gordura, magra, fitas: {Braço: 37.9, …}}]
    //   plan:     {treinos: [{nome: "Treino A: …", exercicios: [{nome, esquema: "4x6", tecnica}]}]}
    // Nomes com [barras] = placas (×5 kg); prancha/isometria/[seg] = tempo em segundos no campo reps.
    // Importar de novo não duplica: ids estáveis a partir do id antigo ou da data.
    importarAntigo: function (j) {
      var brutas = j.sessions || j.sessoes || j.sessoes_completas || [];
      var medBrutas = j.measures || j.medidas || j.medidas_completas || [];
      var plano = j.plan || j.plano || j.plano_vigente || null;
      if (!Array.isArray(brutas)) throw new Error('arquivo sem a lista de sessões');
      return TR.db.todos('exercicios').then(function (exs) {
        var porChave = {}; exs.forEach(function (e) { porChave[TR.chaveEx(e.nome)] = e; });
        var novosEx = [];
        function exId(nome) {
          var k = TR.chaveEx(nome);
          if (!k) return null;
          var e = porChave[k];
          if (!e) {
            var limpo = String(nome).replace(/\s*\[(barras|seg)\]\s*/gi, ' ').trim();
            e = { id: 'ex-' + k.replace(/[^a-z0-9]+/g, '-'), nome: limpo, grupamento: TR.grupoDe(nome), tipo: TR.tipoDe(nome), fator: /\[barras\]/i.test(nome) ? 5 : 1,
              indice: /^(supino reto( com)? barra|remada curvada( com)? barra|desenvolvimento militar|stiff)/i.test(limpo) };
            porChave[k] = e; novosEx.push(e);
          }
          return e.id;
        }
        function letra(nome) { var m = /treino\s+([a-z])\b/i.exec(nome || ''); return m ? m[1].toUpperCase() : null; }
        var planos = [];
        if (plano && Array.isArray(plano.treinos)) {
          planos = plano.treinos.map(function (t) {
            var l = letra(t.nome) || '?';
            return { id: l, letra: l, nome: String(t.nome || '').replace(/^treino\s+[a-z]\s*:\s*/i, ''), origem: 'importado',
              itens: (t.exercicios || []).map(function (x) {
                var m = /(\d+)\s*[x×]\s*(\d+)/i.exec(x.esquema || '');
                return { exercicioId: exId(x.nome), series: m ? +m[1] : 3, reps: m ? +m[2] : 10, esquema: x.esquema || '', tecnica: x.tecnica || '' };
              }).filter(function (it) { return it.exercicioId; }) };
          });
        }
        var sessoes = brutas.filter(function (s) { return s && s.data; }).map(function (s) {
          return {
            id: 'ant-' + (s.id || s.data + '-' + (s.treinoNome || '')), data: String(s.data).slice(0, 10), academia: s.academia || '',
            planoId: letra(s.treinoNome), planoNome: s.treinoNome || '', importado: true,
            itens: (s.exercicios || []).map(function (x) {
              var tempo = TR.tipoDe(x.nome) === 'tempo';
              return { exercicioId: exId(x.nome), series: (x.sets || []).map(function (sr) {
                var reps = TR.num(sr.reps);
                return { carga: TR.num(sr.carga), reps: tempo ? null : reps, seg: tempo ? reps : null, aquecimento: !!sr.warm, feita: true };
              }).filter(function (sr) { return sr.carga != null || sr.reps != null || sr.seg != null; }) };
            }).filter(function (it) { return it.exercicioId && it.series.length; })
          };
        });
        var medidas = medBrutas.filter(function (m) { return m && m.data; }).map(function (m) {
          var per = {};
          Object.keys(m.fitas || {}).forEach(function (k) { var v = TR.num(m.fitas[k]); if (v != null) per[TR.chaveFita(k)] = v; });
          return { id: 'ant-med-' + String(m.data).slice(0, 10), data: String(m.data).slice(0, 10), origem: 'importado',
            peso: TR.num(m.peso), gorduraPct: TR.num(m.gordura), massaMagra: TR.num(m.magra != null ? m.magra : m.massaMagra), perimetria: per };
        });
        return Promise.all([TR.db.salvarVarios('exercicios', novosEx), TR.db.salvarVarios('planos', planos), TR.db.salvarVarios('sessoes', sessoes), TR.db.salvarVarios('medidas', medidas)])
          .then(function () { return { sessoes: sessoes.length, medidas: medidas.length, exercicios: novosEx.length, planos: planos.length }; });
      });
    }
  };
})(window.TR);
