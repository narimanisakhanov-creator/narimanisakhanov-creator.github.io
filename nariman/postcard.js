// An illustrated overhead view keeps the souvenir independent of WebGL,
// remote assets and device pixel ratio. The milk texture is shared with the pour.
function paintCup(canvas, foam) {
  const c=canvas.getContext('2d');
  const size=canvas.width;
  c.clearRect(0,0,size,size);
  c.save();
  c.scale(size/800,size/800);
  c.translate(400,400);
  function disc(r,fill,x=0,y=0) {
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
  }
  function glaze(stops) {
    const g=c.createLinearGradient(-155,-270,138,260);
    for (const [stop,color] of stops) g.addColorStop(stop,color);
    return g;
  }
  function shadow(r,x,y) { c.shadowBlur=r*size/800;c.shadowOffsetX=x*size/800;c.shadowOffsetY=y*size/800;c.shadowColor='#080c09ab'; }
  function clear(){c.shadowColor='transparent';c.shadowBlur=c.shadowOffsetX=c.shadowOffsetY=0;}
  shadow(30,-7,26);
  disc(323,'#142d26');clear();
  disc(318,glaze([[0,'#66a18b'],[.38,'#0e5c4c'],[.89,'#01322f'],[1,'#267562']]));
  disc(314,'#f3c07d');
  disc(311,glaze([[0,'#0a4239'],[.6,'#275e50'],[.9,'#348973'],[1,'#1c5547']]));
  disc(286,glaze([[0,'#06362f'],[.65,'#145348'],[1,'#2c7260']]));
  c.strokeStyle='#e2ffe22b';c.lineWidth=2;c.stroke();
  // The handle shadow and rim must agree with the simulated window in the room.
  const porcelain=glaze([[0,'#fffbea'],[.48,'#fbeacb'],[.86,'#fff5dc'],[1,'#bca889']]);
  shadow(26,-15,17);
  c.save();c.rotate(.32);c.beginPath();c.ellipse(224,0,61,34,0,0,Math.PI*2);c.strokeStyle=porcelain;c.lineWidth=26;c.stroke();c.restore();
  disc(223,'#a69877');clear();
  disc(219,porcelain);disc(203,'#ceb392');disc(201,'#611f0d');
  c.save();c.beginPath();c.arc(0,0,200,0,2*Math.PI);c.clip();c.drawImage(foam,-201,-201,402,402);
  const edge=c.createRadialGradient(0,0,153,0,0,201);edge.addColorStop(0,'#45230700');edge.addColorStop(.9,'#44230514');edge.addColorStop(1,'#4419068a');disc(201,edge);c.restore();
  c.lineWidth=3;c.beginPath();c.arc(0,0,212,3.8,5.9);c.strokeStyle='#fffef6';c.stroke();
  for(const [x,y,a] of [[-244,75,.22],[-212,133,-.48],[-196,174,1.05]]) {
    c.save();c.translate(x,y);c.rotate(a);shadow(9,-3,6);
    const bean=c.createLinearGradient(-16,0,16,0);
    bean.addColorStop(0,'#351609');bean.addColorStop(.33,'#965938');bean.addColorStop(.5,'#4e220b');bean.addColorStop(.8,'#814221');bean.addColorStop(1,'#2e1507');
    c.beginPath();c.ellipse(0,0,15,23,0,0,Math.PI*2);c.fillStyle=bean;c.fill();clear();
    c.beginPath();c.moveTo(0,-22);c.bezierCurveTo(-9,-7,10,8,1,22);c.strokeStyle='#250f05';c.stroke();c.restore();
  }
  c.restore();
}

function createPostcard(dialog) {
  const canvas=dialog.querySelector('canvas'), link=dialog.querySelector('a'), status=dialog.querySelector('[role=status]');
  const cup=document.createElement('canvas');cup.width=cup.height=960;
  const c=canvas.getContext('2d');
  const artNames={rosetta:'Розетта',heart:'Сердце',tulip:'Тюльпан'};
  let url, generation=0;
  function release() {
    generation++;
    if(url) URL.revokeObjectURL(url);
    url=null;
    link.removeAttribute('href');
    link.hidden=true;
  }
  // The queued close event can belong to a previous visit to the dialog.
  dialog.addEventListener('close',()=>{if(!dialog.open) release();});
  return async function show(name,design,foam,day) {
    release();
    const request=generation;
    const line=name ? `${name},` : 'Привет!';
    canvas.setAttribute('aria-label',`${line} этот кофе для тебя. ${artNames[design]} на молочной пенке. Нариман Исаханов.`);
    canvas.hidden=true;
    status.textContent='Подписываю открытку…';
    dialog.showModal();
    await document.fonts.ready;
    if(request!==generation) return;
    const golden=day>.48;
    const wash=c.createLinearGradient(0,0,930,1350);
    wash.addColorStop(0,golden?'#31584b':'#142d2b');wash.addColorStop(.52,golden?'#123e35':'#0a2421');wash.addColorStop(1,'#091715');
    c.fillStyle=wash;c.fillRect(0,0,1080,1350);
    const window=c.createRadialGradient(900,75,7,880,50,912);
    window.addColorStop(0,golden?'#ffd49685':'#e5af7036');window.addColorStop(1,'#ffb45700');
    c.fillStyle=window;c.fillRect(0,0,1080,1350);
    c.lineWidth=2;c.strokeStyle='#eac38292';c.strokeRect(36,36,1008,1278);
    c.save();c.translate(540,687);
    for(let i=0;i<96;i++) {
      c.rotate(Math.PI/48);c.fillStyle='#ffcb8659';c.fillRect(405,-1,i%4?8:26,2);
    }
    c.restore();
    paintCup(cup,foam);
    c.drawImage(cup,60,207);
    function text(value,font,y,color,maxWidth=900) {
      c.font=font;c.fillStyle=color;c.textAlign='center';c.fillText(value,540,y,maxWidth);
    }
    c.font='600 106px Caveat';
    const size=Math.max(42,Math.min(106,Math.floor(106*910/c.measureText(line).width)));
    text(line,`600 ${size}px Caveat`,152,'#ffd092');
    text(name?'этот кофе для тебя.':'Этот кофе для тебя.','500 68px Literata',245,'#fff4dd');
    text('Спасибо за компанию!','500 36px Manrope',1156,'#f3e5ce');
    text('Нариман Исаханов','600 63px Caveat',1244,'#ffd092');
    canvas.hidden=false;
    canvas.toBlob(blob=>{
      if(request!==generation) return;
      if(!blob){status.textContent='Не удалось создать PNG. Закрой открытку и попробуй снова.';return;}
      status.textContent='';
      url=URL.createObjectURL(blob);
      link.href=url;link.hidden=false;
    },'image/png');
  };
}
