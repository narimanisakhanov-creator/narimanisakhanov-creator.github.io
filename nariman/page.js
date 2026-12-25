(() => {
  const html = document.documentElement;
  const about = document.querySelector('#about');
  const story = document.querySelector('#story');
  const projects = document.querySelector('#projects');
  const finale = document.querySelector('#latte');
  const machine = document.querySelector('#machine');
  const frame = machine.parentElement;
  const room = document.querySelector('.room');
  const portrait = about.querySelector('.portrait');
  const header = document.querySelector('header');
  const hero = document.querySelector('.hero');
  const sections = [hero,about,story,projects,finale];
  const panels = sections.map(section=>({section,copy:section.querySelector('.copy'),top:0,clip:0}));
  const narrowTouch = matchMedia('(pointer:coarse) and (max-height:600px)');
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
  let position = -1, finish = 0, journey = 0;
  let mobile, handheld, dockHeight, crop, intro, end, projectTop, finalTop, barHeight, travel;
  let view, cameraY=0, targetY=0, lastTime=0, followFrame=0, sceneEdge=0;

  function group(section, property) {
    const controls = section.querySelector('.choices');
    const buttons = [...controls.querySelectorAll('button')];
    const chapters = [...section.querySelectorAll('article')];
    const onward = section.querySelector('.story-links .primary');
    const step = document.createElement('button');
    step.type = 'button';
    step.className = 'primary step';
    const label = document.createTextNode('');
    step.append(label, onward.querySelector('svg').cloneNode(true));
    onward.before(step);
    let index = 0;
    function show(i, focus=false) {
      controls.parentElement.style.setProperty('--from',index>i ? '-21px' : '21px');
      index = i;
      if (property) room.style.setProperty(property,String(i));
      chapters.forEach((chapter,j) => {
        chapter.hidden = index !== j;
        buttons[j].setAttribute('aria-pressed',String(j===index));
      });
      const next = i<chapters.length-1 ? chapters[i].dataset.next : '';
      if (next) label.data = next;
      step.hidden = !next;
      onward.hidden = Boolean(next);
      if (focus) buttons[i].focus({preventScroll:true});
    }
    function select(i, focus) {
      const onAction = !focus && (document.activeElement===step || document.activeElement===onward);
      audio?.click();
      show(i,focus);
      const scrolled = Math.abs(section.getBoundingClientRect().top)>2;
      if (scrolled) section.scrollIntoView({block:'start'});
      sync(true);
      if (onAction) {
        const shown = step.hidden ? onward : step;
        const r = shown.getBoundingClientRect();
        const shift = scrolled ? section.getBoundingClientRect().top : 0;
        const visible = r.top-shift >= (crop ? sceneEdge : barHeight) && r.bottom-shift <= html.clientHeight;
        (visible ? shown : buttons[index]).focus({preventScroll:true});
      }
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
    // A real button walks through the chapters; the original link leaves the section.
    step.addEventListener('click',()=>select(index+1));
    for (const control of [step, onward]) {
      control.addEventListener('keydown',e => {
        if (e.repeat && e.key==='Enter') e.preventDefault();
      });
    }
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
  let liveStage=stage;
  staticStories(!liveStage);
  const canvas = machine.querySelector('canvas');
  canvas.addEventListener('webglcontextlost',()=>{
    liveStage=null;
    staticStories(true);
    replay.textContent='Подписать';
    if(!designs.hidden) drawStill();
    sync(true);
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    liveStage=stage;
    staticStories(false);
    still.hidden=true;
    replay.textContent='Налить ещё';
    stage.replay(design);
    sync(true);
  });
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
    if(liveStage) return liveStage.foam();
    const texture=document.createElement('canvas');
    texture.width=texture.height=512;
    window.drawFoam(texture,design);
    return texture;
  }
  function drawStill() {
    paintCup(still,foam());
    still.hidden=false;
  }
  function pour() {
    sign();
    guest.blur();
    if (Math.abs(finale.getBoundingClientRect().top)>2) finale.scrollIntoView({block:'start'});
    if(liveStage) liveStage.replay(design);
    else if(!designs.hidden) drawStill();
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
  function ease(t) { return t*t*(3-2*t); }
  const range = (v,a,b)=>ease(clamp((v-a)/(b-a)));
  // Native scrolling owns the text. A late WebGL frame must not reposition it.
  function clipText(scroll,trim) {
    const exit=Math.min(0,finalTop-scroll);
    frame.style.setProperty('--exit',`${exit}px`);
    sceneEdge=barHeight+dockHeight+crop-trim+exit;
    const edge=scroll+sceneEdge;
    for(const panel of panels) {
      const clip=Math.max(0,Math.min(Math.round(edge-panel.top),view*2));
      if(panel.clip===clip) continue;
      panel.copy.style.clipPath=clip ? `inset(${clip}px -12px 0)` : '';
      panel.clip=clip;
    }
  }
  let trim=0;
  function render(scroll,force=false,frameTime) {
    const t=clamp(scroll/intro);
    const approach=range(scroll,end-travel,end);
    const next=.32*(handheld ? t : ease(t))+.68*approach;
    const progress=clamp((scroll-projectTop+travel)/travel);
    const dive=handheld ? .72*progress+.28*ease(progress) : ease(progress);
    const out=range(scroll,finalTop-travel,finalTop);
    if(!force && position===next && finish===out && journey===dive) return;
    position=next;
    finish=out;
    journey=dive;
    const enter=range(t,.28,.76);
    const leave=range(approach,.05,.64);
    const face=enter*(1-leave);
    const dark=range(dive,.33,.79)*(1-range(out,.14,.67));
    html.classList.toggle('serving',out>=.5);
    html.classList.toggle('mapping',dive>=.52 && out<.5);
    room.style.setProperty('--zoom',next);
    room.style.setProperty('--finish',out);
    room.style.setProperty('--dark',dark);
    portrait.style.opacity=face;
    portrait.style.transform=`translate3d(${(1-enter-leave)*15}%,${(1-face)*4}%,0) scale(${.92+face*.08})`;
    atmosphere?.update(face,t-1+approach,dark);
    header.style.setProperty('--header-opacity',String(Math.min(1,t*5)));
    header.style.setProperty('--read',String(clamp(scroll/finalTop)));
    frame.style.setProperty('--cover',range(dive,.41,.51)*(1-range(dive,.53,.69)));
    frame.style.visibility=face===1 ? 'hidden' : '';
    machine.style.opacity=1-face;
    const drift=face*(2*leave-1)*15;
    const scale=1-.09*face+.1*range(dive,.12,.43)*(1-range(dive,.52,.86));
    machine.style.transform=scale===1 && !drift ? '' : `translate3d(${drift}%,0,0) scale(${scale})`;
    if(!liveStage) {
      const zoom=(next*.16+Math.sin(dive*Math.PI)*.34)*(1-out);
      machine.style.setProperty('--still-zoom',String(1+zoom));
      machine.style.setProperty('--still-latte',String(range(out,.2,.7)));
    }
    liveStage?.update(next,next>.5 ? historyGroup.index : -1,true,out,dive,work.index,trim,frameTime);
  }
  function follow(now) {
    followFrame=0;
    const dt=lastTime ? Math.max(1,Math.min(40,now-lastTime)) : 16;
    lastTime=now;
    const delta=targetY-cameraY;
    // A long fling accelerates the camera instead of snapping to a later chapter.
    const distance=Math.abs(delta);
    const limit=(view/248+Math.max(0,distance-view*.4)/110)*dt;
    const step=Math.min(limit,distance,distance*(1-Math.exp(-dt/48))+.085*dt);
    cameraY+=Math.sign(delta)*step;
    if(Math.abs(targetY-cameraY)<.75) {
      cameraY=targetY;
      lastTime=0;
    } else followFrame=requestAnimationFrame(follow);
    render(cameraY,false,now);
  }
  function sync(force=false) {
    targetY=Math.max(0,document.scrollingElement.scrollTop);
    if(crop) {
      // The visible edge, crop and button hit area share one scroll coordinate.
      const dock=range(targetY,end-travel*.62,end);
      const release=range(targetY,projectTop-travel,projectTop-travel*.48);
      const visibleCrop=crop*dock*(1-release);
      if(trim!==visibleCrop) {
        trim=visibleCrop;
        frame.style.setProperty('--trim',`${trim}px`);
      }
      clipText(targetY,trim);
    }
    if(!force && handheld && Math.min(cameraY,targetY)<finalTop) {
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
    if(crop) {
      for(const panel of panels) {
        panel.top=panel.section.offsetTop+parseFloat(getComputedStyle(panel.section).paddingTop);
      }
    } else {
      for(const panel of panels) {
        panel.copy.style.clipPath='';
        panel.clip=0;
      }
      trim=0;
      frame.style.removeProperty('--trim');
      frame.style.removeProperty('--exit');
    }
    stage?.resize(mobile,dockHeight);
    sync(true);
  }
  html.dataset.motion='on';
  replay.textContent=stage ? 'Налить ещё' : 'Подписать';
  document.addEventListener('scroll',()=>sync(),{passive:true});
  document.addEventListener('visibilitychange',()=>sync(true));
  // Native focus scrolling does not account for the clipped part under the fixed model.
  document.addEventListener('focusin',({target})=>{
    if (!mobile || !crop || !target.matches(':focus-visible') || !target.closest('main .copy')) return;
    // Reserve room for the expanding stage even when tabbing backwards across chapters.
    const top=target.getBoundingClientRect().top;
    const clearance=Math.max(sceneEdge,barHeight+dockHeight+crop)+8;
    if(top<clearance) {
      window.scrollBy({top:top-clearance,behavior:'instant'});
      sync(true);
    }
  });
  const sizes = new ResizeObserver(layout);
  sizes.observe(machine);
  for(const section of sections) sizes.observe(section);
  layout();
})();
