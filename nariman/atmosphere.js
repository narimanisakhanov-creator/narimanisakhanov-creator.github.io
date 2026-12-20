// Local clock only. Keep the two twilight transitions gradual even if a tab
// has been asleep for several hours. No location, network or storage needed.
function cafeAtmosphere(stage) {
  const html=document.documentElement;
  const room=document.querySelector('.room');
  const face=document.querySelector('.portrait');
  const air=room.querySelector('.dust');
  let daylight, timer, enabled=false, present=false, pointerX=0, pointerY=0;
  function updateLight() {
    clearTimeout(timer);
    if(document.hidden) return;
    const date=new Date();
    const hour=date.getHours()+date.getMinutes()/60;
    const rise=Math.max(0,Math.min(1,(hour-5.5)/2.5,(20.5-hour)/3.5));
    const next=rise*rise*(3-2*rise);
    if(daylight!==next) {
      daylight=next;
      html.style.setProperty('--day',String(next));
      stage?.light(next);
    }
    timer=setTimeout(updateLight,(60-date.getSeconds())*1000);
  }
  document.addEventListener('visibilitychange',updateLight);
  updateLight();
  // Two depth planes, distributed deterministically to avoid a new composition on reload.
  const dust=document.createDocumentFragment();
  const count=matchMedia('(pointer:coarse)').matches ? 12 : 32;
  for(let i=0;i<count;i++) {
    const mote=document.createElement('i');
    mote.style.cssText=`left:${(i*67)%100}%;top:${(i*43)%97}%;width:${i%5===0?3:1.6}px;animation-delay:-${i*1.79}s;animation-duration:${9+i%8}s`;
    dust.appendChild(mote);
  }
  air.appendChild(dust);
  function shift(x,y) {
    face.style.setProperty('--px',String(x));
    face.style.setProperty('--py',String(y));
  }
  function point(e) {
    if(!present || !enabled || e.pointerType==='touch') return;
    pointerX=2*e.clientX/innerWidth-1;
    pointerY=2*e.clientY/innerHeight-1;
    shift(pointerX,pointerY);
  }
  document.addEventListener('pointermove',point,{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{
    pointerX=pointerY=0;
    shift(0,0);
  });
  return {
    get day(){return daylight;},
    update(moving,portrait,travel,digital) {
      enabled=moving;
      const show=portrait>0 && moving;
      if(present!==show) {
        present=show;
        shift(show?pointerX:0,show?pointerY:0);
      }
      if(show || !moving) face.style.setProperty('--drift',String(moving?travel:0));
      room.classList.toggle('quiet',!moving || digital>.95 || document.hidden);
    }
  };
}
