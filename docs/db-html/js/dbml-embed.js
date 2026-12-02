/* dbml-embed.js — arma el enlace de dbdiagram.io a partir del .dbml local.
   Documentación oficial: https://docs.dbdiagram.io/dbml-in-link-diagram
   El DBML viaja en el fragmento (#c=) en base64; dbdiagram.io lo renderiza
   sin cuenta ni API key. Se ejecuta cuando los partials ya están en el DOM. */
(function () {
  var SRC = 'dbml/instituto.dbml';

  function toBase64(text) {
    var bytes = new TextEncoder().encode(text);          // UTF-8
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function setStatus(msg) {
    var el = document.getElementById('dbmlStatus');
    if (el) el.textContent = msg;
  }

  function render() {
    var iframe = document.getElementById('dbmlFrame');
    if (!iframe) return;                                  // vista no inyectada

    fetch(SRC)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      })
      .then(function (dbml) {
        var url = 'https://dbdiagram.io/embed#c=' + encodeURIComponent(toBase64(dbml));
        iframe.src = url;
        var open = document.getElementById('dbmlOpen');
        if (open) open.href = url;
        setStatus('dbdiagram.io/embed — ' + dbml.split('\n').length + ' líneas de DBML · ' + SRC);
        iframe.addEventListener('load', function () {
          setStatus('dbdiagram.io/embed — ' + SRC + ' renderizado (' + dbml.split('\n').length + ' líneas)');
        });
      })
      .catch(function (e) {
        setStatus('No se pudo leer ' + SRC + ' (' + e.message + '). ' +
                  'Sirver el sitio por HTTP: levantar.bat o python3 -m http.server.');
      });
  }

  function start() {
    if (window.partialsReady) { window.partialsReady.then(render, render); } else { render(); }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
