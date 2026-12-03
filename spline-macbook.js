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
  const fullTurn = 2 * Math.PI;
  const desktopTurnDuration = 1450;
  const mobileTurnDuration = 1250;
  const automationNotificationAt = 0.56;
  // Ease only at the ends: the bulk of a turn stays at a steady speed.
  const turnEase = value => {
    const t = clamps(value);
    const ramp = 0.19;
    const speed = 1 / (1 - ramp);
    if (t <= ramp) return speed * t * t / (2 * ramp);
    if (t >= 1 - ramp) return 1 - speed * (1 - t) ** 2 / (2 * ramp);
    return speed * (t - ramp / 2);
  };
  let visible = false;
  let frame = 0;
  let progress = null;
  let previousTime = 0;
  let activeMode = -1;
  let turn = null;
  let automationGate = automationNotificationAt;
  let geometryDirty = true;
  let travel = 0;
  let runStart = 0;
  let stageHeight = 0;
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
    const type = (text, x, y, size, color, weight = 400, family = 'Arial, sans-serif') => {
      ctx.fillStyle = color;
      ctx.font = `${weight} ${size}px ${family}`;
      ctx.fillText(text, x, y);
    };
    const sample = () => screen.toDataURL('image/png');

    function automation(notified) {
      fill('#20231e', 0, 0, width, height);
      type('Автоматизация', 58, 110, 39, '#c6cfc0', 600);
      if (notified) {
        fill('#a3ff00', 58, 167, 844, 330);
        type('Уведомление менеджеру', 96, 263, 57, '#182213', 700);
        type('Новая заявка с сайта', 96, 343, 48, '#303d22', 600);
        type('Можно связаться с клиентом', 96, 422, 34, '#303d22');
      } else {
        fill('#333830', 58, 167, 844, 330);
        fill('#a3ff00', 58, 167, 10, 330);
        type('Новая заявка', 96, 295, 76, '#fff', 700);
        type('Из формы на сайте', 96, 381, 47, '#c6cfc0');
      }
      return sample();
    }

    sources['automation-request'] = automation(false);
    sources['automation-notification'] = automation(true);

    // Larger, short lines stay readable when mapped onto the laptop display.
    const assistantType = (text, x, y, size, color, weight = 400) =>
      type(text, x, y, size, color, weight, '"Golos Text", Arial, sans-serif');
    fill('#f3f3f1', 0, 0, width, height);
    assistantType('ИИ-ассистент', 46, 74, 56, '#1b1b1b', 600);
    assistantType('Пример · база знаний компании', 48, 120, 30, '#555');
    fill('#1b1b1b', 180, 155, 730, 90);
    assistantType('Как работает доставка?', 210, 214, 42, '#fff', 500);
    fill('#fff', 46, 275, 864, 145);
    assistantType('По материалам компании:', 72, 320, 30, '#555');
    assistantType('Доставка — 2–3 рабочих дня.', 72, 378, 42, '#1b1b1b', 500);
    fill('#a3ff00', 46, 449, 864, 115);
    assistantType('ИИ-агент', 72, 489, 29, '#303d22', 500);
    assistantType('Заявка создана в CRM', 72, 538, 42, '#1b1b1b', 600);
    sources.assistant = sample();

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
      renderer.app.requestRender();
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

  function setPreview(mode, notified = false) {
    if (!previewSources) previewSources = screenSamples();
    const key = mode === 0 ? 'website' : mode === 1 ? 'bot' : mode === 2 ? (notified ? 'automation-notification' : 'automation-request') : 'assistant';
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
    const { laptop, camera, pivot, depth, mobile, model, desktopPose } = renderer;
    laptop.rotation.order = 'YXZ';
    model.rotation.x = mobile ? -2.77 : desktopPose.x;
    model.rotation.y = yaw + (mobile ? 0 : desktopPose.y);
    model.rotation.z = mobile ? Math.PI : desktopPose.z;
    const offset = renderer.offset.copy(pivot).multiply(laptop.scale).applyQuaternion(laptop.quaternion);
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

      // Light the metal softly and keep the keyboard well and trackpad seam dark.
      objects.find(object => object.name === 'Rectangle' &&
        object.material?.layers?.some(layer => layer.type === 'gradient'))?.hide();
      const lightLevels = { 'Point Light 3': 1.35, 'Point Light 4': 0.9, 'Point Light': 1.05 };
      const surfaceColors = {
        keyboard: '#25282b',
        trackpad_top: '#575a5d',
        trackpad_border: '#34373a',
        metalic_screen: '#696c70',
        base: '#626569',
        Cube: '#626569',
        logo_apple: '#8a8b8d',
      };
      for (const object of objects) {
        if (object.name.includes('Light')) object.color = '#ffffff';
        if (object.name in lightLevels) object.intensity = lightLevels[object.name];
        if (object.name === 'screen') continue;
        const color = object.material?.layers?.find(layer => layer.type === 'color')?.color;
        if (!color) continue;
        const gray = (color.r + color.g + color.b) / 3;
        const neutral = gray > 0.5 ? '#76787b' : gray > 0.15 ? '#5d6064' : gray > 0.08 ? '#333639' : '#1c1e20';
        object.color = surfaceColors[object.name] ?? neutral;
      }

      const corners = boundsOf(laptop);
      const pivot = laptop.position.clone();
      const centerAxis = axis => (Math.min(...corners.map(p => p[axis])) + Math.max(...corners.map(p => p[axis]))) / 2;
      pivot.set(centerAxis('x'), centerAxis('y'), centerAxis('z'));
      const depth = laptop.position.z;
      // Keep the previous pose, with a shallower view of the keyboard and less roll.
      const desktopPose = laptop.rotation.clone().set(laptop.rotation.x - 0.09, -0.09, Math.PI, 'XYZ').reorder('YXZ');
      renderer = { app, canvas, laptop, model, texture, camera, pivot, offset: pivot.clone(), depth, desktopPose, mobile: false, lost: false };
      const fit = () => {
        const { clientWidth: width, clientHeight: height } = visual;
        if (!width || !height) return;
        renderer.mobile = mobileLayout.matches;
        // Spline's compositing pass uses the device DPR for its viewport.
        app._renderer.setPixelRatio(window.devicePixelRatio || 1);
        // The runtime keeps a separate viewport for camera sizing and post-processing.
        app._frameView.frameSize = { x: width, y: height };
        app.setSize(width, height);
        // Keep a reserve at the bottom of the canvas for the separate CSS shadow.
        camera.left = -width / 2;
        camera.right = width / 2;
        camera.top = height / 2;
        camera.bottom = -height / 2;
        const yaw = renderer.yaw ?? 0;
        setLaptopAngle(0);
        const offsets = corners.map(point => point.clone().sub(pivot).multiply(laptop.scale).applyQuaternion(laptop.quaternion));
        const frontWidth = Math.max(...offsets.map(point => Math.abs(point.x))) * 2;
        const turnWidth = Math.max(...offsets.map(point => Math.hypot(point.x, point.z))) * 2;
        const halfHeight = Math.max(...offsets.map(point => Math.abs(point.y)));
        // Fit the whole sweep once, rather than zooming in and out at each angle.
        camera.zoom = Math.min(width * .86 / frontWidth, width * .94 / turnWidth, Math.max(height - 150, height * .42) / (2 * halfHeight));
        camera.updateProjectionMatrix();
        visual.style.setProperty('--service-shadow-top', `${height / 2 + halfHeight * camera.zoom + 27}px`);
        renderer.frame = { width };
        setLaptopAngle(yaw);
        renderer.yaw = null;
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

  function selectMode(mode, turningForward = false) {
    if (mode === activeMode) return;
    activeMode = mode;
    automationGate = mode === 2 && turningForward ? null : automationNotificationAt;
    modes.forEach((card, index) => {
      card.toggleAttribute('data-current', index === mode);
      card.inert = index !== mode;
    });
  }

  // Leave enough scroll distance for the last two services and the handoff.
  const modeAt = value => value >= 0.66 ? 3 : value >= 0.43 ? 2 : value >= 0.22 ? 1 : 0;

  function paint(value, time, target = value) {
    const nextMode = modeAt(value);
    if (activeMode === -1) selectMode(nextMode);
    if (!turn && nextMode !== activeMode) {
      turn = { elapsed: 0, last: time, switchover: false, direction: Math.sign(nextMode - activeMode) };
    }
    const duration = mobileLayout.matches ? mobileTurnDuration : desktopTurnDuration;
    if (turn) {
      turn.elapsed += Math.max(0, Math.min(time - turn.last, 55));
      turn.last = time;
    }
    const turnProgress = turn ? clamps(turn.elapsed / duration) : 0;
    const rotation = turn && turnProgress < 1 ? turnEase(turnProgress) * turn.direction * fullTurn : 0;
    // At the back of the turn, switch to the latest service, not a stale queued one.
    if (turn && !turn.switchover && turnProgress >= 0.5) {
      turn.switchover = true;
      selectMode(nextMode, turn.direction > 0);
    }
    const copyVisibility = turn
      ? ease(Math.abs(turnProgress - 0.5) * 2)
      : 1;
    const copyShift = turn ? (turnProgress < 0.5 ? -1 : 1) * (1 - copyVisibility) * 18 : 0;
    if (turnProgress === 1) turn = null;
    const leave = ease((value - 0.86) / 0.14);
    const enter = ease(value / 0.115);
    const curtain = ease((value - 0.88) / 0.12);
    stage.style.setProperty('--service-model-x', `${leave * 12}vw`);
    stage.style.setProperty('--service-model-y', `${(1 - enter) * 22 - leave * 32}px`);
    stage.style.setProperty('--service-model-scale', `${0.97 + enter * 0.03 - leave * 0.12}`);
    stage.style.setProperty('--service-curtain', `${(1 - curtain) * 100}%`);
    modes.forEach((card, index) => {
      card.style.setProperty('--service-copy-opacity', index === activeMode ? `${copyVisibility * (1 - leave)}` : '0');
      card.style.setProperty('--service-shift', `${copyShift - leave * 22}px`);
    });
    if (renderer?.frame && !renderer.lost && renderer.yaw !== rotation) {
      const yaw = rotation;
      renderer.yaw = yaw;
      setLaptopAngle(yaw);
      const { frame: { width } } = renderer;
      const cosine = Math.cos(yaw);
      visual.style.setProperty('--service-shadow-width', `${width * (.6 + .25 * cosine * cosine)}px`);
      renderer.app.requestRender();
    }
    // Let the first screen face the reader before arming the notification.
    // Momentum already carried into this scene must not skip the first message.
    if (activeMode === 2 && !turn && automationGate === null) {
      automationGate = Math.max(automationNotificationAt, target + 0.025);
    }
    if (visible) setPreview(activeMode, activeMode === 2 && automationGate !== null && value >= automationGate);
  }

  function render(time) {
    frame = 0;
    if (still.matches) return;
    if (geometryDirty) {
      const root = run.getBoundingClientRect();
      stageHeight = stage.clientHeight;
      travel = run.offsetHeight - stage.offsetHeight;
      runStart = root.top + window.scrollY;
      geometryDirty = false;
    }
    const distance = travel;
    if (distance <= 0) return;
    const top = runStart - window.scrollY;
    const target = clamps(-top / distance);
    const elapsed = previousTime ? Math.min(time - previousTime, 50) : 16;
    previousTime = time;
    if (progress === null || top > 0 || top < -distance - stageHeight * 0.14) progress = target;
    else progress += (target - progress) * (1 - Math.exp(-elapsed / 150));
    if (Math.abs(progress - target) < 0.0007) progress = target;
    paint(progress, time, target);
    if (progress !== target || turn || activeMode !== modeAt(target)) requestFrame();
    else previousTime = 0;
  }

  function requestFrame() {
    if (visible && !document.hidden && !still.matches && !frame) frame = requestAnimationFrame(render);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    progress = null;
    turn = null;
    previousTime = 0;
    geometryDirty = true;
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
    if (visible) {
      geometryDirty = true;
      loadModel();
      requestFrame();
    } else {
      turn = null;
      activeMode = -1;
      progress = null;
    }
  }, { rootMargin: '24% 0px' }).observe(section);
  const measureAndRender = () => {
    geometryDirty = true;
    requestFrame();
  };
  window.addEventListener('scroll', measureAndRender, { passive: true });
  window.addEventListener('resize', measureAndRender, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
    } else {
      if (turn) turn.last = performance.now();
      measureAndRender();
    }
  });
  still.addEventListener('change', syncMotion);
  const servicePositions = [0.13, 0.32, 0.46, 0.76];
  function openService(index) {
    if (still.matches || !modes[index]) return;
    const value = servicePositions[index];
    const travel = run.offsetHeight - stage.offsetHeight;
    turn = null;
    progress = value;
    selectMode(index);
    if (index === 2) automationGate = automationNotificationAt;
    window.scrollTo({ top: window.scrollY + run.getBoundingClientRect().top + travel * value, behavior: 'instant' });
    paint(value, performance.now());
    modes[index].focus({ preventScroll: true });
    requestFrame();
  }
  document.querySelectorAll('[data-service-mode]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || still.matches) return;
      event.preventDefault();
      history.pushState(null, '', link.hash);
      openService(Number(link.dataset.serviceMode));
    });
  });
  function openServiceHash() {
    const index = modes.findIndex(card => `#${card.id}` === location.hash);
    if (index >= 0) openService(index);
  }
  window.addEventListener('hashchange', openServiceHash);
  syncMotion();
  requestAnimationFrame(openServiceHash);
}
