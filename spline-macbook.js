const section = document.querySelector('#services');

if (section?.querySelector('.services-run')) {
  const run = section.querySelector('.services-run');
  const stage = section.querySelector('.services-stage');
  const visual = section.querySelector('.services-visual');
  const preview = section.querySelector('.services-screen-preview');
  const modes = [...section.querySelectorAll('.service-mode')];
  const mobileLayout = matchMedia('(max-width: 720px)');
  const still = matchMedia('(prefers-reduced-motion: reduce), (max-height: 490px)');
  const clamps = value => Math.max(0, Math.min(1, value));
  const ease = value => {
    const t = clamps(value);
    return t * t * (3 - 2 * t);
  };
  const transitions = [[0.23, 0.37], [0.49, 0.63]];
  let visible = false;
  let frame = 0;
  let progress = null;
  let previousTime = 0;
  let activeMode = -1;
  let loadStarted = false;
  let previewSources;
  let renderer;
  let wantedTexture;
  let currentTexture;
  let changingTexture = false;

  function screenSamples() {
    const screen = document.createElement('canvas');
    const width = 960;
    const height = 600;
    screen.width = 1280;
    screen.height = 800;
    const ctx = screen.getContext('2d');
    ctx.scale(screen.width / width, screen.height / height);
    // Telegram screenshot published by Skillbox Media in its BotTap walkthrough.
    const sources = { website: preview.src, bot: 'assets/service-telegram.jpg' };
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

    for (let step = 0; step < 3; step++) sources[`automation-${step}`] = automation(step);

    const chat = new Image();
    chat.src = sources.bot;
    chat.decode().then(() => {
      // Frame the booking prompt and date buttons more tightly on narrow displays.
      ctx.drawImage(chat, 0, 384, 768, 480, 0, 0, width, height);
      sources.botMobile = sample();
      if (mobileLayout.matches && activeMode === 1) setPreview(1, 0);
    }).catch(error => console.warn('Telegram close-up unavailable:', error.message));

    return sources;
  }

  async function applyTexture() {
    if (!renderer || changingTexture || currentTexture === wantedTexture) return;
    changingTexture = true;
    const source = wantedTexture;
    try {
      await renderer.texture.updateTexture(source);
      renderer.texture.texture.repeat = [1, 1];
      currentTexture = source;
      requestFrame();
    } catch (error) {
      currentTexture = null;
      visual.dataset.spline = 'unavailable';
      console.warn('MacBook screen preview unavailable:', error.message);
    } finally {
      changingTexture = false;
    }
    if (wantedTexture !== source) applyTexture();
  }

  function setPreview(mode, step) {
    if (!previewSources) previewSources = screenSamples();
    const key = mode === 0 ? 'website' : mode === 1 ? 'bot' : `automation-${step}`;
    const source = mode === 1 && mobileLayout.matches
      ? previewSources.botMobile ?? previewSources.bot
      : previewSources[key];
    if (source !== wantedTexture) {
      wantedTexture = source;
      preview.src = source;
      applyTexture();
    }
  }

  function boundsOf(laptop) {
    const corners = [];
    laptop.updateWorldMatrix(true, true);
    laptop.traverse(mesh => {
      if (!mesh.geometry?.attributes.position) return;
      mesh.geometry.computeBoundingBox();
      const { min, max } = mesh.geometry.boundingBox;
      if (!Number.isFinite(min.x)) return;
      for (const x of [min.x, max.x]) {
        for (const y of [min.y, max.y]) {
          for (const z of [min.z, max.z]) {
            const point = mesh.position.clone().set(x, y, z);
            corners.push(laptop.worldToLocal(mesh.localToWorld(point)));
          }
        }
      }
    });
    if (!corners.length) throw new Error('MacBook geometry not found');
    return corners;
  }

  function setLaptopAngle(yaw) {
    const { laptop, camera, pivot, depth, mobile, model } = renderer;
    model.rotation.x = mobile ? -2.72 : -2.55;
    model.rotation.y = yaw;
    model.rotation.z = Math.PI;
    laptop.rotation.order = 'YXZ';
    const offset = pivot.clone().multiply(laptop.scale).applyQuaternion(laptop.quaternion);
    model.position.x = camera.position.x - offset.x;
    model.position.y = camera.position.y - offset.y;
    model.position.z = depth - offset.z;
  }

  async function loadModel() {
    if (loadStarted || still.matches) return;
    loadStarted = true;
    const canvas = document.createElement('canvas');
    canvas.className = 'services-spline-canvas';
    visual.append(canvas);
    let app;
    try {
      const [runtime, response] = await Promise.all([
        import('https://unpkg.com/@splinetool/runtime@1.12.52/build/runtime.js'),
        fetch('https://prod.spline.design/w75W47oCmL7I3fVe/scene.splinecode'),
      ]);
      if (!response.ok) throw new Error('MacBook scene could not load');
      app = new runtime.Application(canvas, { renderMode: 'manual' });
      await app.start(await response.arrayBuffer(), { interactive: false });
      app.setBackgroundColor('#ffffff');
      const objects = app.getAllObjects();
      const model = objects.find(object => object.name === 'Macbook Pro M1 Max 14 Inch');
      const texture = objects.filter(object => object.name === 'screen')
        .flatMap(object => object.material?.layers ?? []).find(layer => layer.type === 'texture');
      // The pinned runtime exposes projections and mesh bounds on the native scene.
      const camera = app._scene.activeCamera;
      const laptop = app._scene.getObjectByProperty('uuid', model?.uuid);
      if (!laptop || !texture || !camera.isOrthographicCamera) throw new Error('MacBook scene changed');

      // Neutralise the shell and lighting without grading the display texture.
      objects.find(object => object.name === 'Rectangle' &&
        object.material?.layers?.some(layer => layer.type === 'gradient'))?.hide();
      for (const object of objects) {
        if (object.name.includes('Light')) object.color = '#ffffff';
        if (object.name === 'screen') continue;
        const color = object.material?.layers?.find(layer => layer.type === 'color')?.color;
        if (!color) continue;
        const gray = (color.r + color.g + color.b) / 3;
        object.color = gray > 0.5 ? '#909296' : gray > 0.15 ? '#62656b' : gray > 0.08 ? '#3d3f43' : '#17191b';
      }

      const corners = boundsOf(laptop);
      const pivot = laptop.position.clone();
      const centerAxis = axis => (Math.min(...corners.map(p => p[axis])) + Math.max(...corners.map(p => p[axis]))) / 2;
      pivot.set(centerAxis('x'), centerAxis('y'), centerAxis('z'));
      const depth = laptop.position.z;
      renderer = { app, canvas, laptop, model, texture, camera, pivot, depth, mobile: false, lost: false };
      const fit = () => {
        const { clientWidth: width, clientHeight: height } = visual;
        if (!width || !height) return;
        renderer.mobile = mobileLayout.matches;
        app._renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        app.setSize(width, height);
        // Keep a reserve at the bottom of the canvas for the separate CSS shadow.
        camera.left = -width / 2;
        camera.right = width / 2;
        camera.top = height / 2;
        camera.bottom = -height / 2;
        setLaptopAngle(0);
        const offsets = corners.map(point => point.clone().sub(pivot).multiply(laptop.scale).applyQuaternion(laptop.quaternion));
        const frontWidth = Math.max(...offsets.map(point => Math.abs(point.x))) * 2;
        const halfHeight = Math.max(...offsets.map(point => Math.abs(point.y)));
        renderer.frame = {
          width,
          height,
          offsets,
          halfHeight,
          // A closer frontal view can still pull back just enough during the turn.
          zoom: Math.min(width * .86 / frontWidth, (height - 150) / (2 * halfHeight)),
        };
        requestFrame();
      };
      const resize = new ResizeObserver(fit);
      resize.observe(visual);
      renderer.resize = resize;
      canvas.addEventListener('rendered', () => {
        if (currentTexture && !renderer.lost) visual.dataset.spline = 'loaded';
      });
      canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        renderer.lost = true;
        visual.dataset.spline = 'unavailable';
      });
      canvas.addEventListener('webglcontextrestored', () => {
        renderer.lost = false;
        currentTexture = null;
        fit();
        applyTexture();
      });
      fit();
      if (!wantedTexture) setPreview(Math.max(0, activeMode), 0);
      await applyTexture();
    } catch (error) {
      renderer?.resize?.disconnect();
      renderer = null;
      app?.dispose();
      canvas.remove();
      visual.dataset.spline = 'unavailable';
      console.warn('MacBook scene unavailable:', error.message);
    }
  }

  function paint(value) {
    const turns = transitions.map(([start, end]) => ease((value - start) / (end - start)));
    const mode = turns[1] >= 0.5 ? 2 : turns[0] >= 0.5 ? 1 : 0;
    const leave = ease((value - 0.934) / 0.062);
    const enter = ease(value / 0.115);
    const curtain = ease((value - 0.952) / 0.048);
    const phases = [1 - turns[0], turns[0] * (1 - turns[1]), turns[1]];
    const slides = [-turns[0], 1 - turns[0] - turns[1], 1 - turns[1]];
    stage.style.setProperty('--service-model-x', `${leave * 12}vw`);
    stage.style.setProperty('--service-model-y', `${(1 - enter) * 22 - leave * 32}px`);
    stage.style.setProperty('--service-model-scale', `${0.97 + enter * 0.03 - leave * 0.12}`);
    stage.style.setProperty('--service-curtain', `${(1 - curtain) * 100}%`);
    modes.forEach((card, index) => {
      card.style.setProperty('--service-copy-opacity', `${ease((phases[index] - 0.23) / 0.77) * (1 - leave)}`);
      card.style.setProperty('--service-shift', `${slides[index] * 28 - leave * 22}px`);
    });
    if (mode !== activeMode) {
      activeMode = mode;
      modes.forEach((card, index) => {
        card.toggleAttribute('data-current', index === mode);
        card.inert = index !== mode;
      });
    }
    if (renderer?.frame && !renderer.lost) {
      const yaw = (turns[0] + turns[1]) * 2 * Math.PI + (renderer.mobile ? 0 : -0.07);
      setLaptopAngle(yaw);
      const { camera, frame: { width, height, offsets, halfHeight, zoom } } = renderer;
      const cosine = Math.cos(yaw);
      const sine = Math.sin(yaw);
      const halfWidth = offsets.reduce((max, point) => Math.max(max, Math.abs(point.x * cosine + point.z * sine)), 0);
      camera.zoom = Math.min(zoom, width * .96 / (2 * halfWidth));
      camera.updateProjectionMatrix();
      visual.style.setProperty('--service-shadow-top', `${height / 2 + halfHeight * camera.zoom + 27}px`);
      visual.style.setProperty('--service-shadow-width', `${width * (.6 + .25 * Math.abs(cosine))}px`);
      renderer.app.requestRender();
    }
    const automationStep = value >= 0.79 ? 2 : value >= 0.71 ? 1 : 0;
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
    else progress += (target - progress) * (1 - Math.exp(-elapsed / 115));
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
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) loadModel();
    requestFrame();
  }, { rootMargin: '24% 0px' }).observe(section);
  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame, { passive: true });
  document.addEventListener('visibilitychange', requestFrame);
  still.addEventListener('change', syncMotion);
  syncMotion();
}
