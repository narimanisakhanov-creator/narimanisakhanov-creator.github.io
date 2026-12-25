(() => {
  const {sin,cos,PI:pi} = Math;
  const n=512;
  function smooth(value,start,end) {
    const t=Math.max(0,Math.min(1,(value-start)/(end-start)));
    return t*t*(3-2*t);
  }
  function surface(size) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    return canvas.getContext('2d');
  }
  let base;
  function cremaBase() {
    const base=surface(n);
    const coffee=base.createRadialGradient(226,298,23,256,256,258);
    for (const [stop,color] of [[0,'#85401d'],[.56,'#ac5927'],[.82,'#d78436'],[.93,'#ba6225'],[.982,'#773512'],[1,'#47200e']]) coffee.addColorStop(stop,color);
    base.fillStyle=coffee;base.fillRect(0,0,n,n);
    let seed=812;
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    for (let i=0;i<6500;i++) {
      const a=2*pi*random(), r=252*(1-random()**3);
      base.fillStyle=i%3?'#f8cb8557':'#42170a55';
      base.beginPath();base.arc(256+cos(a)*r,256+sin(a)*r,.35+random()**3*1.72,0,2*pi);base.fill();
    }
    return base.canvas;
  }

  // All coordinates, including the point of impact, are in centred texture pixels.
  function heart(ctx,y,w,h,notch) {
    if (!w) return;
    ctx.save();ctx.translate(0,y);
    const cream=ctx.createRadialGradient(-.12*w,0,w*.25,0,0,w*1.12);
    cream.addColorStop(0,'#fffbea');cream.addColorStop(.79,'#fff2d0');cream.addColorStop(1,'#eec18b');
    ctx.fillStyle=cream;
    ctx.beginPath();ctx.moveTo(0,h);
    ctx.bezierCurveTo(-.29*w,.8*h,-1.15*w,.17*h,-.93*w,-.52*h);
    ctx.bezierCurveTo(-.8*w,-.99*h,-.28*w,-1.05*h,0,-notch*h);
    ctx.bezierCurveTo(.29*w,-1.06*h,.83*w,-.97*h,.94*w,-.49*h);
    ctx.bezierCurveTo(1.13*w,.17*h,.33*w,.76*h,0,h);
    ctx.strokeStyle='#9c501ed9';ctx.lineWidth=w*.07;ctx.stroke();ctx.fill();
    ctx.restore();
  }

  function rosetta(ctx,t) {
    for (let i=0;i<8;i++) {
      for(let side=-1;side<=1;side+=2) {
        const start=i*.076+(side===1 ? .038 : 0);
        const a=smooth(t,start,start+.13);
        if (!a) continue;
        const w=(191-6*i-1.42*i*i)*a, y=145-i*29;
        const depth=(145-i*9)*a;
        ctx.save();ctx.translate(sin(i)*2,y);ctx.scale(side,1);
        ctx.beginPath();ctx.moveTo(-2,19*a);
        ctx.bezierCurveTo(.52*w,9*a,1.08*w,-.47*depth,w,-depth);
        ctx.bezierCurveTo(.975*w,-1.08*depth,.86*w,-.79*depth,.82*w,-.69*depth);
        ctx.bezierCurveTo(.68*w,-.31*depth,.32*w,-.27*depth,0,-12*a);
        const swash=ctx.createLinearGradient(0,0,w,-depth);
        swash.addColorStop(0,'#fff8dd');swash.addColorStop(.64,'#fff1c8');swash.addColorStop(1,'#edc48b');
        ctx.fillStyle=swash;ctx.fill();
        ctx.beginPath();ctx.moveTo(7,18*a);ctx.bezierCurveTo(.52*w,9*a,1.08*w,-.47*depth,w,-depth);
        ctx.strokeStyle='#86451ce6';ctx.lineWidth=(i===0?2.8:6.5)*a;ctx.stroke();
        ctx.beginPath();ctx.moveTo(.12*w,6*a);ctx.bezierCurveTo(.56*w,-.02*depth,.91*w,-.59*depth,.98*w,-.95*depth);
        ctx.strokeStyle='#ba6f33aa';ctx.lineWidth=2.3*a;ctx.stroke();ctx.restore();
      }
    }
    const cap=smooth(t,.56,.73);
    heart(ctx,-95-28*cap,74*cap,76*cap,.47);
  }
  function tulip(ctx,t) {
    // Each new deposit pushes a crescent of caramel out between two layers.
    for (let i=0;i<4;i++) {
      const a=smooth(t,i*.18,i*.18+.17);
      if(!a) break;
      const w=(198-i*41)*a, h=(155-i*30)*a;
      const y=25-i*54;
      heart(ctx,y,w,h,.28);
      if(i<3) {
        ctx.beginPath();ctx.moveTo(-w*.94,y-h*.51);
        ctx.bezierCurveTo(-w*.79,y+h*.09,-w*.44,y+h*.45,0,y+h*.69);
        ctx.bezierCurveTo(w*.44,y+h*.45,w*.79,y+h*.09,w*.94,y-h*.49);
        ctx.bezierCurveTo(w*.68,y-h*.7,w*.3,y-h*.5,0,y-h*.19);
        ctx.bezierCurveTo(-w*.3,y-h*.5,-w*.68,y-h*.7,-w*.94,y-h*.51);
        ctx.fillStyle='#ab5824';ctx.fill();
      }
    }
  }
  function paintFoam(ctx,design,t) {
    if (!base) base=cremaBase();
    ctx.drawImage(base,0,0);
    if (!t) return;
    ctx.save();ctx.translate(256,256);
    const pull=smooth(t,.73,1);
    if (design==='heart') {
      const a=smooth(t,0,.73);
      heart(ctx,-7,188*a,(171+24*pull)*a,.82-.45*pull);
    } else {
      if (design==='tulip') tulip(ctx,t);
      else rosetta(ctx,t);
      if (pull) {
        const y=-152+351*pull;
        ctx.beginPath();ctx.moveTo(-11,-152);ctx.quadraticCurveTo(-9,-152+176*pull,0,y);
        ctx.quadraticCurveTo(10,-152+176*pull,11,-152);ctx.fillStyle='#fff9e4';ctx.fill();
      }
    }
    ctx.restore();
  }
  window.drawFoam = function(canvas,design='rosetta') {
    if (canvas.width!==n) canvas.width=n;
    if (canvas.height!==n) canvas.height=n;
    paintFoam(canvas.getContext('2d'),design,1);
    return canvas;
  };

// The last camera move shares the bar lighting, reflections and renderer with the machine.
window.makeLatte = function(T, scene, camera, box) {
  const set = new T.Group();
  set.visible = false;
  scene.add(set);
  const finish = (color,roughness,metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
  const porcelain = finish(0xffefd7,.21), glaze = finish(0x0e493b,.22), gold = finish(0xdfa454,.23,.78);
  const steel = finish(0xe4dcd1,.21,.94), milk = finish(0xfff6df,.32);
  const mesh = (geometry,material,x=0,y=0,z=0,parent=set) => {
    const m = new T.Mesh(geometry,material);
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  };
  function wheel(profile,material) {
    return mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),96),material);
  }
  function ring(radius,y,tube,material) {
    return mesh(new T.TorusGeometry(radius,tube,8,96),material,0,y).rotateX(-pi/2);
  }
  function bent(points,radius,material,parent) {
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return mesh(new T.TubeGeometry(path,40,radius,12),material,0,0,0,parent);
  }
  const shadow=surface(128);
  const fade=shadow.createRadialGradient(64,64,5,64,64,64);
  fade.addColorStop(0,'#100803f0');fade.addColorStop(.59,'#100803d1');fade.addColorStop(1,'#10080300');
  shadow.fillStyle=fade;shadow.fillRect(0,0,128,128);
  const contact=new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(shadow.canvas),depthWrite:false});
  const plane=new T.PlaneGeometry(1,1);
  function shade(x,y,z,w,h) {
    const pad=mesh(plane,contact,x,y,z);
    pad.scale.set(w,h,1);pad.rotation.x=-pi/2;
  }
  shade(-.06,.002,.07,4.23,4.05);
  wheel([[0,.04],[.7,.04],[1.13,.061],[1.48,.126],[1.68,.189],[1.723,.21],[1.73,.24],[1.71,.264],[1.66,.27],[1.44,.207],[1.13,.157],[.75,.139],[.66,.156],[.62,.153],[.55,.123],[0,.123]],glaze);
  ring(1.692,.269,.012,gold);
  ring(1.32,.19,.012,glaze);
  shade(-.04,.163,.025,1.81,1.74);
  wheel([[0,.138],[.47,.138],[.49,.142],[.51,.169],[.51,.216],[.57,.246],[.67,.303],[.771,.394],[.885,.551],[.978,.798],[1.028,1.04],[1.037,1.203],[1.031,1.235],[1.01,1.251],[.987,1.25],[.965,1.236],[.956,1.209],[.94,1.04],[.915,.92],[.83,.636],[.62,.399],[0,.32]],porcelain);
  ring(1.035,1.19,.011,gold);
  bent([[.985,1.07,0],[1.2,1.113,0],[1.38,1.05,0],[1.441,.927,0],[1.4,.74,0],[1.26,.604,0],[1.065,.532,0],[.844,.535,0]],.088,porcelain).rotateY(-.46);

  // A scored ridge splits each roasted bean, including its silhouette.
  const beanGeo=new T.SphereGeometry(1,22,18), positions=beanGeo.attributes.position;
  for(let i=0;i<positions.count;i++) {
    const x=positions.getX(i), y=positions.getY(i), z=positions.getZ(i);
    if(y>0) positions.setY(i,y*(1-.46*Math.exp(-95*(x-.11*sin(4*z))**2)));
  }
  beanGeo.computeVertexNormals();
  const roast=finish(0x562913,.42);
  for (const [x,z,r] of [[-.8,.92,-.87],[-1.077,.81,.19],[-1.21,.51,1.15],[-1.12,-.55,-.75]]) {
    const bean=mesh(beanGeo,roast,x,.279,z);
    bean.scale.set(.108,.081,.166);bean.rotation.set(0,r,.12);
    shade(x-.018,.216,z,.43,.44);
  }

  // Crema and microfoam share a moving meniscus. Paint only the new stage of the pour.
  const ctx=surface(n);
  const foamMap=new T.CanvasTexture(ctx.canvas);
  foamMap.colorSpace=T.SRGBColorSpace;
  foamMap.generateMipmaps=false;foamMap.minFilter=T.LinearFilter;
  const foam=finish(0xd8b18d,.42);foam.map=foamMap;
  const pool=mesh(new T.CircleGeometry(1,96),foam,0,1.09).rotateX(-pi/2);
  const rim=ring(.95,1.09,.011,finish(0x71310f,.22));

  // Pivot at the lip, not at the centre of the jug: its tip is the start of the milk jet.
  const jug=new T.Group();set.add(jug);
  const pitcher=new T.LatheGeometry([[0,-1.47],[.595,-1.47],[.642,-1.446],[.66,-1.4],[.65,-1.06],[.55,-.54],[.539,-.16],[.554,-.023],[.546,0],[.521,0],[.514,-.06],[.515,-.3],[.532,-.59],[.602,-1.29],[0,-1.302]].map(([r,y])=>new T.Vector2(r,y)),96);
  const vertices=pitcher.attributes.position;
  for (let i=0;i<vertices.count;i++) {
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
    const pull=x<0 ? Math.exp(-Math.abs(z)*10)*smooth(y,-.62,0) : 0;
    vertices.setXYZ(i,x+.823-.273*pull,y,z);
  }
  pitcher.computeVertexNormals();
  mesh(pitcher,steel,0,0,0,jug);
  bent([[1.345,-.15,0],[1.66,-.16,0],[1.759,-.231,0],[1.72,-.661,0],[1.58,-1.01,0],[1.45,-1.04,0]],.048,steel,jug);
  // A level slice through the tilted vessel, narrowing through the folded spout.
  const sheet=new T.PlaneGeometry(1,1,44,1);
  const surfacePoints=sheet.attributes.position;
  const liquid=mesh(sheet,milk,0,0,0,jug);
  liquid.frustumCulled=false;
  function tip(angle) {
    const slope=Math.tan(angle), reach=Math.min(1.397,1.278/slope);
    for (let i=0;i<=44;i++) {
      const u=i/44, x=.011+u*reach;
      const depth=x*slope;
      const radius=.517+.077*smooth(depth,.25,1.265);
      const half=Math.sqrt(Math.max(0,radius*radius-(x-.823)**2));
      const front=(.009+.094*x)*smooth(angle,.58,.97);
      const z=Math.max(half,front*(1-smooth(u,.93,1)));
      surfacePoints.setXYZ(i,x,-depth,-z);
      surfacePoints.setXYZ(i+45,x,-depth,z);
    }
    surfacePoints.needsUpdate=true;
    sheet.computeVertexNormals();
  }
  // A fixed grid narrows under gravity and flares at the point of contact.
  const sides=16, rows=12;
  const stream=mesh(new T.CylinderGeometry(1,1,1,sides,rows,true),milk);
  stream.frustumCulled=false;
  const jet=stream.geometry.attributes.position;
  const radial=stream.geometry.attributes.normal;
  const bead=mesh(new T.SphereGeometry(1,24,12),milk);
  const waves=[0,1].map(() => {
    const film=finish(0xffe6bc,.16);
    film.transparent=true;film.depthWrite=false;
    return ring(.1,1.19,.003,film);
  });
  function pourMilk(seconds,h,mix,lift,pressure) {
    const flow=smooth(seconds,1.13,1.36)*(1-smooth(seconds,5.08,5.26));
    const contact=smooth(seconds,1.21,1.27);
    const width=(.033+.028*mix-.038*lift)*flow*pressure;
    stream.visible=flow>0;
    bead.visible=flow*contact>0;
    const x=jug.position.x, z=jug.position.z;
    if (flow) {
      const fall=smooth(seconds,1.13,1.22);
      stream.position.copy(jug.position);
      const flutter=.004*sin(seconds*23);
      for(let j=0;j<=rows;j++) {
        const u=j/rows;
        const radius=width*(1-.38*Math.sqrt(u)+.045*sin(seconds*32-u*9)+.43*u**8*contact);
        for(let i=0;i<=sides;i++) {
          const index=j*(sides+1)+i;
          jet.setXYZ(index,radius*radial.getX(i)+flutter*u*(1-u),-u*(h+.006)*fall,radius*radial.getZ(i));
        }
      }
      jet.needsUpdate=true;
      bead.position.set(x,pool.position.y+.003,z);
      bead.scale.set(width*1.52,width*.4*contact,width*1.41);
    }
    for (let i=0;i<waves.length;i++) {
      const wave=waves[i];
      const age=((seconds-1.21)*2.65+i*.5)%1;
      wave.visible=contact>0 && seconds<5.44;
      if(!wave.visible) continue;
      if(flow) wave.position.set(x,pool.position.y+.004,z);
      wave.scale.setScalar(.54+age*1.03);
      wave.material.opacity=.6*sin(pi*age)*contact*(1-smooth(seconds,5.14,5.44));
    }
  }
  const {layer:hand,grip,flex}=pitcherHand(box);
  const wrist = new T.Vector3(), finger = new T.Vector3();
  function hold(width,height) {
    camera.updateMatrixWorld();
    jug.updateMatrixWorld();
    wrist.set(1.71,-.25,0).applyMatrix4(jug.matrixWorld).project(camera);
    finger.set(1.68,-.91,0).applyMatrix4(jug.matrixWorld).project(camera);
    const x=(1+(wrist.x+finger.x)*.5)*width*.5, y=(1-(wrist.y+finger.y)*.5)*height*.5;
    const dx=(finger.x-wrist.x)*width*.5, dy=(wrist.y-finger.y)*height*.5;
    const k=Math.hypot(dx,dy)/77;
    grip.setAttribute('transform',`translate(${x} ${y}) rotate(${Math.atan2(-dx,dy)*180/pi}) scale(${k})`);
  }
  const art = document.createElement('div');
  art.className = 'shot-art';
  art.innerHTML = window.baristaArtwork;
  box.append(art);
  const portrait = art.firstElementChild;
  const chest = art.querySelector('#barista-upper');
  const resting = art.querySelector('#barista-wrist');
  const fingers = art.querySelector('#barista-fingers');
  const eyeLeft = art.querySelector('#bn-left'), eyeRight = art.querySelector('#bn-right');
  const aperture = art.querySelector('#bn-aperture'), lash = art.querySelector('#bn-lash');
  const impact = art.querySelector('#bn-impact');
  const opening = art.querySelector('#bn-opening');
  const head = art.querySelector('#barista-head');
  const elbow = art.querySelector('#barista-pour');
  const palm = art.querySelector('#barista-grip');
  const streamPath = art.querySelector('#barista-stream');
  const crema = art.querySelector('#barista-crema');
  hand.style.display=art.style.display='none';
  function expression(clock,angle,flowing) {
    // The upper lid closes faster than it reopens; the lower lid barely moves.
    const blink=smooth(clock,.44,.51)-smooth(clock,.53,.66)
      +smooth(clock,2.52,2.59)-smooth(clock,2.61,2.76);
    const focus=smooth(clock,.31,.64);
    const gaze=4-3.8*focus+.75*angle;
    const down=1+3.2*focus-.8*angle;
    eyeLeft.setAttribute('transform',`translate(${gaze+1.6} ${down})`);
    eyeRight.setAttribute('transform',`translate(${gaze-1.6} ${down})`);
    const edge=`M-22 0Q0 ${-13+21*blink+2*focus*(1-blink)} 22 0`;
    lash.setAttribute('d',edge);
    aperture.setAttribute('d',`${edge}Q0 ${11-3*blink} -22 0Z`);
    const breath=sin(clock*1.69-.45);
    chest.setAttribute('transform',`translate(0 610) scale(1 ${1+.008*breath}) translate(0 -610)`);
    resting.setAttribute('transform',`rotate(${1.5*breath-.85*flowing} 147 550)`);
    head.setAttribute('transform',`translate(${2*focus} ${4*focus}) rotate(${2.4*sin(clock*1.35)-1} 370 279)`);
    fingers.setAttribute('transform',`rotate(${-2.9*flowing-1.2*angle} 568 301)`);
  }
  let pose='';
  function espresso(clock,cut,width,height) {
    const next=`${clock}|${cut}|${width}|${height}`;
    art.style.opacity=String(1-smooth(cut,.67,.85));
    if(pose===next) return;
    pose=next;
    const angle = 1-smooth(clock,.09,1.02)+smooth(clock,2.39,3.14);
    const flowing=smooth(clock,.99,1.18)*(1-smooth(clock,2.24,2.46));
    const level=smooth(clock,1.04,2.45);
    const scale=Math.min(width,height)*.91/800;
    const size=800*scale;
    const center=height*.5+208*scale;
    // Match the projected rim before the edit, while the barista is still opaque.
    const push=smooth(cut,0,.68);
    const span=Math.max(4.5*height/width,4.2)*1.19;
    const offset=(height*(.5-.076/span)-center)*push;
    const slide=-.36*height/span*push;
    const enlarge=height/(span*120*scale);
    portrait.style.width=portrait.style.height=`${size}px`;
    portrait.style.transformOrigin='50% 76%';
    portrait.style.transform=`translate(${(width-size)*.5+slide}px,${(height-size)*.5+offset}px) scale(${1+(enlarge-1)*push})`;
    opening.setAttribute('transform',`translate(0 608) scale(1 ${1+1.1*push}) translate(0 -608)`);
    expression(clock,angle,flowing);
    const armAngle=angle*5.7+.3*sin(clock*4);
    const handAngle=angle*4.4+.42*sin(clock*5);
    elbow.setAttribute('transform',`rotate(${armAngle} 699 474)`);
    palm.setAttribute('transform',`rotate(${handAngle} 628 386)`);
    const a=armAngle*pi/180, b=handAngle*pi/180;
    const px=-228*cos(b)-62*sin(b)-71, py=-228*sin(b)+62*cos(b)-88;
    const lipX=699+px*cos(a)-py*sin(a), lipY=474+px*sin(a)+py*cos(a);
    const reach=smooth(clock,.99,1.13);
    const y=608+12*(1-level);
    crema.setAttribute('cy',String(y));
    crema.setAttribute('rx',String(96+24*level));
    crema.setAttribute('ry',String(27+11*level));
    const contact=smooth(clock,1.115,1.165)*(1-smooth(clock,2.42,2.68));
    impact.setAttribute('opacity',String(contact));
    if (!contact && !flowing) {
      streamPath.setAttribute('d','');
      return;
    }
    const dx=(400-lipX+.86*sin(clock*19))*reach;
    const length=(y-lipY)*reach;
    const w=flowing*(5+.36*sin(clock*32)), tip=w*(.62+.04*sin(clock*21));
    const bend=.4*dx-1.7*reach;
    streamPath.setAttribute('transform',`translate(${lipX} ${lipY})`);
    streamPath.setAttribute('d',`M${-w} 0Q${bend-w*.68} ${length*.36} ${dx-tip} ${length}q${tip} ${tip} ${2*tip} 0Q${bend+w*.68} ${length*.36} ${w} 0Z`);
    impact.setAttribute('transform',`translate(${lipX+dx} ${y})`);
    for(let i=0;i<2;i++) {
      const ring=impact.children[i];
      const age=((clock-1.115)*2.05+i*.5)%1;
      ring.setAttribute('transform',`scale(${10+50*age})`);
      ring.setAttribute('opacity',String(.76*sin(pi*age)));
    }
  }
  let design='rosetta', finished=null;
  let started=null, pausedAt=null, lastArt=-1, phase='idle';
  function signal(next) {
    if (phase===next) return;
    phase=next;
    box.dispatchEvent(new CustomEvent('pourphase',{detail:next}));
  }
  const canvas=box.querySelector('canvas');
  function pause(paused) {
    if(paused && pausedAt===null) pausedAt=performance.now();
    if(!paused && pausedAt!==null) {
      if(started!==null) started+=performance.now()-pausedAt;
      pausedAt=null;
    }
  }
  let preview=false, previewWidth, previewHeight;
  function paint(now,enabled,amount,width,height) {
    // The WebGL bean stays alive behind the first, stationary barista pose.
    // Scrubbing within the blend does not start the pour clock.
    if(amount<.5) {
      if(amount>.23 && enabled) {
        if(!preview) {
          set.visible=false;
          art.style.display='';
          hand.style.display='none';
          started=null;
          signal('idle');
        }
        if(!preview || previewWidth!==width || previewHeight!==height) {
          espresso(0,0,width,height);
          preview=true;
          previewWidth=width;
          previewHeight=height;
        }
        const mix=smooth(amount,.23,.5);
        art.style.opacity=String(mix);
        art.style.transform=`translateY(${(1-mix)*9}%)`;
        canvas.style.opacity=String(1-mix);
        return false;
      }
      if(preview) art.style.transform='';
      preview=false;
      if(set.visible || art.style.display!=='none') {
        set.visible=false;
        hand.style.display=art.style.display='none';
        canvas.style.opacity='';
      }
      started=null;
      signal('idle');
      return false;
    }
    if(preview) {
      preview=false;
      art.style.transform='';
    }
    if(phase==='idle') phase=null;
    if(started===null && amount>=.83) started=pausedAt ?? now;
    const elapsed=started===null ? 0 : ((pausedAt ?? now)-started)/1000;
    const clock=!enabled || phase==='served' ? 10 : Math.min(10,elapsed);
    if(clock>=.99 && clock<3.4) signal('espresso');
    // On the return swipe, dissolve the current 3D cup into the barista's
    // opening pose before the same pose meets the bean at the halfway point.
    const arrival=smooth(amount,.5,.82);
    const cut=smooth(clock,2.65,3.6);
    const bridge=cut>=.85 && arrival<1;
    art.style.display=cut<1 || bridge ? '' : 'none';
    if(bridge) {
      espresso(0,0,width,height);
      art.style.opacity=String(1-arrival);
    } else if(cut<1) espresso(clock*arrival,cut*arrival,width,height);
    set.visible=cut>.62;
    canvas.style.opacity=String(smooth(cut,.62,.79)*arrival);
    hand.style.opacity=String(arrival);
    if(!set.visible) {
      hand.style.display='none';
      return started!==null && pausedAt===null;
    }
    const seconds=Math.max(0,Math.min(clock-3.4,6.6));
    const arrive=smooth(seconds,0,1.17),leave=smooth(seconds,5.08,6.54);
    const pattern=Math.max(0,Math.min(1,(seconds-1.5)/3.63));
    const mix=smooth(seconds,1,1.75);
    const tilt=.79+.35*smooth(seconds,0,6.6);
    const extent=Math.max(4.5*height/width,4.2)*(1+.19*(1-leave));
    const distance=extent/(2*Math.tan(camera.fov*pi/360));
    const cx=(1-leave)*.36, cy=.71+(1-leave)*.24;
    camera.position.set(cx-.4*(1-leave),cy+distance*sin(tilt),distance*cos(tilt));
    camera.lookAt(cx,cy,0);
    camera.projectionMatrix.elements[9]=0;
    const level=1.061+.139*smooth(seconds,1.22,5.26);
    pool.position.y=rim.position.y=level;
    const radius=.941+.016*(level-1.04)/.169;
    pool.scale.setScalar(radius);rim.scale.setScalar(radius/.95);
    const frame=Math.round(pattern*180);
    if(frame!==lastArt) {
      paintFoam(ctx,design,frame/180);
      foamMap.needsUpdate=true;
      lastArt=frame;
    }
    const pull=smooth(pattern,.73,1);
    const lift=smooth(pattern,.69,.83);
    const approach=smooth(seconds,1.2,1.5);
    let x=0, z=0, pressure=1;
    if (design==='heart') {
      // Settle a round pool, separate the lobes, then pull a point through it.
      const swell=smooth(pattern,0,.73);
      x=15*sin(6*pi*pattern/.73)*sin(pi*swell);
      z=-7-140*swell+335*pull;
    } else if (design==='tulip') {
      const step=Math.min(pattern/.18,4);
      const dip=sin(pi*(step%1))**2;
      pressure=.54+.46*dip+.46*smooth(pattern,.69,.73);
      z=25-54*step+35*dip+39*smooth(pattern,.68,.73)+351*pull;
    } else {
      x=-34*sin(2*pi*pattern/.076)*(1-smooth(pattern,.54,.625));
      z=145-29*Math.min(pattern/.076,8)-65*smooth(pattern,.608,.73)+351*pull;
    }
    x*=radius/256;z*=radius/256*approach;
    const reach=1-arrive+smooth(seconds,5.26,6.54);
    const h=.29+.58*(1-mix)+.55*lift+1.23*reach+.18*(1-pressure);
    jug.position.set(x+4*reach,level+h,z-1.9*reach);
    jug.rotation.set(0,.69,.26+(1-reach)*.68+.12*mix-.15*lift-.13*(1-pressure),'YXZ');
    jug.visible=reach<.99;
    hand.style.display=jug.visible ? '' : 'none';
    if(jug.visible) {
      tip(jug.rotation.z);
      hold(width,height);
      flex(pressure*mix-.48*lift,5*(1-mix)-lift*4+12*x);
      signal('milk');
    }
    pourMilk(seconds,h,mix,lift,pressure);
    if(clock===10) signal('served');
    return started!==null && pausedAt===null && clock<10;
  }
  function replay(next=design) {
    const selected=next==='heart' || next==='tulip' ? next : 'rosetta';
    if (selected!==design) {
      design=selected;
      lastArt=-1;
      finished=null;
    }
    started=null;
    if(phase==='espresso' || phase==='milk') signal('idle');
    else if(phase==='served') phase=null;
  }
  function finishedFoam() {
    if(!finished) finished=window.drawFoam(document.createElement('canvas'),design);
    return finished;
  }
  return {paint,pause,replay,foam:finishedFoam,needsCanvas(){return preview || set.visible || art.style.display==='none';}};
};
})();
