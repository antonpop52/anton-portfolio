(() => {
  const run = document.querySelector('.showcase-run');
  if (!run) return;

  const stage = run.querySelector('.showcase-stage');
  const title = run.querySelector('.showcase-title');
  const intro = [...run.querySelectorAll('.showcase-intro span')];
  const cards = [...run.querySelectorAll('.case-card')];
  const still = matchMedia('(prefers-reduced-motion: reduce), (max-height: 500px)');
  const mobile = matchMedia('(max-width: 640px)');
  const slicesPerPanel = () => mobile.matches ? 1 : 7;
  // Projected x/y and camera depth for the entrance, close pass, and exit.
  const pathPoints = [
    [-0.28, 1.20, -0.43], [0.02, 0.99, -0.43], [0.26, 0.81, -0.43],
    [0.52, 0.72, -0.41], [0.80, 0.73, -0.39], [0.89, 0.68, -0.13],
    [0.86, 0.65, 0.16], [0.71, 0.59, 0.34], [0.50, 0.50, 0.38],
    [0.28, 0.40, 0.32], [0.13, 0.31, 0.19], [0.10, 0.25, -0.10],
    [0.20, 0.26, -0.36], [0.45, 0.25, -0.43], [0.70, 0.16, -0.45],
    [0.92, 0.00, -0.44], [1.30, -0.24, -0.42],
  ];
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
  // At this progress the opening words have settled and the ribbon is still offstage.
  const titleGate = 0.205;
  const titleHoldMs = 650;
  let hold = null;
  let gateUsed = false;
  let scrollY = window.scrollY;
  let pointerScrollUntil = 0;
  let touchStartY = null;
  let watchingInput = false;
  let frame = 0;
  let previousTime = 0;
  let current = null;
  let lastPainted = null;
  let near = false;
  let geometry;
  let ribbon;
  let ribbonPath;
  const slices = [];

  function buildRibbon() {
    ribbon?.remove();
    slices.length = 0;
    const facets = slicesPerPanel();
    ribbon = document.createElement('div');
    ribbon.className = 'showcase-ribbon';
    ribbon.setAttribute('aria-hidden', 'true');
    ribbonPath = document.createElement('div');
    ribbonPath.className = 'showcase-path';
    ribbon.append(ribbonPath);
    stage.append(ribbon);

    for (let panel = 0; panel < cards.length; panel++) {
      const cover = cards[panel].querySelector('.case-cover');
      for (let segment = 0; segment < facets; segment++) {
        const slice = document.createElement('div');
        slice.className = 'ribbon-slice';
        for (const side of ['front', 'back']) {
          const face = document.createElement('div');
          face.className = `ribbon-face ribbon-face-${side}`;
          const art = cover.cloneNode(true);
          const image = art.querySelector('img');
          if (image) image.loading = 'eager';
          const index = side === 'front' ? facets - 1 - segment : segment;
          art.style.left = `${index * -100}%`;
          face.append(art);
          slice.append(face);
        }
        slices.push(slice);
        ribbonPath.append(slice);
      }
    }
  }

  function sampleCurve(points) {
    const samples = [{ coordinates: points[0], distance: 0 }];
    let distance = 0;
    for (let index = 0; index < points.length - 1; index++) {
      const a = points[Math.max(0, index - 1)];
      const b = points[index];
      const c = points[index + 1];
      const d = points[Math.min(index + 2, points.length - 1)];
      for (let step = 1; step <= 16; step++) {
        const t = step / 16;
        const coordinates = b.map((value, axis) => {
          const before = a[axis];
          const after = c[axis];
          const next = d[axis];
          return 0.5 * (2 * value
            + (after - before) * t
            + (2 * before - 5 * value + 4 * after - next) * t ** 2
            + (3 * value - before - 3 * after + next) * t ** 3);
        });
        const prior = samples[samples.length - 1].coordinates;
        distance += Math.hypot(...coordinates.map((value, axis) => value - prior[axis]));
        samples.push({ coordinates, distance });
      }
    }
    return { samples, length: distance };
  }

  function atDistance(curve, distance) {
    const { samples } = curve;
    let low = 0;
    let high = samples.length - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (samples[middle].distance < distance) low = middle;
      else high = middle;
    }
    const a = samples[low];
    const b = samples[high];
    const fraction = (distance - a.distance) / (b.distance - a.distance);
    return a.coordinates.map((value, axis) => mix(value, b.coordinates[axis], fraction));
  }

  function measure() {
    lastPainted = null;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const compact = mobile.matches;
    const perspective = width * (compact ? 1.28 : 1.05);
    const panelWidth = width * (compact ? 0.30 : 0.185);
    const facetWidth = panelWidth / slicesPerPanel();
    const path = pathPoints.map(([x, y, depth]) => {
      const z = depth * width * (compact ? .67 : 1);
      const projection = (perspective - z) / perspective;
      const centerY = compact ? 0.5 + (y - 0.5) * 0.82 : y;
      return [(x - 0.5) * width * projection, (centerY - 0.5) * height * projection, z];
    });
    // The short hold is real scrolling distance, not a timer or intercepted input.
    const hold = Math.min(96, Math.max(46, height * 0.096));
    const travel = run.offsetHeight - stage.offsetHeight;
    geometry = {
      width,
      height,
      motionTravel: Math.max(0, travel - hold),
      facetWidth,
      curve: sampleCurve(path),
    };
    if (!ribbon) return;
    ribbon.style.perspective = `${perspective}px`;
    ribbon.style.setProperty('--facet-width', `${facetWidth}px`);
    ribbon.style.setProperty('--panel-width', `${panelWidth}px`);
    ribbon.style.setProperty('--panel-height', `${panelWidth / 1.52}px`);
  }

  function paintRibbon(progress) {
    if (!ribbon) return;
    const active = progress > 0.115 && progress < 0.667;
    ribbon.style.visibility = active ? 'visible' : 'hidden';
    ribbon.style.opacity = active
      ? String(mobile.matches ? ease((progress - 0.115) / 0.07) * (1 - ease((progress - 0.57) / 0.097)) : 1)
      : '0';
    if (!active) return;
    const { curve, facetWidth } = geometry;
    const sweep = clamp((progress - 0.115) / 0.552);
    // Advancing the head frees the tail to follow the same open spline.
    const head = (curve.length + facetWidth * slices.length) * (sweep + 0.055 * Math.sin(sweep * Math.PI));
    for (const [index, slice] of slices.entries()) {
      const end = head - index * facetWidth;
      const start = end - facetWidth;
      if (end <= 0 || start >= curve.length || (!mobile.matches && (start < 0 || end > curve.length))) {
        slice.style.visibility = 'hidden';
        continue;
      }
      const a = atDistance(curve, start);
      const b = atDistance(curve, end);
      const delta = b.map((value, axis) => (value - a[axis]) / facetWidth);
      const horizontal = Math.hypot(delta[0], delta[2]) || 1;
      // Keep each strip vertical in world space while following the depth and slope of the path.
      const normalX = -delta[2] / horizontal;
      const normalZ = delta[0] / horizontal;
      const center = a.map((value, axis) => (value + b[axis]) / 2);
      slice.style.visibility = 'visible';
      slice.style.transform = `matrix3d(${delta[0]},${delta[1]},${delta[2]},0,0,1,0,0,${normalX},0,${normalZ},0,${center[0]},${center[1]},${center[2]},1)`;
    }
  }

  function paint(progress) {
    const { width, height } = geometry;
    // Reserve the first part of the scroll for the words before advancing the ribbon.
    const casesProgress = clamp((progress - 0.16) / 0.84);
    const headingIn = ease(progress / 0.19);
    const headingOut = ease((casesProgress - 0.27) / 0.39);
    intro.forEach((word, index) => {
      const fromSide = index === 0 ? -1 : 1;
      const x = fromSide * width * ((1 - headingIn) * (mobile.matches ? 0.15 : 0.27) - headingOut * 0.72);
      word.style.transform = `translate3d(${x}px, 0, 0)`;
      word.style.opacity = (0.48 + 0.52 * headingIn) * (1 - ease((casesProgress - 0.51) / 0.17));
    });

    paintRibbon(casesProgress);

    cards.forEach((card, index) => {
      const start = 0.574 + index * 0.044;
      const landing = ease((casesProgress - start) / 0.19);
      if (landing === 1) {
        if (card.hasAttribute('style')) card.removeAttribute('style');
        return;
      }
      const [x, y, angle] = arrivals[index];
      const drift = 1 - landing;
      card.style.transform = `translate3d(${x * width * drift}px, ${y * height * drift}px, 0) rotate(${angle * drift}deg) scale(${mix(0.79, 1, landing)})`;
      card.style.opacity = ease((casesProgress - start) / 0.061);
      card.style.setProperty('--labels', ease((landing - 0.65) / 0.35));
    });
    title.style.opacity = ease((casesProgress - 0.79) / 0.13);
    run.classList.toggle('is-settled', casesProgress >= 0.984);
  }

  function gateY() {
    return Math.round(window.scrollY + run.getBoundingClientRect().top + geometry.motionTravel * titleGate);
  }

  function storeDown(amount) {
    if (!hold) return;
    hold.down = Math.min(160, geometry.height * 0.17, hold.down + Math.max(0, amount));
  }

  function endTitleHold(resume = false) {
    if (!hold) return;
    const { timer, down } = hold;
    clearTimeout(timer);
    hold = null;
    previousTime = 0;
    if (resume && near && !still.matches && !document.hidden && down > 1) {
      // Continue only a modest part of the scroll, never skip directly through the ribbon.
      window.scrollBy({ top: down, behavior: 'smooth' });
    }
    requestFrame();
  }

  function startTitleHold(at, overshoot) {
    gateUsed = true;
    hold = { at, down: 0, timer: setTimeout(() => endTitleHold(true), titleHoldMs) };
    storeDown(overshoot);
    current = titleGate;
    paint(current);
    lastPainted = current;
    if (Math.abs(window.scrollY - at) > 0.5) window.scrollTo({ top: at, behavior: 'instant' });
    scrollY = window.scrollY;
  }

  function onPointerScroll(event, amount, momentumMs) {
    if (!near || still.matches || !geometry || geometry.motionTravel <= 0 || !amount) return;
    if (amount < 0) {
      pointerScrollUntil = 0;
      endTitleHold();
      return;
    }
    pointerScrollUntil = performance.now() + momentumMs;
    if (hold) {
      if (event.cancelable) event.preventDefault();
      storeDown(amount);
      return;
    }
    const at = gateY();
    const y = window.scrollY;
    if (gateUsed || y >= at || y + amount < at) return;
    if (event.cancelable) event.preventDefault();
    startTitleHold(at, y + amount - at);
  }

  function onWheel(event) {
    if (event.ctrlKey || event.metaKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? geometry?.height ?? 1 : 1;
    onPointerScroll(event, event.deltaY * unit, 450);
  }

  function onTouchStart(event) {
    touchStartY = event.touches.length === 1 ? event.touches[0].clientY : null;
    if (touchStartY === null) endTitleHold();
  }

  function onTouchMove(event) {
    if (event.touches.length !== 1 || touchStartY === null) return;
    const y = event.touches[0].clientY;
    const delta = touchStartY - y;
    touchStartY = y;
    if (Math.abs(delta) > 1) onPointerScroll(event, delta, 900);
  }

  function syncPointerListeners() {
    const active = near && !still.matches;
    if (watchingInput === active) return;
    watchingInput = active;
    if (active) {
      window.addEventListener('wheel', onWheel, { passive: false });
      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: false });
    } else {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      touchStartY = null;
      pointerScrollUntil = 0;
      endTitleHold();
    }
  }

  function onScroll() {
    const y = window.scrollY;
    const before = scrollY;
    scrollY = y;
    if (near && !still.matches && geometry?.motionTravel > 0) {
      const at = gateY();
      if (hold) {
        // A non-cancelable inertial event can still move the viewport on touch or a trackpad.
        const drift = y - hold.at;
        if (drift > 0.5) {
          storeDown(drift);
          window.scrollTo({ top: hold.at, behavior: 'instant' });
        } else if (drift < -0.5) {
          endTitleHold();
        }
      } else if (y < at - 12 && y < before) {
        gateUsed = false;
      } else if (!gateUsed && before < at && y >= at && performance.now() <= pointerScrollUntil) {
        startTitleHold(at, y - at);
      }
    }
    requestFrame();
  }

  function bypassTitleHold() {
    pointerScrollUntil = 0;
    endTitleHold();
  }

  function render(time) {
    frame = 0;
    if (hold || still.matches || !geometry || geometry.motionTravel <= 0) return;
    const top = run.getBoundingClientRect().top;
    const target = clamp(-top / geometry.motionTravel);
    const elapsed = previousTime ? Math.min(time - previousTime, 50) : 16;
    previousTime = time;
    if (current === null || target === 0 || target === 1) current = target;
    else {
      const lag = mix(70, 24, ease((target - 0.82) / 0.18));
      const smoothed = mix(current, target, 1 - Math.exp(-elapsed / lag));
      // Reduce the lag on approach so cards cannot still move during the hold.
      current = Math.max(smoothed, target - (1 - target) * 0.55);
    }
    if (Math.abs(current - target) < 0.0007) current = target;
    if (lastPainted !== current) {
      paint(current);
      lastPainted = current;
    }
    if (current !== target) requestFrame();
    else previousTime = 0;
  }

  function requestFrame() {
    if (near && !still.matches && !frame) frame = requestAnimationFrame(render);
  }

  function syncMotion() {
    run.classList.toggle('is-scrubbed', !still.matches);
    syncPointerListeners();
    if (still.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      current = null;
      lastPainted = null;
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
    syncPointerListeners();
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
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('keydown', bypassTitleHold, { capture: true });
  window.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') bypassTitleHold();
  }, { passive: true, capture: true });
  window.addEventListener('click', event => {
    if (event.target.closest?.('a[href]')) bypassTitleHold();
  }, { capture: true });
  window.addEventListener('hashchange', bypassTitleHold);
  window.addEventListener('pagehide', bypassTitleHold);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) bypassTitleHold();
  });
  still.addEventListener('change', syncMotion);
  mobile.addEventListener('change', () => {
    if (ribbon) buildRibbon();
    if (!still.matches) {
      measure();
      requestFrame();
    }
  });
  run.addEventListener('focusin', event => {
    if (still.matches || run.classList.contains('is-settled') || !event.target.matches('.case-link:focus-visible')) return;
    bypassTitleHold();
    window.scrollTo({ top: window.scrollY + run.getBoundingClientRect().top + geometry.motionTravel, behavior: 'instant' });
    current = 1;
    paint(current);
    lastPainted = current;
  });
  syncMotion();
})();
