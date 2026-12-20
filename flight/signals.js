(() => {
  const canvas = document.getElementById('signals');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const stage = document.querySelector('.stage');
  const surface = '.stage, .stage > .sky, .sky > canvas, .stage > .atlas, .atlas .orbit, .world, .world > .wrap, #about, #about > .wrap';
  const targets = `${surface}, .orbit img, .keycap`;
  const copper = '#ffae73', teal = '#65e2d4';
  const traces = [];
  let width, height, observer, timer, frame, resizeTimer;
  const touch=matchMedia('(pointer:coarse)');
  let inView = false;
  let lastTime = -Infinity, lastX, lastY;

  function enabled() {
    return !document.hidden && document.documentElement.dataset.motion === 'on';
  }

  // Each route has two straight runs joined by a single 45-degree jog.
  function route(x, y, dx, dy, vertical, color, start, ambient) {
    const bend = vertical ? Math.abs(dx) : Math.abs(dy);
    const run = (vertical ? Math.abs(dy) : Math.abs(dx)) - bend;
    const first = run * .42;
    const last = run - first;
    const path = new Path2D();
    path.moveTo(x, y);
    path.lineTo(x + (vertical ? 0 : Math.sign(dx) * first), y + (vertical ? Math.sign(dy) * first : 0));
    path.lineTo(x + dx - (vertical ? 0 : Math.sign(dx) * last), y + dy - (vertical ? Math.sign(dy) * last : 0));
    path.lineTo(x + dx, y + dy);
    const pad = new Path2D();
    pad.arc(x + dx, y + dy, ambient ? 2.8 : 2.2, 0, Math.PI * 2);
    const length = run + bend * Math.SQRT2;
    const gap = length * 2;
    if (traces.length === 18) traces.shift();
    traces.push({path, pad, color, start, ambient, length,
      tail: [length * .24, gap], tip: [Math.min(10, length * .08), gap]});
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function paint(trace, t) {
    const {path, pad, color, length, tail, tip} = trace;
    const fade = Math.min(1, t * 10, (1 - t) * 4);
    const beat = fade * (.84 + .16 * Math.cos(t * Math.PI * 6));
    const head = length * t / .76;
    ctx.globalAlpha = fade * .36;
    ctx.lineWidth = 1;
    ctx.strokeStyle = color;
    ctx.stroke(path);
    ctx.strokeStyle = copper;
    ctx.globalAlpha = fade * .84;
    ctx.lineWidth = 1.4;
    ctx.stroke(pad);
    if (t > .68) {
      ctx.globalAlpha = fade * Math.max(0, 1 - Math.abs(t - .76) * 9);
      ctx.fillStyle = '#ffe4ba';
      ctx.fill(pad);
    }

    // Dash offsets follow the actual path length, including the diagonal.
    ctx.setLineDash(tail);
    ctx.lineDashOffset = tail[0] - head;
    ctx.strokeStyle = color;
    ctx.globalAlpha = beat * .13;
    ctx.lineWidth = 7;
    ctx.stroke(path);
    ctx.globalAlpha = beat;
    ctx.lineWidth = 1.8;
    ctx.stroke(path);
    ctx.setLineDash(tip);
    ctx.lineDashOffset = tip[0] - head;
    ctx.strokeStyle = '#faffed';
    ctx.lineWidth = 2.2;
    ctx.stroke(path);
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }

  function draw(now) {
    frame = 0;
    ctx.clearRect(0, 0, width, height);
    for (let i = traces.length - 1; i >= 0; i--) {
      const trace = traces[i];
      const t = (now - trace.start) / (trace.ambient ? 1680 : 660);
      if (t >= 1 || (trace.ambient && !inView)) traces.splice(i, 1);
      else if (t >= 0) paint(trace, t);
    }
    if (traces.length) frame = requestAnimationFrame(draw);
  }

  function ambient() {
    if (!enabled() || !inView) return;
    timer = setTimeout(ambient, 4000 + Math.random() * 3000);
    if (document.querySelector('dialog[open]')) return;
    const now = performance.now();
    const narrow = width < 760 || width < height;
    const top = Math.max(Math.min(90, height * .25), height * .15);
    const span = height * .44 - top;
    const bend = Math.min(span * .38, width * (narrow ? .095 : .065), 74);
    if (narrow) {
      // Leave the central keyboard and the text below it clear.
      for (let i = 0; i < 2; i++) {
        const edge = 12 + i * 9;
        route(width - edge, top, -bend, span, true, teal, now + i * 180, true);
        route(edge, top + span * .24, bend, span * .7, true, copper, now + 350 + i * 140, true);
      }
    } else {
      const reach = Math.min(440, width * .29);
      for (let i = 0; i < 3; i++) {
        route(width - 18, top + i * 11, -reach, bend, false,
          i === 2 ? copper : teal, now + i * 175, true);
      }
    }
  }

  function interact(event) {
    if (!enabled()) return;
    const down = event.type === 'pointerdown';
    if (!event.isPrimary || (down && event.button !== 0)) return;
    const now = performance.now();
    const {clientX: x, clientY: y} = event;
    const elapsed = now - lastTime;
    if (!down && (elapsed < 115 ||
        (elapsed < 450 && Math.abs(x - lastX) + Math.abs(y - lastY) < 26))) return;
    // Touch and dragged keys can have implicit/explicit pointer capture.
    const hit = event.buttons ? document.elementFromPoint(x, y) : event.target;
    if (!hit?.matches(targets) || hit.closest('nav, .demo, dialog, [inert]')) return;
    lastX = x;
    lastY = y;
    lastTime = now;
    const reach = Math.min(116, width * .22, height * .23);
    const sign = y < height / 2 ? 1 : -1;
    const jog = Math.min(reach * .28, Math.max(0, Math.min(y, height - y) - 7));
    for (const side of [-1, 1]) {
      const distance = Math.min(reach, (side < 0 ? x : width - x) - 7);
      if (distance < 22) continue;
      route(x, y, side * distance, -side * Math.min(jog, distance * .35), false,
        side < 0 ? copper : teal, now, false);
    }
    if (down) {
      route(x, y, (x < width / 2 ? 1 : -1) * reach * .2, sign * reach * .78, true, teal, now, false);
    }
  }

  function sync() {
    observer?.disconnect();
    observer = null;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = 0;
    inView = false;
    traces.length = 0;
    lastTime = -Infinity;
    if (!enabled()) {
      canvas.width = 0;
      return;
    }
    width = innerWidth;
    height = innerHeight + (touch.matches ? 96 : 0);
    canvas.style.height = `${height}px`;
    const scale = Math.min(devicePixelRatio, touch.matches ? 1.25 : 1.5, Math.sqrt(1280000 / (width * height)));
    const w=Math.round(width*scale), h=Math.round(height*scale);
    if (canvas.width!==w) canvas.width=w;
    if (canvas.height!==h) canvas.height=h;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.lineCap = ctx.lineJoin = 'round';

    // A minimum-height stage can be taller than a landscape phone's viewport.
    const threshold = .85 * Math.min(1, innerHeight / stage.offsetHeight);
    observer = new IntersectionObserver((entries, source) => {
      if (source !== observer) return;
      const visible = entries[entries.length - 1].intersectionRatio >= threshold;
      if (inView === visible) return;
      inView = visible;
      clearTimeout(timer);
      if (inView) ambient();
    }, {threshold});
    observer.observe(stage);
  }

  document.addEventListener('pointerdown', interact, {passive:true});
  document.addEventListener('pointermove', interact, {passive:true});
  document.addEventListener('motionchange', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('resize',()=>{
    clearTimeout(resizeTimer);
    if (!touch.matches || width!==innerWidth || innerHeight>height) sync();
    else if (height>innerHeight+210) resizeTimer=setTimeout(sync,180);
  });
  sync();
})();
