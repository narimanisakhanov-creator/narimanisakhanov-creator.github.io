window.buildMachine = function (THREE) {
  'use strict';

  const root = new THREE.Group();
  const keys = [];
  const pi = Math.PI, tau = 2 * pi;
  const flat = new THREE.Euler(-pi / 2, 0, 0);
  const forward = new THREE.Euler(pi / 2, 0, 0);
  const right = new THREE.Euler(0, pi / 2, 0);
  const handle = new THREE.Euler(pi / 2, -Math.atan2(3, 4), 0, 'YXZ');
  const up = new THREE.Vector3(0, 1, 0);

  function finish(color, metalness, roughness, map = null) {
    return new THREE.MeshStandardMaterial({ color, metalness, roughness, map });
  }

  // Artwork and finishes are part of the model; no font or image downloads.
  function texture(size, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    paint(ctx, size);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }

  let seed = 173;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const enamel = finish(0x18584a, .19, .205);
  const bottle = finish(0x103a32, .23, .29);
  const chrome = finish(0xe4e7e5, .96, .125);
  const satin = finish(0xbabdb9, .8, .32);
  const gunmetal = finish(0x3a4241, .77, .31);
  const brass = finish(0xe1b271, .82, .215);
  const rubber = finish(0x171b1b, .04, .52);
  const recess = finish(0x090f10, .06, .69);
  const china = finish(0xfff1dc, .02, .19);
  const walnut = finish(0xffffff, .035, .29, texture(512, (ctx, n) => {
    const pixels = ctx.createImageData(n, n);
    for (let y = 0; y < n; y++) {
      const v = y / n;
      for (let x = 0; x < n; x++) {
        const a = x * tau / n;
        const phase = a + .055 * Math.sin(3 * a + 5 * v) + .019 * Math.cos(9 * a - 7 * v);
        const grain = .87 + .11 * Math.sin(phase * 7) + .075 * Math.sin(phase * 27)
          - .21 * Math.pow(.5 + .5 * Math.sin(78 * phase + Math.sin(12 * a)), 7) + .09 * random();
        const i = (y * n + x) * 4;
        pixels.data[i] = 149 * grain;
        pixels.data[i + 1] = 77 * grain;
        pixels.data[i + 2] = 39 * grain;
        pixels.data[i + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
  }));

  // Independent corner and edge radii keep the stamped panels broad and flat.
  // Each ring is counterclockwise as seen from the front (+Z).
  function casting(w, h, depth, radius, bevel, corners = 5, steps = 3, mapped = false) {
    const stride = 4 * (corners + 1), rings = 2 * (steps + 1);
    const count = stride * rings + 2;
    const pos = new Float32Array(count * 3), normal = new Float32Array(count * 3);
    const uv = mapped ? new Float32Array(count * 2) : null;
    const index = new Uint16Array(stride * rings * 6);
    let vertex = 0, offset = 0;
    function push(x, y, z, nx, ny, nz) {
      const i = vertex * 3;
      pos[i] = x; pos[i + 1] = y; pos[i + 2] = z;
      normal[i] = nx; normal[i + 1] = ny; normal[i + 2] = nz;
      if (uv) {
        uv[2 * vertex] = x / w + .5;
        uv[2 * vertex + 1] = y / h + .5;
      }
      vertex++;
    }
    function triangle(a, b, c) {
      index[offset++] = a; index[offset++] = b; index[offset++] = c;
    }
    for (let side = -1; side <= 1; side += 2) {
      for (let j = 0; j <= steps; j++) {
        const a = (side < 0 ? j - steps : j) * pi / (2 * steps);
        const radial = Math.cos(a), nz = Math.sin(a);
        const r = radius - bevel * (1 - radial);
        const z = side * (depth / 2 - bevel) + nz * bevel;
        const start = vertex;
        for (let k = 0; k < stride; k++) {
          const quadrant = Math.floor(k / (corners + 1));
          const angle = (quadrant + (k % (corners + 1)) / corners) * pi / 2;
          const dx = Math.cos(angle), dy = Math.sin(angle);
          const x = (quadrant === 0 || quadrant === 3 ? 1 : -1) * (w / 2 - radius);
          const y = (quadrant < 2 ? 1 : -1) * (h / 2 - radius);
          const next = start + (k + 1) % stride;
          if (start) {
            triangle(vertex - stride, next - stride, vertex);
            triangle(next - stride, next, vertex);
          }
          push(x + dx * r, y + dy * r, z, dx * radial, dy * radial, nz);
        }
      }
    }
    const back = vertex, front = back + 1, last = back - stride;
    push(0, 0, -depth / 2, 0, 0, -1);
    push(0, 0, depth / 2, 0, 0, 1);
    for (let k = 0; k < stride; k++) {
      const next = (k + 1) % stride;
      triangle(back, next, k);
      triangle(front, last + k, last + next);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    return g;
  }

  // Bake static fittings into indexed meshes, one draw per finish. Keycaps stay local.
  const batches = new Map();
  function part(material, geometry, x, y, z, rotation) {
    if (rotation) geometry.applyQuaternion(new THREE.Quaternion().setFromEuler(rotation));
    geometry.translate(x, y, z);
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(geometry);
  }

  function combine(parts, mapped) {
    if (parts.length === 1) return parts[0];
    let vertices = 0, indices = 0;
    for (const g of parts) {
      vertices += g.attributes.position.count;
      indices += g.index.count;
    }
    const merged = new THREE.BufferGeometry();
    const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    const position = new Float32Array(vertices * 3), normal = new Float32Array(vertices * 3);
    const uv = mapped ? new Float32Array(vertices * 2) : null;
    let v = 0, t = 0;
    for (const g of parts) {
      position.set(g.attributes.position.array, 3 * v);
      normal.set(g.attributes.normal.array, 3 * v);
      if (uv) uv.set(g.attributes.uv.array, 2 * v);
      for (const i of g.index.array) index[t++] = i + v;
      v += g.attributes.position.count;
    }
    merged.setAttribute('position', new THREE.BufferAttribute(position, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    if (uv) merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    merged.setIndex(new THREE.BufferAttribute(index, 1));
    return merged;
  }

  function plate(mat, x, y, z, w, h, d, r, bevel, rotation) {
    const large = r > .15;
    part(mat, casting(w, h, d, r, bevel, large ? 9 : 4, large ? 5 : 2), x, y, z, rotation);
  }

  function turned(mat, x, y, z, profile, rotation, segments = 40) {
    const points = profile.map(([r, height]) => new THREE.Vector2(r, height));
    part(mat, new THREE.LatheGeometry(points, segments), x, y, z, rotation);
  }

  function drum(mat, x, y, z, radius, length, rotation, segments = 32) {
    part(mat, new THREE.CylinderGeometry(radius, radius, length, segments), x, y, z, rotation);
  }

  function rod(mat, a, b, r, segments = 12) {
    const axis = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const g = new THREE.CylinderGeometry(r, r, axis.length(), segments);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()));
    part(mat, g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }

  function pipe(mat, points, radius, divisions = 28) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    part(mat, new THREE.TubeGeometry(curve, divisions, radius, 14), 0, 0, 0);
  }

  const contact = new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, color: 0x080604,
    map: texture(128, (ctx, n) => {
      const shadow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      shadow.addColorStop(0, 'rgba(255,255,255,.92)');
      shadow.addColorStop(.42, 'rgba(255,255,255,.63)');
      shadow.addColorStop(.7, 'rgba(255,255,255,.18)');
      shadow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = shadow;
      ctx.fillRect(0, 0, n, n);
    })
  });
  function shade(x, y, z, w, h, rotation) {
    part(contact, new THREE.PlaneGeometry(w, h), x, y, z, rotation);
  }

  // Isolation feet, enamel plinth and the removable wire drip grate.
  for (const x of [-1.56, 1.56]) {
    for (const z of [-1.24, 1.44]) {
      drum(rubber, x, .052, z, .205, .104);
      drum(chrome, x, .132, z, .22, .095);
    }
  }
  plate(gunmetal, 0, .185, .09, 3.84, 3.43, .074, .26, .03, flat);
  plate(enamel, 0, .37, .09, 3.97, 3.56, .35, .29, .095, flat);
  plate(chrome, 0, .545, .09, 3.93, 3.54, .067, .28, .029, flat);
  plate(rubber, 0, .584, 1.005, 3.7, 1.63, .042, .132, .018, flat);
  plate(recess, 0, .607, 1.005, 3.58, 1.55, .018, .115, .008, flat);
  for (let i = -15; i <= 15; i++) {
    const x = i * .112;
    rod(satin, [x, .625, .27], [x, .625, 1.732], .025);
  }
  for (const z of [.277, 1.725]) rod(chrome, [-1.75, .622, z], [1.75, .622, z], .034);

  // Rear boiler casing, return flanges and shaded stainless backsplash.
  plate(enamel, 0, 1.73, -.724, 3.928, 1.892, 2.398, .245, .078, flat);
  plate(bottle, 0, 1.643, .211, 3.48, 2.14, .09, .11, .04);
  const splash = finish(0xcdcfca, .62, .39, texture(256, (ctx, n) => {
    const falloff = ctx.createLinearGradient(0, 0, 0, n);
    falloff.addColorStop(0, '#292a29');
    falloff.addColorStop(.19, '#777976');
    falloff.addColorStop(.75, '#b7b7b3');
    falloff.addColorStop(1, '#484947');
    ctx.fillStyle = falloff;
    ctx.fillRect(0, 0, n, n);
    const sides = ctx.createLinearGradient(0, 0, n, 0);
    sides.addColorStop(0, '#030805aa');
    sides.addColorStop(.13, '#03080500');
    sides.addColorStop(.87, '#03080500');
    sides.addColorStop(1, '#030805aa');
    ctx.fillStyle = sides;
    ctx.fillRect(0, 0, n, n);
  }));
  part(splash, new THREE.PlaneGeometry(3.28, 2.06), 0, 1.641, .258);
  for (const x of [-1.65, 1.65]) {
    plate(chrome, x, 1.645, .255, .052, 2.1, .065, .024, .019);
    for (const y of [.756, 2.475]) {
      const sx = x * .918;
      drum(chrome, sx, y, .266, .044, .014, forward, 20);
      part(gunmetal, new THREE.BoxGeometry(.061, .009, .004).rotateZ(.58), sx, y, .274);
    }
  }
  for (let i = 0; i < 7; i++) {
    const y = 1.01 + i * .132;
    plate(recess, 1.964, y, -.77, 1.02, .053, .012, .026, .005, right);
    plate(bottle, 1.971, y + .021, -.77, 1.035, .032, .027, .016, .011, right);
  }

  // The deep rolled edge of the canopy carries a thin polished reveal below it.
  plate(gunmetal, 0, 2.672, 0, 3.81, 3.21, .096, .25, .045, flat);
  plate(chrome, 0, 2.742, 0, 3.94, 3.324, .077, .25, .033, flat);
  plate(bottle, 0, 2.784, 0, 3.89, 3.27, .046, .24, .019, flat);
  plate(enamel, 0, 3.43, 0, 4, 1.34, 3.4, .295, .174);
  plate(gunmetal, 0, 4.088, 0, 3.51, 2.91, .062, .19, .026, flat);
  plate(satin, 0, 4.123, 0, 3.46, 2.86, .043, .17, .02, flat);
  for (let i = -4; i <= 4; i++) {
    plate(gunmetal, 0, 4.144, i * .253, 2.83, .052, .009, .025, .004, flat);
  }
  for (const x of [-1.598, 1.598]) {
    for (const z of [-1.22, 1.22]) drum(chrome, x, 4.174, z, .043, .094, null, 16);
    rod(chrome, [x, 4.22, -1.26], [x, 4.22, 1.25], .03);
  }
  rod(chrome, [-1.625, 4.22, -1.227], [1.625, 4.22, -1.227], .03);

  // Hand-set Cyrillic НИ in raised brass, with short stepped wings.
  shade(-1.51, 3.43, 1.701, .62, .48);
  for (const x of [-1.685, -1.555, -1.465, -1.335]) {
    plate(brass, x, 3.45, 1.717, .038, .258, .042, .009, .006);
  }
  plate(brass, -1.62, 3.45, 1.715, .133, .036, .038, .009, .005);
  plate(brass, -1.4, 3.45, 1.715, .034, .256, .038, .009, .005, new THREE.Euler(0, 0, -.54));
  for (const side of [-1, 1]) {
    plate(brass, -1.51 + side * .222, 3.473, 1.71, .078, .017, .024, .008, .005);
    plate(brass, -1.51 + side * .213, 3.427, 1.71, .052, .017, .024, .008, .005);
  }

  // Bourdon gauge: printed enamel scale, spun bezel and a separate raised needle.
  const dial = finish(0xffffff, .015, .46, texture(512, ctx => {
    ctx.fillStyle = '#ede1c8';
    ctx.fillRect(0, 0, 512, 512);
    ctx.translate(256, 256);
    const angle = bar => (.75 + 1.5 * bar / 16) * pi;
    for (const [low, high, color] of [[7.5, 10.5, '#277058'], [13, 16, '#b73e24']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.arc(0, 0, 215, angle(low), angle(high));
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ctx.strokeStyle = '#182320';
    ctx.font = 'bold 38px Arial, sans-serif';
    for (let i = 0; i <= 64; i++) {
      const a = angle(i / 4), x = Math.cos(a), y = Math.sin(a);
      const inner = i % 8 === 0 ? 168 : i % 4 === 0 ? 181 : 193;
      ctx.lineWidth = i % 4 === 0 ? 6 : 3;
      ctx.beginPath();
      ctx.moveTo(207 * x, 207 * y);
      ctx.lineTo(inner * x, inner * y);
      ctx.stroke();
      if (i % 8 === 0) ctx.fillText(String(i / 4), 133 * x, 133 * y);
    }
    ctx.font = 'bold 35px Arial, sans-serif';
    ctx.fillText('bar', 0, 105);
  }));
  dial.emissive.setHex(0xffbf62);
  const gaugeX = 1.505;
  shade(gaugeX, 3.43, 1.701, .83, .83);
  drum(rubber, gaugeX, 3.45, 1.713, .322, .045, forward, 56);
  turned(chrome, gaugeX, 3.45, 1.724, [
    [.303, 0], [.313, .021], [.313, .058], [.31, .073], [.298, .085],
    [.278, .09], [.263, .084], [.254, .068], [.254, .043]
  ], forward, 64);
  drum(gunmetal, gaugeX, 3.45, 1.761, .264, .03, forward, 56);
  part(dial, new THREE.CircleGeometry(.249, 64), gaugeX, 3.45, 1.778);
  const needle = new THREE.Mesh(new THREE.ConeGeometry(.013,.25,8).translate(0,.077,0),finish(0xbb391d,.17,.28));
  needle.position.set(gaugeX,3.45,1.79);
  root.add(needle);
  drum(brass, gaugeX, 3.45, 1.796, .029, .019, forward, 24);
  drum(gunmetal, gaugeX, 3.45, 1.808, .015, .01, forward, 16);

  // The three glyphs share the same stroke weight and optical baseline.
  function keyPrint(index) {
    return texture(256, ctx => {
      ctx.fillStyle = '#f3e8d2';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#0b2d26';
      ctx.lineWidth = 13;
      ctx.lineJoin = ctx.lineCap = 'round';
      ctx.beginPath();
      if (index === 0) {
        ctx.moveTo(63, 94); ctx.lineTo(163, 94);
        ctx.bezierCurveTo(163, 132, 155, 151, 129, 158);
        ctx.lineTo(97, 158); ctx.bezierCurveTo(71, 151, 63, 131, 63, 94);
        ctx.moveTo(163, 100); ctx.bezierCurveTo(206, 93, 201, 140, 157, 137);
        ctx.moveTo(64, 177); ctx.lineTo(174, 177);
        for (const x of [98, 131]) {
          ctx.moveTo(x, 69); ctx.bezierCurveTo(x + 11, 58, x - 9, 55, x + 1, 43);
        }
      } else if (index === 1) {
        ctx.arc(104, 85, 29, 0, tau);
        ctx.moveTo(50, 165); ctx.bezierCurveTo(50, 116, 158, 116, 158, 165);
        ctx.moveTo(153, 57); ctx.bezierCurveTo(185, 59, 187, 105, 154, 111);
        ctx.moveTo(171, 130); ctx.quadraticCurveTo(202, 136, 202, 165);
      } else {
        ctx.moveTo(88, 75); ctx.lineTo(49, 112); ctx.lineTo(88, 149);
        ctx.moveTo(168, 75); ctx.lineTo(207, 112); ctx.lineTo(168, 149);
        ctx.moveTo(146, 52); ctx.lineTo(110, 172);
      }
      ctx.stroke();
    });
  }

  plate(chrome, 0, 3.45, 1.714, 2.354, .831, .087, .154, .039);
  plate(gunmetal, 0, 3.45, 1.748, 2.304, .776, .046, .127, .02);
  const cap = casting(.64, .64, .142, .086, .039, 7, 4, true).translate(0, 0, -.071);
  const lens = casting(.169, .035, .01, .017, .004).translate(0, -.211, -.001);
  const bezel = casting(.192, .053, .009, .026, .004).translate(0, -.211, -.003);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .78;
    plate(recess, x, 3.45, 1.762, .701, .701, .038, .105, .017);
    const key = new THREE.Group();
    key.position.set(x, 3.45, 1.84);
    const led = new THREE.MeshStandardMaterial({
      color: 0x603411, emissive: 0xffaa43, emissiveIntensity: .24, roughness: .25
    });
    key.userData.led = led;
    key.add(new THREE.Mesh(cap, finish(0xffffff, .015, .32, keyPrint(i))));
    key.add(new THREE.Mesh(bezel, gunmetal));
    key.add(new THREE.Mesh(lens, led));
    keys.push(key);
    root.add(key);
  }

  // Group head, bayonet collar, basket and twin dispensing spouts.
  const brewZ = 1.04;
  const bulb = finish(0xffd59a,.12,.21);
  bulb.emissive.setHex(0xffb042);
  const spill = new THREE.MeshBasicMaterial({
    map:contact.map,color:0xffb35d,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
  });
  for (const x of [-.92,.92]) {
    part(spill,new THREE.PlaneGeometry(1.46,2.26),x,1.77,.26);
    part(spill,new THREE.PlaneGeometry(1.51,1.45),x,.654,.99,flat);
    plate(gunmetal,x,2.616,1.532,.78,.059,.073,.024,.015);
    plate(bulb,x,2.602,1.562,.69,.036,.033,.016,.009);
  }
  drum(rubber, 0, 2.618, brewZ, .594, .063, null, 56);
  turned(chrome, 0, 0, brewZ, [
    [.44, 2.29], [.492, 2.3], [.51, 2.316], [.51, 2.352], [.482, 2.369],
    [.478, 2.492], [.534, 2.513], [.56, 2.541], [.56, 2.579], [.541, 2.601]
  ], null, 64);
  drum(brass, 0, 2.397, brewZ, .484, .028, null, 56);
  drum(gunmetal, 0, 2.28, brewZ, .469, .063, null, 56);
  turned(chrome, 0, 0, brewZ, [
    [0, 1.989], [.264, 1.989], [.323, 2.004], [.356, 2.042], [.394, 2.154],
    [.439, 2.179], [.459, 2.2], [.459, 2.238], [.438, 2.259], [.35, 2.26]
  ], null, 56);
  for (const x of [-.429, .429]) plate(satin, x, 2.227, brewZ, .179, .089, .201, .038, .018);
  drum(gunmetal, 0, 1.98, brewZ, .168, .038);
  drum(chrome, 0, 1.925, brewZ, .119, .108);
  for (const sign of [-1, 1]) {
    pipe(chrome, [[0, 1.923, brewZ], [sign * .116, 1.918, brewZ],
      [sign * .171, 1.885, brewZ], [sign * .185, 1.805, brewZ]], .051, 12);
    drum(recess, sign * .185, 1.803, brewZ, .041, .009, null, 16);
  }

  // The handle axis is (-3/5, 0, 4/5); the grip clears the cup in front view.
  function grip(mat, profile) { turned(mat, 0, 2.164, brewZ, profile, handle); }
  grip(chrome, [[.137, .297], [.146, .438], [.118, .51], [.088, .59],
    [.088, .765], [.116, .8], [.132, .813], [.132, .894], [.115, .91]]);
  grip(brass, [[.132, .869], [.136, .878], [.136, .914], [.131, .921]]);
  grip(walnut, [[.117, .902], [.137, .924], [.145, .971], [.14, 1.077],
    [.124, 1.28], [.128, 1.55], [.147, 1.87], [.174, 2.212], [.188, 2.428],
    [.185, 2.51], [.176, 2.55], [.16, 2.58], [.125, 2.6], [.081, 2.607], [0, 2.608]]);
  grip(brass, [[.076, 2.605], [.076, 2.615], [.07, 2.62], [0, 2.62]]);

  // Twin steam / hot-water taps. Each spindle sits behind a turned walnut wheel.
  for (const x of [-1.43, 1.43]) {
    drum(rubber, x, 2.621, 1.204, .237, .049);
    turned(chrome, x, 0, 1.204, [[.116, 2.241], [.152, 2.266], [.152, 2.493],
      [.195, 2.533], [.212, 2.552], [.212, 2.607]]);
    drum(chrome, x, 2.411, 1.401, .145, .467, forward);
    drum(gunmetal, x, 2.411, 1.546, .18, .083, forward, 8);
    turned(walnut, x, 2.411, 1.573, [[0, 0], [.145, 0], [.184, .039], [.195, .085],
      [.195, .19], [.185, .22], [.166, .235], [.094, .245], [0, .245]], forward);
    drum(brass, x, 2.411, 1.822, .09, .02, forward);
    drum(bottle, x, 2.411, 1.835, .072, .013, forward);
    plate(chrome, x, 2.459, 1.844, .016, .053, .008, .008, .003);
    drum(brass, x, 2.251, 1.204, .129, .049, null, 8);
    part(chrome, new THREE.SphereGeometry(.116, 24, 12), x, 2.178, 1.204);
  }
  pipe(chrome, [[-1.43, 2.132, 1.204], [-1.43, 1.962, 1.204], [-1.39, 1.846, 1.224],
    [-1.25, 1.685, 1.269], [-1.221, 1.597, 1.28], [-1.221, 1.495, 1.28]], .057);
  drum(satin, -1.221, 1.498, 1.28, .082, .133);
  drum(gunmetal, -1.221, 1.433, 1.28, .071, .024);
  pipe(chrome, [[1.43, 2.164, 1.204], [1.473, 2.079, 1.237], [1.562, 2.03, 1.305],
    [2.089, 1.961, 1.672], [2.192, 1.893, 1.739], [2.22, 1.79, 1.75],
    [2.22, 1.336, 1.75], [2.184, 1.244, 1.731], [2.101, 1.178, 1.684],
    [1.809, 1.032, 1.513], [1.74, .96, 1.472], [1.74, .893, 1.472]], .047, 56);
  turned(rubber, 2.22, 0, 1.75, [[.047, 1.372], [.091, 1.385], [.1, 1.397], [.1, 1.446],
    [.081, 1.467], [.081, 1.708], [.1, 1.727], [.1, 1.766], [.088, 1.781], [.047, 1.787]]);
  drum(chrome, 1.74, .899, 1.472, .068, .125, null, 8);
  drum(gunmetal, 1.74, .836, 1.472, .048, .015);

  // Glazed demitasse: continuous outer wall, rolled rim and inner bowl.
  shade(0, .653, brewZ, 1.41, 1.328, flat);
  turned(china, 0, 0, brewZ, [[0, .65], [.273, .65], [.294, .659], [.302, .678],
    [.302, .712], [.333, .728], [.367, .758], [.418, .828], [.458, .913], [.496, 1.036],
    [.527, 1.205], [.54, 1.396], [.538, 1.426], [.531, 1.441], [.518, 1.45],
    [.5, 1.45], [.486, 1.439], [.481, 1.423], [.478, 1.323], [.453, 1.102], [.3, .816], [0, .816]], null, 64);
  pipe(china, [[.478, 1.278, brewZ], [.611, 1.301, brewZ], [.759, 1.277, brewZ],
    [.821, 1.19, brewZ], [.8, 1.065, brewZ], [.7, .963, brewZ], [.554, .9, brewZ],
    [.422, .888, brewZ]], .067, 36);
  const crema = finish(0xffffff, .015, .39, texture(512, (ctx, n) => {
    const foam = ctx.createRadialGradient(236, 273, 8, 256, 256, 256);
    foam.addColorStop(0, '#743415');
    foam.addColorStop(.54, '#93491c');
    foam.addColorStop(.85, '#bf712d');
    foam.addColorStop(.946, '#d99547');
    foam.addColorStop(1, '#552914');
    ctx.fillStyle = foam;
    ctx.fillRect(0, 0, n, n);
    // Fine, broken ribbons of oil and microfoam become visible in the dive.
    ctx.save();
    ctx.translate(256, 268);
    for (let i = 0; i < 240; i++) {
      const phase = random() * tau, radius = 4 + random() * 202;
      const length = .25 + random() * 1.75;
      ctx.lineWidth = .33 + random() ** 3 * 3.8;
      ctx.strokeStyle = i % 4 ? '#f5ad5624' : '#3a160c26';
      ctx.beginPath();
      for (let j = 0; j <= 32; j++) {
        const a = phase + length * j / 32;
        const r = radius + 4 * Math.sin(3 * a + radius * .06) - j * .47;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * .93);
      }
      ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < 1400; i++) {
      const angle = random() * tau, r = Math.sqrt(random()) * 222;
      const x = 256 + r * Math.cos(angle), y = 256 + r * Math.sin(angle);
      const size = .32 + random() ** 5 * 2.1;
      ctx.fillStyle = '#42190870';
      ctx.beginPath();
      ctx.arc(x, y, size, 0, tau);
      ctx.fill();
      ctx.fillStyle = '#ffd9989e';
      ctx.beginPath();
      ctx.arc(x - size * .29, y - size * .41, size * .43, 0, tau);
      ctx.fill();
    }
    for (let i = 0; i < 2800; i++) {
      const a = random() * tau, r = 246 * (1 - Math.pow(random(), 3));
      ctx.fillStyle = i % 3 ? '#ffda8b4d' : '#4b200c61';
      ctx.beginPath();
      ctx.arc(256 + Math.sin(a) * r, 256 + Math.cos(a) * r, .38 + random() * 2.5, 0, tau);
      ctx.fill();
    }
  }));
  const surface = new THREE.Mesh(new THREE.CircleGeometry(.481, 80).rotateX(-pi/2),crema);
  surface.position.set(0,1.368,brewZ);
  surface.receiveShadow = true;
  root.add(surface);

  // The warm mullions move over the curved enamel independently of the static
  // environment map. Use the same casting, so the pass respects all occluders.
  const pane = {shift:{value:0},strength:{value:0}};
  for (const [material, parts] of batches) {
    const mesh = new THREE.Mesh(combine(parts, !!material.map), material);
    mesh.castShadow = mesh.receiveShadow = !material.transparent;
    root.add(mesh);
    if (material!==enamel) continue;
    root.add(new THREE.Mesh(mesh.geometry,new THREE.ShaderMaterial({
      uniforms:pane,transparent:true,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending,
      vertexShader:`
        varying vec3 eye,face;
        void main() {
          vec4 p = modelViewMatrix*vec4(position,1.);
          eye = p.xyz;
          face = normalMatrix*normal;
          gl_Position = projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec3 eye,face;
        uniform float shift,strength;
        void main() {
          vec3 ray = reflect(normalize(eye),normalize(face));
          float x = ray.x+.18*ray.y-shift;
          float y = ray.y+.25;
          float frame = 1.-smoothstep(.24,.365,abs(x));
          float panes = smoothstep(.008,.052,abs(abs(x)-.117))*smoothstep(.012,.075,abs(y-.13));
          float light = frame*panes*(1.-smoothstep(.22,.65,abs(y)));
          gl_FragColor = vec4(1.,.83,.54,strength*light);
        }`
    })));
  }

  // Each outlet primes separately. A narrowing strand breaks free at the top
  // when the valve closes; its tail continues down to the rising liquid level.
  const syrup = finish(0x9c4614,.02,.17);
  syrup.emissive.setHex(0x441200);
  const strand = new THREE.CylinderGeometry(.028,.013,1,12).translate(0,-.5,0);
  const drop = new THREE.SphereGeometry(1,12,8);
  const ripple = new THREE.MeshBasicMaterial({color:0xffb85a,transparent:true,depthWrite:false});
  const ring = new THREE.LatheGeometry([new THREE.Vector2(1,-.01),new THREE.Vector2(.87,0)],28);
  const outlets = [-.185,.185].map(x=>{
    const jet = new THREE.Mesh(strand,syrup);
    const bead = new THREE.Mesh(drop,syrup);
    const wave = new THREE.Mesh(ring,ripple);
    for (const part of [jet,bead,wave]) {
      part.position.set(x,1.804,brewZ);
      root.add(part);
    }
    return {jet,bead,wave};
  });
  const smooth = THREE.MathUtils.smoothstep;
  let elapsed = 0, previous = -1, pressed = -1, first = true;
  function brew(dt,active,opening,selected,down,hover,day,shift) {
    const tapped = down>=0 && down!==pressed;
    if (first && !opening) elapsed=4600;
    if (!first && (tapped || previous>=0 && selected>=0 && selected!==previous && pressed<0)) elapsed=0;
    previous=selected;
    pressed=down;
    elapsed=active ? Math.min(4600,elapsed+dt) : 4600;
    const ignition = first ? smooth(elapsed,85,1080) : 1;
    const pressure = (.26*smooth(elapsed,320,970)+.74*smooth(elapsed,930,1540))*(1-smooth(elapsed,3480,4550));
    const pulse = .095*Math.sin(.031*elapsed)+.046*Math.sin(.054*elapsed);
    const bars = (9.05+pulse+.46*Math.exp(-((elapsed-1550)**2)/53000))*pressure;
    needle.rotation.z = .75*pi-1.5*pi*bars/16;
    bulb.emissiveIntensity = 2.9*ignition;
    dial.emissiveIntensity = .115*ignition;
    spill.opacity = (.19+.09*(1-day))*ignition;
    pane.shift.value = shift;
    pane.strength.value = .055+.098*day;
    for (let i=0;i<keys.length;i++) {
      const flash = first ? smooth(elapsed,120+i*125,480+i*125)*(1-smooth(elapsed,800+i*125,1300+i*125)) : 0;
      keys[i].userData.led.emissiveIntensity = i===selected || i===down ? 3.1 : i===hover ? 1.35 : .15*ignition+2.1*flash;
    }
    const fill = smooth(elapsed,1420,3610);
    surface.position.y = 1.368-(first ? .294 : .026)*(1-fill);
    surface.rotation.y = -.36*(1-fill);
    const blonde = smooth(elapsed,1450,3380);
    syrup.color.setRGB(.18+.48*blonde,.037+.17*blonde,.007+.027*blonde);
    ripple.opacity = .58*(1-smooth(elapsed,3510,3940));
    for (let i=0;i<outlets.length;i++) {
      const {jet,bead,wave} = outlets[i];
      const t = elapsed-1210-84*i;
      const head = smooth(t,0,210)**2, tail = smooth(t,2220,2400)**2;
      const reach = 1.804-surface.position.y;
      const width = (1+.066*Math.sin(t*.034)+.045*Math.sin(t*.071))*(1-.47*smooth(t,1850,2400));
      jet.visible = head>tail;
      if (jet.visible) {
        jet.position.y = 1.804-reach*tail;
        jet.scale.set(width,(reach+.004)*(head-tail),width);
      }
      bead.visible = t>-180 && t<2420;
      if (bead.visible) {
        const r = .034*smooth(t,-180,10)*(1-smooth(t,2300,2420));
        bead.position.y = 1.797-reach*head;
        bead.scale.set(r*(1+head),r*(1.35-.68*head),r*(1+head));
      }
      wave.visible = t>210 && ripple.opacity>0;
      if (wave.visible) {
        const radius = .036+.108*((t-210)%405)/405;
        wave.position.y = surface.position.y+.003;
        wave.scale.set(radius,.32,radius);
      }
    }
    if (elapsed>=4600) first=false;
    if (!first || elapsed>=3700) return 'idle';
    return elapsed<1210 ? 'grind' : 'extract';
  }
  return {root,keys,brew,needle,running:()=>elapsed<4600};
};
