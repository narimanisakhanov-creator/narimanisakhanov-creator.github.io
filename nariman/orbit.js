// A fixed set of beads. The folded shell, wave and cells are layouts, not locations or metrics.
window.makeOrbit = function(T, scene, camera) {
  'use strict';
  const {sin,cos,PI:pi} = Math;
  const count = 115, width = 1.08, height = .76;
  const root = new T.Group();
  root.visible = false;
  scene.add(root);

  // Each half curls under the lip of the same S-shaped crease.
  function bean(side, latitude, longitude) {
    const y = sin(latitude), r = cos(latitude), u = sin(longitude);
    const fold = .18*sin(pi*y)*(1-u)*(1-u);
    return new T.Vector3(r*(side*(.095+.81*u)+fold), 1.1*y,
      r*cos(longitude)*(.72-.38*Math.exp(-6*u)));
  }

  const form = new T.Vector3(1,0,0);
  const uniforms = {form:{value:form}, arrival:{value:0}, beadSize:{value:1}};
  const light = `
    uniform vec3 form;
    uniform float arrival;
    vec3 dye(float t) {
      vec3 honey = vec3(1.,.61,.21), sea = vec3(.08,.95,.83);
      float cool = smoothstep(.3,.72,t)*smoothstep(.05,.87,arrival);
      return mix(honey,sea,cool);
    }
    const vec3 milk = vec3(1.,.96,.84);
  `;
  // Emission is authored in display colours, independently of the machine's exposure.
  function layer(geometry, vertex, fragment, lines=false) {
    const material = new T.ShaderMaterial({
      uniforms, vertexShader:light+vertex, fragmentShader:light+fragment,
      transparent:true, depthWrite:false, toneMapped:false,
      premultipliedAlpha:true, blending:T.AdditiveBlending
    });
    const object = lines ? new T.LineSegments(geometry,material) : new T.Mesh(geometry,material);
    object.frustumCulled = false;
    root.add(object);
    return object;
  }

  // A continuous glass skin carries the rim light between the widely spaced beads.
  const skin = new T.BufferGeometry();
  const surface = [], uv = [], faces = [];
  const rows = 48, slices = 40;
  for (const side of [-1,1]) {
    for (let j=0;j<=rows;j++) {
      for (let k=0;k<=slices;k++) {
        const a = surface.length/3, b = a+slices+1;
        const v = j/rows, u = k/slices;
        const p = bean(side,pi*(v-.5),pi*u);
        surface.push(p.x,p.y,p.z);
        uv.push(side*(1+u),v);
        if (j<rows && k<slices) {
          if (side>0) faces.push(a,a+1,b,b,a+1,b+1);
          else faces.push(a,b,a+1,b,b+1,a+1);
        }
      }
    }
  }
  skin.setAttribute('position',new T.Float32BufferAttribute(surface,3));
  skin.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  skin.setIndex(faces);
  skin.computeVertexNormals();
  const shell = layer(skin, `
    varying vec2 grain;
    varying float facing;
    void main() {
      vec4 p = modelViewMatrix*vec4(position,1.);
      facing = dot(normalMatrix*normal,normalize(-p.xyz));
      grain = uv;
      gl_Position = projectionMatrix*p;
    }`, `
    varying vec2 grain;
    varying float facing;
    void main() {
      float u = abs(grain.x)-1., v = grain.y;
      float rim = pow(1.-clamp(facing,0.,1.),3.);
      float lip = exp(-u*85.);
      float silk = pow(.5+.5*cos(u*151.+2.5*sin(6.*v)),12.);
      float sheen = exp(-42.*abs(u-.19-.048*sin(6.*v)));
      vec3 hue = dye(.5+.26*sign(grain.x)+.33*(.5-v));
      float energy = .048+.31*rim+.39*lip+.08*silk+.09*sheen;
      energy *= smoothstep(.65,1.,arrival)*smoothstep(.66,1.,form.x);
      gl_FragColor = vec4(mix(hue,milk,.34*lip+.22*sheen),1.)*energy;
    }`);

  // Fixed vertex data shared by the billboards and both sets of indexed threads.
  const centres = [], graph = [], cells = [], seeds = [], corners = [];
  const quads = [], links = [], traces = [];
  const turn = pi*(3-Math.sqrt(5));
  for (let i=0;i<count;i++) {
    const angle = i*turn, side = sin(angle)<0 ? -1 : 1;
    const p = bean(side,Math.asin(1-2*(i+.5)/count),Math.acos(cos(angle)));
    const base = 4*i;
    // Join the two lobes at the poles, leaving the central channel dark.
    let nearest = Infinity, neighbour = 0;
    for (let j=0;j<i;j++) {
      const n = 12*j;
      if (seeds[n]!==side && Math.abs(p.y)<.96) continue;
      const dx = centres[n]-p.x, dy = centres[n+1]-p.y, dz = centres[n+2]-p.z;
      const d = dx*dx+dy*dy+dz*dz;
      if (d<nearest) {nearest=d; neighbour=j;}
      if (d<.44*.44) links.push(4*j,base);
    }
    if (i && nearest>=.44*.44) links.push(4*neighbour,base);
    // Five ribbons describe one analytic wave, not a series of invented observations.
    const t = (i%23)/22, lane = Math.floor(i/23)-2;
    const wave = .32*sin(2*pi*t-1.6)+.19*sin(4*pi*t+.32*lane)+.09*cos(6*pi*t);
    if (i%23) traces.push(base-4,base);
    const col = i%10, row = Math.floor(i/10);
    for (let k=0;k<4;k++) {
      centres.push(p.x,p.y,p.z);
      graph.push((t-.5)*2.02,wave+lane*.115,-lane*.105);
      cells.push(width*((col+.5)/5-1),height*(1-(row+.5)/6),0);
      seeds.push(side,(i*.754877666)%1,(i*.569840291)%1);
    }
    corners.push(-1,-1,1,-1,1,1,-1,1);
    quads.push(base,base+1,base+2,base,base+2,base+3);
  }
  const nodes = new T.BufferGeometry();
  nodes.setAttribute('position',new T.Float32BufferAttribute(centres,3));
  nodes.setAttribute('graph',new T.Float32BufferAttribute(graph,3));
  nodes.setAttribute('cell',new T.Float32BufferAttribute(cells,3));
  nodes.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));
  nodes.setAttribute('corner',new T.Float32BufferAttribute(corners,2));
  nodes.setIndex(quads);
  const layout = `
    attribute vec3 graph, cell, seed;
    varying vec3 tint;
    varying float depth;
    vec3 place() {
      vec3 goal = position*form.x+graph*form.y+cell*form.z;
      float phase = smoothstep(.19*seed.y,.76+.24*seed.y,arrival);
      float a = seed.z*6.283185+2.7*phase;
      float radius = (.16+.55*seed.y)*(.42+.74*sin(phase*3.141593));
      vec3 spark = vec3(radius*cos(a),radius*sin(a),2.3*(seed.z-.44));
      vec3 model = mix(spark,goal,phase);
      float heat = (.5+.27*seed.x-.24*position.y)*form.x;
      heat += (.5+.4*graph.x+.42*graph.z)*form.y+(.52+.39*cell.x-.18*cell.y)*form.z;
      tint = dye(heat);
      depth = smoothstep(-.63,.65,(modelMatrix*vec4(model,1.)).z);
      return model;
    }`;
  layer(nodes, layout+`
    attribute vec2 corner;
    uniform float beadSize;
    varying vec2 local;
    void main() {
      vec4 p = modelViewMatrix*vec4(place(),1.);
      float size = mix(.078+.059*seed.y,.091,1.-form.x);
      size *= beadSize*(.78+.39*depth);
      local = corner;
      p.xy += corner*size;
      gl_Position = projectionMatrix*p;
    }`, `
    varying vec3 tint;
    varying float depth;
    varying vec2 local;
    void main() {
      float r = length(local);
      float pearl = 1.-smoothstep(.14,.20,r);
      float flash = 1.-smoothstep(.025,.135,length(local-vec2(-.047,.06)));
      float halo = .58*exp(-4.9*r)*(1.-smoothstep(.6,1.,r));
      float strength = mix(.43,1.,depth)+.18*(1.-form.x);
      strength *= smoothstep(0.,.16,arrival);
      vec3 glow = tint*(halo+.67*pearl)+milk*(flash+.11*pearl);
      gl_FragColor = vec4(glow,halo+pearl)*strength;
    }`);

  const threads = new T.BufferGeometry();
  for (const name of ['position','graph','cell','seed']) threads.setAttribute(name,nodes.attributes[name]);
  threads.setIndex(links.concat(traces));
  const wires = layer(threads,layout+`
    void main() {
      gl_Position = projectionMatrix*modelViewMatrix*vec4(place(),1.);
    }`, `
    varying vec3 tint;
    varying float depth;
    void main() {
      float line = mix(.11,.47,depth)*smoothstep(.56,1.,form.x);
      line += .85*smoothstep(.56,1.,form.y);
      gl_FragColor = vec4(tint,1.)*(line*smoothstep(.42,.93,arrival));
    }`,true);

  // The last five empty cells and the outlined selection keep the sheet legible without labels.
  const guides = layer(new T.PlaneGeometry(2*width,2*height), `
    varying vec2 sheet;
    void main() {
      sheet = uv;
      gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`, `
    varying vec2 sheet;
    void main() {
      vec2 cell = vec2(sheet.x,1.-sheet.y)*vec2(10.,12.);
      vec2 gap = abs(fract(cell+.5)-.5)*vec2(.216,.12667);
      float grid = 1.-smoothstep(.001,.006,min(gap.x,gap.y));
      vec2 box = abs(cell-vec2(6.5,5.))-vec2(1.5,1.);
      float edge = max(box.x*.216,box.y*.12667);
      float selectArea = .14*(1.-smoothstep(0.,.02,edge))+.8*(1.-smoothstep(.003,.011,abs(edge)));
      float table = (.035+.24*grid+selectArea)*smoothstep(.58,1.,form.z);
      float rule = 1.-smoothstep(.003,.016,abs(fract(sheet.y*4.+.5)-.5));
      float axis = 1.-smoothstep(.002,.009,min(sheet.x,sheet.y));
      float plot = (.17*rule+.4*axis)*smoothstep(.58,1.,form.y);
      gl_FragColor = vec4(.31,.9,.81,1.)*((table+plot)*smoothstep(.57,1.,arrival));
    }`);

  const start = new T.Vector3(), target = new T.Vector3();
  let selected = -1, changed = 0;
  function paint(now,enabled,amount,mode=0,portrait=false,rx=0,ry=0) {
    if (amount<=0) {
      root.visible = false;
      return false;
    }
    const snap = !root.visible || !enabled;
    root.visible = true;
    if (selected!==mode) {
      start.copy(form);
      target.set(Number(mode===0),Number(mode===1),Number(mode===2));
      selected = mode;
      changed = now;
    }
    if (snap) changed = -Infinity;
    const elapsed = now-changed;
    form.lerpVectors(start,target,T.MathUtils.smoothstep(elapsed,0,640));
    const amountShown = enabled ? amount : 1;
    uniforms.arrival.value = amountShown;
    uniforms.beadSize.value = portrait ? 1.24 : 1;
    shell.visible = amountShown>.65 && form.x>.66;
    guides.visible = amountShown>.57 && Math.max(form.y,form.z)>.58;
    wires.visible = amountShown>.42 && Math.max(form.x,form.y)>.56;
    if (form.x>form.y) threads.setDrawRange(0,links.length);
    else threads.setDrawRange(links.length,traces.length);

    const aspect = camera.aspect;
    const tilt = .55+.38*T.MathUtils.smoothstep(aspect,.9,1.55);
    const follow = enabled ? T.MathUtils.smoothstep(amountShown,.45,1) : 0;
    root.rotation.set(.07+ry*follow*(.1+.14*form.x),-.08+rx*follow*(.13+.23*form.x),-tilt*form.x,'YXZ');
    const round = Math.max(1.27/aspect,portrait ? 1.26 : 1.34);
    const flat = Math.max(1.32/aspect,1.03);
    const distance = (flat+(round-flat)*form.x)/Math.tan(camera.fov*pi/360);
    camera.position.set(0,0,distance);
    camera.lookAt(0,0,0);
    camera.projectionMatrix.elements[9] = 0;
    return elapsed<640;
  }
  return {paint};
};
