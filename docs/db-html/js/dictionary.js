/* dictionary — fragmento de index.html (split sin build) */
// Diccionario de datos + drawer de ficha técnica
// Renderizado reactivo del Diccionario
function renderDictionary() {
  const grid = document.getElementById('tablesGridContainer');
  const tbody = document.getElementById('dictTableBody');
  const counter = document.getElementById('resultsCounter');
  
  const term = AppState.searchTerm.toLowerCase();
  
  const filtered = TABLES_DATA.filter(t => {
    // Filtro por esquema
    if (AppState.schemaFilter !== 'ALL' && t.schema !== AppState.schemaFilter) {
      return false;
    }
    // Filtro por módulo
    if (AppState.moduleFilter !== 'ALL' && t.module !== AppState.moduleFilter) {
      return false;
    }
    // Búsqueda fuzzy / multi-campo
    if (term) {
      const matchName = t.name.toLowerCase().includes(term);
      const matchDesc = t.description.toLowerCase().includes(term);
      const matchSchema = t.schema.toLowerCase().includes(term);
      const matchCols = t.columns.some(c => c.name.toLowerCase().includes(term) || c.type.toLowerCase().includes(term));
      return matchName || matchDesc || matchSchema || matchCols;
    }
    return true;
  });
  
  counter.textContent = `Mostrando ${filtered.length} de ${TABLES_DATA.length} tablas`;
  
  // Render Tarjetas
  grid.innerHTML = filtered.map((t, idx) => {
    const schemaClass = t.schema === 'instituto' ? 'instituto' : 'isft189';
    const pkCol = t.columns.find(c => c.isPk)?.name || 'id';
    const fkCount = t.columns.filter(c => c.isFk).length;
    
    return `
      <div class="table-card" style="--i:${idx}">
        <div class="table-card-top">
          <span class="badge-tag ${schemaClass}">${t.schema}</span>
          <span class="module-code">${t.module}</span>
        </div>
        
        <div class="table-title">${t.name}</div>
        <div class="table-card-desc">${t.description}</div>
        
        <div class="table-card-meta">
          <span class="meta-pill"><i data-lucide="columns" style="width:11px;height:11px;"></i> ${t.columns.length} cols</span>
          <span class="meta-pill"><i data-lucide="key" style="width:11px;height:11px;color:#fbbf24;"></i> PK: ${pkCol}</span>
          <span class="meta-pill"><i data-lucide="link" style="width:11px;height:11px;color:#60a5fa;"></i> ${fkCount} FKs</span>
          <span class="meta-pill"><i data-lucide="shield" style="width:11px;height:11px;"></i> ${t.constraints.length} constr</span>
        </div>
        
        <div class="table-meta-bar">
          <div class="meta-item">
            <i data-lucide="columns" style="width:13px;height:13px;"></i>
            ${t.columns.length} cols
          </div>
          <div class="meta-item">
            <i data-lucide="key" style="width:13px;height:13px;color:#fbbf24;"></i>
            PK: ${pkCol}
          </div>
          <div class="meta-item">
            <i data-lucide="link" style="width:13px;height:13px;color:#60a5fa;"></i>
            ${fkCount} FKs
          </div>
          <div class="meta-item" style="margin-left:auto;">
            ${t.indexes.length} idx
          </div>
        </div>
        
        <button class="btn-inspect" onclick="inspectTable('${t.id}')">
          <i data-lucide="file-code" style="width:14px;height:14px;"></i>
          Examinar Esquema &amp; DDL
        </button>
      </div>
    `;
  }).join('');
  
  // Render Tabla Compacta
  tbody.innerHTML = filtered.map(t => `
    <tr>
      <td><span class="badge-tag ${t.schema === 'instituto' ? 'instituto' : 'isft189'}">${t.schema}</span></td>
      <td style="font-family:var(--font-mono);font-weight:700;color:#fff;">${t.name}</td>
      <td><span class="module-code">${t.module}</span></td>
      <td style="max-width:340px;font-size:12px;">${t.description}</td>
      <td style="font-family:var(--font-mono);">${t.columns.length}</td>
      <td>
        <button class="btn-ddl" onclick="inspectTable('${t.id}')">
          <i data-lucide="file-code" style="width:13px;height:13px;"></i>
          Ver DDL
        </button>
      </td>
    </tr>
  `).join('');
  
  if (window.lucide) lucide.createIcons();
  
  // Animación Motion escalonada de tarjetas
  MotionEngine.animateCards();
}

