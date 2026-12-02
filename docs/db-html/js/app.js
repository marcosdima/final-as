/* app — fragmento de index.html (split sin build) */
// Estado, navegación e inicialización
// Estado reactivo de la aplicación
const AppState = {  currentView: 'expo',
  schemaFilter: 'ALL',
  moduleFilter: 'ALL',
  searchTerm: '',
  viewMode: 'grid',
  activeDrawerTable: null,
  activeQueryId: 'Q1',
  expoSlide: 0,
  validationTab: 'queries',
  fkFilter: 'ALL',
  erMode: 'compact'
};

// Inicialización de la aplicación
document.addEventListener('DOMContentLoaded', () => {
  // Los partials de views/*.html llegan por fetch: se espera a que estén en el DOM
  const boot = () => {
  if (window.lucide) {
    lucide.createIcons();
  }

  renderExpoProgress();
  renderExpoSlide(0);
  renderErMap();
  renderForeignKeyMatrix();
  renderDictionary();
  renderQueriesNav();
  renderQueryDetail('Q1');
  highlightCodeBlocks();
  setupKeyboardShortcuts();
  };
  if (window.partialsReady) { window.partialsReady.then(boot, boot); } else { boot(); }
});

// Atajos de teclado
function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      switchView('dictionary');
      const input = document.getElementById('fuzzySearchInput');
      if (input) input.focus();
    } else if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      switchView('dictionary');
      const input = document.getElementById('fuzzySearchInput');
      if (input) input.focus();
    } else if (e.key === 'Escape') {
      closeDrawerDirect();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      // Navegación del modo exposición (solo con el modal cerrado y sin foco en un input)
      const drawerOpen = document.getElementById('drawerBackdrop').classList.contains('active');
      const tag = document.activeElement ? document.activeElement.tagName : 'BODY';
      if (AppState.currentView === 'expo' && !drawerOpen && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        if (e.key === 'ArrowRight') expoNext(); else expoPrev();
      }
    }
  });
}

// Cambio de Vistas Principales
function switchView(viewName) {
  AppState.currentView = viewName;
  const views = ['expo', 'dashboard', 'dictionary', 'rag', 'validation', 'automation', 'dbml'];
  const buttons = document.querySelectorAll('.nav-tabs .tab-btn');
  buttons.forEach((btn, idx) => {
    btn.classList.toggle('active', views[idx] === viewName);
  });

  const sections = document.querySelectorAll('.view-section');
  sections.forEach(sec => sec.classList.remove('active'));

  const targetId = (viewName === 'rag' || viewName === 'diagrams') ? 'view-rag' : `view-${viewName}`;
  const target = document.getElementById(targetId);
  if (target) {
    target.classList.add('active');
    MotionEngine.animateView(target);
  }

  if (viewName === 'dbml' && typeof window.onDbmlViewShown === 'function') {
    window.onDbmlViewShown();
  }

  if (window.lucide) lucide.createIcons();
}

// Filtrado de Diccionario de Datos
function handleSearch() {
  const val = document.getElementById('fuzzySearchInput').value.trim().toLowerCase();
  AppState.searchTerm = val;
  renderDictionary();
}

function filterBySchema(schema) {
  AppState.schemaFilter = schema;
  document.getElementById('filterSchemaAll').classList.toggle('active', schema === 'ALL');
  document.getElementById('filterSchemaInstituto').classList.toggle('active', schema === 'instituto');
  document.getElementById('filterSchemaIsft189').classList.toggle('active', schema === 'isft189');
  renderDictionary();
}

function filterByModule(moduleCode) {
  AppState.moduleFilter = moduleCode;
  const select = document.getElementById('moduleSelect');
  if (select) select.value = moduleCode;
  switchView('dictionary');
  renderDictionary();
}

function handleModuleSelect(val) {
  AppState.moduleFilter = val;
  renderDictionary();
}

function setViewMode(mode) {
  AppState.viewMode = mode;
  document.getElementById('btnViewGrid').classList.toggle('active', mode === 'grid');
  document.getElementById('btnViewTable').classList.toggle('active', mode === 'table');
  document.getElementById('btnViewEr').classList.toggle('active', mode === 'er');

  document.getElementById('tablesGridContainer').style.display = (mode === 'grid') ? 'grid' : 'none';
  document.getElementById('tablesTableContainer').style.display = (mode === 'table') ? 'block' : 'none';
  document.getElementById('erMapContainer').style.display = (mode === 'er') ? 'block' : 'none';

  const counter = document.getElementById('resultsCounter');
  if (counter) counter.style.display = (mode === 'er') ? 'none' : 'block';

  if (mode === 'er') {
    renderErMap();
    if (window.lucide) lucide.createIcons();
  }
}

// Helper de Toast Notifications
// Helper de Toast Notifications
function showToast(message) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <i data-lucide="check-circle" class="toast-icon" style="width:18px;height:18px;"></i>
    <span>${message}</span>
  `;
  container.appendChild(toast);
  
  if (window.lucide) lucide.createIcons();
  
  toast.classList.add('show');
  MotionEngine.animateToast(toast);
  
  setTimeout(() => {
    if (window.Motion && Motion.animate) {
      Motion.animate(toast, { opacity: [1, 0], y: [0, 16], scale: [1, 0.95] }, { duration: 0.22 }).then(() => toast.remove());
    } else {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 250);
    }
  }, 3500);
}
