(() => {
  const journey = document.querySelector('.journey');
  const stage = journey.querySelector('.stage');
  const intro = stage.querySelector('.intro');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const last = 111;
  const atlas = stage.querySelector('.atlas');
  const worlds = [...document.querySelectorAll('.world')];
  const route = document.querySelector('.route');
  const sky = canvas.parentElement;
  const universe = document.querySelector('.universe');
  const images = new Array(last + 1);
  const requested = new Set();
  const clamp = n => Math.max(0, Math.min(1, n));
  let position = 0, target = 0, distance = 0, previous = 0, raf = 0;
  let active = false, inFlight = 0;
  let rect, startX, pan, portrait, visible = false;

  function schedule() {
    if (active && visible && !document.hidden && !raf) raf = requestAnimationFrame(tick);
  }

  function load(index) {
    requested.add(index);
    inFlight++;
    const image = new Image();
    image.decoding = 'async';
    image.onload = image.onerror = () => {
      inFlight--;
      if (image.naturalWidth) {
        images[index] = image;
        const frame = position * last;
        if (Math.abs(frame - index) < 1 || !images[Math.round(frame)]) schedule();
      }
      if (active && visible && !document.hidden) fillQueue();
    };
    image.src = `frames/${String(index).padStart(3, '0')}.webp`;
  }

  // Preload a coarse sequence. Load intermediate frames only during the flight.
  const anchors = [0, last, 56, 24, 80, 8, 40, 64, 96, 16, 32, 48, 72, 88, 104];
  function fillQueue() {
    if (!requested.size) return load(0);
    while (inFlight < 4 && requested.size <= last) {
      let next = anchors.find(i => !requested.has(i));
      if (next === undefined) {
        if (target === 0 || target === 1) return;
        const center = Math.round(target * last);
        for (let d = 0; d <= 12; d++) {
          if (center + d <= last && !requested.has(center + d)) { next = center + d; break; }
          if (center - d >= 0 && !requested.has(center - d)) { next = center - d; break; }
        }
        if (next === undefined) return;
      }
      load(next);
    }
  }

  function paint(frame) {
    let left = Math.floor(frame), right = Math.ceil(frame);
    while (left >= 0 && !images[left]) left--;
    while (right <= last && !images[right]) right++;
    if (left < 0 && right > last) return;
    const follow = clamp(position * 1.75);
    rect[0] = startX + pan * follow * follow * (3 - 2 * follow);
    if (right - left === 1 && images[left] && images[right]) {
      ctx.drawImage(images[left], ...rect);
      ctx.globalAlpha = frame - left;
      ctx.drawImage(images[right], ...rect);
      ctx.globalAlpha = 1;
    } else {
      const nearest = right > last || (left >= 0 && frame - left <= right - frame) ? left : right;
      ctx.drawImage(images[nearest], ...rect);
    }
    canvas.classList.add('ready');
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const scale = Math.max(w / 1440, h / 810);
    const style = getComputedStyle(sky);
    const [x,y] = style.backgroundPosition.split(' ').map(value => parseFloat(value) / 100);
    portrait = style.getPropertyValue('--follow') === '1';
    startX = (w - 1440 * scale) * x;
    pan = portrait ? Math.min(-startX, 420 * scale) : 0;
    rect = [startX, (h - 810 * scale) * y, 1440 * scale, 810 * scale];
    distance = Math.max(1, journey.offsetHeight - stage.offsetHeight);
    target = clamp(scrollY / distance);
    resume();
  }

  function typography() {
    const fade = 1 - clamp((position - .035) * 7);
    const reveal = clamp((position - .76) / .2);
    intro.style.opacity = fade;
    intro.inert = fade < .1;
    atlas.inert = active && reveal < .6;
    atlas.style.opacity = active ? reveal : 1;
    atlas.style.setProperty('--trace', active ? 1 - clamp((position - .79) / .21) : 0);
    atlas.style.transform = `scale(${active ? .84 + reveal * .16 : 1})`;
    if (portrait) {
      const dusk = clamp((position - .51) / .24);
      stage.style.setProperty('--space', dusk);
      sky.style.setProperty('--dusk', dusk);
      sky.style.setProperty('--fly', `${clamp(position * 4) * 17}svh`);
      sky.style.setProperty('--close', 1 + .1 * clamp(position * 4));
    }
  }

  function tick(now) {
    raf = 0;
    const dt = previous ? Math.min((now - previous) / 1000, .1) : 1 / 60;
    position += (target - position) * (1 - Math.exp(-dt * 9));
    if (Math.abs(target - position) < .0005) position = target;
    paint(position * last);
    typography();
    previous = position === target ? 0 : now;
    if (position !== target) schedule();
  }

  function scroll() {
    const next = clamp(scrollY / distance);
    if (next === target) return;
    target = next;
    resume();
  }

  function resume() {
    if (!active || !visible || document.hidden) return;
    fillQueue();
    schedule();
  }
  document.addEventListener('visibilitychange', resume);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    resume();
  });
  function configure() {
    active = !!ctx && !reduced.matches;
    journey.classList.toggle('running', active);
    if (active) {
      resize();
      position = target = clamp(scrollY / distance);
      typography();
      document.addEventListener('scroll', scroll, {passive:true});
      window.addEventListener('resize', resize);
      observer.observe(stage);
    } else {
      observer.disconnect();
      visible = false;
      document.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(raf);
      raf = previous = position = target = 0;
      typography();
      for (const key of ['--dusk','--fly','--close']) sky.style.removeProperty(key);
      stage.style.removeProperty('--space');
      canvas.classList.remove('ready');
    }
  }
  reduced.addEventListener('change', configure);
  configure();

  const projectObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      route.querySelector('[aria-current]')?.removeAttribute('aria-current');
      route.querySelector(`[href="#${entry.target.id}"]`).setAttribute('aria-current', 'location');
    }
  }, {rootMargin:'-42% 0px -48%'});
  worlds.forEach(world => projectObserver.observe(world));

  // Keep the planet's identity through a jump. Continuous scrolling remains native.
  const mapImage = id => atlas.querySelector(`a[href="#${id}"] img`);
  const routeImage = id => route.querySelector(`a[href="#${id}"] img`);
  const updateMap = () => {
    if (active) {
      position = target = clamp(scrollY / distance);
      paint(position * last);
      typography();
      schedule();
    }
  };
  let trip;
  function fly(link) {
    const destination = document.getElementById(link.hash.slice(1));
    const fromMap = !!link.closest('.orbit');
    const toMap = destination.id === 'projects';
    const selected = route.querySelector('[aria-current]')?.hash;
    const current = link.closest('.world') || worlds.find(w => selected === '#' + w.id);
    const world = destination === universe ? worlds[0] : destination.closest('.world');
    let source = toMap ? current?.querySelector('.planet') :
      fromMap ? link.querySelector('img') : world && routeImage(world.id);
    if (toMap && source && source.getBoundingClientRect().bottom < route.getBoundingClientRect().bottom) {
      source = routeImage(current.id);
    }
    const end = toMap ? current && mapImage(current.id) : world?.querySelector('.planet');
    const bounds = source?.getBoundingClientRect();
    const shared = end && bounds?.width && bounds.bottom > 0 && bounds.top < innerHeight && !link.closest('#about');
    if (shared) source.style.viewTransitionName = 'traveller';
    const transition = document.startViewTransition(() => {
      if (shared) source.style.removeProperty('view-transition-name');
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      if (destination === document.body) window.scrollTo({top:0, behavior:'instant'});
      else destination.scrollIntoView({behavior:'instant', block:'start'});
      destination.focus({preventScroll:true});
      updateMap();
      if (shared) end.style.viewTransitionName = 'traveller';
    });
    trip = transition;
    transition.finished.finally(() => {
      if (shared) end.style.removeProperty('view-transition-name');
      trip = null;
    });
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (trip) trip.skipTransition();
    if (reduced.matches || !document.startViewTransition || trip || link.closest('.skip')) return;
    // The opening already has its own cinematic journey to the map.
    if (link.closest('.stage') && ['#projects','#top'].includes(link.hash)) return;
    event.preventDefault();
    fly(link);
  });
  window.addEventListener('wheel', () => trip?.skipTransition(), {passive:true});
  window.addEventListener('touchstart', () => trip?.skipTransition(), {passive:true});
  window.addEventListener('popstate', () => trip?.skipTransition());
  window.addEventListener('resize', () => trip?.skipTransition());
  reduced.addEventListener('change', () => trip?.skipTransition());

  // Only horizontal drags on the planet change worlds. The demos keep native gestures.
  worlds.forEach(world => {
    const planet = world.querySelector('.planet');
    let drag;
    planet.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button) return;
      drag = {x:event.clientX, y:event.clientY};
      planet.setPointerCapture(event.pointerId);
    });
    planet.addEventListener('lostpointercapture', () => { drag = null; });
    planet.addEventListener('pointerup', event => {
      if (!drag || !event.isPrimary) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      drag = null;
      if (Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.6)) {
        world.querySelector(dx < 0 ? '.passage a:last-child' : '.passage a:first-child').click();
      } else if (Math.hypot(dx,dy) < 8 && !reduced.matches) {
        planet.animate([{ rotate:'0deg' },{ rotate:'-18deg', scale:1.08,offset:.34 },{ rotate:'0deg' }], {duration:750,easing:'ease-in-out'});
        document.dispatchEvent(new Event('meteor-shower'));
      }
    });
  });
  // Pointer parallax only on fine pointing devices. Nothing depends on hover.
  for (const layer of [stage, ...worlds]) {
    layer.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reduced.matches) return;
      const x = event.clientX / innerWidth - .5;
      const y = event.clientY / innerHeight - .5;
      const depth = layer === stage ? -14 : 32;
      layer.style.setProperty('--mx', `${x * depth}px`);
      layer.style.setProperty('--my', `${y * depth}px`);
      layer.style.setProperty('--angle', `${x * 14}deg`);
    });
    layer.addEventListener('pointerleave', () => {
      for (const key of ['--mx','--my','--angle']) layer.style.removeProperty(key);
    });
  }
  const recording = document.querySelector('.recording');
  const dialog = document.querySelector('dialog');
  const report = document.querySelector('#report');
  recording.addEventListener('click', event => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    report.src = recording.href;
    dialog.showModal();
  });
  dialog.onclose = () => report.removeAttribute('src');
  report.onerror = () => {
    if (report.src === recording.href) report.src = '../assets/nav-report.png';
  };
})();