// Apertura y Gestión del Drawer Lateral
function inspectTable(tableId) {
  const table = TABLES_DATA.find(t => t.id === tableId || t.name === tableId);
  if (!table) return;
  
  AppState.activeDrawerTable = table;
  
  // Llenar cabecera
  const schemaBadge = document.getElementById('drawerSchemaBadge');
  schemaBadge.className = `badge-tag ${table.schema === 'instituto' ? 'instituto' : 'isft189'}`;
  schemaBadge.textContent = `${table.schema} · ${table.module}`;
  
  document.getElementById('drawerTableName').textContent = `${table.schema}.${table.name}`;
  document.getElementById('drawerTableDesc').textContent = table.description;
  
  document.getElementById('drawerColCount').textContent = table.columns.length;
  document.getElementById('drawerConstraintCount').textContent = table.constraints.length;
  document.getElementById('drawerIdxCount').textContent = table.indexes.length;
  
  // Llenar Columnas con alto contraste y legibilidad óptima
  const tbodyCols = document.getElementById('drawerColumnsTbody');
  tbodyCols.innerHTML = table.columns.map(col => `
    <tr>
      <td>
        <div class="col-name">
          ${col.name}
          ${col.isPk ? '<span class="pk-tag">PK</span>' : ''}
          ${col.isFk ? `<span class="fk-tag" title="FK hacia ${col.fkTarget}" onclick="inspectTable('${col.fkTarget.split('.')[0] + '.' + col.fkTarget.split('.')[1]}')">FK</span>` : ''}
        </div>
      </td>
      <td><span class="col-type">${col.type}</span></td>
      <td>${col.nullable ? '<span class="null-tag">NULL</span>' : '<span class="req-tag">NOT NULL</span>'}</td>
      <td>${col.isFk ? `<span style="font-size:12px;color:#60a5fa;font-family:var(--font-mono);font-weight:600;">${col.fkTarget}</span>` : (col.isPk ? '<span style="color:#fbbf24;font-weight:600;font-size:12px;">PRIMARY</span>' : '<span style="color:#64748b;">-</span>')}</td>
      <td style="font-family:var(--font-mono);font-size:11.5px;color:#cbd5e1;white-space:nowrap;">${col.defaultValue || '<span style="color:#64748b;">-</span>'}</td>
      <td style="font-size:13px;color:#f8fafc;line-height:1.45;font-weight:450;">${col.description}</td>
    </tr>
  `).join('');
  
  // Llenar Restricciones
  const constraintsList = document.getElementById('drawerConstraintsList');
  constraintsList.innerHTML = table.constraints.map(c => `
    <div class="constraint-card">
      <div class="constraint-card-header">
        <span class="constraint-name">${c.name}</span>
        <span class="constraint-type-badge ${c.type}">${c.type}</span>
      </div>
      <div class="constraint-def">${c.definition}</div>
    </div>
  `).join('');
  
  // Llenar Índices
  const idxList = document.getElementById('drawerIndexesList');
  if (table.indexes.length === 0) {
    idxList.innerHTML = `<div style="font-size:13px;color:var(--text-muted);padding:14px 0;">Esta tabla utiliza los índices por defecto generados para la clave primaria.</div>`;
  } else {
    idxList.innerHTML = table.indexes.map(idx => `
      <div class="constraint-card">
        <div class="constraint-card-header">
          <span class="constraint-name">${idx.name}</span>
          <span class="badge-tag" style="background:rgba(139,92,246,0.15);color:#a78bfa;">${idx.type}</span>
        </div>
        <div class="constraint-def" style="margin-bottom:6px;">COLUMNAS: ${idx.columns}</div>
        <div style="font-size:12px;color:var(--text-secondary);">${idx.notes}</div>
      </div>
    `).join('');
  }
  
  // Llenar DDL
  document.getElementById('drawerDdlCode').innerHTML = highlightSqlText(table.ddl);
  
  // Reset botón copy
  const btnCopy = document.getElementById('btnCopyDdl');
  btnCopy.classList.remove('copied');
  btnCopy.innerHTML = `<i data-lucide="copy" style="width:13px;height:13px;"></i> Copiar DDL`;
  
  // Mostrar backdrop y ventana flotante centrada
  const backdrop = document.getElementById('drawerBackdrop');
  const panel = document.getElementById('drawerPanel');
  MotionEngine.animateDrawerOpen(backdrop, panel);
  switchDrawerTab('columns');
  
  if (window.lucide) lucide.createIcons();
}

function closeDrawerDirect() {
  const backdrop = document.getElementById('drawerBackdrop');
  const panel = document.getElementById('drawerPanel');
  MotionEngine.animateDrawerClose(backdrop, panel);
}

function closeDrawer(e) {
  if (e.target.id === 'drawerBackdrop') {
    closeDrawerDirect();
  }
}

function switchDrawerTab(tabId) {
  const tabs = ['columns', 'constraints', 'indexes', 'ddl'];
  const tabButtons = [
    document.getElementById('drawerTabCols'),
    document.getElementById('drawerTabConstraints'),
    document.getElementById('drawerTabIdx'),
    document.getElementById('drawerTabDdl')
  ];
  const tabContents = [
    document.getElementById('drawerContentColumns'),
    document.getElementById('drawerContentConstraints'),
    document.getElementById('drawerContentIndexes'),
    document.getElementById('drawerContentDdl')
  ];
  
  tabs.forEach((name, idx) => {
    const active = (name === tabId);
    if (tabButtons[idx]) tabButtons[idx].classList.toggle('active', active);
    if (tabContents[idx]) tabContents[idx].classList.toggle('active', active);
  });
}

function copyCurrentDdl() {
  if (!AppState.activeDrawerTable) return;
  const btn = document.getElementById('btnCopyDdl');
  MotionEngine.animateBounce(btn);
  navigator.clipboard.writeText(AppState.activeDrawerTable.ddl).then(() => {
    btn.classList.add('copied');
    btn.innerHTML = `<i data-lucide="check" style="width:13px;height:13px;"></i> Copiado`;
    showToast(`DDL de ${AppState.activeDrawerTable.name} copiado al portapapeles.`);
    if (window.lucide) lucide.createIcons();
  });
}

