// The high window breaks into warm strips in the chrome. Keep the horizon dark
// between the skylight and the much softer reflection of the wooden counter.
function studio(T) {
  const sheet = document.createElement('canvas');
  sheet.width = 512;
  sheet.height = 256;
  const c = sheet.getContext('2d');
  const gradient = c.createLinearGradient(0,0,0,256);
  for (const [stop,color] of [[0,'#c7ddd5'],[.33,'#687d78'],[.46,'#253633'],[.50,'#101715'],
    [.53,'#392820'],[.57,'#ac8253'],[.62,'#72503a'],[1,'#31221c']]) {
    gradient.addColorStop(stop,color);
  }
  c.fillStyle = gradient;
  c.fillRect(0,0,512,256);
  function strip(x,y,w,h,top,bottom) {
    const band = c.createLinearGradient(0,y,0,y+h);
    band.addColorStop(0,top);
    band.addColorStop(.54,top);
    band.addColorStop(1,bottom);
    c.fillStyle = band;
    c.fillRect(x,y,w,h);
  }
  strip(25,57,38,96,'#cedfda','#53655e');
  strip(72,40,13,121,'#fff4d9','#b07646');
  strip(119,28,40,154,'#122522','#261f18');
  strip(164,51,13,118,'#ffcf80','#95552a');
  strip(181,36,39,120,'#fff3d2','#eb933c');
  strip(225,35,7,130,'#ffda8b','#b86a29');
  strip(270,69,48,88,'#243531','#121412');
  strip(321,77,9,84,'#e9fff7','#788f82');
  strip(364,44,31,113,'#fffae9','#dca769');
  strip(400,55,7,124,'#ffde9d','#c27739');
  strip(418,67,23,111,'#f3dcc0','#a07958');
  strip(449,61,6,112,'#ffcc7b','#c98336');
  const texture = new T.CanvasTexture(sheet);
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function ground(T) {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 256;
  const c = sheet.getContext('2d');
  function shade(x,y,r,alpha) {
    const falloff = c.createRadialGradient(x,y,0,x,y,r);
    falloff.addColorStop(0,`rgba(17,8,4,${alpha})`);
    falloff.addColorStop(.48,`rgba(17,8,4,${alpha*.78})`);
    falloff.addColorStop(1,'rgba(17,8,4,0)');
    c.fillStyle = falloff;
    c.fillRect(x-r,y-r,2*r,2*r);
  }
  shade(112,141,111,.54);
  shade(129,131,94,.57);
  c.shadowBlur = 17;
  c.shadowColor = '#100802';
  c.fillStyle = '#100802ba';
  c.fillRect(66,72,120,121);
  c.shadowBlur = 0;
  // Foot centres projected onto this 7.7 x 7 plane, +Z towards the bottom.
  for (const x of [76,180]) for (const y of [83,181]) shade(x,y,17,.94);
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(7.7,7),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
  mesh.rotation.x = -Math.PI/2;
  return mesh;
}

// A tiny, independently timed layer anchored to the projected coffee surface.
// Overlapping soft cross-sections drift with the rising air, fading below the basket.
function cupSteam(canvas) {
  const layer = document.createElement('canvas');
  layer.className = 'cup-steam';
  layer.width = 160;
  layer.height = 96;
  layer.style.cssText = 'position:absolute;inset:0;width:160px;height:96px;transform-origin:0 0;pointer-events:none';
  layer.setAttribute('aria-hidden','true');
  layer.hidden = true;
  canvas.after(layer);
  const c = layer.getContext('2d');
  const haze = c.createRadialGradient(0,0,0,0,0,1);
  haze.addColorStop(0,'#fff6e2');
  haze.addColorStop(.4,'#ffeaca75');
  haze.addColorStop(1,'#ffdeb000');
  c.fillStyle = haze;
  let timer = 0;
  function drift() {
    const time = performance.now()*.001;
    c.resetTransform();
    c.clearRect(0,0,160,96);
    for (let i=0;i<3;i++) {
      for (let j=0;j<36;j++) {
        const u = j/36;
        const phase = time*(1.55+i*.19)-u*5.2+i*2.7;
        const eddy = Math.sin(phase)+.36*Math.sin(phase*1.72+u*2);
        const x = 78+(i-1)*23+(3+12*u)*eddy-9*u*u;
        const spread = 6+u*14+3*Math.cos(phase*1.4);
        c.globalAlpha = (.105+.043*Math.sin(phase*1.3))*Math.min(1,u*7)*(1-u*u);
        c.setTransform(spread,0,0,7+5*u,x,90-79*u);
        c.fillRect(-1,-1,2,2);
      }
    }
  }
  function hide() {
    if (!timer) return;
    clearInterval(timer);
    timer = 0;
    layer.hidden = true;
  }
  function place(x,y,scale,opacity) {
    layer.style.opacity = String(opacity);
    layer.style.transform = `translate(${x-80*scale}px,${y-90*scale}px) scale(${scale})`;
    if (timer) return;
    layer.hidden = false;
    drift();
    timer = setInterval(drift,50);
  }
  return {place,hide};
}

// A single roasted seed, scored along the flatter face. The narrow dark fold
// and the two uneven shoulders turn with the light, not with the camera.
function roastFlight(T,camera) {
  const {sin,cos,PI:pi} = Math;
  const smooth = T.MathUtils.smoothstep;
  const geo = new T.SphereGeometry(1,64,32);
  const p = geo.attributes.position;
  const uv = geo.attributes.uv.array;
  const palette = document.createElement('canvas');
  palette.width = 128;
  palette.height = 1;
  const c = palette.getContext('2d');
  const shade = c.createLinearGradient(0,0,128,0);
  shade.addColorStop(0,'#1c0904');
  shade.addColorStop(.4,'#48200e');
  shade.addColorStop(.74,'#81401e');
  shade.addColorStop(1,'#c27b3e');
  c.fillStyle = shade;
  c.fillRect(0,0,128,1);
  const map = new T.CanvasTexture(palette);
  map.colorSpace = T.SRGBColorSpace;
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const line = x-.106*sin(4*y)-.035*cos(7*y);
    const fold = z>0 ? Math.exp(-106*line*line)*z : 0;
    const grain = sin(29*x+sin(8*y))*cos(17*y+6*z)+.58*sin(53*y-37*z);
    const shoulder = 1+.08*y+.017*grain;
    p.setXYZ(i,.67*x*shoulder+.035*y*y,y,(z>0 ? .42 : .55)*z*shoulder-.24*fold);
    uv[i*2] = .64+.096*grain+.084*x-.61*fold;
    uv[i*2+1] = .5;
  }
  geo.computeVertexNormals();
  const layer = new T.Group();
  camera.add(layer);
  const lanes = [[-1,-.38,.14],[1,.49,.108],[1,-.45,.155],[-1,.42,.12],[-1,-.25,.092],[1,.14,.13]];
  const beans = lanes.map(()=>{
    const bean = new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.43,transparent:true}));
    layer.add(bean);
    return bean;
  });

  // One sheet of tiny tapered glints winds into the point of focus.
  const count = 52;
  const dust = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(new Float32Array(count*9),3);
  dust.setAttribute('position',vertices);
  const glints = new T.Mesh(dust,new T.MeshBasicMaterial({color:0xffda88,transparent:true,depthWrite:false,toneMapped:false}));
  glints.frustumCulled = false;
  layer.add(glints);
  function paint(t,dive,width,height,area,left,right,bottom,top) {
    const inward = dive>0;
    layer.visible = inward ? dive>.13 && dive<.52 : t>.34 && t<.99;
    if (!layer.visible) return;
    // Distances on the moving, cropped film gate are measured from its centre.
    const unit = 2/(height*camera.projectionMatrix.elements[5]);
    const short = Math.min(width,area);
    for (let i=0;i<beans.length;i++) {
      const bean = beans[i];
      const u = inward ? (dive-.13-.029*i)/.218 : (t-.34-.052*i)/.39;
      bean.visible = u>0 && u<1;
      if (!bean.visible) continue;
      const [side,lane,size] = lanes[i];
      const phase = inward ? 1-u : u;
      const depth = inward ? .17+.1*u : 2.64-2.12*phase;
      const scale = unit*depth;
      const radius = short*size*.5*(inward ? phase : .8/depth);
      const x = width*.5*side*(inward ? .78*phase : .44+.36*phase);
      const y = area*.5*(lane*(.52+.72*phase)+.12*sin(pi*u+2*i))*(inward ? phase : 1);
      const clearance = Math.max(left-x,x-right,bottom-y,y-top);
      const edge = Math.min(width*.5-Math.abs(x),area*.5-Math.abs(y));
      bean.material.opacity = smooth(u,0,.18)*(1-smooth(u,.75,1))*
        smooth(Math.min(edge,clearance),radius*1.12,radius*1.7);
      bean.visible = bean.material.opacity>0;
      bean.position.set(x*scale,y*scale,-depth);
      bean.scale.set(radius*scale,radius*scale,radius*scale);
      bean.rotation.set(.44*cos(6*u+i),side*(3.6*u-2.36),side*(1.3+2.7*u)+i*.8);
    }
    glints.visible = dive>.18 && dive<.52;
    if (!glints.visible) return;
    const fall = (dive-.18)/.34;
    glints.material.opacity = .91*smooth(fall,0,.26)*(1-smooth(fall,.72,1));
    const pixel = unit*.16;
    for (let i=0;i<count;i++) {
      const u = (i*.618+fall*1.42)%1;
      const angle = 2.4*i+3.1*u+fall*1.4;
      const r = (1-u)*(.34+.09*sin(i*7));
      const a = cos(angle), b = sin(angle);
      const x = a*r*width*pixel, y = b*r*area*pixel;
      const w = pixel*(.75+short*.0025)*(1+.4*sin(i*13))*sin(pi*u);
      vertices.setXYZ(i*3,x-a*w,y-b*w,-.16);
      vertices.setXYZ(i*3+1,x+a*w,y+b*w,-.16);
      vertices.setXYZ(i*3+2,x-(a+3*b)*w,y+(3*a-b)*w,-.16);
    }
    vertices.needsUpdate = true;
  }
  return {paint,hide(){layer.visible=false;}};
}

