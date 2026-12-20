// A back bar in world space. The long shelf passes behind the group as the
// camera moves; the brass pendant and the window haze are at different depths.
window.makeRoom = function(T, scene) {
  'use strict';
  const root = new T.Group();
  scene.add(root);
  const positions = [], normals = [], tints = [], indices = [];
  const oak = [.23,.117,.067], gold = [.68,.415,.18], glaze = [.78,.665,.51];
  const green = [.078,.205,.176], umber = [.26,.105,.044];
  function fit(geometry,x,y,z,tint) {
    const {position,normal} = geometry.attributes;
    const offset = positions.length/3;
    for (let i=0;i<position.count;i++) {
      positions.push(position.getX(i)+x,position.getY(i)+y,position.getZ(i)+z);
      normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      tints.push(...tint);
    }
    for (const index of geometry.index.array) indices.push(offset+index);
  }
  function turn(profile,segments=20) {
    return new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),segments);
  }
  const shelf = new T.BoxGeometry(14,.14,1.26);
  const edge = new T.BoxGeometry(14,.022,.024);
  const upright = new T.CylinderGeometry(.036,.036,4.2,10);
  const ferrule = new T.CylinderGeometry(.081,.046,.128,12);
  for (const x of [-7.78,-4.66,-1.54,1.58]) {
    fit(upright,x,1.4,-3.96,gold);
    for (const y of [.26,1.73]) fit(ferrule,x,y,-3.96,gold);
  }
  const tea = turn([[.233,0],[.253,.045],[.253,.79],[.218,.84],[0,.84]]);
  const lid = new T.CylinderGeometry(.256,.256,.086,20);
  const band = new T.CylinderGeometry(.254,.254,.126,20);
  const saucer = turn([[.15,0],[.346,.037],[.346,.06],[.26,.058],[0,.028]]);
  const cup = turn([[.126,0],[.165,.039],[.222,.14],[.247,.32],[.221,.338],[.2,.156],[0,.072]]);
  const ear = turn([[.086,-.026],[.12,-.012],[.12,.012],[.086,.026],[.079,.014],[.079,-.014],[.086,-.026]],14).rotateX(Math.PI/2);
  for (const y of [.46,1.93]) {
    fit(shelf,-3.6,y-.07,-4.45,oak);
    fit(edge,-3.6,y-.046,-3.816,gold);
    for (let i=0;i<15;i++) {
      const x = .78*i-8.56, z = -4.37+.13*Math.cos(4*i+y);
      if ((i<4 || i>10) === (y>1)) {
        fit(tea,x,y,z,i%3 ? green : umber);
        fit(lid,x,y+.849,z,gold);
        fit(band,x,y+.406,z,glaze);
      } else {
        fit(saucer,x,y,z,glaze);
        for (let j=0;j<(i%3 ? 2 : 3);j++) {
          const bottom = y+.036+j*.247;
          fit(cup,x,bottom,z,glaze);
          fit(ear,x+.257,bottom+.194,z,glaze);
        }
      }
    }
  }
  // Fluted green pendant, rolled gold rim, opal globe and cloth flex.
  const px = -6.18, py = 3.46, pz = -3.05;
  fit(new T.CylinderGeometry(.018,.018,5,8),px,py+3,pz,oak);
  fit(new T.CylinderGeometry(.116,.126,.22,16),px,py+.58,pz,gold);
  fit(turn([[.61,0],[.592,.07],[.43,.17],[.346,.38],[.17,.52],[0,.52]],32),px,py,pz,green);
  fit(new T.CylinderGeometry(.61,.61,.051,32),px,py,pz,gold);
  fit(new T.SphereGeometry(.187,16,10),px,py-.038,pz,[2.5,1.88,.88]);

  const solids = new T.BufferGeometry();
  solids.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  solids.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  solids.setAttribute('tint',new T.Float32BufferAttribute(tints,3));
  solids.setIndex(indices);
  const uniforms = {day:{value:1},air:{value:1},clock:{value:0}};
  // A soft film gate keeps the far shelf from ending at the edge of the canvas.
  const gate = `
    varying vec2 frame;
    uniform float air,day;
    float fade() {
      vec2 edge = smoothstep(vec2(.58,.63),vec2(.985,.99),abs(frame*gl_FragCoord.w));
      return air*(1.-edge.x)*(1.-edge.y);
    }`;
  function layer(geometry,vertex,fragment,glow) {
    const material = new T.ShaderMaterial({
      uniforms,vertexShader:vertex,fragmentShader:gate+fragment,
      transparent:true,toneMapped:false,depthWrite:!glow
    });
    if (glow) material.blending = T.AdditiveBlending;
    root.add(new T.Mesh(geometry,material));
  }
  layer(solids,`
    attribute vec3 tint;
    varying vec2 frame;
    varying vec3 shade;
    void main() {
      vec3 n = normalize(normal);
      float sun = max(0.,dot(n,vec3(.82,.48,.31)));
      float kick = pow(max(0.,dot(n,vec3(.68,.3,.668))),11.);
      shade = tint*(.43+.47*sun)+vec3(.14,.088,.046)*kick;
      gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      frame = gl_Position.xy;
    }`, `
    varying vec3 shade;
    void main() {
      vec3 fog = vec3(.23,.125,.075);
      vec3 light = mix(vec3(.49,.61,.67),vec3(1.,.97,.89),day);
      gl_FragColor = vec4(mix(shade,fog,.32)*light,.94*fade());
    }`,false);

  // A single batch of tiny billboards catches the shaft behind the steam wand.
  const centres = [], corners = [], sizes = [], faces = [];
  function mote(x,y,z,size) {
    const i = sizes.length;
    for (let j=0;j<4;j++) {
      centres.push(x,y,z);
      sizes.push(size);
    }
    corners.push(-1,-1,1,-1,1,1,-1,1);
    faces.push(i,i+1,i+2,i,i+2,i+3);
  }
  mote(px,py-.14,pz+.24,-.97);
  for (let i=0;i<58;i++) {
    const y = 1+(i*.618034%1)*4.9;
    mote(-1.78+y*.64+.84*Math.sin(11*i),y,-1.96+.88*Math.sin(7*i),.012+.021*(i*.7549%1));
  }
  const flecks = new T.BufferGeometry();
  flecks.setAttribute('position',new T.Float32BufferAttribute(centres,3));
  flecks.setAttribute('corner',new T.Float32BufferAttribute(corners,2));
  flecks.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
  flecks.setIndex(faces);
  layer(flecks,`
    attribute vec2 corner;
    attribute float size;
    uniform float clock,day;
    varying vec2 frame,local;
    varying float energy;
    void main() {
      vec3 p = position;
      if (size>0.) {
        float phase = clock*1.28+position.x*21.;
        p.xy += vec2(.12*sin(phase),.16*cos(.65*phase));
        energy = day*(.55+.42*cos(1.7*phase));
      } else energy = .36-.16*day;
      vec4 v = modelViewMatrix*vec4(p,1.);
      v.xy += corner*abs(size);
      gl_Position = projectionMatrix*v;
      frame = gl_Position.xy;
      local = corner;
    }`, `
    varying vec2 local;
    varying float energy;
    void main() {
      float r = max(0.,1.-length(local));
      gl_FragColor = vec4(1.,.74,.38,r*r*energy*fade());
    }`,true);
  return function paint(air,day,clock) {
    root.visible = air>0;
    uniforms.air.value = air;
    uniforms.day.value = day;
    uniforms.clock.value = clock;
  };
};
