/* loader.js — inyecta los partials de views/*.html en sus <section>
   Necesita el sitio servido por HTTP (levantar.bat / http.server), no file://. */
window.partialsReady = (function () {
  const views = ['expo', 'dashboard', 'dictionary', 'rag', 'validation', 'automation', 'dbml'];
  return Promise.all(views.map(function (v) {
    return fetch('views/' + v + '.html')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (html) {
        var sec = document.getElementById('view-' + v);
        if (sec) sec.innerHTML = html;
      })
      .catch(function (e) {
        var sec = document.getElementById('view-' + v);
        if (sec) {
          sec.innerHTML = '<div class="expo-note" style="display:block;padding:16px 20px;">' +
            '<b>views/' + v + '.html no se pudo cargar</b> (' + e + '). ' +
            'El sitio debe servirse por HTTP: <code>levantar.bat</code> o ' +
            '<code>python3 -m http.server</code> desde <code>docs/db-html</code>.</div>';
        }
        console.error('[loader] views/' + v + '.html:', e);
      });
  }));
})();
