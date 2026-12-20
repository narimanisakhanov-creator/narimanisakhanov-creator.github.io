// The links own layout, focus and gestures. A single transparent surface follows their boxes.
window.createSwitches = (stage, worlds) => {
  const canvas = document.getElementById('switches');
  const horizon = document.querySelector('.horizon');
  // The glyph shader already smooths its edges. Avoid a full-screen MSAA resolve per scroll frame.
  const gl = canvas.getContext('webgl2', {alpha:true, antialias:false, premultipliedAlpha:true});
  const maps = [...stage.querySelectorAll('.orbit img')];
  const demos = worlds.map(world => world.querySelector('.keycap'));
  const finale = [...document.querySelectorAll('.keyring img')];
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { const t=clamp(x); return t*t*(3-2*t); };
  const mix = (a,b,t) => a+(b-a)*t;
  const sides = [-1,1,-1,1];
  const main=document.querySelector('main');
  const keys=[...maps,...demos,...finale];
  const poses=new Map(keys.map(img=>[img,{lift:0,x:0,y:0}]));
  const sky=stage.querySelector('.sky');
  let skyHeight, skyTop, portrait, bufferWidth=0, resizeTimer;
  const touch=matchMedia('(pointer:coarse)');
  let model, active=false, position=0, ratio, frame=0, last=0, dirty=false;
  let flight=null, hover=null, down=null, releaseAt=0, dx=0, dy=0, pulse=0;
  let worldStart=0, worldLength=1;
  let paintedPosition=-1, paintedScroll=-1;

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
    cancel();
    sync();
  });
  canvas.addEventListener('webglcontextrestored',initialize);
  const bounds=worlds.map(()=>({top:0,bottom:0}));
  function measure() {
    const area=worlds[0].parentElement.getBoundingClientRect();
    worldStart=area.top+scrollY;
    worldLength=area.height;
    for (let i=0;i<worlds.length;i++) {
      const rect=worlds[i].getBoundingClientRect();
      bounds[i].top=rect.top+scrollY;
      bounds[i].bottom=rect.bottom+scrollY;
    }
    paintedPosition=-1;
    schedule();
  }
  function sizeBuffer() {
    if (!model || !active) return;
    bufferWidth=innerWidth;
    // Keep a small margin for mobile browser chrome. One CSS pixel maps to
    // the same number of buffer pixels throughout a toolbar animation.
    const h=innerHeight+(touch.matches ? 96 : 0);
    const budget=touch.matches ? 850000 : 1450000;
    ratio=Math.min(devicePixelRatio,touch.matches ? 1.5 : 2,Math.sqrt(budget/(bufferWidth*h)));
    const width=Math.round(bufferWidth*ratio), height=Math.round(h*ratio);
    canvas.style.height=`${h}px`;
    if (canvas.width!==width) canvas.width=width;
    if (canvas.height!==height) canvas.height=height;
    gl.viewport(0,0,width,height);
    schedule();
  }
  function resize() {
    skyHeight=sky.clientHeight;
    skyTop=sky.offsetTop;
    portrait=getComputedStyle(sky).getPropertyValue('--follow').trim()==='1';
    horizon.style.setProperty('--coast-height',`${skyHeight}px`);
    clearTimeout(resizeTimer);
    if (!touch.matches || bufferWidth!==innerWidth || canvas.height/ratio<innerHeight) sizeBuffer();
    else if (canvas.height/ratio>innerHeight+210) resizeTimer=setTimeout(sizeBuffer,180);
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
  function dock(img,i,mode,dt) {
    if (flight && (flight.end===img || flight.source===img)) return;
    const b=img.getBoundingClientRect();
    let x=b.left+b.width/2, y=b.top+b.height/2, size=b.width;
    const sign=sides[i];
    let pitch=.56, yaw=sign*.14, roll=sign*.04, glow=.2, alpha=1;
    if (mode==='map') {
      const t=smooth((position-.465-i*.037)/.34), arc=Math.sin(t*Math.PI);
      if (!t) return;
      const startX=innerWidth*(.70-i*.075), startY=innerHeight*(.43+.035*i);
      x=mix(startX,x,t)+sign*arc*Math.min(55,innerWidth*.064);
      y=mix(startY,y,t)+arc*size*(i%2 ? .29 : -.34);
      size*=.08+.92*t+.16*arc;
      pitch+=.64*(1-t)-.23*arc;
      yaw+=sign*1.46*(1-t);
      roll+=sign*.83*(1-t);
      glow+=.68*arc;
      alpha=clamp(t*6);
    } else if (mode==='demo') {
      if (b.bottom<0 || b.top>innerHeight) return;
      const travel=clamp(y/innerHeight);
      const entry=smooth((travel-.39)/.61), exit=smooth((.18-travel)/.21);
      pitch+=entry*.32-exit*.27;
      yaw+=sign*(entry*.76-exit*.62);
      roll+=sign*(entry*.32-exit*.22);
      size*=1-.17*entry-.15*exit;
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
    const pose=poses.get(img);
    const hot=hover===img && !flight;
    const lift=hot || img.parentElement.matches(':focus-visible') ? 1 : 0;
    const tx=hot ? dx : 0, ty=hot ? dy : 0;
    const k=1-Math.exp(-dt*19);
    pose.lift=mix(pose.lift,lift,k);
    pose.x=mix(pose.x,tx,k);
    pose.y=mix(pose.y,ty,k);
    if (Math.abs(lift-pose.lift)+Math.abs(tx-pose.x)+Math.abs(ty-pose.y)>.006) schedule();
    pitch+=pose.y*.21;
    yaw+=pose.x*.31;
    y-=size*.038*pose.lift;
    glow+=.4*pose.lift;
    if (flight?.cut) alpha*=flight.opacity;
    draw(i,x,y,size,pitch,yaw,roll,press,Math.min(1,glow+press*.5),alpha);
  }
  function background() {
    const y=flight?.cut ? mix(flight.origin,flight.target,smooth(flight.u)) : scrollY;
    if (paintedPosition===position && paintedScroll===y) return;
    const moved=paintedPosition!==position;
    paintedPosition=position;
    paintedScroll=y;
    const landing=smooth((y-worldStart-worldLength+innerHeight)/innerHeight);
    const dusk=smooth((position-.47)/.3);
    const entering=smooth((y-worldStart+innerHeight)/innerHeight);
    horizon.style.setProperty('--shade',.43*dusk+.25*entering-.29*landing);
    if (!moved && touch.matches) return;
    const through=touch.matches ? 0 : clamp((y-worldStart+innerHeight*.5)/worldLength);
    const poster=!sky.classList.contains('model');
    horizon.style.setProperty('--coast',poster ? smooth((position-.49)/.23) : 1);
    const lens=1+.13*position+.05*Math.sin(through*Math.PI);
    if (portrait) {
      // Scale a fixed raster instead of resizing and repainting the SVG each frame.
      const expand=smooth((position-.22)/.53);
      const view=mix(skyHeight,innerHeight,expand);
      const scale=view/skyHeight;
      const rise=(1-expand)*(skyTop+Math.min(1,position*4)*innerHeight*.17);
      const anchor=.84-.08*expand;
      const x=(innerWidth-view*16/9)*anchor-(innerWidth-skyHeight*16/9)*.84*scale;
      const offset=Math.min(0,Math.max(innerWidth*(1-scale),x));
      horizon.style.setProperty('--coast-x',`${offset*lens+innerWidth*((1-lens)*.5-.048*through*lens)}px`);
      horizon.style.setProperty('--coast-y',`${rise+view*(1-lens)*.5}px`);
      horizon.style.setProperty('--coast-scale',scale*lens);
    } else {
      horizon.style.setProperty('--lens',lens);
      horizon.style.setProperty('--pan',`${-4.8*through}%`);
    }
  }
  function paint(now) {
    frame=0;
    if (!active || document.hidden) return;
    if (flight) advance(now);
    if (!model || (position<.46 && scrollY<worldStart-innerHeight && !flight)) {
      if (model && dirty) clear();
      background();
      return;
    }
    if (dirty) clear();
    const dt=Math.min(.035,(now-last)/1000);
    last=now;
    if (down) {
      const pressed=now<releaseAt;
      pulse=mix(pulse,pressed?1:0,1-Math.exp(-dt*31));
      if (!pressed && pulse<.01) {down=null;pulse=0;}
      else if (!pressed || pulse<.99 || Number.isFinite(releaseAt)) schedule();
    }
    for (let i=0;i<4;i++) {
      if (position>.46 && scrollY<worldStart) dock(maps[i],i,'map',dt);
      if (scrollY+innerHeight>bounds[i].top && scrollY<bounds[i].bottom) dock(demos[i],i,'demo',dt);
      if (scrollY+innerHeight>worldStart+worldLength) dock(finale[i],i,'end',dt);
    }
    if (flight) {
      const {i,from,to,u,fromLift,fromX,fromY}=flight;
      const t=smooth(u), arc=Math.sin(t*Math.PI);
      const x=mix(from.left+from.width/2,to.left+to.width/2,t);
      const y=mix(from.top+from.height/2-fromLift,to.top+to.height/2,t)-arc*Math.min(48,innerHeight*.065);
      const size=mix(from.width,to.width,t)*(1+.12*arc);
      draw(i,x,y,size,.56-.24*arc+fromY*(1-t),sides[i]*(.14+arc*.52)+fromX*(1-t),sides[i]*(.04+arc*.24),1-smooth(u*4),1-.8*t);
      schedule();
    }
    background();
  }
  function cancel() {
    if (!flight) return;
    if (flight.cut) main.style.removeProperty('opacity');
    flight=null;
    schedule();
  }
  // Adjacent sections share the key's clock. Skip intervening sections behind
  // a brief dissolve for long routes, leaving the travelling key in view.
  function advance(now) {
    const f=flight;
    // Don't jump halfway across the screen after a delayed frame.
    const u=f.u=clamp(f.u+Math.max(0,Math.min(45,now-f.last))/f.duration);
    f.last=now;
    if (f.cut) {
      f.opacity=smooth(Math.abs(u*2-1));
      main.style.opacity=f.opacity;
      if (u>=.5 && !f.crossed) {
        scrollTo({top:f.target,behavior:'instant'});
        f.crossed=true;
      }
    } else {
      scrollTo({top:mix(f.origin,f.target,smooth(u)),behavior:'instant'});
    }
    if (u===1) {
      cancel();
      f.destination.focus({preventScroll:true});
    }
  }
  function travel(i,source,end,destination,hash) {
    if (!active || !model || !source || !end) return false;
    cancel();
    const from=source.getBoundingClientRect();
    if (!from.width || from.bottom<=0 || from.top>=innerHeight) return false;
    const origin=scrollY;
    const target=Math.min(document.documentElement.scrollHeight-innerHeight,origin+destination.getBoundingClientRect().top);
    const delta=target-origin;
    const rect=end.getBoundingClientRect();
    const to={left:rect.left,top:rect.top-delta,width:rect.width,height:rect.height};
    const cut=Math.abs(delta)>innerHeight*1.65;
    const pose=poses.get(source);
    flight={i,source,from,to,end,destination,origin,target,cut,opacity:1,width:canvas.clientWidth,
      last:performance.now(),u:0,duration:cut?560:620,fromLift:(pose?.lift||0)*from.width*.038,
      fromX:(pose?.x||0)*.31,fromY:(pose?.y||0)*.21};
    const arrival=poses.get(end);
    arrival.lift=arrival.x=arrival.y=0;
    if (location.hash!==hash) history.pushState(null,'',hash);
    hover=down=null;
    pulse=0;
    schedule();
    return true;
  }
  function release() {
    if (!down) return;
    releaseAt=performance.now()+85;
    schedule();
  }
  for (const img of keys) {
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
  for (const event of ['wheel','pointerdown','touchstart','popstate']) window.addEventListener(event,cancel,{passive:true});
  window.addEventListener('keydown',event=>{
    if (flight && ['Tab','Escape','PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(event.key)) cancel();
  });
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && flight) {
      scrollTo({top:flight.target,behavior:'instant'});
      flight.destination.focus({preventScroll:true});
      cancel();
    }
    schedule();
  });
  document.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',()=>{
    if (flight && Math.abs(canvas.clientWidth-flight.width)>1) cancel();
    resize();
    if (flight) {
      const f=flight;
      f.target=scrollY+f.destination.getBoundingClientRect().top;
      const end=f.end.getBoundingClientRect();
      f.to.top=end.top+scrollY-f.target;
      f.to.left=end.left;
      f.to.width=end.width;
      f.to.height=end.height;
    }
  });
  const observer=new ResizeObserver(measure);
  observer.observe(stage.parentElement);
  observer.observe(worlds[0].parentElement);
  worlds.forEach(world=>observer.observe(world));
  initialize();
  return {
    configure(enabled) {
      active=enabled;
      cancel();
      down=hover=null;
      pulse=0;
      if (!active) horizon.removeAttribute('style');
      resize();
      sync();
    },
    update(progress) {position=progress; paintedPosition=-1; schedule();},
    travel
  };
};
