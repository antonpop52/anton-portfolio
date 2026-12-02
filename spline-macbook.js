const section = document.querySelector('#services');

if (section?.querySelector('.services-run')) {
  const run = section.querySelector('.services-run');
  const stage = section.querySelector('.services-stage');
  const visual = section.querySelector('.services-visual');
  const preview = section.querySelector('.services-screen-preview');
  const modes = [...section.querySelectorAll('.service-mode')];
  const switches = [...section.querySelectorAll('.service-switcher button')];
  const booking = section.querySelector('.service-demo-action');
  const still = matchMedia('(prefers-reduced-motion: reduce), (max-height: 490px)');
  const clamps = value => Math.max(0, Math.min(1, value));
  const ease = value => {
    const t = clamps(value);
    return t * t * (3 - 2 * t);
  };
  const transitions = [[0.21, 0.39], [0.50, 0.69]];
  const stops = [0.12, 0.445, 0.77];
  let visible = false;
  let frame = 0;
  let progress = null;
  let previousTime = 0;
  let activeMode = -1;
  let booked = false;
  let loadStarted = false;
  let previewSources;
  let renderer;
  let wantedTexture;
  let currentTexture;
  let changingTexture = false;

  function screenSamples() {
    const screen = document.createElement('canvas');
    const width = screen.width = 960;
    const height = screen.height = 600;
    const ctx = screen.getContext('2d');
    const sources = { website: preview.src };
    const fill = (color, x, y, w, h) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    const type = (text, x, y, size, color, weight = 400) => {
      ctx.fillStyle = color;
      ctx.font = `${weight} ${size}px Arial, sans-serif`;
      ctx.fillText(text, x, y);
    };
    const sample = () => screen.toDataURL('image/png');

    function bookingChat(confirmed) {
      fill('#ddeaf1', 0, 0, width, height);
      fill('#fcfeff', 0, 120, width, 78);
      fill('#2480b6', 46, 137, 45, 45);
      type('Б', 57, 170, 29, '#fff', 700);
      type('Бот для записи', 111, 172, 37, '#182b37', 700);
      fill('#fff', 46, 214, 650, 73);
      type('Когда вам удобно прийти?', 68, 261, 38, '#182b37');
      fill('#2282b7', 46, 306, 274, 64);
      fill('#c4dbe8', 340, 306, 258, 64);
      type('Сегодня, 18:00', 63, 348, 30, '#fff', 700);
      type('Завтра, 12:00', 357, 348, 30, '#182b37');
      if (confirmed) {
        fill('#237a56', 46, 391, 650, 71);
        type('Запись подтверждена', 69, 439, 37, '#fff', 700);
      }
      return sample();
    }

    function automation(step) {
      fill('#20231e', 0, 0, width, height);
      type('Новая заявка', 46, 181, 54, '#fff', 700);
      type('Из формы на сайте до менеджера', 48, 226, 30, '#c6cfc0');
      const labels = [['Заявка', 'Форма сайта'], ['CRM', 'Новый лид'], ['Менеджер', 'Уведомление']];
      labels.forEach(([label, hint], index) => {
        const x = 46 + index * 296;
        const reached = index <= step;
        if (index < 2) fill(index < step ? '#a3ff00' : '#596151', x + 250, 344, 54, 7);
        fill(reached ? '#a3ff00' : '#333830', x, 246, 275, 198);
        type(label, x + 17, 337, 39, reached ? '#182213' : '#f0f3ed', 700);
        type(hint, x + 17, 380, 24, reached ? '#303d22' : '#bec8b9');
      });
      return sample();
    }

    sources.bot = bookingChat(false);
    sources.booked = bookingChat(true);
    for (let step = 0; step < 3; step++) sources[`automation-${step}`] = automation(step);
    return sources;
  }

  async function applyTexture() {
    if (!renderer || changingTexture || currentTexture === wantedTexture) return;
    changingTexture = true;
    const source = wantedTexture;
    try {
      await renderer.texture.updateTexture(source);
      currentTexture = source;
    } catch (error) {
      console.warn('MacBook screen preview unavailable:', error.message);
      renderer.resize.disconnect();
      renderer.app.dispose();
      renderer.canvas.remove();
      visual.dataset.spline = 'unavailable';
      renderer = null;
    } finally {
      changingTexture = false;
    }
    if (renderer && currentTexture !== wantedTexture) applyTexture();
  }

  function setPreview(mode, step) {
    if (!previewSources) previewSources = screenSamples();
    const key = mode === 0 ? 'website' : mode === 1 ? (booked ? 'booked' : 'bot') : `automation-${step}`;
    const source = previewSources[key];
    if (source !== wantedTexture) {
      wantedTexture = source;
      preview.src = source;
      applyTexture();
    }
  }

  async function loadModel() {
    if (loadStarted || still.matches) return;
    loadStarted = true;
    const canvas = document.createElement('canvas');
    canvas.className = 'services-spline-canvas';
    visual.append(canvas);
    let app;
    try {
      // This runtime supports updating the image layer in the supplied scene.
      const { Application } = await import('https://unpkg.com/@splinetool/runtime@1.12.52/build/runtime.js');
      app = new Application(canvas);
      await app.load('https://prod.spline.design/w75W47oCmL7I3fVe/scene.splinecode');
      app.setBackgroundColor('#ffffff');
      const model = app.findObjectByName('Macbook Pro M1 Max 14 Inch');
      const texture = app.getAllObjects().filter(object => object.name === 'screen')
        .flatMap(object => object.material?.layers ?? []).find(layer => layer.type === 'texture');
      if (!model || !texture) throw new Error('MacBook screen not found');
      const fit = () => {
        const { clientWidth: width, clientHeight: height } = visual;
        if (width && height) app.setZoom(Math.min(width * 0.78 / 740, height * 0.72 / 665));
      };
      fit();
      const resize = new ResizeObserver(fit);
      resize.observe(visual);
      if (!wantedTexture) setPreview(Math.max(0, activeMode), 0);
      renderer = { app, canvas, model, texture, base: model.rotation.y, resize };
      await applyTexture();
      if (renderer) {
        visual.dataset.spline = 'loaded';
        syncPlayback();
        requestFrame();
      }
    } catch (error) {
      app?.dispose();
      canvas.remove();
      visual.dataset.spline = 'unavailable';
      console.warn('MacBook scene unavailable:', error.message);
    }
  }

  function syncPlayback() {
    if (!renderer) return;
    if (visible && !document.hidden && !still.matches) renderer.app.play();
    else renderer.app.stop();
  }

  function paint(value) {
    const turns = transitions.map(([start, end]) => ease((value - start) / (end - start)));
    const mode = turns[1] >= 0.5 ? 2 : turns[0] >= 0.5 ? 1 : 0;
    const leave = ease((value - 0.865) / 0.12);
    const enter = ease(value / 0.115);
    const curtain = ease((value - 0.924) / 0.076);
    const phases = [1 - turns[0], turns[0] * (1 - turns[1]), turns[1]];
    const slides = [-turns[0], 1 - turns[0] - turns[1], 1 - turns[1]];
    stage.style.setProperty('--service-model-x', `${leave * 53}vw`);
    stage.style.setProperty('--service-model-y', `${(1 - enter) * 34 - leave * 52}px`);
    stage.style.setProperty('--service-model-scale', `${0.89 + enter * 0.11 - leave * 0.32}`);
    stage.style.setProperty('--service-model-opacity', `${1 - leave}`);
    stage.style.setProperty('--service-curtain', `${(1 - curtain) * 100}%`);
    modes.forEach((card, index) => {
      card.style.setProperty('--service-copy-opacity', `${ease((phases[index] - 0.23) / 0.77) * (1 - leave)}`);
      card.style.setProperty('--service-shift', `${slides[index] * 44 - leave * 36}px`);
    });
    if (mode !== activeMode) {
      activeMode = mode;
      modes.forEach((card, index) => {
        card.toggleAttribute('data-current', index === mode);
        card.inert = index !== mode;
      });
      switches.forEach((button, index) => button.setAttribute('aria-pressed', String(index === mode)));
    }
    if (renderer) {
      const smallSwing = Math.sin(value * Math.PI * 2.4) * 0.16;
      renderer.model.rotation.y = renderer.base + (turns[0] + turns[1]) * 2 * Math.PI + smallSwing;
    }
    const automationStep = value >= 0.81 ? 2 : value >= 0.745 ? 1 : 0;
    if (visible) setPreview(mode, automationStep);
  }

  function render(time) {
    frame = 0;
    if (still.matches) return;
    const distance = run.offsetHeight - stage.offsetHeight;
    if (distance <= 0) return;
    const top = run.getBoundingClientRect().top;
    const target = clamps(-top / distance);
    const elapsed = previousTime ? Math.min(time - previousTime, 50) : 16;
    previousTime = time;
    if (progress === null || top > 0 || top < -distance - stage.clientHeight * 0.14) progress = target;
    else progress += (target - progress) * (1 - Math.exp(-elapsed / 85));
    if (Math.abs(progress - target) < 0.0007) progress = target;
    paint(progress);
    if (progress !== target) requestFrame();
    else previousTime = 0;
  }

  function requestFrame() {
    if (visible && !document.hidden && !still.matches && !frame) frame = requestAnimationFrame(render);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    progress = null;
    previousTime = 0;
    if (still.matches) {
      delete section.dataset.motion;
      for (const card of modes) card.inert = false;
      activeMode = -1;
    } else {
      section.dataset.motion = 'on';
      if (visible) loadModel();
      render(performance.now());
    }
    syncPlayback();
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) loadModel();
    syncPlayback();
    requestFrame();
  }, { rootMargin: '24% 0px' }).observe(section);
  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame, { passive: true });
  document.addEventListener('visibilitychange', () => {
    syncPlayback();
    requestFrame();
  });
  still.addEventListener('change', syncMotion);
  switches.forEach((button, index) => button.addEventListener('click', () => {
    const start = scrollY + run.getBoundingClientRect().top;
    window.scrollTo({ top: start + (run.offsetHeight - stage.offsetHeight) * stops[index], behavior: 'smooth' });
  }));
  booking.addEventListener('click', () => {
    booked = !booked;
    booking.setAttribute('aria-pressed', String(booked));
    booking.textContent = booked ? 'Запись подтверждена · начать заново' : 'Попробовать запись';
    setPreview(1, 0);
  });
  syncMotion();
}
