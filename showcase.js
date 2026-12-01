(() => {
  const run = document.querySelector('.showcase-run');
  if (!run) return;

  const stage = run.querySelector('.showcase-stage');
  const title = run.querySelector('.showcase-title');
  const intro = [...run.querySelectorAll('.showcase-intro span')];
  const cards = [...run.querySelectorAll('.case-card')];
  const still = matchMedia('(prefers-reduced-motion: reduce), (max-height: 500px)');
  const panelCount = cards.length * 2;
  const slicesPerPanel = 5;
  const panelAngle = 2 * Math.PI / panelCount;
  const sliceAngle = panelAngle / slicesPerPanel;
  const clamp = value => Math.min(1, Math.max(0, value));
  const ease = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };
  const mix = (from, to, amount) => from + (to - from) * amount;
  const arrivals = [
    [-0.20, -0.56, -9], [0.02, -0.61, 4], [0.24, -0.60, 9],
    [-0.24, 0.53, -8], [0.04, 0.57, 6], [0.26, 0.54, 9],
  ];
  let frame = 0;
  let previousTime = 0;
  let current = null;
  let near = false;
  let geometry;
  let ribbon;
  let orbit;
  const slices = [];

  function buildRibbon() {
    ribbon = document.createElement('div');
    ribbon.className = 'showcase-ribbon';
    ribbon.setAttribute('aria-hidden', 'true');
    orbit = document.createElement('div');
    orbit.className = 'showcase-orbit';
    ribbon.append(orbit);
    stage.append(ribbon);

    for (let panel = 0; panel < panelCount; panel++) {
      const cover = cards[panel % cards.length].querySelector('.case-cover');
      for (let segment = 0; segment < slicesPerPanel; segment++) {
        const slice = document.createElement('div');
        slice.className = 'ribbon-slice';
        for (const side of ['front', 'back']) {
          const face = document.createElement('div');
          face.className = `ribbon-face ribbon-face-${side}`;
          const art = cover.cloneNode(true);
          const image = art.querySelector('img');
          if (image) image.loading = 'eager';
          const index = side === 'front' ? segment : slicesPerPanel - 1 - segment;
          art.style.left = `${index * -100}%`;
          face.append(art);
          slice.append(face);
        }
        const angle = panel * panelAngle + (segment - (slicesPerPanel - 1) / 2) * sliceAngle;
        slices.push({ slice, angle });
        orbit.append(slice);
      }
    }
  }

  function measure() {
    const width = stage.clientWidth;
    const mobile = width <= 640;
    geometry = {
      width,
      height: stage.clientHeight,
      travel: run.offsetHeight - stage.offsetHeight,
      mobile,
    };
    if (!ribbon) return;
    const radius = width * (mobile ? 0.48 : 0.37);
    const sliceWidth = 2 * radius * Math.tan(sliceAngle / 2);
    ribbon.style.setProperty('--facet-width', `${sliceWidth}px`);
    ribbon.style.setProperty('--panel-width', `${sliceWidth * slicesPerPanel}px`);
    ribbon.style.setProperty('--panel-height', `${sliceWidth * slicesPerPanel / 1.57}px`);
    ribbon.style.perspective = `${width * (mobile ? 1.25 : 0.94)}px`;
    for (const { slice, angle } of slices) {
      const x = radius * Math.sin(angle);
      const z = radius * Math.cos(angle);
      slice.style.transform = `translate3d(${x}px, 0, ${z}px) rotateY(${angle}rad)`;
    }
  }

  function paint(progress) {
    const { width, height, mobile } = geometry;
    const headingIn = ease(progress / 0.22);
    const headingOut = ease((progress - 0.27) / 0.39);
    intro.forEach((word, index) => {
      const fromSide = index === 0 ? -1 : 1;
      const x = fromSide * width * ((1 - headingIn) * 0.27 - headingOut * 0.72);
      word.style.transform = `translate3d(${x}px, 0, 0)`;
      word.style.opacity = (0.48 + 0.52 * headingIn) * (1 - ease((progress - 0.51) / 0.17));
    });

    if (ribbon) {
      const sweep = clamp((progress - 0.115) / 0.53);
      // The rear arc enters first, then the front strip levels out across the title.
      const rise = (mobile ? 0.61 : 0.65)
        - 0.73 * ease((sweep - 0.12) / 0.35)
        - 0.63 * ease((sweep - 0.52) / 0.48);
      const x = width * mix(-0.15, 0.20, sweep);
      const y = height * rise;
      const spin = 2.12 - sweep * 5.85;
      const roll = mix(5, 16, ease(sweep / 0.30));
      const pitch = -30 + 26 * ease((sweep - 0.24) / 0.17) - 23 * ease((sweep - 0.60) / 0.29);
      orbit.style.transform = `translate3d(${x}px, ${y}px, 0) rotateZ(${roll}deg) rotateX(${pitch}deg) rotateY(${spin}rad)`;
      ribbon.style.opacity = ease((progress - 0.11) / 0.07) * (1 - ease((progress - 0.55) / 0.119));
      ribbon.style.visibility = progress > 0.11 && progress < 0.67 ? 'visible' : 'hidden';
    }

    cards.forEach((card, index) => {
      const start = 0.58 + index * 0.045;
      const landing = ease((progress - start) / 0.19);
      if (landing === 1) {
        if (card.hasAttribute('style')) card.removeAttribute('style');
        return;
      }
      const [x, y, angle] = arrivals[index];
      const drift = 1 - landing;
      card.style.transform = `translate3d(${x * width * drift}px, ${y * height * drift}px, 0) rotate(${angle * drift}deg) scale(${mix(0.79, 1, landing)})`;
      card.style.opacity = ease((progress - start) / 0.061);
      card.style.setProperty('--labels', ease((landing - 0.65) / 0.35));
    });
    title.style.opacity = ease((progress - 0.79) / 0.13);
    run.classList.toggle('is-settled', progress >= 0.978);
  }

  function render(time) {
    frame = 0;
    if (still.matches || !geometry || geometry.travel <= 0) return;
    const top = run.getBoundingClientRect().top;
    const target = clamp(-top / geometry.travel);
    const elapsed = previousTime ? Math.min(time - previousTime, 50) : 16;
    previousTime = time;
    const outsideStage = top > 0 || top < -geometry.travel - 0.17 * geometry.height;
    if (current === null || outsideStage) current = target;
    else current = mix(current, target, 1 - Math.exp(-elapsed / 87));
    if (Math.abs(current - target) < 0.0007) current = target;
    paint(current);
    if (current !== target) requestFrame();
    else previousTime = 0;
  }

  function requestFrame() {
    if (near && !still.matches && !frame) frame = requestAnimationFrame(render);
  }

  function syncMotion() {
    run.classList.toggle('is-scrubbed', !still.matches);
    if (still.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      current = null;
      previousTime = 0;
      run.classList.remove('is-settled');
      if (ribbon) ribbon.style.visibility = 'hidden';
      for (const element of [...cards, title, ...intro]) element.removeAttribute('style');
      return;
    }
    if (near && !ribbon) buildRibbon();
    measure();
    render(performance.now());
  }

  const observer = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    if (near && !still.matches && !ribbon) {
      buildRibbon();
      measure();
    }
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
    current = 1;
    paint(current);
  });
  syncMotion();
})();
