/* dbml-embed.js — Renderizador interactivo de DBML + posiciones .dbdiagram.
   Lee modulos-config.json, carga cada .dbml y su .dbdiagram asociado,
   dibuja las tablas en sus coordenadas exactas (con auto-layout de respaldo),
   conecta las FK mediante rutas SVG ortogonales y permite paneo, zoom y arrastre. */
(function () {
  'use strict';

  var CONFIG_SRC = 'dbml/modulos-config.json';
  var SVG_NS = 'http://www.w3.org/2000/svg';

  var FALLBACK_MODULOS = [
    { clave: '01-seguridad', nombre: '01 · Seguridad y accesos', archivo: 'dbml/modulos/01-seguridad.dbml', layout: 'dbml/modulos/01-seguridad.dbdiagram', descripcion: 'usuario, aviso', tablas: 2, enums: ['rol_usuario'] },
    { clave: '02-curricular', nombre: '02 · Estructura curricular', archivo: 'dbml/modulos/02-curricular.dbml', layout: 'dbml/modulos/02-curricular.dbdiagram', descripcion: 'carrera, plan_estudio, materia, correlatividad, ciclo_lectivo, periodo_inscripcion', tablas: 6, enums: ['tipo_correlatividad', 'estado_ciclo', 'tipo_periodo'] },
    { clave: '03-alumnos', nombre: '03 · Alumnos y legajos', archivo: 'dbml/modulos/03-alumnos.dbml', layout: 'dbml/modulos/03-alumnos.dbdiagram', descripcion: 'alumno, inscripcion_carrera', tablas: 2, enums: ['estado_alumno', 'estado_inscripcion_carrera'] },
    { clave: '04-docentes', nombre: '04 · Docentes y asignaciones', archivo: 'dbml/modulos/04-docentes.dbml', layout: 'dbml/modulos/04-docentes.dbdiagram', descripcion: 'docente, asignacion_materia', tablas: 2, enums: ['cargo_docente'] },
    { clave: '05-cursadas', nombre: '05 · Cursadas, asistencias y parciales', archivo: 'dbml/modulos/05-cursadas.dbml', layout: 'dbml/modulos/05-cursadas.dbdiagram', descripcion: 'inscripcion_cursada, asistencia, calificacion_parcial', tablas: 3, enums: ['condicion_cursada', 'instancia_evaluacion'] },
    { clave: '06-examenes', nombre: '06 · Mesas de examen y actas', archivo: 'dbml/modulos/06-examenes.dbml', layout: 'dbml/modulos/06-examenes.dbdiagram', descripcion: 'mesa_examen, acta_examen, inscripcion_examen', tablas: 3, enums: ['estado_acta', 'estado_inscripcion_examen'] },
    { clave: '07-documentos', nombre: '07 · Documentación institucional', archivo: 'dbml/modulos/07-documentos.dbml', layout: 'dbml/modulos/07-documentos.dbdiagram', descripcion: 'plantilla_documento', tablas: 1, enums: [] },
    { clave: 'all', nombre: 'Todo — Modelo completo', archivo: 'dbml/instituto.dbml', layout: 'dbml/instituto.dbdiagram', descripcion: 'Todas las tablas, enums y relaciones del modelo instituto', tablas: 19, enums: 11 }
  ];

  var TABLE_COLORS = {
    usuario: '#3b82f6',
    aviso: '#3b82f6',
    carrera: '#10b981',
    plan_estudio: '#10b981',
    materia: '#10b981',
    correlatividad: '#10b981',
    ciclo_lectivo: '#10b981',
    periodo_inscripcion: '#10b981',
    alumno: '#8b5cf6',
    inscripcion_carrera: '#8b5cf6',
    docente: '#06b6d4',
    asignacion_materia: '#06b6d4',
    inscripcion_cursada: '#f59e0b',
    asistencia: '#f59e0b',
    calificacion_parcial: '#f59e0b',
    mesa_examen: '#f43f5e',
    acta_examen: '#f43f5e',
    inscripcion_examen: '#f43f5e',
    plantilla_documento: '#64748b'
  };

  var state = {
    modules: {},
    modKeys: [],
    currentKey: null,
    ast: null,
    rawDbml: '',
    rawLayout: null,
    positions: {},
    initialPositions: {},
    tableEls: {},
    colOffsets: {},
    edgeGroups: [],
    mode: 'diagram',
    zoom: 1,
    tx: 40,
    ty: 40,
    needsFit: false,
    bound: false
  };

  function $(id) {
    return document.getElementById(id);
  }

  function toBase64(text) {
    var bytes = new TextEncoder().encode(text);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function buildEmbedUrl(dbmlText) {
    return 'https://dbdiagram.io/embed#theme=dark&c=' + encodeURIComponent(toBase64(dbmlText));
  }

  function notify(msg) {
    if (typeof window.showToast === 'function') {
      window.showToast(msg);
    } else {
      setStatus(msg);
    }
  }

  function setStatus(msg) {
    var el = $('dbmlStatus');
    if (el) el.textContent = msg;
  }

  function setHint(msg) {
    var el = $('dbmlPickerHint');
    if (el) el.textContent = msg;
  }

  function setLayoutBadge(text, isAuto) {
    var el = $('dbmlLayoutBadge');
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('is-auto', Boolean(isAuto));
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function layoutPathFor(mod) {
    if (mod.layout) return mod.layout;
    return mod.archivo.replace(/\.dbml$/i, '.dbdiagram');
  }

  function estimateHeight(table) {
    var cols = Math.max(1, table.columns.length);
    return 36 + cols * 24 + (table.note ? 36 : 8);
  }

  /* Auto-layout topológico en capas para módulos sin posiciones en .dbdiagram */
  function computeAutoLayout(ast, presetPositions) {
    var positions = {};
    var missing = [];

    ast.tables.forEach(function (t) {
      if (presetPositions[t.name]) {
        positions[t.name] = { x: presetPositions[t.name].x, y: presetPositions[t.name].y };
      } else {
        missing.push(t);
      }
    });

    if (!missing.length) return positions;

    // Construir grafo dirigido desde tabla referenciada (1) hacia tabla dependiente (N)
    var outEdges = {};
    var inDegree = {};
    ast.tables.forEach(function (t) {
      outEdges[t.name] = [];
      inDegree[t.name] = 0;
    });

    ast.refs.forEach(function (r) {
      if (r.fromTable === r.toTable) return;
      var parent = r.op === '<' ? r.fromTable : r.toTable;
      var child = r.op === '<' ? r.toTable : r.fromTable;
      if (outEdges[parent] && inDegree[child] != null) {
        outEdges[parent].push(child);
        inDegree[child]++;
      }
    });

    // Asignar profundidad (columna) con Kahn + relajación
    var layer = {};
    var queue = [];
    ast.tables.forEach(function (t) {
      layer[t.name] = 0;
      if (inDegree[t.name] === 0) queue.push(t.name);
    });

    var visited = 0;
    while (queue.length && visited < ast.tables.length * 4) {
      var cur = queue.shift();
      visited++;
      (outEdges[cur] || []).forEach(function (nxt) {
        if (layer[nxt] <= layer[cur]) {
          layer[nxt] = layer[cur] + 1;
        }
        inDegree[nxt]--;
        if (inDegree[nxt] <= 0) queue.push(nxt);
      });
    }

    // Si hay posiciones previas, colocar las faltantes a la derecha del bounding box
    var startX = 20;
    var startY = 20;
    var existingNames = Object.keys(positions);
    if (existingNames.length) {
      var maxExX = -Infinity;
      var minExY = Infinity;
      existingNames.forEach(function (name) {
        if (positions[name].x > maxExX) maxExX = positions[name].x;
        if (positions[name].y < minExY) minExY = positions[name].y;
      });
      startX = maxExX + 330;
      startY = minExY;
    }

    // Agrupar tablas faltantes por capa
    var byLayer = {};
    missing.forEach(function (t) {
      var l = layer[t.name] || 0;
      if (!byLayer[l]) byLayer[l] = [];
      byLayer[l].push(t);
    });

    var layerKeys = Object.keys(byLayer).map(Number).sort(function (a, b) { return a - b; });
    var colGap = 330;
    var rowGap = 44;

    layerKeys.forEach(function (lKey, colIdx) {
      var colTables = byLayer[lKey];
      var curY = startY;
      colTables.forEach(function (t) {
        positions[t.name] = {
          x: startX + colIdx * colGap,
          y: curY
        };
        curY += estimateHeight(t) + rowGap;
      });
    });

    return positions;
  }

  function resolvePositions(ast, layoutJson) {
    var preset = {};
    var list = (layoutJson && layoutJson.defaultView && Array.isArray(layoutJson.defaultView.tablePositions))
      ? layoutJson.defaultView.tablePositions
      : [];

    list.forEach(function (item) {
      if (!item || typeof item.x !== 'number' || typeof item.y !== 'number') return;
      preset[item.name] = { x: item.x, y: item.y };
      if (item.schemaName) {
        preset[item.schemaName + '.' + item.name] = { x: item.x, y: item.y };
      }
    });

    var matched = 0;
    var normalizedPreset = {};
    ast.tables.forEach(function (t) {
      var hit = preset[t.name] || preset[t.schema + '.' + t.name];
      if (hit) {
        normalizedPreset[t.name] = hit;
        matched++;
      }
    });

    var finalPositions = computeAutoLayout(ast, normalizedPreset);
    return {
      positions: finalPositions,
      matchedCount: matched,
      totalCount: ast.tables.length
    };
  }

  function hasTableInDictionary(tableName) {
    if (typeof TABLES_DATA === 'undefined' || !Array.isArray(TABLES_DATA)) return false;
    return TABLES_DATA.some(function (t) { return t.name === tableName || t.id === tableName; });
  }

  function applyTransform() {
    var world = $('dbmlWorld');
    if (world) {
      world.style.transform = 'translate(' + state.tx + 'px, ' + state.ty + 'px) scale(' + state.zoom + ')';
    }
    var zoomLabel = $('dbmlZoomReset');
    if (zoomLabel) {
      zoomLabel.textContent = Math.round(state.zoom * 100) + '%';
    }
  }

  function fitToScreen() {
    var viewport = $('dbmlViewport');
    if (!viewport || !state.ast || !state.ast.tables.length) return;
    var vw = viewport.clientWidth;
    var vh = viewport.clientHeight;
    if (vw < 20 || vh < 20) {
      state.needsFit = true;
      return;
    }

    var minX = Infinity;
    var minY = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;

    state.ast.tables.forEach(function (t) {
      var pos = state.positions[t.name];
      var el = state.tableEls[t.name];
      if (!pos || !el) return;
      var w = el.offsetWidth || (t.isStub ? 196 : 244);
      var h = el.offsetHeight || estimateHeight(t);
      if (pos.x < minX) minX = pos.x;
      if (pos.y < minY) minY = pos.y;
      if (pos.x + w > maxX) maxX = pos.x + w;
      if (pos.y + h > maxY) maxY = pos.y + h;
    });

    if (!isFinite(minX)) return;

    var contentW = Math.max(1, maxX - minX);
    var contentH = Math.max(1, maxY - minY);
    var pad = 44;
    var scaleX = (vw - pad * 2) / contentW;
    var scaleY = (vh - pad * 2) / contentH;
    var zoom = Math.min(scaleX, scaleY, 1.08);
    zoom = Math.max(0.18, Math.min(1.6, zoom));

    state.zoom = zoom;
    state.tx = (vw - contentW * zoom) / 2 - minX * zoom;
    state.ty = (vh - contentH * zoom) / 2 - minY * zoom;
    state.needsFit = false;
    applyTransform();
  }

  function zoomAt(factor, clientX, clientY) {
    var viewport = $('dbmlViewport');
    if (!viewport) return;
    var rect = viewport.getBoundingClientRect();
    var px = clientX != null ? (clientX - rect.left) : rect.width / 2;
    var py = clientY != null ? (clientY - rect.top) : rect.height / 2;

    var nextZoom = Math.max(0.15, Math.min(2.2, state.zoom * factor));
    var ratio = nextZoom / state.zoom;
    state.tx = px - (px - state.tx) * ratio;
    state.ty = py - (py - state.ty) * ratio;
    state.zoom = nextZoom;
    applyTransform();
  }

  function measureColumnOffsets() {
    state.colOffsets = {};
    if (!state.ast) return;

    state.ast.tables.forEach(function (t) {
      var el = state.tableEls[t.name];
      if (!el) return;
      var map = {};
      var rows = el.querySelectorAll('.dbml-col');
      rows.forEach(function (row) {
        var colName = row.getAttribute('data-col');
        map[colName] = row.offsetTop + row.offsetHeight / 2;
      });
      state.colOffsets[t.name] = map;
    });
  }

  function buildRoundedOrthogonalPath(pts, radius) {
    if (pts.length < 2) return '';
    var d = 'M ' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 1; i < pts.length - 1; i++) {
      var prev = pts[i - 1];
      var cur = pts[i];
      var next = pts[i + 1];
      var dx1 = cur[0] - prev[0];
      var dy1 = cur[1] - prev[1];
      var dx2 = next[0] - cur[0];
      var dy2 = next[1] - cur[1];
      var len1 = Math.hypot(dx1, dy1);
      var len2 = Math.hypot(dx2, dy2);
      var r = Math.min(radius, len1 / 2, len2 / 2);

      if (r < 0.5) {
        d += ' L ' + cur[0].toFixed(1) + ' ' + cur[1].toFixed(1);
        continue;
      }

      var p1x = cur[0] - (dx1 / len1) * r;
      var p1y = cur[1] - (dy1 / len1) * r;
      var p2x = cur[0] + (dx2 / len2) * r;
      var p2y = cur[1] + (dy2 / len2) * r;
      d += ' L ' + p1x.toFixed(1) + ' ' + p1y.toFixed(1);
      d += ' Q ' + cur[0].toFixed(1) + ' ' + cur[1].toFixed(1) + ' ' + p2x.toFixed(1) + ' ' + p2y.toFixed(1);
    }
    var last = pts[pts.length - 1];
    d += ' L ' + last[0].toFixed(1) + ' ' + last[1].toFixed(1);
    return d;
  }

  function buildMarkerPath(x, y, outDir, isMany) {
    // outDir: +1 si la línea sale hacia la derecha desde la tabla, -1 si sale hacia la izquierda
    if (isMany) {
      var tipX = x + outDir * 9;
      return 'M ' + x.toFixed(1) + ' ' + (y - 4.5).toFixed(1) +
             ' L ' + tipX.toFixed(1) + ' ' + y.toFixed(1) +
             ' L ' + x.toFixed(1) + ' ' + (y + 4.5).toFixed(1);
    }
    var barX = x + outDir * 7;
    return 'M ' + barX.toFixed(1) + ' ' + (y - 4.5).toFixed(1) +
           ' L ' + barX.toFixed(1) + ' ' + (y + 4.5).toFixed(1);
  }

  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(function (k) {
      el.setAttribute(k, attrs[k]);
    });
    return el;
  }

  function showEdgeHud(text) {
    var hud = $('dbmlEdgeHud');
    if (!hud) return;
    if (!text) {
      hud.classList.remove('is-visible');
      return;
    }
    hud.textContent = text;
    hud.classList.add('is-visible');
  }

  function setHighlight(filter) {
    state.edgeGroups.forEach(function (item) {
      var ref = item.ref;
      var active = false;
      if (!filter) {
        item.group.classList.remove('is-active', 'is-dimmed');
        return;
      }
      if (filter.edgeIndex != null) {
        active = filter.edgeIndex === item.index;
      } else if (filter.table && filter.col) {
        active = (ref.fromTable === filter.table && ref.fromCol === filter.col) ||
                 (ref.toTable === filter.table && ref.toCol === filter.col);
      } else if (filter.table) {
        active = ref.fromTable === filter.table || ref.toTable === filter.table;
      }
      item.group.classList.toggle('is-active', active);
      item.group.classList.toggle('is-dimmed', !active);
    });

    Object.keys(state.tableEls).forEach(function (tName) {
      var el = state.tableEls[tName];
      el.classList.toggle('is-highlighted', Boolean(filter && filter.table === tName));
    });
  }

  function redrawEdges() {
    var svg = $('dbmlEdges');
    if (!svg || !state.ast) return;

    measureColumnOffsets();
    svg.innerHTML = '';
    state.edgeGroups = [];

    // Agrupar aristas paralelas entre el mismo par de tablas para separar sus codos
    var pairBuckets = {};
    state.ast.refs.forEach(function (ref, idx) {
      var a = ref.fromTable < ref.toTable ? ref.fromTable : ref.toTable;
      var b = ref.fromTable < ref.toTable ? ref.toTable : ref.fromTable;
      var key = a + '::' + b;
      if (!pairBuckets[key]) pairBuckets[key] = [];
      pairBuckets[key].push(idx);
    });

    state.ast.refs.forEach(function (ref, idx) {
      var pos1 = state.positions[ref.fromTable];
      var pos2 = state.positions[ref.toTable];
      var el1 = state.tableEls[ref.fromTable];
      var el2 = state.tableEls[ref.toTable];
      if (!pos1 || !pos2 || !el1 || !el2) return;

      var w1 = el1.offsetWidth || 244;
      var h1 = el1.offsetHeight || 100;
      var w2 = el2.offsetWidth || 244;
      var h2 = el2.offsetHeight || 100;

      var y1 = pos1.y + ((state.colOffsets[ref.fromTable] && state.colOffsets[ref.fromTable][ref.fromCol]) || h1 / 2);
      var y2 = pos2.y + ((state.colOffsets[ref.toTable] && state.colOffsets[ref.toTable][ref.toCol]) || h2 / 2);

      var a = ref.fromTable < ref.toTable ? ref.fromTable : ref.toTable;
      var b = ref.fromTable < ref.toTable ? ref.toTable : ref.fromTable;
      var bucket = pairBuckets[a + '::' + b];
      var slot = bucket.indexOf(idx);
      var offset = (slot - (bucket.length - 1) / 2) * 14;

      var pts;
      var outDir1;
      var outDir2;
      var gap = 28;

      if (ref.fromTable === ref.toTable) {
        outDir1 = 1;
        outDir2 = 1;
        var loopX = pos1.x + w1 + 36 + Math.abs(offset);
        pts = [
          [pos1.x + w1, y1],
          [loopX, y1],
          [loopX, y2],
          [pos2.x + w2, y2]
        ];
      } else if (pos2.x >= pos1.x + w1 + gap) {
        outDir1 = 1;
        outDir2 = -1;
        var x1 = pos1.x + w1;
        var x2 = pos2.x;
        var midX = (x1 + x2) / 2 + offset;
        pts = [[x1, y1], [midX, y1], [midX, y2], [x2, y2]];
      } else if (pos1.x >= pos2.x + w2 + gap) {
        outDir1 = -1;
        outDir2 = 1;
        var lx1 = pos1.x;
        var lx2 = pos2.x + w2;
        var lMidX = (lx1 + lx2) / 2 + offset;
        pts = [[lx1, y1], [lMidX, y1], [lMidX, y2], [lx2, y2]];
      } else {
        // Tablas apiladas verticalmente: salir por el borde derecho común
        outDir1 = 1;
        outDir2 = 1;
        var rx1 = pos1.x + w1;
        var rx2 = pos2.x + w2;
        var elbowX = Math.max(rx1, rx2) + 32 + slot * 12;
        pts = [[rx1, y1], [elbowX, y1], [elbowX, y2], [rx2, y2]];
      }

      var pathD = buildRoundedOrthogonalPath(pts, 7);
      var fromMany = ref.op === '>' || ref.op === '<>';
      var toMany = ref.op === '<' || ref.op === '<>';
      var m1 = buildMarkerPath(pts[0][0], pts[0][1], outDir1, fromMany);
      var m2 = buildMarkerPath(pts[pts.length - 1][0], pts[pts.length - 1][1], outDir2, toMany);

      var g = createSvgEl('g', { 'class': 'dbml-edge-group' });
      var hit = createSvgEl('path', { 'class': 'dbml-edge-hit', d: pathD });
      var line = createSvgEl('path', { 'class': 'dbml-edge-line', d: pathD });
      var marker1 = createSvgEl('path', { 'class': 'dbml-edge-marker', d: m1 });
      var marker2 = createSvgEl('path', { 'class': 'dbml-edge-marker', d: m2 });

      var label = ref.fromTable + '.' + ref.fromCol + ' ' + ref.op + ' ' + ref.toTable + '.' + ref.toCol;
      if (ref.onDelete || ref.onUpdate) {
        var acts = [];
        if (ref.onDelete) acts.push('delete: ' + ref.onDelete);
        if (ref.onUpdate) acts.push('update: ' + ref.onUpdate);
        label += ' [' + acts.join(', ') + ']';
      }

      g.addEventListener('mouseenter', function () {
        setHighlight({ edgeIndex: idx });
        showEdgeHud(label);
      });
      g.addEventListener('mouseleave', function () {
        setHighlight(null);
        showEdgeHud('');
      });

      g.appendChild(line);
      g.appendChild(marker1);
      g.appendChild(marker2);
      g.appendChild(hit);
      svg.appendChild(g);

      state.edgeGroups.push({ index: idx, ref: ref, group: g });
    });
  }

  function renderEnums(ast) {
    var strip = $('dbmlEnumsStrip');
    if (!strip) return;
    if (!ast.enums.length) {
      strip.hidden = true;
      strip.innerHTML = '';
      return;
    }
    strip.hidden = false;
    var html = '<span class="dbml-enums-label">Enums (' + ast.enums.length + '):</span>';
    ast.enums.forEach(function (en) {
      html += '<span class="dbml-enum-chip" title="' + escapeHtml(en.values.join(', ')) + '">' +
              escapeHtml(en.name) + ' <span>[' + escapeHtml(en.values.join(' · ')) + ']</span></span>';
    });
    strip.innerHTML = html;
  }

  function renderTables(ast) {
    var nodes = $('dbmlNodes');
    if (!nodes) return;
    nodes.innerHTML = '';
    state.tableEls = {};

    ast.tables.forEach(function (t) {
      var pos = state.positions[t.name] || { x: 0, y: 0 };
      var card = document.createElement('div');
      card.className = 'dbml-table' + (t.isStub ? ' is-stub' : '');
      card.style.left = pos.x + 'px';
      card.style.top = pos.y + 'px';
      card.style.setProperty('--tbl-accent', TABLE_COLORS[t.name] || '#3b82f6');
      card.setAttribute('data-table', t.name);

      var canInspect = !t.isStub && hasTableInDictionary(t.name);
      var headHtml =
        '<div class="dbml-table-head">' +
          '<div class="dbml-table-title" title="' + escapeHtml(t.name) + '">' +
            '<span>' + escapeHtml(t.name) + '</span>' +
            (t.isStub ? '<span class="dbml-stub-badge">ref</span>' : '') +
          '</div>' +
          (canInspect
            ? '<button type="button" class="dbml-inspect-btn" title="Abrir ficha DDL en el diccionario" data-inspect="' + escapeHtml(t.name) + '">' +
                '<i data-lucide="arrow-up-right" style="width:12px;height:12px;"></i>' +
              '</button>'
            : '') +
        '</div>';

      var colsHtml = '<div class="dbml-table-cols">';
      t.columns.forEach(function (col) {
        var cls = 'dbml-col';
        if (col.pk) cls += ' is-pk';
        if (col.isFk) cls += ' is-fk';

        var badges = '';
        if (col.pk) badges += '<span class="dbml-tag pk">PK</span>';
        if (col.isFk) badges += '<span class="dbml-tag fk">FK</span>';
        if (col.unique && !col.pk) badges += '<span class="dbml-tag uq">UQ</span>';

        var titleParts = [col.name + ' : ' + col.type];
        if (col.notNull) titleParts.push('NOT NULL');
        if (col.defaultVal != null) titleParts.push('default: ' + col.defaultVal);
        if (col.note) titleParts.push(col.note);

        colsHtml +=
          '<div class="' + cls + '" data-col="' + escapeHtml(col.name) + '" title="' + escapeHtml(titleParts.join(' · ')) + '">' +
            '<span class="dbml-col-left">' +
              badges +
              '<span class="dbml-col-name">' + escapeHtml(col.name) + '</span>' +
            '</span>' +
            '<span class="dbml-col-right">' +
              '<span class="dbml-col-type' + (col.isEnum ? ' is-enum' : '') + '">' + escapeHtml(col.type) + '</span>' +
            '</span>' +
          '</div>';
      });
      colsHtml += '</div>';

      var noteHtml = t.note
        ? '<div class="dbml-table-note" title="' + escapeHtml(t.note) + '">' + escapeHtml(t.note) + '</div>'
        : '';

      card.innerHTML = headHtml + colsHtml + noteHtml;
      nodes.appendChild(card);
      state.tableEls[t.name] = card;

      // Eventos por tabla: hover para resaltar relaciones y drag desde el header
      card.addEventListener('mouseenter', function () {
        setHighlight({ table: t.name });
      });
      card.addEventListener('mouseleave', function () {
        setHighlight(null);
      });

      card.querySelectorAll('.dbml-col').forEach(function (row) {
        row.addEventListener('mouseenter', function (e) {
          e.stopPropagation();
          var colName = row.getAttribute('data-col');
          row.classList.add('is-active');
          setHighlight({ table: t.name, col: colName });
        });
        row.addEventListener('mouseleave', function () {
          row.classList.remove('is-active');
          setHighlight({ table: t.name });
        });
      });

      var inspectBtn = card.querySelector('.dbml-inspect-btn');
      if (inspectBtn) {
        inspectBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        inspectBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (typeof window.inspectTable === 'function') {
            window.inspectTable(t.name);
          }
        });
      }

      var headEl = card.querySelector('.dbml-table-head');
      if (headEl) {
        headEl.addEventListener('pointerdown', function (e) {
          if (e.button !== 0) return;
          e.stopPropagation();
          startTableDrag(e, t.name, card);
        });
      }
    });

    if (window.lucide) window.lucide.createIcons();
  }

  function startTableDrag(startEvt, tableName, card) {
    var startX = startEvt.clientX;
    var startY = startEvt.clientY;
    var origPos = state.positions[tableName] || { x: 0, y: 0 };
    var ox = origPos.x;
    var oy = origPos.y;
    card.classList.add('is-dragging');

    function onMove(ev) {
      var dx = (ev.clientX - startX) / state.zoom;
      var dy = (ev.clientY - startY) / state.zoom;
      var nx = Math.round((ox + dx) * 100) / 100;
      var ny = Math.round((oy + dy) * 100) / 100;
      state.positions[tableName] = { x: nx, y: ny };
      card.style.left = nx + 'px';
      card.style.top = ny + 'px';
      redrawEdges();
    }

    function onUp() {
      card.classList.remove('is-dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function setMode(mode) {
    state.mode = mode;
    var diagramBtn = $('dbmlModeDiagram');
    var sourceBtn = $('dbmlModeSource');
    var canvasWrap = $('dbmlCanvasWrap');
    var sourceWrap = $('dbmlSourceWrap');
    var zoomCtrls = $('dbmlZoomControls');

    if (diagramBtn) diagramBtn.classList.toggle('active', mode === 'diagram');
    if (sourceBtn) sourceBtn.classList.toggle('active', mode === 'source');
    if (canvasWrap) canvasWrap.hidden = mode !== 'diagram';
    if (sourceWrap) sourceWrap.hidden = mode !== 'source';
    if (zoomCtrls) zoomCtrls.style.display = mode === 'diagram' ? 'inline-flex' : 'none';

    if (mode === 'diagram') {
      requestAnimationFrame(function () {
        redrawEdges();
        if (state.needsFit) fitToScreen();
      });
    }
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        notify(okMsg);
      }, function () {
        notify('No se pudo acceder al portapapeles.');
      });
      return;
    }
    notify('Portapapeles no disponible en este navegador.');
  }

  function buildDbdiagramJson() {
    var base = state.rawLayout && typeof state.rawLayout === 'object'
      ? JSON.parse(JSON.stringify(state.rawLayout))
      : {
          version: '4.0.0',
          darkMode: true,
          gridEnabling: false,
          currentViewName: null,
          defaultView: {
            detailLevel: 'All',
            relationshipMode: 'All',
            tablePositions: [],
            tableGroupCollapseStates: [],
            stickyNoteLayouts: [],
            referencePaths: [],
            elementPositions: [],
            groupCollapseStates: [],
            linkPaths: []
          },
          views: {}
        };

    if (!base.defaultView) base.defaultView = {};
    base.darkMode = true;
    base.defaultView.tablePositions = (state.ast ? state.ast.tables : []).map(function (t) {
      var pos = state.positions[t.name] || { x: 0, y: 0 };
      return {
        name: t.name,
        schemaName: t.schema || 'public',
        x: pos.x,
        y: pos.y
      };
    });
    return JSON.stringify(base, null, 2);
  }

  function bindEvents() {
    if (state.bound) return;
    state.bound = true;

    var viewport = $('dbmlViewport');
    if (viewport) {
      viewport.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        if (e.target.closest && e.target.closest('.dbml-table')) return;
        viewport.classList.add('is-panning');
        var sx = e.clientX;
        var sy = e.clientY;
        var stx = state.tx;
        var sty = state.ty;

        function onMove(ev) {
          state.tx = stx + (ev.clientX - sx);
          state.ty = sty + (ev.clientY - sy);
          applyTransform();
        }
        function onUp() {
          viewport.classList.remove('is-panning');
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        }
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });

      viewport.addEventListener('wheel', function (e) {
        e.preventDefault();
        var factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
        zoomAt(factor, e.clientX, e.clientY);
      }, { passive: false });

      if (typeof ResizeObserver !== 'undefined') {
        var ro = new ResizeObserver(function () {
          if (!state.ast || state.mode !== 'diagram') return;
          if (viewport.clientWidth > 20 && viewport.clientHeight > 20) {
            redrawEdges();
            if (state.needsFit) fitToScreen();
          }
        });
        ro.observe(viewport);
      }
    }

    var bindClick = function (id, fn) {
      var el = $(id);
      if (el) el.addEventListener('click', fn);
    };

    bindClick('dbmlModeDiagram', function () { setMode('diagram'); });
    bindClick('dbmlModeSource', function () { setMode('source'); });
    bindClick('dbmlZoomIn', function () { zoomAt(1.18); });
    bindClick('dbmlZoomOut', function () { zoomAt(1 / 1.18); });
    bindClick('dbmlZoomReset', function () {
      state.zoom = 1;
      fitToScreen();
    });
    bindClick('dbmlFit', function () { fitToScreen(); });
    bindClick('dbmlResetPos', function () {
      if (!state.ast) return;
      state.positions = JSON.parse(JSON.stringify(state.initialPositions));
      renderTables(state.ast);
      requestAnimationFrame(function () {
        redrawEdges();
        fitToScreen();
        notify('Posiciones restauradas');
      });
    });
    bindClick('dbmlCopyLayout', function () {
      copyText(buildDbdiagramJson(), 'JSON .dbdiagram copiado al portapapeles');
    });
    bindClick('dbmlCopySource', function () {
      copyText(state.rawDbml, 'Código DBML copiado al portapapeles');
    });
  }

  function renderPicker() {
    var select = $('dbmlModule');
    if (!select) return;
    select.innerHTML = '';
    state.modKeys.forEach(function (key) {
      var m = state.modules[key];
      var opt = document.createElement('option');
      opt.value = key;
      opt.text = m.nombre + (m.descripcion ? ' — ' + m.descripcion : '');
      select.appendChild(opt);
    });
  }

  function loadModule(key) {
    var m = state.modules[key];
    if (!m) {
      setStatus('Módulo desconocido: ' + key);
      return;
    }

    state.currentKey = key;
    var dbmlPath = m.archivo;
    var dbdiagramPath = layoutPathFor(m);

    var dbmlReq = fetch(dbmlPath).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' para ' + dbmlPath);
      return r.text();
    });

    var layoutReq = fetch(dbdiagramPath)
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });

    Promise.all([dbmlReq, layoutReq])
      .then(function (res) {
        var dbmlText = res[0];
        var layoutJson = res[1];
        var ast = window.parseDbml(dbmlText);

        state.rawDbml = dbmlText;
        state.rawLayout = layoutJson;
        state.ast = ast;

        var resolved = resolvePositions(ast, layoutJson);
        state.positions = resolved.positions;
        state.initialPositions = JSON.parse(JSON.stringify(resolved.positions));
        state.needsFit = true;

        var open = $('dbmlOpen');
        if (open) open.href = buildEmbedUrl(dbmlText);

        var sourceCode = $('dbmlSourceCode');
        if (sourceCode) sourceCode.textContent = dbmlText;

        var lineCount = dbmlText.split('\n').length;
        var sourceInfo = $('dbmlSourceInfo');
        if (sourceInfo) {
          sourceInfo.textContent = dbmlPath + ' · ' + lineCount + ' líneas · ' + ast.tables.length + ' tablas · ' + ast.refs.length + ' relaciones';
        }

        setStatus(dbmlPath + ' (' + ast.tables.length + ' tablas · ' + ast.refs.length + ' relaciones)');
        if (resolved.matchedCount === resolved.totalCount && resolved.totalCount > 0) {
          setLayoutBadge('Posiciones: ' + dbdiagramPath.split('/').pop() + ' (' + resolved.matchedCount + '/' + resolved.totalCount + ')', false);
        } else if (resolved.matchedCount > 0) {
          setLayoutBadge('Mixto: ' + resolved.matchedCount + '/' + resolved.totalCount + ' desde .dbdiagram', true);
        } else {
          setLayoutBadge('Auto-layout (sin posiciones en .dbdiagram)', true);
        }

        var select = $('dbmlModule');
        var label = (select && select.selectedOptions && select.selectedOptions[0])
          ? select.selectedOptions[0].text
          : m.nombre;
        setHint('Mostrando: ' + label);

        renderTables(ast);
        renderEnums(ast);

        requestAnimationFrame(function () {
          redrawEdges();
          fitToScreen();
        });
      })
      .catch(function (e) {
        setStatus('No se pudo cargar ' + dbmlPath + ' (' + e.message + ')');
        setLayoutBadge('', false);
        setHint('Error cargando el módulo.');
      });
  }

  function initModules(configModulos) {
    state.modules = {};
    state.modKeys = [];
    configModulos.forEach(function (m) {
      state.modules[m.clave] = m;
      state.modKeys.push(m.clave);
    });
  }

  function setupSelect() {
    var select = $('dbmlModule');
    if (!select) return;
    select.addEventListener('change', function () {
      loadModule(select.value);
    });
    loadModule(select.value || state.modKeys[0] || '01-seguridad');
  }

  function start() {
    var run = function () {
      bindEvents();
      fetch(CONFIG_SRC)
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function (config) {
          initModules(config.modulos);
          renderPicker();
          setupSelect();
        })
        .catch(function (e) {
          console.warn('[dbml-embed] No se pudo cargar ' + CONFIG_SRC + ', usando fallback:', e.message);
          initModules(FALLBACK_MODULOS);
          renderPicker();
          setupSelect();
        });
    };

    if (window.partialsReady) {
      window.partialsReady.then(run, run);
    } else {
      run();
    }
  }

  window.onDbmlViewShown = function () {
    if (!state.ast || state.mode !== 'diagram') return;
    requestAnimationFrame(function () {
      redrawEdges();
      if (state.needsFit) fitToScreen();
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
