(() => {
  const run = document.querySelector('.showcase-run');
  if (!run) return;

  const stage = run.querySelector('.showcase-stage');
  const title = run.querySelector('.showcase-title');
  const intro = [...run.querySelectorAll('.showcase-intro span')];
  const cards = [...run.querySelectorAll('.case-card')];
  const still = matchMedia('(prefers-reduced-motion: reduce), (max-height: 500px)');
  const clamp = value => Math.min(1, Math.max(0, value));
  const ease = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };
  const mix = (from, to, amount) => from + (to - from) * amount;
  let frame = 0;
  let near = false;
  let geometry;

  function measure() {
    geometry = {
      width: stage.clientWidth,
      height: stage.clientHeight,
      travel: run.offsetHeight - stage.offsetHeight,
      centers: cards.map(card => ({
        x: card.offsetLeft + card.offsetWidth / 2,
        y: card.offsetTop + card.offsetHeight / 2,
      })),
    };
  }

  function render() {
    frame = 0;
    if (still.matches || !geometry) return;
    const { width, height, travel, centers } = geometry;
    if (travel <= 0) return;
    const progress = clamp(-run.getBoundingClientRect().top / travel);
    const reveal = ease(progress / 0.16);
    const leave = ease((progress - 0.28) / 0.31);
    const move = width * ((1 - reveal) * 0.19 + leave * 0.42);
    for (const [index, word] of intro.entries()) {
      const direction = index === 0 ? -1 : 1;
      word.style.transform = `translate3d(${direction * move}px, ${(1 - reveal) * 28}px, 0)`;
      word.style.opacity = (0.32 + 0.68 * reveal) * (1 - leave);
    }
    title.style.opacity = ease((progress - 0.79) / 0.16);
    run.classList.toggle('is-settled', progress >= 0.975);

    const sweep = clamp((progress - 0.11) / 0.55);
    for (const [index, card] of cards.entries()) {
      const center = centers[index];
      const angle = -2.74 + sweep * 5 + (index - (cards.length - 1) / 2) * 0.52;
      const orbit = Math.sin(angle);
      const depth = Math.cos(angle);
      const x = width * (0.36 + 0.24 * sweep + 0.47 * orbit);
      const y = height * (0.97 - 0.76 * sweep - 0.17 * (1 - depth) - 0.11 * orbit);
      const yaw = -Math.atan2(orbit, 0.91 + depth * 0.32) * 180 / Math.PI;
      const roll = -13 + 28 * Math.sin(sweep * Math.PI) + orbit * 7;
      const scale = 0.43 + 0.76 * (depth + 1) / 2;
      const settle = ease((progress - 0.59 - index * 0.039) / 0.17);
      const landingArc = index < 3 ? -0.035 : 0.12;
      const landingY = Math.sin(settle * Math.PI) * height * landingArc;
      const alpha = ease((progress - 0.12 - index * 0.012) / 0.11);

      if (settle === 1) {
        card.removeAttribute('style');
      } else {
        const offsetX = (x - center.x) * (1 - settle);
        const offsetY = (y - center.y) * (1 - settle) + landingY;
        card.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0) rotateZ(${roll * (1 - settle)}deg) rotateY(${yaw * (1 - settle)}deg) scale(${mix(scale, 1, settle)})`;
        card.style.zIndex = Math.round((depth + 1) * 20);
        card.style.opacity = mix(alpha * (0.75 + 0.25 * (depth + 1) / 2), 1, settle);
        card.style.setProperty('--labels', ease((settle - 0.65) / 0.35));
      }
    }
  }

  function requestFrame() {
    if (near && !still.matches && !frame) frame = requestAnimationFrame(render);
  }

  function syncMotion() {
    run.classList.toggle('is-scrubbed', !still.matches);
    if (still.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      run.classList.remove('is-settled');
      for (const element of [...cards, title, ...intro]) element.removeAttribute('style');
      return;
    }
    measure();
    render();
  }

  const observer = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    requestFrame();
  }, { rootMargin: '55% 0px' });
  observer.observe(run);
  const resize = new ResizeObserver(() => {
    if (still.matches) return;
    measure();
    requestFrame();
  });
  resize.observe(stage);
  window.addEventListener('scroll', requestFrame, { passive: true });
  still.addEventListener('change', syncMotion);
  run.addEventListener('focusin', event => {
    if (still.matches || run.classList.contains('is-settled') || !event.target.matches('.case-link:focus-visible')) return;
    window.scrollTo({ top: window.scrollY + run.getBoundingClientRect().top + geometry.travel, behavior: 'instant' });
    render();
  });
  syncMotion();
})();
