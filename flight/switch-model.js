(() => {
  'use strict';

  const vertex = `#version 300 es
    layout(location=0) in vec4 position; // xyz, travel weight
    layout(location=1) in vec3 normal;
    layout(location=2) in vec4 finish;   // face, housing, light pipe, occlusion
    uniform mat3 rotation;
    uniform vec4 frame;                 // clip-space center and scale
    uniform float travel;
    out vec3 n;
    out vec3 local;
    out vec4 surface;
    void main() {
      local = position.xyz;
      vec3 view = rotation * (local - vec3(0., 0., travel * position.w));
      n = rotation * normal;
      surface = finish;
      gl_Position = vec4(frame.xy + frame.zw * view.xy, -view.z, 1.);
    }`;

  const fragment = `#version 300 es
    precision highp float;
    in vec3 n;
    in vec3 local;
    in vec4 surface;
    uniform int key;
    uniform vec3 face, skirt, ink;
    uniform float glow;
    out vec4 color;

    float segment(vec2 p, vec2 a, vec2 b) {
      vec2 v = b - a;
      return length(p - a - v * clamp(dot(p - a, v) / dot(v, v), 0., 1.));
    }

    // Signed distance to the strokes, in the unprojected keys/*.svg mark coordinates.
    float legend(vec2 p) {
      if (key == 0) {
        float row = step(28.5, abs(p.y));
        p = vec2(p.x * (1. - 2. * row), abs(p.y) - 57. * row);
        float knob = length(p - vec2(37., 0.));
        float track = length(vec2(max(abs(p.x) - 78., 0.), p.y));
        return min(abs(knob - 17.), max(track, 18. - knob)) - 7.5;
      }
      if (key == 1) {
        float arrow = segment(vec2(p.x, abs(p.y)), vec2(-4., 0.), vec2(-64., 60.));
        return min(arrow, segment(p, vec2(22., 60.), vec2(85., 60.))) - 12.;
      }
      if (key == 2) {
        vec2 q = abs(p) - vec2(61., 48.);
        float border = abs(length(max(q, vec2(0.))) + min(max(q.x, q.y), 0.) - 17.);
        float rows = max(abs(abs(p.y + 2.) - 22.), abs(p.x) - 78.);
        float column = max(abs(p.x + 21.), abs(p.y - 20.5) - 44.5);
        return min(border, min(rows, column)) - 7.5;
      }
      float lens = abs(length(p + vec2(12., 10.)) - 62.) - 8.5;
      float handle = segment(p, vec2(34., 34.), vec2(79., 77.)) - 11.5;
      float code = min(segment(p, vec2(-36., -33.), vec2(4., -33.)),
                   min(segment(p, vec2(-19., -10.), vec2(16., -10.)),
                       segment(p, vec2(-36., 13.), vec2(-8., 13.))));
      return min(min(lens, handle), code - 6.);
    }

    void main() {
      vec3 N = normalize(n);
      float top = surface.x, housing = surface.y;
      vec3 led = mix(vec3(.29, 1., .93), face, .18);
      vec3 plastic = mix(skirt, face, top);
      vec3 base = mix(plastic, vec3(.085, .124, .182), housing);
      float diffuse = max(dot(N, vec3(-.44, .68, .59)), 0.);
      float edge = 1. - clamp(N.z, 0., 1.);
      float sheen = pow(max(dot(N, vec3(-.28, .45, .848)), 0.), 26.);
      float strip = pow(max(dot(N, vec3(.89, .14, .433)), 0.), 42.);
      float bowl = smoothstep(.203, .228, local.z) * top;
      vec3 rgb = base * (.62 + .37 * diffuse + .08 * N.y + .11 * bowl);
      rgb += vec3(1., .93, .78) * sheen * mix(.37, .075, top);
      rgb += vec3(.68, .89, 1.) * (strip * .32 + .26 * edge * edge);
      rgb *= surface.w;
      rgb += led * surface.z * (.68 + .57 * glow);
      rgb += face * glow * (.04 + .14 * edge) * (1. - housing);

      vec2 p = local.xy * vec2(380., -380.);
      float aa = max(.35, .39 * length(fwidth(p)));
      if (top > .99) {
        float d = legend(p);
        float mark = 1. - smoothstep(-aa, aa, d);
        float lip = 1. - smoothstep(2. - aa, 2. + aa, d);
        rgb = mix(rgb, vec3(1., .99, .94), .43 * lip);
        rgb = mix(rgb, ink * (.85 + .15 * diffuse) + glow * led * .085, mark);
      }
      color = vec4(rgb, 1.);
    }`;

  // Resolve the opaque key over transparent black, then fade the entire layer.
  // Bilinear taps extend slightly past the central 2x2 samples to soften the
  // subpixel steps of long, nearly horizontal light pipes without blurring type.
  const layerVertex = `#version 300 es
    uniform vec2 extent;
    out vec2 pixel;
    void main() {
      vec2 uv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
      pixel = uv * extent;
      gl_Position = vec4(uv * 2. - 1., 0., 1.);
    }`;
  const layerFragment = `#version 300 es
    precision highp float;
    uniform sampler2D layer;
    uniform vec2 extent;
    uniform float alpha;
    in vec2 pixel;
    out vec4 color;
    vec4 tap(vec2 offset) {
      vec2 p = clamp(pixel + offset, vec2(.5), extent - .5);
      return texture(layer, p / vec2(textureSize(layer, 0)));
    }
    void main() {
      vec2 a = vec2(.64, .24), b = vec2(-.24, .64);
      color = (tap(a) + tap(-a) + tap(b) + tap(-b)) * (.25 * alpha);
    }`;

  // Nested rounded squares, wound counterclockwise from the dish to the foot.
  // The sleeve alone shortens; the keycap and the lower housing stay rigid.
  function buildMesh(gl) {
    const vertices = [], indices = [];
    const steps = 10, count = 4 * (steps + 1), stride = 11;
    let previous = 0;
    vertices.push(0, 0, .203, 1, 0, 0, 1, 1, 0, 0, 1);

    function ring(half, radius, z, slope, moves, top, housing, light, ao) {
      const start = vertices.length / stride;
      const angle = slope * Math.PI / 180;
      const radial = Math.cos(angle), up = Math.sin(angle);
      for (let i = 0; i < count; i++) {
        const corner = Math.floor(i / (steps + 1));
        const a = (corner + (i % (steps + 1)) / steps) * Math.PI / 2;
        const x = Math.cos(a), y = Math.sin(a);
        const dx = (corner === 0 || corner === 3 ? 1 : -1) * (half - radius);
        const dy = (corner < 2 ? 1 : -1) * (half - radius);
        vertices.push(dx + radius * x, dy + radius * y, z, moves,
          radial * x, radial * y, up, top, housing, light, ao);
        const j = (i + 1) % count;
        if (previous === 0) {
          indices.push(0, start + i, start + j);
        } else {
          indices.push(previous + i, start + i, start + j,
                       previous + i, start + j, previous + j);
        }
      }
      previous = start;
    }

    // Half-width, corner radius, height, normal elevation, movement and finish.
    for (let i = 1; i <= 6; i++) {
      const t = i / 6;
      ring(.333*t, .074*t, .203 + .025*t*t, 90 + 8*t, 1, 1, 0, 0, 1);
    }
    ring(.345, .080,  .229,  86, 1, 1,   0,   0,    1);
    ring(.358, .086,  .226,  66, 1, .95, 0,   0,    1);
    ring(.370, .091,  .217,  43, 1, .75, 0,   0,    1);
    ring(.379, .094,  .202,  22, 1, .43, 0,   0,    1);
    ring(.411, .101,  .089,  14, 1, .14, 0,   0,    1);
    ring(.421, .104,  .046,   7, 1, .04, 0,   .02, .94);
    ring(.420, .102,  .033, -26, 1, 0,   0,   .06, .85);
    ring(.411, .096,  .024, -65, 1, 0,   .2,  .12, .70);
    ring(.393, .086,  .021, -90, 1, 0,   .6,  .18, .50);
    ring(.367, .079,  .021, -90, 1, 0,   1,   .12, .38);
    ring(.367, .079,  .015,   0, 1, 0,   1,   .08, .42);
    ring(.367, .079, -.063,   0, 0, 0,   1,   .28, .72);
    ring(.395, .089, -.063,  90, 0, 0,   1,   .52, .78);
    ring(.404, .094, -.070,  34, 0, 0,   1,   1,    1);
    ring(.405, .095, -.082,   0, 0, 0,   1,   .96,  1);
    ring(.405, .095, -.086,   0, 0, 0,   1,   .17, .70);
    ring(.417, .103, -.094,  47, 0, 0,   1,   .08,  1);
    ring(.421, .105, -.103,   8, 0, 0,   1,   0,    1);
    ring(.420, .104, -.132, -10, 0, 0,   1,   0,   .84);
    ring(.410, .097, -.146, -53, 0, 0,   1,   0,   .72);
    ring(.392, .088, -.150, -90, 0, 0,   1,   0,   .65);
    const bottom = vertices.length / stride;
    vertices.push(0, 0, -.150, 0, 0, 0, -1, 0, 1, 0, .65);
    for (let i = 0; i < count; i++) {
      indices.push(bottom, previous + (i + 1) % count, previous + i);
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    for (const [location, size, offset] of [[0, 4, 0], [1, 3, 4], [2, 4, 7]]) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, offset * 4);
    }
    gl.bindVertexArray(null);
    return { vao, count: indices.length };
  }

  function link(gl, vertex, fragment) {
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        gl.deleteProgram(program);
        return null;
      }
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return null;
    }

    return program;
  }

  window.createSwitchModel = gl => {
    const program = link(gl, vertex, fragment);
    if (!program) return null;
    const resolve = link(gl, layerVertex, layerFragment);
    if (!resolve) {
      gl.deleteProgram(program);
      return null;
    }
    // One reusable tile for every pose. Cap scratch space even on high-DPI screens.
    const side = 768;
    const tile = gl.createFramebuffer();
    const layer = gl.createTexture();
    const depth = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, tile);
    gl.bindTexture(gl.TEXTURE_2D, layer);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, side, side);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, layer, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, side, side);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!complete) {
      gl.deleteFramebuffer(tile);
      gl.deleteRenderbuffer(depth);
      gl.deleteTexture(layer);
      gl.deleteProgram(program);
      gl.deleteProgram(resolve);
      return null;
    }
    const extent = gl.getUniformLocation(resolve, 'extent');
    const opacity = gl.getUniformLocation(resolve, 'alpha');
    const { vao, count } = buildMesh(gl);
    const u = {};
    for (const name of ['rotation', 'frame', 'travel', 'key', 'face', 'skirt', 'ink', 'glow']) {
      u[name] = gl.getUniformLocation(program, name);
    }
    const palette = [
      [0x92e0c8, 0x378681, 0x142b32],
      [0xffb777, 0xbe5c35, 0x35232a],
      [0xa2ccff, 0x4669ac, 0x162747],
      [0xd4b8ff, 0x7752a9, 0x281c45]
    ];
    function tint(location, hex) {
      gl.uniform3f(location, (hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
    }
    const rotation = new Float32Array(9);
    gl.enable(gl.CULL_FACE);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    return function draw(index, cx, cy, size, pitch, yaw, roll, press, glow, alpha) {
      if (alpha <= 0 || size <= 0) return;
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
      const cr = Math.cos(roll), sr = Math.sin(roll);
      // Column-major Rz(-roll) Ry(yaw) Rx(-pitch); +Y up, +Z toward the viewer.
      rotation[0] = cr * cyaw;
      rotation[1] = -sr * cyaw;
      rotation[2] = -syaw;
      rotation[3] = sr * cp - cr * syaw * sp;
      rotation[4] = cr * cp + sr * syaw * sp;
      rotation[5] = -cyaw * sp;
      rotation[6] = cr * syaw * cp + sr * sp;
      rotation[7] = cr * sp - sr * syaw * cp;
      rotation[8] = cyaw * cp;
      // Project the mesh bounds, not its center, onto the output pixel grid.
      // Fractional motion stays in the vertex transform, including during a press.
      const rx = size * (.421 * (Math.abs(rotation[0]) + Math.abs(rotation[3])) + .229 * Math.abs(rotation[6]));
      const ry = size * (.421 * (Math.abs(rotation[1]) + Math.abs(rotation[4])) + .229 * Math.abs(rotation[7]));
      const left = Math.max(0, Math.floor(cx - rx) - 1);
      const top = Math.max(0, Math.floor(cy - ry) - 1);
      const width = Math.min(gl.drawingBufferWidth, Math.ceil(cx + rx) + 1) - left;
      const height = Math.min(gl.drawingBufferHeight, Math.ceil(cy + ry) + 1) - top;
      if (width <= 0 || height <= 0) return;
      const w = Math.min(side, width * 2), h = Math.min(side, height * 2);
      gl.bindFramebuffer(gl.FRAMEBUFFER, tile);
      gl.viewport(0, 0, w, h);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.SCISSOR_TEST);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniformMatrix3fv(u.rotation, false, rotation);
      gl.uniform4f(u.frame, (cx - left) * 2 / width - 1, 1 - (cy - top) * 2 / height,
                   size * 2 / width, size * 2 / height);
      gl.uniform1f(u.travel, press * .072);
      gl.uniform1f(u.glow, glow);
      gl.uniform1i(u.key, index);
      const colors = palette[index];
      tint(u.face, colors[0]);
      tint(u.skirt, colors[1]);
      tint(u.ink, colors[2]);

      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(left, gl.drawingBufferHeight - top - height, width, height);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.useProgram(resolve);
      gl.bindVertexArray(null);
      gl.uniform2f(extent, w, h);
      gl.uniform1f(opacity, alpha);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  };
})();
