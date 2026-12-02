/* motion-engine — fragmento de index.html (split sin build) */
// Motion Animation Engine (Sin parpadeos, integración fluida con CSS acelerado)
// Motion Animation Engine (Sin parpadeos, integración fluida con CSS acelerado)
const MotionEngine = {
  animateView(el) {
    if (window.Motion && Motion.animate && el) {
      Motion.animate(el, { opacity: [0, 1], y: [8, 0] }, { duration: 0.22, easing: [0.16, 1, 0.3, 1] });
    }
  },
  animateCards() {
    if (window.Motion && Motion.animate) {
      Motion.animate('.table-card', 
        { opacity: [0, 1], y: [14, 0] },
        { delay: Motion.stagger(0.02, { start: 0.02 }), duration: 0.25, easing: [0.16, 1, 0.3, 1] }
      );
    }
  },
  animateDrawerOpen(backdrop, panel) {
    if (!backdrop) return;
    backdrop.classList.add('active');
  },
  animateDrawerClose(backdrop, panel) {
    if (!backdrop) return;
    backdrop.classList.remove('active');
  },
  animateBounce(el) {
    if (window.Motion && Motion.animate && el) {
      Motion.animate(el, { transform: ['scale(1)', 'scale(0.92)', 'scale(1.04)', 'scale(1)'] }, { duration: 0.24 });
    }
  },
  animateToast(toast) {
    if (window.Motion && Motion.animate && toast) {
      Motion.animate(toast, { opacity: [0, 1], y: [16, 0], scale: [0.96, 1] }, { duration: 0.22, easing: [0.16, 1, 0.3, 1] });
    }
  }
};
