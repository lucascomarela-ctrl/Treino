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
        // Chave pelo nome original, com a etiqueta: "Tríceps corda" (kg) e "Tríceps corda [barras]" (placas)
        // são exercícios diferentes. Sem isso, reimportar trocava um pelo outro e multiplicava a carga por 5.
        var porChave = {}; exs.forEach(function (e) { porChave[e.chave || TR.chaveEx(e.nome)] = e; });
        var novosEx = [];
        function exId(nome) {
          var k = TR.chaveEx(nome);
          if (!k) return null;
          var e = porChave[k];
          if (!e) {
            var limpo = String(nome).replace(/\s*\[(barras|seg)\]\s*/gi, ' ').trim();
            var placas = /\[barras\]/i.test(nome);
            e = { id: 'ex-' + k.replace(/[^a-z0-9]+/g, '-'), chave: k, nome: placas ? limpo + ' (placas)' : limpo, grupamento: TR.grupoDe(nome), tipo: TR.tipoDe(nome), fator: placas ? 5 : 1,
              indice: /^(supino reto( com)? barra|remada curvada( com)? barra|desenvolvimento militar|stiff)/i.test(limpo) };
            porChave[k] = e; novosEx.push(e);
          }
          return e.id;
        }
        function letra(nome) { var m = /treino\s+([a-z])\b/i.exec(nome || ''); return m ? m[1].toUpperCase() : null; }
        // A sessão só fica ligada a um treino do plano atual quando o nome bate. Mesociclos antigos
        // ("Treino A: Peitoral…") não viram o "A" de hoje ("Treino A: Perna"); ficam com o nome original.
        var letraDoPlano = {};
        if (plano && Array.isArray(plano.treinos)) plano.treinos.forEach(function (t) { var l = letra(t.nome); if (l) letraDoPlano[TR.chaveEx(t.nome)] = l; });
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
            planoId: letraDoPlano[TR.chaveEx(s.treinoNome)] || null, planoNome: s.treinoNome || '', obs: s.obs || '', importado: true,
            itens: (s.exercicios || []).map(function (x) {
              var tempo = TR.tipoDe(x.nome) === 'tempo';
              return { exercicioId: exId(x.nome), tecnica: x.tecnica || '', series: (x.sets || []).map(function (sr) {
                var reps = TR.num(sr.reps);
                return { carga: TR.num(sr.carga), reps: tempo ? null : reps, seg: tempo ? reps : null, aquecimento: !!sr.warm, feita: true };
              }).filter(function (sr) { return sr.carga != null || sr.reps != null || sr.seg != null; }) };
            }).filter(function (it) { return it.exercicioId && it.series.length; })
          };
        });
        var medidas = medBrutas.filter(function (m) { return m && m.data; }).map(function (m) {
          var per = {};
          // Fita do app antigo vem por lado ("Bíceps D", "Bíceps E", "Pant. D"…). Guarda cada lado
          // (bracoD, bracoE) e, na chave base (braco), a média dos dois, que é o que a tela Corpo compara.
          var lados = {};
          Object.keys(m.fitas || {}).forEach(function (k) {
            var v = TR.num(m.fitas[k]); if (v == null) return;
            var lado = /\s([de])\.?$/i.exec(TR.plano(k).trim()), base = TR.chaveFita(lado ? String(k).trim().slice(0, -lado[0].length) : k);
            if (!lado) { per[base] = v; return; }
            per[base + lado[1].toUpperCase()] = v;
            (lados[base] = lados[base] || []).push(v);
          });
          Object.keys(lados).forEach(function (b) { if (per[b] == null) per[b] = Math.round(lados[b].reduce(function (a, x) { return a + x; }, 0) / lados[b].length * 10) / 10; });
          // O app antigo não guarda massa magra: quando falta, sai de peso × (1 − gordura%).
          var peso = TR.num(m.peso), gord = TR.num(m.gordura), magra = TR.num(m.magra != null ? m.magra : m.massaMagra);
          if (magra == null && peso != null && gord != null) magra = Math.round(peso * (1 - gord / 100) * 10) / 10;
          return { id: 'ant-med-' + String(m.data).slice(0, 10), data: String(m.data).slice(0, 10), origem: 'importado',
            peso: peso, gorduraPct: gord, massaMagra: magra, perimetria: per };
        });
        // O plano do backup substitui o plano importado antes: um backup antigo (com Treino D) não deixa
        // o "D" sobrando quando depois entra um backup mais novo só com A/B/C.
        var limparPlanos = !planos.length ? Promise.resolve() : TR.db.todos('planos').then(function (ps) {
          var novos = {}; planos.forEach(function (p) { novos[p.id] = true; });
          return Promise.all(ps.filter(function (p) { return p.origem === 'importado' && !novos[p.id]; }).map(function (p) { return TR.db.apagar('planos', p.id); }));
        });
        var datas = sessoes.map(function (s) { return s.data; }).sort();
        return limparPlanos.then(function () {
          return Promise.all([TR.db.salvarVarios('exercicios', novosEx), TR.db.salvarVarios('planos', planos), TR.db.salvarVarios('sessoes', sessoes), TR.db.salvarVarios('medidas', medidas)]);
        }).then(function () { return { sessoes: sessoes.length, medidas: medidas.length, exercicios: novosEx.length, planos: planos.length, de: datas[0], ate: datas[datas.length - 1], exportadoEm: j.exportedAt || null }; });
      });
    }
  };
})(window.TR);
