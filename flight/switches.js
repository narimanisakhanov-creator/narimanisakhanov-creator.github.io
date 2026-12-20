// The links own layout, focus and gestures. A single transparent surface follows their boxes.
window.createSwitches = (stage, worlds) => {
  const canvas = document.getElementById('switches');
  const horizon = document.querySelector('.horizon');
  const gl = canvas.getContext('webgl2', {alpha:true, antialias:true, premultipliedAlpha:true});
  const maps = [...stage.querySelectorAll('.orbit img')];
  const demos = worlds.map(world => world.querySelector('.keycap'));
  const finale = [...document.querySelectorAll('.keyring img')];
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { const t=clamp(x); return t*t*(3-2*t); };
  const mix = (a,b,t) => a+(b-a)*t;
  const sides = [-1,1,-1,1];
  const sky=stage.querySelector('.sky');
  let skyHeight, skyTop, portrait;
  let model, active=false, position=0, ratio, frame=0, last=0, dirty=false;
  let flight=null, hover=null, down=null, releaseAt=0, dx=0, dy=0, pulse=0;
  let worldStart=0, worldLength=1;

  function schedule() {
    if (active && !frame && !document.hidden) frame=requestAnimationFrame(paint);
  }
  function sync() {
    document.documentElement.classList.toggle('solid-keys',!!model && active);
    canvas.hidden=!model || !active;
    schedule();
  }
  function initialize() {
    model=gl && window.createSwitchModel(gl);
    if (active) resize();
    if (model) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    }
    sync();
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    model=null;
    flight=null;
    sync();
  });
  canvas.addEventListener('webglcontextrestored',initialize);
  function measure() {
    const area=worlds[0].parentElement.getBoundingClientRect();
    worldStart=area.top+scrollY;
    worldLength=area.height;
    schedule();
  }
  function resize() {
    skyHeight=sky.clientHeight;
    skyTop=sky.offsetTop;
    portrait=getComputedStyle(sky).getPropertyValue('--follow').trim()==='1';
    ratio=Math.min(devicePixelRatio,2,Math.sqrt(2350000/(innerWidth*innerHeight)));
    const width=Math.round(innerWidth*ratio), height=Math.round(innerHeight*ratio);
    if (model && (canvas.width!==width || canvas.height!==height)) {
      canvas.width=width;
      canvas.height=height;
      gl.viewport(0,0,width,height);
    }
    measure();
  }
  function clear() {
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    dirty=false;
  }
  function draw(i,x,y,size,pitch,yaw,roll,press,glow,alpha=1) {
    if (alpha<=0 || y+size*.62<0 || y-size*.62>innerHeight) return;
    model(i,x*ratio,y*ratio,size*ratio,pitch,yaw,roll,press,glow,alpha);
    dirty=true;
  }
  function dock(img,i,mode) {
    if (flight?.end===img) return;
    const b=img.getBoundingClientRect();
    let x=b.left+b.width/2, y=b.top+b.height/2, size=b.width;
    const sign=sides[i];
    const hot=hover===img || img.parentElement.matches(':focus-visible');
    let pitch=.56, yaw=sign*.14, roll=sign*.04, glow=.2, alpha=1;
    if (mode==='map') {
      const t=smooth((position-.465-i*.037)/.34), arc=Math.sin(t*Math.PI);
      if (!t) return;
      const startX=innerWidth*(.70-i*.075), startY=innerHeight*(.43+.035*i);
      x=mix(startX,x,t)+sign*arc*Math.min(55,innerWidth*.064);
      y=mix(startY,y,t)+arc*size*(i%2 ? .29 : -.34);
      size*=.08+.92*t+.16*arc;
      pitch+=1.13*(1-t);
      yaw+=sign*2.9*(1-t);
      roll+=sign*1.3*(1-t);
      glow+=.68*arc;
      alpha=clamp(t*6);
    } else if (mode==='demo') {
      if (b.bottom<0 || b.top>innerHeight) return;
      const travel=clamp(y/innerHeight);
      const entry=smooth((travel-.39)/.61), exit=smooth((.18-travel)/.21);
      pitch+=entry*.76-exit*.44;
      yaw+=sign*(entry*1.8-exit*1.25);
      roll+=sign*(entry*.58-exit*.4);
      size*=1-.32*entry-.28*exit;
      glow+=.48*(entry+exit);
      alpha=smooth((b.bottom-44)/Math.min(96,b.height)) * smooth((innerHeight-b.top)/b.height);
    } else {
      const join=smooth((innerHeight-b.top)/Math.min(innerHeight*.46,size*1.9));
      if (!join) return;
      roll=-.16+sign*.94*(1-join);
      pitch=.4+.82*(1-join);
      yaw=sign*(.09+1.6*(1-join));
      size*=.83*join;
      alpha=join;
      glow+=.48*(1-join);
    }
    const press=down===img ? pulse : 0;
    if (hot) {
      pitch+=dy*.24;
      yaw+=dx*.36;
      y-=size*.038;
      glow+=.4;
    }
    draw(i,x,y,size,pitch,yaw,roll,press,Math.min(1,glow+press*.5),alpha);
  }
  function paint(now) {
    frame=0;
    if (!active || document.hidden) return;
    const through=clamp((scrollY-worldStart+innerHeight*.5)/worldLength);
    const landing=smooth((scrollY-worldStart-worldLength+innerHeight)/innerHeight);
    const dusk=smooth((position-.47)/.3);
    const poster=!sky.classList.contains('model');
    horizon.style.setProperty('--coast',poster ? smooth((position-.49)/.23) : 1);
    if (portrait) {
      const expand=smooth((position-.22)/.53);
      horizon.style.setProperty('--rise',`${(1-expand)*(skyTop+Math.min(1,position*4)*innerHeight*.17)}px`);
      horizon.style.setProperty('--view',`${mix(skyHeight,innerHeight,expand)}px`);
      horizon.style.setProperty('--sun-x',`${84-8*expand}%`);
    } else {
      horizon.style.removeProperty('--rise');
      horizon.style.removeProperty('--view');
      horizon.style.removeProperty('--sun-x');
    }
    const entering=smooth((scrollY-worldStart+innerHeight)/innerHeight);
    horizon.style.setProperty('--shade',.43*dusk+.25*entering-.29*landing);
    horizon.style.setProperty('--lens',1+.13*position+.05*Math.sin(through*Math.PI));
    horizon.style.setProperty('--pan',`${-4.8*through}%`);
    if (!model) return;
    if (dirty) clear();
    if (position<.46 && scrollY<worldStart-innerHeight && !flight) return;
    const dt=Math.min(.06,(now-last)/1000);
    last=now;
    if (down) {
      const pressed=now<releaseAt;
      pulse=mix(pulse,pressed?1:0,1-Math.exp(-dt*31));
      if (!pressed && pulse<.01) {down=null;pulse=0;}
      else if (!pressed || pulse<.99 || Number.isFinite(releaseAt)) schedule();
    }
    for (let i=0;i<4;i++) {
      if (position>.46 && scrollY<worldStart) dock(maps[i],i,'map');
      if (scrollY+innerHeight>worldStart) dock(demos[i],i,'demo');
      if (landing>0) dock(finale[i],i,'end');
    }
    if (flight) {
      const {i,from,end,start}=flight;
      const b=end.getBoundingClientRect();
      const u=clamp((now-start)/690), t=smooth((u-.1)/.9), arc=Math.sin(t*Math.PI);
      const x=mix(from.left+from.width/2,b.left+b.width/2,t);
      const y=mix(from.top+from.height/2,b.top+b.height/2,t)-arc*Math.min(68,innerHeight*.09);
      const size=mix(from.width,b.width,t)*(1+.23*arc);
      draw(i,x,y,size,.56-.39*arc,sides[i]*(.14+arc*.95),sides[i]*(.04+arc*.65),1-smooth(u*4),1-.8*t);
      if (u===1) flight=null;
      schedule();
    }
  }
  function cancel() {
    if (flight) {flight=null; schedule();}
  }
  function travel(i,source,end) {
    if (!active || !model || !source || !end) return;
    const from=source.getBoundingClientRect();
    if (from.bottom<=0 || from.top>=innerHeight) return;
    flight={i,from,end,start:performance.now()};
    hover=down=null;
    pulse=0;
    schedule();
  }
  function release() {
    if (!down) return;
    releaseAt=performance.now()+85;
    schedule();
  }
  for (const img of [...maps,...demos,...finale]) {
    const hit=maps.includes(img) ? img.parentElement : img;
    hit.addEventListener('pointermove',event=>{
      if (!active || !model || !event.isPrimary) return;
      const b=img.getBoundingClientRect();
      hover=img;
      dx=clamp((event.clientX-b.left)/b.width)*2-1;
      dy=clamp((event.clientY-b.top)/b.height)*2-1;
      schedule();
    });
    hit.addEventListener('pointerleave',()=>{hover=null;schedule();});
    hit.addEventListener('pointerdown',event=>{
      if (!active || !model || !event.isPrimary || event.button) return;
      down=img;
      pulse=.6;
      releaseAt=Infinity;
      schedule();
    });
    hit.addEventListener('focus',schedule);
    hit.addEventListener('blur',schedule);
  }
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  window.addEventListener('blur',release);
  for (const event of ['wheel','touchstart','resize','popstate']) window.addEventListener(event,cancel,{passive:true});
  document.addEventListener('visibilitychange',schedule);
  document.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',resize);
  const observer=new ResizeObserver(measure);
  observer.observe(stage.parentElement);
  observer.observe(worlds[0].parentElement);
  worlds.forEach(world=>observer.observe(world));
  initialize();
  return {
    configure(enabled) {
      active=enabled;
      flight=down=hover=null;
      pulse=0;
      if (!active) horizon.removeAttribute('style');
      resize();
      sync();
    },
    update(progress) {position=progress; schedule();},
    travel
  };
};
