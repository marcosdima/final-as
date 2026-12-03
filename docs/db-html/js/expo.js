/* expo — fragmento de index.html (split sin build) */
// Modo exposición (recorrido secuencial)
/* ==========================================================================
   MODO EXPOSICIÓN — RECORRIDO SECUENCIAL (6 PANTALLAS)
   ========================================================================== */
function getExpoSlides() {
  return Array.from(document.querySelectorAll('#view-expo .expo-slide'));
}

function renderExpoProgress() {
  const slides = getExpoSlides();
  const progress = document.getElementById('expoProgress');
  if (!progress) return;
  progress.innerHTML = slides.map((s, i) => {
    const label = s.dataset.kicker || `Pantalla ${i + 1}`;
    return `<button class="expo-dot ${i === AppState.expoSlide ? 'active' : ''}" title="${label}" aria-label="${label}" onclick="expoGo(${i})"></button>`;
  }).join('');
}

function renderExpoSlide(index) {
  const slides = getExpoSlides();
  if (!slides.length) return;

  const clamped = Math.max(0, Math.min(index, slides.length - 1));
  AppState.expoSlide = clamped;

  slides.forEach((slide, i) => slide.classList.toggle('active', i === clamped));

  renderExpoProgress();
  if (window.lucide) lucide.createIcons();
}

function expoGo(index) { renderExpoSlide(index); }
function expoNext() { renderExpoSlide(AppState.expoSlide + 1); }
function expoPrev() { renderExpoSlide(AppState.expoSlide - 1); }

/* Sub-carrusel de Normalización (0NF → 3FN) */
function nfGo(index) {
  const steps = Array.from(document.querySelectorAll('#nfCarousel .nf-step'));
  const dots = Array.from(document.querySelectorAll('#nfDots .nf-dot'));
  if (!steps.length) return;
  const clamped = Math.max(0, Math.min(index, steps.length - 1));
  steps.forEach((el, i) => el.classList.toggle('active', i === clamped));
  dots.forEach((dot, i) => dot.classList.toggle('active', i === clamped));
}

