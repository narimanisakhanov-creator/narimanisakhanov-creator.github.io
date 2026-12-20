(() => {
  const canvas = document.getElementById('stardust');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sky = '.stage, .stage > .sky, .sky > canvas, .stage > .atlas, .atlas .orbit, .orbit .paths, .orbit .paths *, .world, .world > .wrap, #about, #about > .wrap';
  const trail = sky + ', .orbit a, .orbit a img, .world .planet';
  const particles = [];
  const limit = 72;
  let frame = null;
  let width = 0, height = 0;
  let lastX, lastY, lastTime = -Infinity;

  function reset() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    particles.length = 0;
    lastTime = -Infinity;
    if (width) canvas.width = 0;
    width = 0;
  }

  function start() {
    if (!width) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
    }
    if (frame === null) frame = requestAnimationFrame(draw);
  }

  function emit(x, y, dx, dy, birth, life, radius, tail, light) {
    const color = Math.random() < .42 ? '#ffb476' : '#bce6ff';
    particles.push({ x, y, dx, dy, birth, life, radius, tail, light, color });
  }

  function draw(now) {
    ctx.clearRect(0, 0, width, height);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      const t = (now - p.birth) / p.life;
      if (t >= 1) {
        particles[i] = particles[particles.length - 1];
        particles.pop();
        continue;
      }
      if (t <= 0) continue;

      const x = p.x + p.dx * t, y = p.y + p.dy * t;
      const alpha = p.light * Math.min(1, t * 14, (1 - t) * (p.tail ? 4 : 1));
      if (p.tail) {
        const length = Math.min(t, p.tail);
        const tx = x - p.dx * length, ty = y - p.dy * length;
        const fade = ctx.createLinearGradient(tx, ty, x, y);
        fade.addColorStop(0, p.color + '00');
        fade.addColorStop(1, p.color);
        ctx.globalAlpha = alpha * .8;
        ctx.strokeStyle = fade;
        ctx.lineWidth = p.radius * .8;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha * .12;
      ctx.beginPath();
      ctx.arc(x, y, p.radius * 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    frame = particles.length ? requestAnimationFrame(draw) : null;
  }

  document.addEventListener('pointermove', event => {
    if (reduced.matches || document.hidden || event.pointerType === 'touch' || event.buttons ||
        particles.length >= limit || event.timeStamp - lastTime < 16) return;
    if (!event.target.matches(trail)) return;
    const x = event.clientX, y = event.clientY;
    if (event.timeStamp - lastTime < 120 && Math.hypot(x - lastX, y - lastY) < 6) return;
    lastX = x;
    lastY = y;
    lastTime = event.timeStamp;
    start();
    emit(x, y, Math.random() * 14 - 7, 6 + Math.random() * 16,
      performance.now(), 320 + Math.random() * 260, .55 + Math.random() * .8, 0, .66);
  }, { passive: true });

  // Native clicks include taps but leave scrolling and cancelled gestures alone.
  document.addEventListener('click', event => {
    if (reduced.matches || document.hidden || !event.detail || event.defaultPrevented ||
        !event.target.matches(sky)) return;
    start();
    const now = performance.now();
    for (let i = 0; i < 10 && particles.length < limit; i++) {
      const angle = (i + Math.random()) * Math.PI / 5;
      const distance = 28 + Math.random() * 56;
      emit(event.clientX, event.clientY, Math.cos(angle) * distance, Math.sin(angle) * distance + 19,
        now, 370 + Math.random() * 310, .7 + Math.random() * .7, .17, .78);
    }
  });

  function shower(ambient) {
    if (reduced.matches || document.hidden || document.querySelector('dialog[open]')) return;
    start();
    const now = performance.now();
    const count = ambient ? (width < 760 ? 4 : 7) : 13;
    const span = ambient && width <= height ? height * .54 : height;
    for (let i = 0; i < count && particles.length < limit; i++) {
      const depth = Math.random();
      const drift = Math.min(width * .86, span * (1.1 + Math.random() * .4));
      const middle = width * (i + Math.random()) / count;
      const delay = i === Math.floor(count / 2) ? 0 : Math.random() * (ambient ? 1200 : 590);
      emit(middle + drift * .55, -span * .05, -drift * 1.1, span * 1.1,
        now + delay, (ambient ? 1620 : 1310) - depth * 580,
        .8 + depth, .07 + depth * .1, (ambient ? .38 : .48) + depth * .52);
    }
  }
  document.addEventListener('meteor-shower', () => shower(false));

  // Sleep between showers. Never run a background loop over the project demos.
  let inView = false, timer;
  function plan(delay) {
    timer = setTimeout(() => {
      shower(true);
      plan(9500 + Math.random() * 4500);
    }, delay);
  }
  function sync() {
    clearTimeout(timer);
    reset();
    if (inView && !document.hidden && !reduced.matches) plan(1100);
  }
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .85;
    sync();
  }, {threshold:.85});
  observer.observe(document.querySelector('.stage'));
  reduced.addEventListener('change', sync);
  window.addEventListener('resize', reset);
  document.addEventListener('visibilitychange', sync);
})();
