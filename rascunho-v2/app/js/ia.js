/* Chamadas ao Worker. Sem Worker configurado → modo demo, nunca quebra. */
(function (TR) {
  function base() { return TR.db.perfil().then(function (p) { return (p.workerUrl || '').replace(/\/+$/, ''); }); }

  TR.ia = {
    base: base,
    reduzirImagem: function (arquivo, max) {
      max = max || 1024;
      return new Promise(function (ok, erro) {
        var img = new Image(), url = URL.createObjectURL(arquivo);
        img.onload = function () {
          var e = Math.min(1, max / Math.max(img.width, img.height));
          var c = document.createElement('canvas'); c.width = Math.round(img.width * e); c.height = Math.round(img.height * e);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
          ok(c.toDataURL('image/jpeg', 0.82).split(',')[1]);
        };
        img.onerror = erro; img.src = url;
      });
    },
    // Foto do laudo de bioimpedância → campos numéricos.
    lerLaudo: function (arquivo) {
      return Promise.all([base(), TR.ia.reduzirImagem(arquivo)]).then(function (r) {
        var url = r[0], b64 = r[1];
        if (!url) return TR.ia.demoLaudo();
        return fetch(url + '/laudo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ imagem: b64 }) })
          .then(function (x) { if (!x.ok) throw new Error('Worker respondeu ' + x.status); return x.json(); });
      });
    },
    demoLaudo: function () {
      return Promise.resolve({ demo: true, peso: 78.2, gorduraPct: 20.8, massaMagra: 61.9, massaMuscular: 35.1, aguaPct: 55.4, gorduraVisceral: 8, tmb: 1745, imc: 24.1 });
    }
  };
})(window.TR);
