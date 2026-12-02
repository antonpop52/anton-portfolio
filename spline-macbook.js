const host = document.querySelector('.macbook-object');

if (host) {
  const section = host.closest('.services');
  const loader = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    loader.disconnect();

    const canvas = document.createElement('canvas');
    canvas.className = 'spline-macbook';
    host.append(canvas);
    let app;

    try {
      const { Application } = await import('https://unpkg.com/@splinetool/runtime@2.0.225/build/runtime.js');
      app = new Application(canvas);
      await app.load('https://prod.spline.design/w75W47oCmL7I3fVe/scene.splinecode');
      app.setBackgroundColor('#ffffff');

      const model = app.findObjectByName('Macbook Pro M1 Max 14 Inch');
      if (!model) throw new Error('MacBook object missing from the Spline scene');
      const baseAngle = model.rotation.y;
      const mobile = matchMedia('(max-width: 640px)');
      const reduced = matchMedia('(prefers-reduced-motion: reduce)');
      const fit = () => {
        const zoom = mobile.matches ? Math.min(0.31, 0.28 * host.clientWidth / 343) : 0.9;
        app.setZoom(zoom);
      };
      fit();
      new ResizeObserver(fit).observe(host);

      let visible = false;
      let frame = 0;
      let angle = baseAngle;
      let lastTime = 0;

      function updateAngle(time) {
        frame = 0;
        if (!visible || document.hidden || reduced.matches) return;
        const box = section.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, (innerHeight - box.top) / (innerHeight + box.height)));
        const target = baseAngle + (progress - 0.52) * (Math.PI * 1.25);
        const elapsed = lastTime ? Math.min(time - lastTime, 50) : 16;
        lastTime = time;
        angle += (target - angle) * (1 - Math.exp(-elapsed / 85));
        if (Math.abs(target - angle) < 0.001) angle = target;
        model.rotation.y = angle;
        if (angle !== target) requestRotation();
        else lastTime = 0;
      }

      function requestRotation() {
        if (visible && !document.hidden && !reduced.matches && !frame) {
          frame = requestAnimationFrame(updateAngle);
        }
      }

      function syncMotion() {
        cancelAnimationFrame(frame);
        frame = 0;
        lastTime = 0;
        if (!visible || document.hidden) {
          app.stop();
          return;
        }
        app.play();
        if (reduced.matches) {
          angle = baseAngle;
          model.rotation.y = angle;
          return;
        }
        requestRotation();
      }

      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncMotion();
      }).observe(section);
      window.addEventListener('scroll', requestRotation, { passive: true });
      window.addEventListener('resize', requestRotation, { passive: true });
      document.addEventListener('visibilitychange', syncMotion);
      reduced.addEventListener('change', syncMotion);
      host.dataset.spline = 'loaded';
    } catch (error) {
      app?.dispose();
      canvas.remove();
      host.dataset.spline = 'unavailable';
      console.warn('MacBook scene could not load:', error.message);
    }
  }, { rootMargin: '260px' });
  loader.observe(section);
}
