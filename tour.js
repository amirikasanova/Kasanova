(() => {
  const tour = document.querySelector('.visual-tour');
  if (!tour) return;
  const stage = tour.querySelector('.tour-stage');
  const images = [...tour.querySelectorAll('.tour-image')];
  const steps = [...tour.querySelectorAll('.tour-step')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pending = false;
  let backdrop = '';
  function setShape(image) {
    if (image.naturalWidth && image.naturalHeight) {
      image.classList.toggle('portrait', image.naturalHeight > image.naturalWidth);
    }
  }
  images.forEach(image => {
    image.addEventListener('load', () => setShape(image));
    setShape(image);
  });
  function paint() {
    pending = false;
    const height = steps[0].getBoundingClientRect().height || window.innerHeight;
    const position = Math.max(0, Math.min(images.length - 1, -tour.getBoundingClientRect().top / height));
    const current = Math.floor(position);
    const next = Math.min(current + 1, images.length - 1);
    const fraction = position - current;
    const t = reduced.matches ? 0 : Math.max(0, Math.min(1, (fraction - .68) / .32));
    const blend = t * t * (3 - 2 * t);
    images.forEach((image, index) => {
      const opacity = index === current ? 1 - blend : index === next && next !== current ? blend : 0;
      image.style.opacity = String(opacity);
      image.style.transform = reduced.matches ? 'none' : 'scale(' + (1.025 + (index === current ? fraction * .085 : .025 * (1 - blend))) + ')';
    });
    const chosen = blend > .5 ? next : current;
    const src = images[chosen].getAttribute('src');
    if (src !== backdrop) {
      backdrop = src;
      stage.style.setProperty('--scene-backdrop', 'url("' + src + '")');
    }
    stage.style.setProperty('--tour-progress', (position / Math.max(1, images.length - 1) * 100) + '%');
    stage.style.setProperty('--glint-shift', ((position % 1) * 90) + '%');
  }
  function schedule() {
    if (!pending) {
      pending = true;
      window.requestAnimationFrame(paint);
    }
  }
  tour.classList.add('tour-ready');
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  reduced.addEventListener('change', schedule);
  paint();
})();
