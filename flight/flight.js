(() => {
  const journey = document.querySelector('.journey');
  const stage = journey.querySelector('.stage');
  const intro = stage.querySelector('.intro');
  const canvas = stage.querySelector('canvas');
  let render = window.createOrca(canvas);
  const motion = stage.querySelector('.motion');
  const atlas = stage.querySelector('.atlas');
  const worlds = [...document.querySelectorAll('.world')];
  const route = document.querySelector('.route');
  const sky = canvas.parentElement;
  const universe = document.querySelector('.universe');
  const switches = window.createSwitches(stage,worlds);
  const clamp = n => Math.max(0, Math.min(1, n));
  let position = 0, target = 0, distance = 0, previous = 0, raf = 0;
  let active = false, portrait, visible = false, elapsed = 0;
  let tilt = 0, desiredTilt = 0;

  function schedule() {
    if (active && visible && !document.hidden && !raf) raf = requestAnimationFrame(tick);
  }
  function draw() {
    if (render && position < .77) render(position,elapsed,portrait,tilt);
  }
  function resize() {
    const w=sky.clientWidth, h=sky.clientHeight;
    portrait = getComputedStyle(sky).getPropertyValue('--follow').trim() === '1';
    const dpr = Math.min(devicePixelRatio, 2.5, Math.sqrt(3200000 / (w * h)));
    const width=Math.round(w*dpr), height=Math.round(h*dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const oldDistance = distance;
    distance = Math.max(1, journey.offsetHeight - stage.offsetHeight);
    if (active && oldDistance && oldDistance !== distance && Math.abs(scrollY - oldDistance) < 2) {
      window.scrollTo({top:distance, behavior:'instant'});
    }
    target = active ? clamp(scrollY / distance) : 0;
    draw();
    schedule();
  }

  function typography() {
    const fade = 1 - clamp((position - .035) * 7);
    const reveal = clamp((position - .71) / .22);
    switches.update(position);
    intro.style.opacity = fade;
    intro.inert = fade < .1;
    atlas.inert = active && reveal < .82;
    atlas.style.opacity = active ? reveal : 1;
    atlas.style.transform = `scale(${active ? .84 + reveal * .16 : 1})`;
    const dusk = clamp((position - .49) / .23);
    sky.style.setProperty('--dusk', dusk);
    sky.style.setProperty('--fly', `${portrait ? clamp(position * 4) * 17 : 0}svh`);
    sky.style.setProperty('--zoom', 1 + .21 * position);
  }

  function tick(now) {
    raf = 0;
    if (!active || !visible || document.hidden) return;
    const moving = position !== target;
    if (!moving && previous && now-previous < 1000/30-1) {
      schedule();
      return;
    }
    const dt = previous ? Math.min((now-previous)/1000,.08) : 1/60;
    previous = now;
    elapsed += dt;
    if (moving) {
      position += (target-position)*(1-Math.exp(-dt*12));
      if (Math.abs(target-position)<.0005) position=target;
      typography();
    }
    tilt += (desiredTilt-tilt)*(1-Math.exp(-dt*6));
    draw();
    if (position !== target || (render && position < .77)) schedule();
    else previous=0;
  }
  function scroll() {
    const next = clamp(scrollY/distance);
    if (next === target) return;
    target=next;
    schedule();
  }
  function resume() {
    previous=0;
    if (document.hidden || !visible) {
      cancelAnimationFrame(raf);
      raf=0;
    } else schedule();
  }
  document.addEventListener('visibilitychange',resume);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible && active && scrollY >= distance) {
      position = target = 1;
      typography();
    }
    resume();
  });
  function setSurface() {
    sky.classList.toggle('model',!!render);
    switches.update(position);
    draw();
    schedule();
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    render=null;
    setSurface();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    render=window.createOrca(canvas);
    setSurface();
  });
  stage.addEventListener('pointermove',event=>{
    if (active) desiredTilt=2*event.clientX/innerWidth-1;
  },{passive:true});
  stage.addEventListener('pointerleave',()=>{desiredTilt=0});
  stage.addEventListener('pointercancel',()=>{desiredTilt=0});
  window.addEventListener('resize',resize);
  function configure(enabled) {
    const offset = universe.getBoundingClientRect().top;
    const wasOnKeys = active ? position >= .8 : atlas.getBoundingClientRect().top < innerHeight / 2;
    active = enabled;
    document.documentElement.dataset.motion = active ? 'on' : 'off';
    motion.hidden = false;
    motion.setAttribute('aria-checked', String(active));
    journey.classList.toggle('running', active);
    switches.configure(active);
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
      observer.observe(stage);
    } else {
      observer.disconnect();
      visible = false;
      document.removeEventListener('scroll', scroll);
      cancelAnimationFrame(raf);
      raf = previous = position = target = elapsed = tilt = desiredTilt = 0;
      resize();
      typography();
    }
    setSurface();
    document.dispatchEvent(new Event('motionchange'));
  }
  motion.onclick = () => configure(!active);
  configure(true);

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
    if (!active) return;
    position = target = clamp(scrollY / distance);
    draw();
    typography();
    schedule();
  };
  function fly(link) {
    const destination = document.getElementById(link.hash.slice(1));
    const toMap = destination.id === 'projects';
    const selected = route.querySelector('[aria-current]')?.hash;
    const current = link.closest('.world') || worlds.find(w => selected === '#' + w.id);
    const world = destination.closest('.world');
    if (toMap && link.closest('#about')) {
      const group=link.closest('.keyring');
      if (!group) return false;
      const clicked=group.querySelector('img:hover') || group.firstElementChild;
      const i=Array.prototype.indexOf.call(group.children,clicked);
      switches.travel(i,clicked,mapImage(worlds[i].id));
    } else if (toMap && current) {
      const key=current.querySelector('.keycap');
      const source=key.getBoundingClientRect().bottom<route.getBoundingClientRect().bottom ? routeImage(current.id) : key;
      switches.travel(worlds.indexOf(current),source,mapImage(current.id));
    } else if (world) {
      const source=link.closest('.orbit') ? link.querySelector('img') : routeImage(world.id);
      switches.travel(worlds.indexOf(world),source,world.querySelector('.keycap'));
    } else return false;
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    destination.scrollIntoView({behavior:'instant', block:'start'});
    destination.focus({preventScroll:true});
    updateMap();
    const panel=world?.querySelector('.wrap') || atlas;
    panel.animate([{opacity:.18,translate:'0 24px'},{opacity:1,translate:'none'}],{duration:420,easing:'ease-out'});
    return true;
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!active || !link || event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (link.closest('.skip') || (link.closest('.stage') && !link.closest('.orbit'))) return;
    if (!document.documentElement.classList.contains('solid-keys')) return;
    if (fly(link)) event.preventDefault();
  });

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
      } else if (Math.hypot(dx,dy) < 8 && active && !document.documentElement.classList.contains('solid-keys')) {
        key.animate([{transform:'translateY(8px) scale(.93)'},{transform:'translateY(-3px)'},{transform:'none'}], {duration:380,easing:'ease-out'});
      }
    });
  });
  // Pointer parallax only on fine pointing devices. Nothing depends on hover.
  for (const layer of worlds) {
    layer.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !active || document.documentElement.classList.contains('solid-keys')) return;
      const x = event.clientX / innerWidth - .5;
      const y = event.clientY / innerHeight - .5;
      const depth = 32;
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
