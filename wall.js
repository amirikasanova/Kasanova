(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pending = false;
  function paint() {
    pending = false;
    const y = window.scrollY || 0;
    const range = Math.max(1, root.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, y / range));
    if (reduced.matches) {
      root.style.setProperty('--pattern-x', '0px');
      root.style.setProperty('--pattern-y', '0px');
      root.style.setProperty('--light-x', '28%');
      root.style.setProperty('--light-y', '12%');
      root.style.setProperty('--shade', '.12');
      return;
    }
    root.style.setProperty('--pattern-x', (Math.sin(y / 360) * 42) + 'px');
    root.style.setProperty('--pattern-y', (-y * .12) + 'px');
    root.style.setProperty('--light-x', (28 + Math.sin(y / 430) * 24) + '%');
    root.style.setProperty('--light-y', (12 + progress * 70) + '%');
    root.style.setProperty('--shade', String(.06 + progress * .25));
  }
  function schedule() {
    if (!pending) {
      pending = true;
      window.requestAnimationFrame(paint);
    }
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  reduced.addEventListener('change', schedule);
  paint();
})();
