// Parametric orca. X runs from rostrum to flukes, Y is up, Z points toward the viewer.
(() => {
  const vertex = `#version 300 es
    in vec3 position;
    in vec3 normal;
    in float part;
    uniform vec4 pose; // stroke, roll, yaw, pitch
    uniform vec4 camera; // screen centre, scale, aspect
    uniform float energy;
    out vec3 local, n, view;
    flat out int region;
    mat2 rot(float a) { float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
    void main() {
      vec3 p=position, N=normal;
      local=p;
      region=int(part);
      float u=max(p.x+.32,0.)*.29;
      float phase=pose.x-2.4*u;
      float strength=.42+.35*energy;
      float bend=strength*u*u*sin(phase);
      float slope=.29*strength*(2.*u*sin(phase)-2.4*u*u*cos(phase));
      p.y+=bend;
      N.x-=slope*N.y;
      if (region==2) {
        float side=sign(p.z);
        mat2 sweep=rot(side*(.15*sin(pose.x-.4)+.16*energy));
        vec2 joint=vec2(-.34,.59*side);
        p.yz=joint+sweep*(p.yz-joint);
        N.yz=sweep*N.yz;
      }
      mat2 roll=rot(pose.y), yaw=rot(pose.z), pitch=rot(pose.w);
      p.yz=roll*p.yz; N.yz=roll*N.yz;
      p.xz=yaw*p.xz; N.xz=yaw*N.xz;
      p.xy=pitch*p.xy; N.xy=pitch*N.xy;
      n=N;
      view=vec3(-p.xy,10.-p.z);
      float w=1.-p.z*.10;
      gl_Position=vec4(camera.xy*w+p.xy*camera.z*vec2(1.,camera.w),-p.z*.12,w);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec3 local, n, view;
    flat in int region;
    uniform float energy;
    out vec4 color;
    float disk(vec2 uv, vec2 scale) {
      float d=length(uv/scale);
      float blur=max(.009,fwidth(d));
      return 1.-smoothstep(1.-blur,1.+blur,d);
    }
    float band(float y,float width) {return 1.-smoothstep(width,width+max(.003,fwidth(y)),abs(y));}
    void main() {
      vec3 N=normalize(n), V=normalize(view);
      if(dot(N,V)<0.) N=-N;
      vec3 p=local;
      float x=p.x,y=p.y,z=abs(p.z);
      float white=0.,grey=0.,crease=0.,eye=0.,iris=0.,spark=0.;
      if (region==0) {
        // Wrap the jaw into a narrow throat and a swept, pointed flank marking.
        float jaw=-.12-.13*smoothstep(-3.1,-2.05,x)+.09*exp(-pow(abs((x+1.97)*2.1),2.));
        float edge=jaw-.51*smoothstep(-1.85,-.55,x)+.22*smoothstep(.15,2.4,x);
        float flankY=-.69+.41*smoothstep(-.35,1.34,x)-.10*smoothstep(1.34,2.,x);
        float flankWidth=.19*(1.-smoothstep(.40,1.63,x))*smoothstep(-.94,-.18,x);
        white=1.-smoothstep(edge-.012,edge+.012,y);
        white=max(white, (1.-smoothstep(flankWidth,flankWidth+.012,abs(y-flankY)))*step(.001,flankWidth));
        white*=1.-smoothstep(1.04,1.9,x);
        float seam=jaw+.013+.025*cos((x+3.18)*3.4);
        crease=band(y-seam,.011)*(1.-smoothstep(-2.01,-1.89,x));
        vec2 marking=vec2(x+1.56,y-.165-.32*(x+1.56));
        marking.y+=.32*marking.x*marking.x;
        white=max(white,disk(marking,vec2(.49,.185)));
        vec2 e=vec2(x+2.139,y+.036);
        eye=disk(e,vec2(.073,.052));
        iris=disk(e,vec2(.041,.037))-disk(e,vec2(.025,.025));
        spark=disk(e-vec2(-.014,.016),vec2(.012));
        vec2 saddle=vec2(x-.81,y-.49+.40*(x-.81));
        grey=.54*disk(saddle,vec2(.61,.22))*smoothstep(.18,.56,x);
        grey*=smoothstep(.01,.27,z);
      } else if (region==3) {
        white=.76*smoothstep(.2,.8,-N.y)*smoothstep(2.6,3.06,x);
      }
      vec3 black=vec3(.022,.038,.068);
      vec3 milk=vec3(.94,.955,.934);
      vec3 base=mix(mix(black,vec3(.36,.43,.49),grey),milk,white);
      float facing=clamp(dot(N,V),0.,1.);
      float fresnel=pow(1.-facing,3.);
      vec3 R=reflect(-V,N);
      float sky=smoothstep(-.65,.76,N.y);
      vec3 sun=normalize(vec3(.48,.79,-.56));
      vec3 key=normalize(vec3(-.64,.72,.56));
      vec3 warm=mix(vec3(1.,.51,.23),vec3(.24,.91,.9),energy);
      float diff=max(0.,dot(N,key));
      vec3 col=base*(mix(vec3(.54,.65,.76),vec3(.86,.95,1.),sky)+.27*diff);
      col+=base*warm*(.46*max(0.,dot(N,sun))+.14*max(0.,-N.y));
      // Broad softboxes reflected on the wet skin, then a thin sunset rim.
      float top=exp(-pow(abs((R.y-.68)*4.),2.))*(.36+.64*smoothstep(-.75,.6,-R.x));
      float streak=exp(-pow(abs((R.y-.27-.14*R.x)*20.),2.))*(1.-smoothstep(.06,.68,R.x));
      float lip=exp(-pow(abs((R.y+.42)*13.),2.));
      float ripple=sin(x*14.+N.z*11.)*.012+sin(x*39.-N.y*17.)*.003;
      float reflection=exp(-pow(abs((R.y+.8+ripple)*31.),2.));
      vec3 env=vec3(.28,.50,.75)*(.20*top+.095*streak+.08*sky);
      env+=warm*(.24*lip+.12*top)*smoothstep(-.35,.78,R.x);
      env+=vec3(.16,.33,.41)*reflection*.22;
      env+=vec3(.73,.87,1.)*pow(max(dot(R,key),0.),56.)*.36;
      env+=warm*(pow(max(dot(R,sun),0.),12.)*.96+pow(max(dot(R,sun),0.),120.)*.8);
      col+=env*(1.-white*.68);
      col+=mix(vec3(.42,.80,.99),warm,smoothstep(-.15,.42,N.y+.3*N.x))*fresnel*.87;
      col=mix(col,vec3(.015,.022,.037),max(crease*.92,eye));
      col+=vec3(.58,.34,.15)*iris+spark*vec3(1.,.98,.88);
      color=vec4(col,1.);
    }`;

  // Smooth closed cross-sections. All surfaces share one indexed draw call.
  function mesh() {
    const vertices=[], indices=[];
    function loft(parts, rings, sides, id, point) {
      const start=vertices.length/7;
      const at=(i,j)=>start+Math.min(rings,Math.max(0,i))*sides+(j+sides)%sides;
      for(let i=0;i<=rings;i++) {
        const t=i/rings*(parts.length-1), k=Math.min(Math.floor(t),parts.length-2), u=t-k;
        const v=parts[k].map((b,d)=>{
          const a=parts[Math.max(k-1,0)][d], c=parts[k+1][d], e=parts[Math.min(k+2,parts.length-1)][d];
          return b+.5*u*(c-a+u*(2*a-5*b+4*c-e+u*(3*(b-c)+e-a)));
        });
        for(let j=0;j<sides;j++) {
          const angle=2*Math.PI*j/sides;
          vertices.push(...point(v,Math.cos(angle),Math.sin(angle)),0,0,0,id);
          if(i) indices.push(at(i-1,j),at(i,j),at(i,j+1),at(i-1,j),at(i,j+1),at(i-1,j+1));
        }
      }
      for(let i=0;i<=rings;i++) for(let j=0;j<sides;j++) {
        const a=7*at(i+1,j), b=7*at(i-1,j), c=7*at(i,j+1), d=7*at(i,j-1);
        const x=vertices[a]-vertices[b], y=vertices[a+1]-vertices[b+1], z=vertices[a+2]-vertices[b+2];
        const X=vertices[c]-vertices[d], Y=vertices[c+1]-vertices[d+1], Z=vertices[c+2]-vertices[d+2];
        const n=7*at(i,j)+3, nx=y*Z-z*Y, ny=z*X-x*Z, nz=x*Y-y*X;
        const length=Math.hypot(nx,ny,nz)||1;
        vertices[n]=nx/length;vertices[n+1]=ny/length;vertices[n+2]=nz/length;
      }
    }
    // Longitudinal stations: x, midline, vertical radius, half-beam.
    loft([[-3.14,-.095,.003,.003],[-3.11,-.08,.129,.19],[-2.98,-.055,.277,.36],
      [-2.75,.012,.438,.52],[-2.46,.06,.566,.645],[-2.07,.06,.681,.749],
      [-1.52,.012,.797,.846],[-.92,-.02,.845,.87],[-.32,-.01,.827,.825],
      [.25,.016,.745,.729],[.89,.016,.612,.57],[1.49,-.015,.465,.39],
      [2.05,-.04,.314,.223],[2.5,-.025,.197,.133],[2.80,.018,.125,.132],
      [3.08,.046,.069,.096],[3.17,.052,.003,.003]],144,88,0,
      ([x,y,h,r],c,s)=>[x,y+h*c,r*s]);
    // Dorsal fin: a thick root with a swept, tapered leading edge.
    loft([[.49,-.83,.77,.25],[.74,-.55,.47,.151],[.84,-.38,.29,.12],
      [1.12,-.17,.18,.081],[1.43,.03,.20,.052],[1.69,.258,.313,.021],
      [1.725,.317,.32,.002]],52,32,1,([y,a,b,h],c,s)=>[(a+b+(b-a)*c)/2,y,h*s]);
    for(const side of [-1,1]) {
      // Wide hydrodynamic pectorals, rolled outwards at their rounded tips.
      loft([[-.24,.49,-1.74,-1.01,.19],[-.46,.71,-1.71,-.94,.165],[-.73,.91,-1.47,-.72,.14],
        [-1.04,1.08,-1.19,-.45,.113],[-1.31,1.21,-.85,-.30,.079],[-1.465,1.27,-.55,-.31,.044],
        [-1.49,1.28,-.39,-.384,.002]],50,36,2,([y,z,a,b,h],c,s)=>[(a+b+(b-a)*c)/2,y+.08*c*(b-a),side*(z+h*s)]);
      // Paired flukes: a V notch at the centre, curved tips and twisted trailing edge.
      loft([[0,2.64,3.13,.024,.10],[.21,2.66,3.28,.01,.115],[.54,2.74,3.23,.035,.086],
        [.88,2.92,3.25,.134,.063],[1.18,3.17,3.4,.258,.038],[1.35,3.48,3.485,.324,.002]],44,32,3,
        ([z,a,b,y,h],c,s)=>[(a+b+(b-a)*c)/2,y+h*s+.105*z*c*(b-a),side*z]);
    }
    return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
  }

  window.createOrca = canvas => {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
    if(!gl) return null;
    const program=gl.createProgram();
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        return null;
      }
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      return null;
    }
    gl.useProgram(program);
    const {vertices,indices}=mesh();
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    for(const [name,size,offset] of [['position',3,0],['normal',3,12],['part',1,24]]) {
      const slot=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot,size,gl.FLOAT,false,28,offset);
    }
    gl.enable(gl.DEPTH_TEST);
    const pose=gl.getUniformLocation(program,'pose'),camera=gl.getUniformLocation(program,'camera'),energy=gl.getUniformLocation(program,'energy');
    const ease=x=>{const t=Math.max(0,Math.min(x,1));return t*t*(3-2*t)};
    return (p,time,portrait,tilt) => {
      const aspect=canvas.width/canvas.height;
      const pass=ease(p/.74),close=ease((p-.12)/.51),exit=ease((p-.41)/.36);
      const beat=time*1.35+pass*8.6;
      const pitch=-.11+.13*Math.sin(pass*5.6)+.025*Math.cos(beat);
      const roll=-.46-.11*Math.sin(pass*6.28)+.055*Math.cos(beat)+tilt*.17;
      const yaw=-.32-.55*Math.sin(pass*3.7)+.035*Math.sin(beat)+tilt*.18;
      const x=(portrait ? -.012 : .414)*(1-ease(p/.45))-.14*pass-2.35*exit;
      const y=(portrait ? -.015 : .065)+.13*Math.sin(pass*5.6)+.04*Math.sin(beat)+exit*.5;
      const scale=Math.min(portrait ? .249 : .137,.42/aspect)*(1+close*(portrait ? .76 : 1.36));
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(pose,beat,roll,yaw,pitch);
      gl.uniform4f(camera,x,y,scale,aspect);
      gl.uniform1f(energy,pass);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    };
  };
})();
