/* queries — fragmento de index.html (split sin build) */
// Consultas SQL y matriz de integridad referencial
/* ==========================================================================
   SUB-VISTAS DE LA SECCIÓN CONSULTAS: QUERIES / MATRIZ FK
   ========================================================================== */
function switchValidationTab(tab) {
  AppState.validationTab = tab;
  document.getElementById('btnValQueries').classList.toggle('active', tab === 'queries');
  document.getElementById('btnValFk').classList.toggle('active', tab === 'fk');
  document.getElementById('valQueriesView').style.display = (tab === 'queries') ? 'block' : 'none';
  document.getElementById('valFkView').style.display = (tab === 'fk') ? 'block' : 'none';
  if (tab === 'fk') renderForeignKeyMatrix();
  if (window.lucide) lucide.createIcons();
}

function filterFk(rule) {
  AppState.fkFilter = rule;
  document.getElementById('fkFilterAll').classList.toggle('active', rule === 'ALL');
  document.getElementById('fkFilterRestrict').classList.toggle('active', rule === 'RESTRICT');
  document.getElementById('fkFilterCascade').classList.toggle('active', rule === 'CASCADE');
  document.getElementById('fkFilterSetNull').classList.toggle('active', rule === 'SET NULL');
  document.getElementById('fkFilterCross').classList.toggle('active', rule === 'CROSS');
  renderForeignKeyMatrix();
}

function renderForeignKeyMatrix() {
  const tbody = document.getElementById('fkTableBody');
  const counter = document.getElementById('fkCounter');
  if (!tbody) return;

  const input = document.getElementById('fkSearchInput');
  const term = input ? input.value.trim().toLowerCase() : '';

  const filtered = FOREIGN_KEYS_MATRIX.filter(fk => {
    if (AppState.fkFilter === 'CROSS' && !fk.cross) return false;
    if (['RESTRICT', 'CASCADE', 'SET NULL'].includes(AppState.fkFilter) && fk.onDelete !== AppState.fkFilter) {
      return false;
    }
    if (term) {
      const haystack = `${fk.source} ${fk.sourceCol} ${fk.target} ${fk.targetCol} ${fk.rule} ${fk.onDelete}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });

  if (counter) counter.textContent = `Mostrando ${filtered.length} de ${FOREIGN_KEYS_MATRIX.length} relaciones`;

  tbody.innerHTML = filtered.map(fk => {
    const ruleClass = fk.onDelete === 'SET NULL' ? 'SETNULL' : fk.onDelete;
    return `
      <tr>
        <td class="mono">${fk.source}</td>
        <td class="mono" style="color:#93c5fd;">${fk.sourceCol}</td>
        <td class="arrow-cell">→</td>
        <td class="mono">${fk.target}${fk.cross ? '<span class="fk-cross-flag">CROSS</span>' : ''}</td>
        <td><span class="rule-badge ${ruleClass}">${fk.onDelete}</span></td>
        <td><span class="rule-badge ${fk.onUpdate === 'SET NULL' ? 'SETNULL' : fk.onUpdate}">${fk.onUpdate}</span></td>
        <td class="why">${fk.rule}</td>
      </tr>`;
  }).join('');

  if (window.lucide) lucide.createIcons();
}

// Render Sidebar de Consultas de Validación
function renderQueriesNav() {
  const sidebar = document.getElementById('queriesSidebar');
  sidebar.innerHTML = VALIDATION_QUERIES.map(q => `
    <div class="query-nav-item ${q.id === AppState.activeQueryId ? 'active' : ''}" onclick="selectQuery('${q.id}')">
      <div class="query-nav-id">${q.id} · ${q.category}</div>
      <div class="query-nav-title">${q.name}</div>
    </div>
  `).join('');
}

function selectQuery(queryId) {
  AppState.activeQueryId = queryId;
  renderQueriesNav();
  renderQueryDetail(queryId);
}

function renderQueryDetail(queryId) {
  const q = VALIDATION_QUERIES.find(item => item.id === queryId);
  if (!q) return;
  
  const pane = document.getElementById('queryDetailPane');
  pane.innerHTML = `
    <div class="query-detail-header">
      <div>
        <div class="query-detail-title">${q.id}: ${q.name}</div>
        <span class="query-detail-curf">${q.category}</span>
      </div>
      <button class="btn-copy-code" id="btnCopyQuerySql" onclick="copyQueryCode('${q.id}')">
        <i data-lucide="copy" style="width:13px;height:13px;"></i>
        Copiar Consulta SQL
      </button>
    </div>
    
    <div class="query-detail-desc">${q.desc}</div>
    
    <div class="ddl-container" style="margin-bottom:20px;">
      <pre class="sql-code">${highlightSqlText(q.sql)}</pre>
    </div>
    
    <div style="font-size:13px;font-weight:700;color:#fff;margin-bottom:8px;">
      Resultado de Ejecución de Muestra
    </div>
    <div style="overflow-x:auto;">
      <table class="query-result-table">
        <thead>
          <tr>
            ${q.columns.map(col => `<th>${col}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${q.rows.map(row => `
            <tr>
              ${row.map(val => `<td>${val}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  
  if (window.lucide) lucide.createIcons();
}

function copyQueryCode(queryId) {
  const q = VALIDATION_QUERIES.find(item => item.id === queryId);
  if (!q) return;
  
  navigator.clipboard.writeText(q.sql).then(() => {
    const btn = document.getElementById('btnCopyQuerySql');
    btn.classList.add('copied');
    btn.innerHTML = `<i data-lucide="check" style="width:13px;height:13px;"></i> Copiado`;
    showToast(`Consulta ${q.id} copiada al portapapeles.`);
    if (window.lucide) lucide.createIcons();
  });
}

