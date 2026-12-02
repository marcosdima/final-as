/* er-map — fragmento de index.html (split sin build) */
// Mapa entidad-relación
/* ==========================================================================
   MAPA ENTIDAD-RELACIÓN — generado desde TABLES_DATA
   ========================================================================== */
const MODULE_COLORS = {
  'PK-SEC': '#3b82f6',
  'PK-CUR': '#10b981',
  'PK-ALU': '#8b5cf6',
  'PK-DOC': '#06b6d4',
  'PK-CURS': '#f59e0b',
  'PK-EXAM': '#f43f5e',
  'PK-DOCUM': '#64748b',
  'RAG-CORE': '#10b981'
};

function renderErMap() {
  // El mismo mapa se renderiza en la vista Diccionario y en la slide de
  // "Modelo relacional" del modo exposición (.er-map-host).
  const containers = document.querySelectorAll('.er-map-host');
  if (!containers.length) return;

  const compact = AppState.erMode !== 'columns';
  const order = ['PK-SEC', 'PK-CUR', 'PK-ALU', 'PK-DOC', 'PK-CURS', 'PK-EXAM', 'PK-DOCUM'];
  const institutoTables = TABLES_DATA.filter(t => t.schema === 'instituto');

  const html = order.map(mod => {
    const tables = institutoTables.filter(t => t.module === mod);
    if (!tables.length) return '';
    const name = tables[0].moduleName;

    const entities = tables.map(t => {
      const pk = t.columns.find(c => c.isPk);
      const fks = t.columns.filter(c => c.isFk);
      const rest = t.columns.filter(c => !c.isPk && !c.isFk);

      // --- Vista compacta: una línea por entidad (PK + destinos de las FK) ---
      if (compact) {
        const targets = [...new Set(fks.map(c => {
          const parts = (c.fkTarget || '').split('.');
          return parts.length >= 2 ? parts[1] : (c.fkTarget || '?');
        }))];
        const tg = targets.length
          ? `<span class="tg"><span class="arrow-fk">→</span> ${targets.join(' · ')}</span>`
          : `<span class="tg">sin FK</span>`;
        const pkMark = pk ? '<span class="pk-dot"></span>' : '<span class="no-pk"></span>';
        return `
          <div class="er-chip" onclick="inspectTable('${t.id}')"
               title="${t.name} — ${t.columns.length} columnas · ${fks.length} FK">
            <span class="nm">${pkMark}${t.name}</span>${tg}
          </div>`;
      }

      // --- Vista detallada: columnas con PK / FK / muestra de atributos ---
      const rows = [];
      if (pk) {
        rows.push(`<div class="er-col is-pk"><span class="tag pk">PK</span>${pk.name}</div>`);
      }
      fks.forEach(c => {
        // fkTarget viene como "esquema.tabla.columna": mostramos la tabla destino.
        const parts = (c.fkTarget || '').split('.');
        const target = parts.length >= 2 ? parts[1] : (c.fkTarget || '?');
        rows.push(`<div class="er-col is-fk"><span class="tag fk">FK</span>${c.name}<span class="to">→ ${target}</span></div>`);
      });
      rest.slice(0, 1).forEach(c => {
        rows.push(`<div class="er-col">${c.name}</div>`);
      });

      const extra = t.columns.length - rows.length;
      const more = extra > 0 ? `<div class="er-more">+ ${extra} columna${extra > 1 ? 's' : ''} más…</div>` : '';

      return `
        <div class="er-entity">
          <div class="er-entity-name" onclick="inspectTable('${t.id}')" title="Abrir ficha técnica de ${t.name}">
            <span>${t.name}</span>
            <span class="cols-n">${t.columns.length}c</span>
          </div>
          <div class="er-cols">${rows.join('')}${more}</div>
        </div>`;
    }).join('');

    return `
      <div class="er-cluster" style="--cluster:${MODULE_COLORS[mod] || '#3b82f6'}">
        <div class="er-cluster-head">
          <h5>${name}</h5>
          <span>${tables.length} tabla${tables.length > 1 ? 's' : ''}</span>
        </div>
        ${entities}
      </div>`;
  }).join('');

  containers.forEach(c => { c.innerHTML = html; });
  if (window.lucide) lucide.createIcons();
}

function setErMode(mode) {
  AppState.erMode = mode;
  const compactBtn = document.getElementById('btnErCompact');
  const colsBtn = document.getElementById('btnErCols');
  if (compactBtn) compactBtn.classList.toggle('active', mode === 'compact');
  if (colsBtn) colsBtn.classList.toggle('active', mode === 'columns');
  renderErMap();
}

