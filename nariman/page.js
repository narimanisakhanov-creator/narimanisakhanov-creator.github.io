(() => {
  const html = document.documentElement;
  const about = document.querySelector('#about');
  const story = document.querySelector('#story');
  const projects = document.querySelector('#projects');
  const finale = document.querySelector('#latte');
  const machine = document.querySelector('#machine');
  const motion = document.querySelector('#motion');
  const frame = machine.parentElement;
  const room = document.querySelector('.room');
  const portrait = about.querySelector('.portrait');
  const header = document.querySelector('header');
  const hero = document.querySelector('.hero');
  const sections = [hero,about,story,projects,finale];
  const panels = sections.map(section=>({section,copy:section.querySelector('.copy'),start:0,top:0,offset:0,clip:0}));
  const narrowTouch = matchMedia('(pointer:coarse) and (max-height:600px)');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const order = document.querySelector('#order');
  const guest = document.querySelector('#guest');
  const replay = document.querySelector('#replay');
  const dedication = document.querySelector('.hand');
  const photos = document.querySelector('.photos');
  const sound = document.querySelector('#sound');
  const audio = window.createCafeAudio?.(sound,machine);
  const designs = document.querySelector('.designs');
  const gift = document.querySelector('#souvenir');
  const still = document.querySelector('#still-cup');
  const memory = document.querySelector('#memory');
  const makeCard = window.createPostcard?.(document.querySelector('#postcard'));
  let design = 'rosetta';
  photos.disabled = false;
  photos.addEventListener('click',()=>{audio?.click();photos.classList.toggle('flipped');});
  let moving = !media.matches, position = -1, finish = 0, journey = 0;
  let mobile, handheld, dockHeight, crop, intro, end, projectTop, finalTop, barHeight, travel;
  let view, cameraY=0, targetY=0, lastTime=0, followFrame=0, sceneEdge=0;

  function group(section, property) {
    const controls = section.querySelector('.choices');
    const buttons = [...controls.querySelectorAll('button')];
    const chapters = [...section.querySelectorAll('article')];
    let index = 0;
    function show(i, focus=false) {
      controls.parentElement.style.setProperty('--from',index>i ? '-21px' : '21px');
      index = i;
      if (property) room.style.setProperty(property,String(i));
      chapters.forEach((chapter,j) => {
        chapter.hidden = index !== j;
        buttons[j].setAttribute('aria-pressed',String(j===index));
      });
      if (focus) buttons[i].focus({preventScroll:true});
    }
    function select(i, focus) {
      audio?.click();
      show(i,focus);
      if (Math.abs(section.getBoundingClientRect().top)>2) section.scrollIntoView({block:'start'});
      sync(true);
    }
    buttons.forEach((button,i) => {
      button.addEventListener('click',()=>select(i));
      button.addEventListener('keydown',e => {
        const target = {ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];
        if (target===undefined) return;
        e.preventDefault();
        select(target,true);
      });
    });
    section.querySelectorAll('.next').forEach((link,i) => {
      link.hidden = false;
      link.addEventListener('click',()=>select(i+1,true));
    });
    controls.hidden = false;
    show(0);
    return {get index(){return index;}, select};
  }
  const historyGroup = group(story,'--chapter');
  const work = group(projects);
  const stage = window.createStage?.(machine,historyGroup.select);
  const atmosphere = window.cafeAtmosphere?.(stage);
  const stories = {
    dial:['По другую сторону стола','На одном конкурсе бариста я помогал участникам как организатор. Через год меня позвали в жюри. Сам удивился, как приятно оказалось это маленькое повышение.','nariman.webp'],
    bean:['Кубок за авторский напиток','Я устроил для своей команды конкурс по продажам авторских напитков. И вот за что люблю такие поездки: приезжаешь в магазин не с проверкой, а вручать кубок.','team.webp']
  };
  for(const dialog of document.querySelectorAll('dialog')) {
    dialog.querySelector('.close-dialog').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog) return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
    });
  }
  const backupStories = document.querySelectorAll('.still-story');
  function staticStories(show) {
    for (const button of backupStories) button.hidden=!show;
  }
  staticStories(!stage);
  const canvas = machine.querySelector('canvas');
  canvas.addEventListener('webglcontextlost',()=>staticStories(true));
  canvas.addEventListener('webglcontextrestored',()=>staticStories(false));
  for(const button of document.querySelectorAll('[data-story]')) {
    button.addEventListener('click',()=>{
      const [heading,text,src]=stories[button.dataset.story];
      memory.querySelector('h2').textContent=heading;
      memory.querySelector('p').textContent=text;
      memory.querySelector('img').src=src;
      audio?.click();
      memory.showModal();
    });
  }
  if(window.showDemo) for(const button of projects.querySelectorAll('[data-demo]')) {
    button.hidden=false;
    button.addEventListener('click',()=>{audio?.click();window.showDemo(button.dataset.demo);});
  }
  function sign() {
    const name = guest.value.trim().replace(/\s+/gu,' ');
    dedication.textContent = name ? `${name}, этот кофе для тебя.` : 'Этот кофе для тебя.';
    guest.value = name;
    return name;
  }
  function foam() {
    if(stage) return stage.foam();
    const texture=document.createElement('canvas');
    texture.width=texture.height=512;
    window.drawFoam(texture,design);
    return texture;
  }
  function pour() {
    sign();
    guest.blur();
    if (Math.abs(finale.getBoundingClientRect().top)>2) finale.scrollIntoView({block:'start'});
    if(stage) stage.replay(design);
    else if(!designs.hidden) {
      paintCup(still,foam());
      still.hidden=false;
    }
  }
  if(window.drawFoam && window.paintCup) {
    const styles=[...designs.querySelectorAll('button')];
    designs.hidden=false;
    for (const [i,button] of styles.entries()) {
      button.addEventListener('click',()=>{
        audio?.click();
        design=button.dataset.design;
        styles.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
        pour();
      });
      button.addEventListener('keydown',e=>{
        const to={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];
        if(to===undefined) return;
        e.preventDefault();styles[to].focus({preventScroll:true});styles[to].click();
      });
    }
    gift.hidden=!makeCard;
    gift.addEventListener('click',()=>{audio?.click();makeCard(sign(),design,foam(),atmosphere?.day);});
  }
  order.hidden = false;
  order.addEventListener('submit',e=>{e.preventDefault();audio?.click();pour();});
  const clamp=value=>Math.min(1,Math.max(0,value));
  function ease(t) { return moving ? t*t*(3-2*t) : Number(t>=.5); }
  const range = (v,a,b)=>ease(clamp((v-a)/(b-a)));
  // Text and hit testing follow the real scroll position, never a virtual scroller.
  // Only the lens has inertia; all transforms are reversible functions of distance.
  function placeText(scroll,trim,lift) {
    const exit=Math.min(0,finalTop-scroll);
    frame.style.setProperty('--exit',`${exit}px`);
    sceneEdge=barHeight+dockHeight+crop-trim+lift+exit;
    const edge=scroll+sceneEdge;
    for(const panel of panels) {
      const {copy,start,top}=panel;
      const distance=start-scroll;
      const incoming=distance>0 && moving ? range(distance,0,view*.49) : 0;
      const offset=-Math.round(incoming*view*.092);
      const clip=start===finalTop ? 0 : Math.max(0,Math.min(Math.round(edge-top-offset),view*2));
      if(panel.clip!==clip) {
        copy.style.clipPath=clip ? `inset(${clip}px -12px 0)` : '';
        panel.clip=clip;
      }
      if(panel.offset!==offset) {
        copy.style.translate=offset ? `0 ${offset}px` : '';
        panel.offset=offset;
      }
    }
  }
  function render(scroll,force=false) {
    const t=clamp(scroll/intro);
    const approach=range(scroll,end-travel,end);
    const next=.32*(handheld && moving ? t : ease(t))+.68*approach;
    const progress=clamp((scroll-projectTop+travel)/travel);
    // Spread the narrow rim-to-foam passage over more of the phone's swipe.
    const dive=handheld && moving ? .72*progress+.28*ease(progress) : ease(progress);
    const out=range(scroll,finalTop-travel,finalTop);
    const trim=crop*approach*(1-range(dive,0,.48));
    const stacked=mobile && crop>0;
    const phase=t+approach+progress+out;
    const beat=stacked && moving && !Number.isInteger(phase) ? Math.sin(Math.PI*phase)**2 : 0;
    const lift=beat*Math.min(view*.115,96);
    if(stacked) placeText(targetY,trim,lift);
    if(!force && position===next && finish===out && journey===dive) return;
    position=next;
    finish=out;
    journey=dive;
    const paper=moving ? range(t,handheld ? .32 : .21,.77)*(1-range(approach,0,.62)) : Number(t>=.5 && !approach);
    const dark=range(dive,.41,.81)*(1-range(out,.15,.68));
    const face=handheld ? range(paper,.18,.84) : range(paper,.38,1);
    html.classList.toggle('serving',out>=.5);
    html.classList.toggle('mapping',dive>=.52 && out<.5);
    room.style.setProperty('--zoom',next);
    room.style.setProperty('--finish',out);
    room.style.setProperty('--dark',dark);
    portrait.style.opacity=face;
    portrait.style.transform=`translate3d(0,${lift+(1-face)*view*.04}px,0) scale(${.93+face*.07+beat*.09})`;
    atmosphere?.update(moving,paper,t-1+approach,dark);
    header.style.setProperty('--header-opacity',String(Math.min(1,t*5)));
    header.style.setProperty('--read',String(clamp(scroll/finalTop)));
    frame.style.setProperty('--trim',`${trim}px`);
    frame.style.setProperty('--lift',`${lift}px`);
    frame.style.setProperty('--cover',range(dive,.435,.52)*(1-range(dive,.52,.62)));
    if(stacked) {
      const swirl=range(out,.15,.53)*(1-range(out,.53,.74));
      frame.style.setProperty('--swirl',swirl);
      if(swirl) frame.style.setProperty('--turn',out);
    } else frame.style.removeProperty('--swirl');
    frame.style.visibility=paper>=.66 ? 'hidden' : '';
    machine.style.opacity=(1-range(paper,handheld ? .18 : 0,.66))*clamp(Math.abs(out-.5)*3.1);
    const scale=1+Math.min(out,1-out)*.39+beat*(dive>0 && dive<1 ? .23 : .12);
    machine.style.transform=scale===1 ? '' : `scale(${scale})`;
    if(!stage) {
      const zoom=handheld && moving ? (next*.2+Math.sin(dive*Math.PI)*.38)*(1-out) : 0;
      machine.style.setProperty('--still-zoom',String(1+zoom));
    }
    stage?.update(position,position>.5 ? historyGroup.index : -1,moving,finish,journey,work.index,trim);
  }
  function follow(now) {
    followFrame=0;
    const dt=lastTime ? Math.max(1,Math.min(40,now-lastTime)) : 16;
    lastTime=now;
    const delta=targetY-cameraY;
    // A long fling accelerates the camera instead of snapping to a later chapter.
    const distance=Math.abs(delta);
    const limit=(view/285+Math.max(0,distance-view*.46)/122)*dt;
    const step=Math.min(limit,distance*(1-Math.exp(-dt/58))+dt*.21);
    cameraY+=Math.sign(delta)*Math.min(distance,step);
    if(Math.abs(targetY-cameraY)<.75) {
      cameraY=targetY;
      lastTime=0;
    } else followFrame=requestAnimationFrame(follow);
    render(cameraY);
  }
  function sync(force=false) {
    targetY=Math.max(0,document.scrollingElement.scrollTop);
    if(!force && moving && handheld && Math.min(cameraY,targetY)<finalTop) {
      if(!followFrame) followFrame=requestAnimationFrame(follow);
      return;
    }
    cancelAnimationFrame(followFrame);
    followFrame=lastTime=0;
    cameraY=targetY;
    render(targetY,force);
  }
  function layout() {
    mobile=!!getComputedStyle(html).getPropertyValue('--dock');
    handheld=mobile || narrowTouch.matches;
    dockHeight=mobile ? parseFloat(getComputedStyle(frame,'::before').height) : 0;
    crop=mobile ? Math.max(0,machine.clientHeight-dockHeight) : 0;
    intro=about.offsetTop;
    end=story.offsetTop;
    projectTop=projects.offsetTop;
    finalTop=finale.offsetTop;
    barHeight=header.offsetHeight;
    view=Math.min(intro,html.clientHeight);
    travel=view*(handheld ? .98 : .87);
    for(const panel of panels) {
      panel.start=panel.section.offsetTop;
      panel.top=panel.start+parseFloat(getComputedStyle(panel.section).paddingTop);
    }
    if(!crop) {
      for(const panel of panels) {
        panel.copy.style.clipPath='';
        panel.copy.style.translate='';
        panel.clip=panel.offset=0;
      }
      frame.style.removeProperty('--exit');
    }
    stage?.resize(mobile,dockHeight);
    sync(true);
  }
  function setMotion(value) {
    moving = value;
    html.dataset.motion = moving ? 'on' : 'off';
    motion.setAttribute('aria-checked',String(moving));
    motion.hidden = false;
    motion.title = moving ? 'Отключить анимацию' : 'Включить анимацию';
    replay.textContent = moving && stage ? 'Налить ещё' : 'Подписать';
    sync(true);
  }
  motion.addEventListener('click',()=>{audio?.click();setMotion(!moving);});
  media.addEventListener('change',()=>setMotion(!media.matches));
  document.addEventListener('scroll',()=>sync(),{passive:true});
  document.addEventListener('visibilitychange',()=>sync(true));
  // Native focus scrolling does not account for the clipped part under the fixed model.
  document.addEventListener('focusin',({target})=>{
    if (!mobile || !crop || !target.matches(':focus-visible') || !target.closest('main .copy')) return;
    // Reserve room for the expanding stage even when tabbing backwards across chapters.
    const top=target.getBoundingClientRect().top;
    const clearance=Math.max(sceneEdge,barHeight+dockHeight+crop+Math.min(view*.115,96))+8;
    if(top<clearance) {
      window.scrollBy({top:top-clearance,behavior:'instant'});
      sync(true);
    }
  });
  const sizes = new ResizeObserver(layout);
  for (const element of [machine,hero,about,story,projects]) sizes.observe(element);
  layout();
  setMotion(moving);
})();
