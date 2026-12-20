(() => {
  const html = document.documentElement;
  const about = document.querySelector('#about');
  const story = document.querySelector('#story');
  const projects = document.querySelector('#projects');
  const finale = document.querySelector('#latte');
  const machine = document.querySelector('#machine');
  const motion = document.querySelector('#motion');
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
  let mobile, dockHeight, crop, intro, end, projectTop, finalTop, barHeight, travel;

  function group(section, property) {
    const controls = section.querySelector('.choices');
    const buttons = [...controls.querySelectorAll('button')];
    const chapters = [...section.querySelectorAll('article')];
    let index = 0;
    function show(i, focus=false) {
      controls.parentElement.style.setProperty('--from',index>i ? '-21px' : '21px');
      index = i;
      if (property) html.style.setProperty(property,String(i));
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
  function sync(force=false) {
    const scroll = document.scrollingElement.scrollTop;
    const t = clamp(scroll/intro);
    const approach = range(scroll,end-travel,end);
    const next = .32*ease(t)+.68*approach;
    const dive = range(scroll,projectTop-travel,projectTop);
    const out = range(scroll,finalTop-travel,finalTop);
    const paper = moving ? range(t,.21,.76)*(1-range(approach,0,.62)) : Number(t>=.5 && !approach);
    const dark = range(dive,.41,.81)*(1-range(out,.15,.68));
    const trim = crop*approach*(1-range(dive,0,.48));
    if (mobile) {
      machine.parentElement.style.setProperty('--exit',`${crop ? Math.min(0,finalTop-scroll) : 0}px`);
      const top = scroll+barHeight+(crop ? dockHeight : 0);
      story.style.setProperty('--clip',`${Math.max(0,top-end)}px`);
      projects.style.setProperty('--clip',`${Math.max(0,top+crop-projectTop)}px`);
      html.style.setProperty('--hero-opacity',String(clamp(1-t*3)));
      html.style.setProperty('--about-opacity',String(clamp(1-approach*2.7)));
      html.style.setProperty('--page-opacity',String(clamp(1-dive*2.35)));
      html.style.setProperty('--project-opacity',String(clamp(1-out*2.35)));
    }
    if (!force && position===next && finish===out && journey===dive) return;
    position = next;
    finish = out;
    journey = dive;
    html.classList.toggle('serving',out>=.5);
    html.classList.toggle('mapping',dive>=.52 && out<.5);
    html.style.setProperty('--zoom',next);
    html.style.setProperty('--finish',out);
    html.style.setProperty('--dark',dark);
    html.style.setProperty('--portrait',range(paper,.38,1));
    atmosphere?.update(moving,paper,t-1+approach,dark);
    html.style.setProperty('--header-opacity',String(Math.min(1,t*5)));
    machine.parentElement.style.setProperty('--trim',`${trim}px`);
    const cover = range(dive,.435,.52)*(1-range(dive,.52,.62));
    machine.parentElement.style.setProperty('--cover',cover);
    machine.parentElement.style.visibility = paper>=.66 ? 'hidden' : '';
    machine.style.setProperty('--dissolve',String((1-range(paper,0,.66))*clamp(Math.abs(out-.5)*3.1)));
    machine.style.setProperty('--lens',String(1+Math.min(out,1-out)*.39));
    stage?.update(position,position>.5 ? historyGroup.index : -1,moving,finish,journey,work.index,trim);
  }
  function layout() {
    mobile = !!getComputedStyle(html).getPropertyValue('--dock');
    dockHeight = mobile ? parseFloat(getComputedStyle(machine.parentElement,'::before').height) : 0;
    crop = mobile ? machine.clientHeight-dockHeight : 0;
    intro = about.offsetTop;
    end = story.offsetTop;
    projectTop = projects.offsetTop;
    finalTop = finale.offsetTop;
    barHeight = document.querySelector('header').offsetHeight;
    travel = Math.min(intro,html.clientHeight)*.87;
    stage?.resize(mobile,dockHeight);
    sync(true);
  }
  function setMotion(value) {
    moving = value && !media.matches;
    html.dataset.motion = moving ? 'on' : 'off';
    motion.setAttribute('aria-checked',String(moving));
    motion.hidden = media.matches;
    replay.textContent = moving && stage ? 'Налить ещё' : 'Подписать';
    sync(true);
  }
  motion.addEventListener('click',()=>{audio?.click();setMotion(!moving);});
  media.addEventListener('change',()=>setMotion(!media.matches));
  document.addEventListener('scroll',()=>sync(),{passive:true});
  // Native focus scrolling does not account for the clipped part under the fixed model.
  document.addEventListener('focusin',({target})=>{
    if (!mobile || !crop || !target.matches(':focus-visible') || !target.closest('main .copy')) return;
    const offset=barHeight+(target.closest('#story') ? dockHeight : dockHeight+crop);
    if (target.getBoundingClientRect().top<offset) target.scrollIntoView({block:'start',behavior:'instant'});
  });
  const sizes = new ResizeObserver(layout);
  for (const element of [machine,document.querySelector('.hero'),about,story,projects]) sizes.observe(element);
  layout();
  setMotion(moving);
})();
