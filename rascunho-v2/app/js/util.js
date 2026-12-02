/* Utilidades: número com vírgula, formatação, datas. */
window.TR = window.TR || {};
(function (TR) {
  // Aceita "37,5", "37.5", " 37 " → 37.5. Vazio ou inválido → null (nunca 0 silencioso).
  TR.num = function (v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v).trim().replace(/\s/g, '');
    if (!s) return null;
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
    var n = parseFloat(s);
    return isFinite(n) ? n : null;
  };
  // Sempre vírgula decimal.
  TR.fmt = function (n, casas) {
    if (n === null || n === undefined || !isFinite(n)) return '–';
    if (casas === undefined) casas = Math.abs(n % 1) > 0.001 ? 1 : 0;
    return n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  };
  TR.id = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  TR.hoje = function () { return TR.iso(new Date()); };
  TR.iso = function (d) { d = new Date(d); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  TR.dia = function (iso) { var p = String(iso).slice(0, 10).split('-'); return p[2] + '/' + p[1]; };
  TR.diaLongo = function (iso) {
    var d = new Date(String(iso).slice(0, 10) + 'T12:00:00');
    return d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
  };
  TR.somaDias = function (iso, n) { var d = new Date(String(iso).slice(0, 10) + 'T12:00:00'); d.setDate(d.getDate() + n); return TR.iso(d); };
  TR.diasEntre = function (a, b) { return Math.round((new Date(b.slice(0, 10) + 'T12:00:00') - new Date(a.slice(0, 10) + 'T12:00:00')) / 864e5); };
  // Segunda-feira da semana de uma data.
  TR.semana = function (iso) { var d = new Date(String(iso).slice(0, 10) + 'T12:00:00'); var w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return TR.iso(d); };
  TR.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  // ---- Classificação de exercícios (regras do app antigo, mesma ordem) ----
  TR.plano = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  TR.chaveEx = function (nome) { return TR.plano(nome).replace(/\s+/g, ' ').trim(); };
  var GRUPOS = [
    ['Dorsais', /remada alta/i],
    ['Panturrilha', /g[êe]meos|panturrilha|s[óo]leo/i],
    ['Antebraço', /antebra[çc]o|punho|preens[ãa]o|rosca inversa|farmer|handgrip/i],
    ['Bíceps', /rosca|b[íi]ceps|scott|martelo|concentrad/i],
    ['Tríceps', /tr[íi]ceps|testa|franc[êe]s|mergulho|paralelas?\b|pushdown/i],
    ['Ombros', /desenvolvimento|militar|eleva[çc][ãa]o lateral|eleva[çc][ãa]o frontal|cru\S* (inverso|invertido)|arnold|deltoid|ombro|face pull/i],
    ['Abdome', /abdominal|abd[oô]men|abdome|prancha|obl[íi]qu|eleva[çc][ãa]o de pernas|romana|core/i],
    ['Trapézio', /encolhimento|trap[ée]zio|shrug/i],
    ['Peitoral', /supino|crucifixo|cross-?over|peck|voador|peitoral|flex[ãa]o de bra[çc]o/i],
    ['Dorsais', /puxada|remada|pulldown|barra fixa|pullover|serrote|dorsal|graviton|lombar|hiperextens[ãa]o|extens[ãa]o de tronco/i],
    ['Glúteo', /gl[úu]teo|p[ée]lvic|abdutora|abdu[çc][ãa]o|coice|kickback/i],
    ['Coxa', /agachamento|\bleg\b|extensora|flexora|adutora|adu[çc][ãa]o|stiff|afundo|passada|avan[çc]o|hack|terra|cadeira|b[úu]lgar|quadr[íi]ceps|posterior de coxa|coxa/i]
  ];
  TR.grupoDe = function (nome) { for (var i = 0; i < GRUPOS.length; i++) if (GRUPOS[i][1].test(nome || '')) return GRUPOS[i][0]; return 'Outros'; };
  // "tempo": anotado em segundos (prancha, isometria, [seg]). "carga": o resto.
  TR.tipoDe = function (nome) { return /prancha|plank|isom[ée]tric|\[seg\]/i.test(nome || '') ? 'tempo' : 'carga'; };
  // Chaves da fita do app antigo ("Braço", "Cintura"…) → chaves internas.
  TR.chaveFita = function (k) {
    var p = TR.plano(k);
    // "Bíceps" conta como braço; "Pant." é panturrilha (abreviação usada no app antigo).
    var mapa = { braco: /bra[cç]o|biceps/, ombros: /ombro/, peito: /peit|torax/, cintura: /cintura/, abdome: /abdom/, quadril: /quadril/, gluteo: /gluteo/, coxa: /coxa/, panturrilha: /panturr|^pant\b/, antebraco: /antebr/ };
    for (var c in mapa) if (mapa[c].test(p)) return p.indexOf('antebr') >= 0 ? 'antebraco' : c;
    return p.replace(/[^a-z0-9]+/g, '-');
  };

  // Δ formatado com seta. desejo: +1 quando subir é bom, -1 quando descer é bom.
  TR.delta = function (atual, base, opts) {
    opts = opts || {};
    if (atual == null || base == null) return '';
    var d = atual - base, pct = base ? d / base * 100 : 0;
    var valor = opts.pct ? Math.abs(pct) : Math.abs(d);
    if (Math.abs(opts.pct ? pct : d) < (opts.tol || 0.05)) return '<span class="delta eq">= igual</span>';
    var desejo = opts.desejo === undefined ? 1 : opts.desejo;
    var cls = desejo === 0 ? 'eq' : ((d > 0) === (desejo > 0) ? 'up' : 'down');
    return '<span class="delta ' + cls + '">' + (d > 0 ? '▲ ' : '▼ ') + TR.fmt(valor, opts.casas !== undefined ? opts.casas : 1) + (opts.pct ? '%' : (opts.un || '')) + '</span>';
  };
})(window.TR);
