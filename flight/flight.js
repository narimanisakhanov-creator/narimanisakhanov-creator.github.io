(() => {
  const journey = document.querySelector('.journey');
  const stage = journey.querySelector('.stage');
  const intro = stage.querySelector('.intro');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = stage.querySelector('.motion');
  const last = 88;
  const opening = 14;
  let started = 0, preview = true;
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
        if (preview && index <= opening) schedule();
        if (Math.abs(frame - index) < 1 || !images[Math.round(frame)]) schedule();
      }
      if (active && visible && !document.hidden) fillQueue();
    };
    image.src = `sequence/${String(index).padStart(3, '0')}.webp`;
  }

  // Preload a coarse sequence. Load intermediate frames only during the flight.
  const anchors = [0, last, 4, 8, 12, 14, 24, 48, 72, 16, 32, 40, 56, 64, 80];
  function fillQueue() {
    if (!requested.size) return load(0);
    while (inFlight < 4 && requested.size <= last) {
      let next = anchors.find(i => !requested.has(i));
      if (next === undefined) {
        if ((!preview && target === 0) || target === 1) return;
        const center = preview ? opening / 2 : Math.round(target * last);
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
    if (right > left && right - left <= 4 && images[left] && images[right]) {
      ctx.drawImage(images[left], ...rect);
      ctx.globalAlpha = (frame - left) / (right - left);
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
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(3200000 / (w * h)));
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
    const oldDistance = distance;
    distance = Math.max(1, journey.offsetHeight - stage.offsetHeight);
    if (oldDistance && oldDistance !== distance && Math.abs(scrollY - oldDistance) < 2) {
      window.scrollTo({top:distance, behavior:'instant'});
    }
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
    atlas.style.transform = `scale(${active ? .84 + reveal * .16 : 1})`;
    if (portrait) {
      const dusk = clamp((position - .65) / .22);
      stage.style.setProperty('--board', dusk);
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
    // Animate the illustration once, without moving the page or hiding the title.
    if (target > 0) preview = false;
    if (preview && images[0] && images[opening]) {
      if (!started) started = now;
      const phase = clamp((now - started) / 4200);
      paint(opening * Math.sin(Math.PI * phase) ** 2);
      preview = phase < 1;
      if (preview) schedule();
    } else {
      paint(position * last);
      typography();
    }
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
  function configure(enabled) {
    const offset = universe.getBoundingClientRect().top;
    const wasOnKeys = active ? position >= .8 : atlas.getBoundingClientRect().top < innerHeight / 2;
    active = !!ctx && enabled;
    document.documentElement.dataset.motion = active ? 'on' : 'off';
    motion.hidden = !ctx;
    motion.setAttribute('aria-checked', String(active));
    started = 0;
    preview = active && scrollY === 0;
    journey.classList.toggle('running', active);
    if (offset <= 0) {
      window.scrollBy({top:universe.getBoundingClientRect().top - offset, behavior:'instant'});
    } else if (wasOnKeys) {
      document.getElementById('projects').scrollIntoView({behavior:'instant'});
    } else if (!active && scrollY > 0) {
      window.scrollTo({top:0, behavior:'instant'});
    }
    if (active) {
      distance = 0;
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
      stage.style.removeProperty('--board');
      canvas.classList.remove('ready');
    }
    document.dispatchEvent(new Event('motionchange'));
  }
  motion.onclick = () => configure(!active);
  reduced.addEventListener('change', () => configure(!reduced.matches));
  configure(!reduced.matches);

  // Keep the selected demo in view when a phone switches between one and two columns.
  const narrow = matchMedia('(max-width:760px), (max-aspect-ratio:1/1)');
  narrow.addEventListener('change', () => {
    if (!active || !location.hash || location.hash === '#top') return;
    const section = document.getElementById(location.hash.slice(1));
    if (section?.matches('.world, #about') && route.querySelector('[aria-current]')?.hash === location.hash) {
      section.scrollIntoView({behavior:'instant', block:'start'});
    }
  });
  const projectObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      route.querySelector('[aria-current]')?.removeAttribute('aria-current');
      route.querySelector(`[href="#${entry.target.id}"]`).setAttribute('aria-current', 'location');
    }
  }, {rootMargin:'-42% 0px -48%'});
  worlds.forEach(world => projectObserver.observe(world));

  // Carry the selected key into its demo. Continuous scrolling remains native.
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
    let source = toMap ? current?.querySelector('.keycap') :
      fromMap ? link.querySelector('img') : world && routeImage(world.id);
    if (toMap && source && source.getBoundingClientRect().bottom < route.getBoundingClientRect().bottom) {
      source = routeImage(current.id);
    }
    const end = toMap ? current && mapImage(current.id) : world?.querySelector('.keycap');
    const bounds = source?.getBoundingClientRect();
    const shared = end && bounds?.width && bounds.bottom > 0 && bounds.top < innerHeight && !link.closest('#about');
    function navigate() {
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      if (destination === document.body) window.scrollTo({top:0, behavior:'instant'});
      else destination.scrollIntoView({behavior:'instant', block:'start'});
      destination.focus({preventScroll:true});
      updateMap();
    }
    if (!document.startViewTransition) {
      navigate();
      const panel = world || (toMap ? atlas : destination);
      if (panel !== document.body) panel.animate([
        {opacity:.25, transform:'translateY(16px)'}, {opacity:1, transform:'none'}
      ], {duration:420, easing:'ease-out'});
      return;
    }
    if (shared) source.style.viewTransitionName = 'traveller';
    const transition = document.startViewTransition(() => {
      if (shared) source.style.removeProperty('view-transition-name');
      navigate();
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
    if (!active || trip || link.closest('.skip')) return;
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

  // Only horizontal drags on a key switch demos. Vertical scrolling stays native.
  worlds.forEach(world => {
    const key = world.querySelector('.keycap');
    let drag;
    key.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button) return;
      drag = {x:event.clientX, y:event.clientY};
      key.setPointerCapture(event.pointerId);
    });
    key.addEventListener('lostpointercapture', () => { drag = null; });
    key.addEventListener('pointerup', event => {
      if (!drag || !event.isPrimary) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      drag = null;
      if (Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.6)) {
        world.querySelector(dx < 0 ? '.passage a:last-child' : '.passage a:first-child').click();
      } else if (Math.hypot(dx,dy) < 8 && active) {
        key.animate([{transform:'translateY(8px) scale(.93)'},{transform:'translateY(-3px)'},{transform:'none'}], {duration:380,easing:'ease-out'});
      }
    });
  });
  // Pointer parallax only on fine pointing devices. Nothing depends on hover.
  for (const layer of [stage, ...worlds]) {
    layer.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !active) return;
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