function createStage(box, select) {
  const T = window.THREE;
  const canvas = box.querySelector('canvas');
  const options = {alpha:true,antialias:true,powerPreference:'low-power'};
  if (!T || !window.buildMachine || !window.makeRoom || !window.makeLatte || !window.makeOrbit || !window.pitcherHand || !window.baristaArtwork) return;
  const context = canvas.getContext('webgl2',options) || canvas.getContext('webgl',options);
  if (!context) return;
  const renderer = new T.WebGLRenderer({...options,canvas,context});
  // On mobile a height-only change reuses the buffer. Match its displayed
  // bounds to the new projection rather than letterboxing the old aspect.
  canvas.style.objectFit = 'fill';
  canvas.style.maskPosition = 'center';
  canvas.style.maskRepeat = 'no-repeat';
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(29,1,.1,55);
  scene.add(camera);
  const flight = roastFlight(T,camera);
  const smooth = T.MathUtils.smoothstep;
  const {root,keys,brew,needle,running} = window.buildMachine(T);
  const room = window.makeRoom(T,scene);
  const shadows = ground(T);
  const steam = cupSteam(canvas);
  scene.environment = studio(T);
  const sky = new T.HemisphereLight(0xe0fff6,0xd3986c,.91);
  scene.add(root,shadows,sky);
  function light(color, strength, x,y,z) {
    const source = new T.DirectionalLight(color,strength);
    source.position.set(x,y+2,z);
    source.target.position.y = 2;
    scene.add(source,source.target);
    return source;
  }
  const fill = light(0xfff4e3,2.55,-4,6,6);
  const sun = light(0xffbd70,3.8,5,5.8,-2.4);
  // Only the static batches cast shadows. Camera motion never invalidates the bake.
  const shadow = sun.shadow;
  shadow.mapSize.set(512,512);
  Object.assign(shadow.camera,{left:-3.7,right:3.7,top:3.7,bottom:-3.7,near:.5,far:16});
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -.00025;
  shadow.normalBias = .012;
  shadow.radius = 2;
  let bake = true, finale = 0, dive = 0, view = 0, crop = 0;
  const orbit = window.makeOrbit(T,scene,camera);
  const latte = window.makeLatte(T,scene,camera,box);
  const spots = [...box.querySelectorAll('.key')];
  const dial = box.querySelector('.dial-hit');
  const bean = box.querySelector('.bean-hit');
  let day = 1, clock = 0, phase = 'idle';
  function announce(next) {
    if (phase===next) return;
    phase = next;
    box.dispatchEvent(new CustomEvent('brewphase',{detail:next}));
  }
  function hit(button,x,y,size,h=size) {
    if (button.hidden) button.hidden = false;
    if (button.style.width!==`${size}px`) button.style.width = `${size}px`;
    if (button.style.height!==`${h}px`) button.style.height = `${h}px`;
    button.style.transform = `translate(${x-size/2}px,${y-h/2}px)`;
  }
  function sleep() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(restore);
    restore = 0;
    last = null;
    steam.hide();
    announce('idle');
    dial.hidden = bean.hidden = true;
    for (const spot of spots) spot.hidden = true;
  }
  const pos = new T.Vector3();
  const landscape = matchMedia('(orientation:landscape) and (max-width:1024px) and (max-height:540px)');
  let width, height, portrait, phone, zoomedHeight, progress = 0, selected = -1;
  let reduced = false, restore = 0, restoreAt = 0, masked = false;
  let visible = true, lost = false, frame = 0, enabled = true, last = null, paintedAt = null;
  let rx = 0, ry = 0, dx = 0, dy = 0, down = -1, hover = -1, intro = 1;
  const wake = () => {
    if (!frame && visible && !lost && !document.hidden) frame = requestAnimationFrame(paint);
  };
  function resize(mobile, dock) {
    const w = box.clientWidth, h = box.clientHeight;
    const compact = mobile || landscape.matches;
    if (w===width && h===height && mobile===portrait && compact===phone && dock===zoomedHeight) return;
    const reallocate = w !== width || portrait !== mobile || !compact && !phone && h !== height;
    phone = compact;
    portrait = mobile;
    zoomedHeight = dock;
    if (reallocate) {
      const scale = Math.min(devicePixelRatio,portrait ? 1.65 : 1.5,Math.sqrt(1000000/(w*h)));
      renderer.setSize(Math.round(w*scale), Math.round(h*scale), false);
      reduced = null;
    }
    if (w !== width || h !== height) {
      width = w;
      height = h;
      camera.aspect = w/h;
      camera.updateProjectionMatrix();
    }
    wake();
  }
  function restoreDetail() {
    const remaining = restoreAt-performance.now();
    if (remaining>0) {
      restore = setTimeout(restoreDetail,remaining);
      return;
    }
    restore = 0;
    if (reduced) wake();
  }
  // Use the central 80% of the same backing store during a swipe. The CSS
  // enlargement leaves projected controls, steam and the crop in CSS pixels.
  function viewport() {
    const low = phone && enabled && restore!==0 && canvas.width>width*1.35;
    if (low===reduced) return;
    reduced = low;
    const x = low ? Math.round(canvas.width*.1) : 0;
    const y = low ? Math.round(canvas.height*.1) : 0;
    // Match the rounded viewport on each axis, even on odd-sized buffers.
    const w = canvas.width-2*x, h = canvas.height-2*y;
    renderer.setViewport(x,y,w,h);
    canvas.style.transform = low ? `scale(${canvas.width/w},${canvas.height/h})` : '';
    canvas.style.clipPath = low ? `inset(${100*y/canvas.height}% ${100*x/canvas.width}%)` : '';
    canvas.style.maskSize = low ? `${100*w/canvas.width}% ${100*h/canvas.height}%` : '';
  }
  function gate() {
    if (masked!==root.visible) {
      masked = root.visible;
      const ramp = 'transparent,#000 6%,#000 94%,transparent';
      canvas.style.maskImage = masked ? `linear-gradient(90deg,${ramp}),linear-gradient(${ramp})` : '';
      canvas.style.maskComposite = masked ? 'intersect' : '';
      if (!masked && finale<.5) canvas.style.opacity = '';
    }
    // Fade only WebGL under the iris; the barista owns opacity in the finale.
    if (masked && (dive>.435 || canvas.style.opacity)) {
      canvas.style.opacity = dive>.435 ? String(1-smooth(dive,.435,.52)) : '';
    }
  }
  function aim(t) {
    // Track the enamel flank from above, then return at key height. Keep the
    // entire move a function of scroll, including the tight turn under the head.
    const arc = 4*t*(1-t);
    // Show the flank before the portrait takes over. Save the long return
    // stroke for the reveal of the keys, including on a sideways phone.
    const turn = phone ? 1-Math.max(0,1-t/.2)**2 : smooth(t,.02,.32);
    const sweep = smooth(t,phone ? .43 : .28,1);
    const sway = (1-.9*t)*(1-smooth(dive,0,.15));
    const yaw = ((portrait ? .49 : .6)+(phone ? .55 : .19)*turn)*(1-sweep)
      -(phone ? .21 : .29)*Math.sin(Math.PI*sweep)+(rx*.08+intro*intro*.13)*sway
      +(phone ? .34 : .25)*Math.sin(Math.PI*smooth(dive,0,phone ? .35 : .39));
    const pitch = (portrait ? .24 : .275)*(1-t)+.025*t-.125*arc+ry*.048*sway
      -(phone ? .065*turn*(1-sweep) : 0)
      +(phone ? .32*smooth(dive,.07,.25)+1.16*smooth(dive,.307,.493)
              : .366*smooth(dive,.052,.247)+1.115*smooth(dive,.334,.498));
    const extent = Math.max(6.95,(portrait ? 7.1 : 7.25)/camera.aspect);
    const close = Math.max((phone ? 4.24 : 4.62)/camera.aspect, portrait ? 1.68*height/zoomedHeight : phone ? 2.92 : 3.2);
    const distance = (extent+(close-extent)*t-.39*arc)*camera.projectionMatrix.elements[5]/2;
    // Drop the sightline to the crema first. At the rim we are below the
    // outlets (1.80), above the lip (1.45), with the handle to camera left.
    const lower = smooth(dive,0,phone ? .165 : .19);
    const approach = phone ? smooth(dive,.038,.37) : smooth(dive,.026,.358);
    const radius = distance*Math.pow(.56/distance,approach)*Math.pow(.285/.56,smooth(dive,phone ? .30 : .33,.502));
    const y = (2.05+(portrait ? 1.4 : phone ? 1.12 : .84)*t-.29*arc)*(1-lower)+1.368*lower;
    const z = (.17+1.67*t)*(1-lower)+1.135*lower-.095*smooth(dive,.26,.458);
    const x = (-.34*(1-t)+.16*arc)*(1-lower);
    camera.position.set(x+Math.sin(yaw)*Math.cos(pitch)*radius, y+Math.sin(pitch)*radius, z+Math.cos(yaw)*Math.cos(pitch)*radius);
    camera.lookAt(x,y,z);
    camera.projectionMatrix.elements[9] = -crop/height;
    camera.updateMatrixWorld();
  }
  function paint(now) {
    frame = 0;
    if (!visible || lost || document.hidden || box.parentElement.style.visibility==='hidden') {
      sleep();
      return;
    }
    const dt = last===null ? 16 : Math.min(60,now-last);
    paintedAt = last = now;
    const follow = enabled ? 1-Math.exp(-dt/75) : 1;
    intro = enabled ? Math.max(0,Math.min(intro-dt/1600,1-smooth(progress,0,.29))) : 0;
    if (enabled && dive===0) clock+=dt*.001;
    rx += (dx-rx)*follow;
    ry += (dy-ry)*follow;
    const amount = Math.max(0,(dive-.52)/.48)*(1-smooth(finale,.12,.5));
    root.visible = shadows.visible = sun.castShadow = dive<=.52 && finale<.5;
    const light = root.visible ? day+(1-day)*smooth(dive,.28,.465) : 1;
    const power = 1-intro*intro;
    renderer.toneMappingExposure = (.78+.24*light)*(.67+.33*power);
    sky.intensity = .56+.35*light;
    sun.intensity = 1.47+2.33*light;
    fill.intensity = (.93+1.62*light)*(.42+.58*power);
    fill.position.x = -4+(root.visible ? 1.3*intro+rx*.32-1.5*progress : 0);
    room(root.visible ? 1-smooth(progress,.4,.91) : 0,day,enabled ? clock : 0);
    if (orbit.paint(now,enabled,amount,view,portrait,rx,ry)) wake();
    if (latte.paint(now,enabled,finale,width,height)) wake();
    gate();
    const area = height-crop;
    const controls = root.visible && dive<.045;
    let left=Infinity, right=-Infinity, bottom=Infinity, top=-Infinity;
    if (root.visible) {
      aim(progress);
      // At the three-quarter opening angle the right flank reflects to +X;
      // the front then takes over as the camera squares up to the faceplate.
      const shift = .69-.94*progress+.15*day-.36*intro+.085*rx;
      announce(brew(dt,enabled && dive<.075,progress<.32,selected,down,hover,day,shift));
      if (running()) wake();
      if (bake) {
        renderer.shadowMap.needsUpdate = true;
        bake = false;
      }
    } else announce('idle');
    for (let i=0;i<keys.length;i++) {
      const spot = spots[i];
      if (!controls) {
        if (!spot.hidden) spot.hidden = true;
        continue;
      }
      const key = keys[i];
      const travel = i===down ? .055 : i===selected ? .028 : i===hover ? .012 : 0;
      key.position.z = 1.84-travel;
      key.getWorldPosition(pos);
      const distance = pos.distanceTo(camera.position);
      const size = Math.round((portrait ? .76 : .67)*height*camera.projectionMatrix.elements[5]/(2*distance));
      pos.project(camera);
      const hitHeight = Math.max(44,size);
      const x = pos.x*width/2, y = (pos.y*height-crop)/2;
      left = Math.min(left,x-size*.56);
      right = Math.max(right,x+size*.56);
      bottom = Math.min(bottom,y-hitHeight*.56);
      top = Math.max(top,y+hitHeight*.56);
      hit(spot,x+width/2,area/2-y,size,hitHeight);
    }
    // Keep a usable tap target even when the gauge is foreshortened at the
    // opening angle. Expand it away from, never over, the story keys.
    // Fractional section offsets may round to the nearest scroll pixel.
    if (controls && dive<.0001 && (progress<.0001 || progress>.9999)) {
      needle.getWorldPosition(pos);
      const distance = pos.distanceTo(camera.position);
      const size = Math.max(44,.64*height*camera.projectionMatrix.elements[5]/(2*distance));
      pos.project(camera);
      const x = Math.max((1+pos.x)*width/2,(width+size)/2+right+1);
      hit(dial,x,(1-pos.y)*height/2,size);
    } else if (!dial.hidden) dial.hidden = true;
    if (amount>.9999 && view===0 && finale<.0001) {
      camera.updateMatrixWorld();
      pos.set(0,0,0).project(camera);
      hit(bean,(1+pos.x)*width/2,(1-pos.y)*height/2,Math.max(44,.29*Math.min(width,height)));
    } else if (!bean.hidden) bean.hidden = true;
    if (root.visible && enabled) flight.paint(progress,dive,width,height,area,left,right,bottom,top);
    else flight.hide();
    if (latte.needsCanvas()) {
      viewport();
      renderer.render(scene,camera);
    }
    if (enabled && root.visible && phase!=='grind' && progress<.96) {
      pos.set(0,1.41,1.04).project(camera);
      const cx = (1+pos.x)*width/2, cy = (1-pos.y)*height/2;
      pos.set(0,2.01,1.04).project(camera);
      const upper = (1-pos.y)*height/2;
      if (upper < area) steam.place(cx,cy,(cy-upper)/90,1-smooth(progress,.78,.96));
      else steam.hide();
    } else steam.hide();
    if (!box.classList.contains('live')) box.classList.add('live');
    if (intro || Math.abs(dx-rx)+Math.abs(dy-ry)>.001) wake();
  }
  function reset() {
    if (!dx && !dy && down===-1 && hover===-1) return;
    dx = dy = 0;
    down = hover = -1;
    wake();
  }
  box.addEventListener('pointermove',e => {
    if (!enabled || e.pointerType==='touch' || finale>=.5) return;
    const rect = box.getBoundingClientRect();
    dx = (e.clientX-rect.left)/rect.width*2-1;
    dy = (e.clientY-rect.top)/rect.height*2-1;
    wake();
  });
  box.addEventListener('pointerdown',e => {
    down = spots.indexOf(e.target);
    if (enabled && finale<.5 && e.target===canvas) {dx = -.8;dy = .8;}
    else if (down===-1) return;
    wake();
  });
  box.addEventListener('pointerleave',reset);
  box.addEventListener('pointercancel',reset);
  box.addEventListener('pointerup',reset);
  spots.forEach((spot,i) => {
    spot.addEventListener('pointerenter',() => {hover=i;wake();});
    spot.addEventListener('pointerleave',() => {hover=-1;wake();});
    spot.addEventListener('click',() => select(i));
  });
  function visibility() {
    const paused = !visible || lost || document.hidden;
    latte.pause(paused);
    if (paused) sleep();
    else wake();
  }
  const observer = new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility();});
  // The barista takes over while WebGL is transparent; track their shared box.
  observer.observe(box);
  document.addEventListener('visibilitychange',visibility);
  canvas.addEventListener('webglcontextlost',e => {e.preventDefault();lost=true;visibility();box.classList.remove('live');});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;bake=true;reduced=null;visibility();});
  return {
    resize,
    light(daylight) {
      if (day===daylight) return;
      day = daylight;
      wake();
    },
    replay(design='rosetta') { latte.replay(design); wake(); },
    foam() { return latte.foam(); },
    update(value,index,motion,finish=0,journey=0,mode=0,trim=0,frameTime) {
      if (last!==null && value===progress && journey===dive && finish===finale && mode===view &&
          index===selected && motion===enabled && trim===crop && !box.parentElement.style.visibility) return;
      const traveling = value>0 && value<1 || journey>0 && journey<1 || finish>0 && finish<1;
      if (restore && (!motion || !phone)) {
        clearTimeout(restore);
        restore = 0;
      } else if (phone && motion && visible && !lost && !document.hidden && canvas.width>width*1.35) {
        const delta = Math.abs(value-progress)+Math.abs(journey-dive)+Math.abs(finish-finale);
        // Keep one resolution through slow tails and chapter boundaries.
        if (restore ? delta>0 : traveling && delta>.002) {
          restoreAt = performance.now()+110;
          if (!restore) restore = setTimeout(restoreDetail,110);
        }
      }
      finale = finish;
      dive = journey;
      view = mode;
      crop = trim;
      enabled = motion;
      if (!enabled) reset();
      progress = value;
      selected = index;
      // A stage callback may already have run before the page's scroll callback.
      if (enabled && Number.isFinite(frameTime) && (paintedAt===null || frameTime>paintedAt) &&
          visible && !lost && !document.hidden) {
        if (frame) cancelAnimationFrame(frame);
        paint(frameTime);
      } else wake();
    }
  };
}
