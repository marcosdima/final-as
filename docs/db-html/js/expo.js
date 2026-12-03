/* expo — fragmento de index.html (split sin build) */
// Modo exposición (recorrido secuencial)
/* ==========================================================================
   MODO EXPOSICIÓN — RECORRIDO SECUENCIAL (7 PANTALLAS)
   ========================================================================== */
function getExpoSlides() {
  return Array.from(document.querySelectorAll('#view-expo .expo-slide'));
}

function renderExpoProgress() {
  const slides = getExpoSlides();
  const progress = document.getElementById('expoProgress');
  if (!progress) return;
  progress.innerHTML = slides.map((_, i) =>
    `<button class="expo-dot ${i === AppState.expoSlide ? 'active' : ''}" title="Pantalla ${i + 1}" onclick="expoGo(${i})"></button>`
  ).join('');
}

function renderExpoSlide(index) {
  const slides = getExpoSlides();
  if (!slides.length) return;

  const clamped = Math.max(0, Math.min(index, slides.length - 1));
  AppState.expoSlide = clamped;

  slides.forEach((slide, i) => slide.classList.toggle('active', i === clamped));

  const kicker = document.getElementById('expoKicker');
  const counter = document.getElementById('expoCounter');
  const label = slides[clamped].dataset.kicker || '';
  const num = String(clamped + 1).padStart(2, '0');
  const total = String(slides.length).padStart(2, '0');

  if (kicker) kicker.textContent = `Paso ${num} / ${total} — ${label}`;
  if (counter) counter.innerHTML = `<b>${num}</b> / ${total}`;

  const prev = document.getElementById('expoPrev');
  const next = document.getElementById('expoNext');
  if (prev) prev.disabled = clamped === 0;
  if (next) next.disabled = clamped === slides.length - 1;

  renderExpoProgress();
  if (window.lucide) lucide.createIcons();
}

function expoGo(index) { renderExpoSlide(index); }
function expoNext() { renderExpoSlide(AppState.expoSlide + 1); }
function expoPrev() { renderExpoSlide(AppState.expoSlide - 1); }

