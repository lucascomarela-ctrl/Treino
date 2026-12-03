/* Viewport e teclado no iPhone. Portado do app antigo (index.html, commit 600a342), onde já estava resolvido.
   O JS não "corrige rolagem": só mantém o #shell com a altura exata da área visível. Quando o teclado sobe,
   a área de rolagem encolhe e todo o conteúdo continua alcançável acima dele.
   a) a barra de acessórios do iOS fica por cima da área visível: reservamos uma faixa fixa para ela;
   b) no modo Tela de Início, depois que o teclado fecha, o WebKit às vezes deixa o viewport "preso" menor,
      o que deixava uma faixa preta embaixo da barra de abas. Guardamos a maior altura já vista sem teclado
      e, se a atual ficar abaixo dela, forçamos o WebKit a remedir escondendo e mostrando o #shell. */
(function () {
  var ACESSORIOS = 52, FOLGA_TOPO = 12;
  var campoFoco = null, tRevela = null, alturaMax = 0, larguraRef = 0;
  function shell() { return document.getElementById('shell'); }
  function app() { return document.getElementById('app'); }
  function alturaTeclado() { var vv = window.visualViewport; return vv ? Math.max(0, Math.round(window.innerHeight - vv.height)) : 0; }
  function campoAtivo() { var a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }

  function sincronizar() {
    var vv = window.visualViewport, sh = shell();
    if (!sh || document.visibilityState === 'hidden') return;
    var h = Math.round(vv ? vv.height : window.innerHeight);
    // minimizado, o iOS informa uma área minúscula: não encolhe (senão a tela volta preta)
    if (h < 150) { sh.style.height = ''; sh.style.top = '0px'; return; }
    var comTeclado = alturaTeclado() > 80;
    sh.style.height = h + 'px';
    sh.style.top = (vv && vv.offsetTop > 0 ? Math.round(vv.offsetTop) : 0) + 'px';
    document.documentElement.style.setProperty('--vvh', h + 'px');
    document.documentElement.style.setProperty('--acess', comTeclado ? ACESSORIOS + 'px' : '0px');
    document.body.classList.toggle('kb', comTeclado);
    if (window.scrollY !== 0) { try { window.scrollTo(0, 0); } catch (e) {} }
  }
  function registrarAlturaMax() {
    if (document.visibilityState === 'hidden' || campoAtivo()) return;
    var w = window.innerWidth, h = window.innerHeight;
    if (w !== larguraRef) { larguraRef = w; alturaMax = h; return; }
    if (h > alturaMax) alturaMax = h;
  }
  function destravar() {
    if (document.visibilityState === 'hidden' || campoAtivo()) return false;
    if (window.innerWidth !== larguraRef || !alturaMax || window.innerHeight >= alturaMax - 4) return false;
    var sh = shell(), a = app(); if (!sh) return false;
    var top = a ? a.scrollTop : 0;
    sh.style.display = 'none'; void sh.offsetHeight; sh.style.display = '';
    if (a) a.scrollTop = top;
    sincronizar(); return true;
  }
  function conferir() { if (!destravar()) registrarAlturaMax(); else setTimeout(function () { sincronizar(); registrarAlturaMax(); }, 120); }
  // Rola o #app o mínimo necessário, e só quando o campo está mesmo encoberto (cabeçalho ou teclado).
  function revelarFoco() {
    var el = campoFoco, a = app();
    if (!el || !a || !el.isConnected || document.activeElement !== el) return;
    var rc = a.getBoundingClientRect(), r = el.getBoundingClientRect();
    var limTopo = rc.top + FOLGA_TOPO, limBase = rc.bottom - (document.body.classList.contains('kb') ? ACESSORIOS : 0);
    if (limBase - limTopo < 60) return;
    var dy = r.top < limTopo ? r.top - limTopo : r.bottom > limBase ? r.bottom - limBase : 0;
    if (Math.abs(dy) >= 8) a.scrollTop = Math.max(0, Math.round(a.scrollTop + dy));
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function () { sincronizar(); clearTimeout(tRevela); tRevela = setTimeout(revelarFoco, 60); });
    window.visualViewport.addEventListener('scroll', sincronizar);
  }
  window.addEventListener('resize', function () { sincronizar(); registrarAlturaMax(); });
  window.addEventListener('orientationchange', function () { setTimeout(sincronizar, 250); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') setTimeout(conferir, 120); });
  document.addEventListener('focusin', function (e) {
    var el = e.target; if (!el || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    campoFoco = el; sincronizar(); clearTimeout(tRevela); revelarFoco(); tRevela = setTimeout(revelarFoco, 320);
  });
  document.addEventListener('focusout', function () {
    setTimeout(function () {
      if (campoAtivo()) return;
      campoFoco = null; clearTimeout(tRevela); sincronizar();
      setTimeout(conferir, 160); setTimeout(conferir, 600);
    }, 120);
  });
  sincronizar(); registrarAlturaMax();
})();
