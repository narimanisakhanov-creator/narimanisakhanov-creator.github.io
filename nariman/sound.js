window.createCafeAudio = function(button, box) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const hero = document.querySelector('.hero');
  const random = (lo,hi) => lo + Math.random()*(hi-lo);
  let context, output, noise, enabled = false, roomTimer, muteTimer;
  let brew, pour, ambience, nextRoom, nextClick = 0;

  function unavailable() {
    enabled = false;
    button.hidden = true;
    button.setAttribute('aria-checked','false');
    clearTimeout(roomTimer);
    clearTimeout(muteTimer);
    output?.disconnect();
    if (context && context.state !== 'closed') context.close();
    context = noise = output = brew = pour = ambience = null;
  }

  // One shared recording of white noise. Each gesture takes a different slice.
  function open() {
    context = new Audio();
    output = context.createGain();
    output.gain.value = 0;
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -21;
    limiter.knee.value = 9;
    limiter.ratio.value = 12;
    limiter.attack.value = .003;
    limiter.release.value = .18;
    output.connect(limiter).connect(context.destination);
    noise = context.createBuffer(1,6*context.sampleRate,context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i] = random(-1,1);
  }

  // Every source is finite, including the room. A scene can release all its
  // voices together, even those scheduled for a later part of the gesture.
  function scene() {
    const bus = context.createGain();
    bus.connect(output);
    return {bus, sources:new Set()};
  }
  function release(group) {
    if (!group) return;
    const now = context.currentTime;
    group.bus.gain.setTargetAtTime(0,now,.012);
    group.released = true;
    if (!group.sources.size || document.hidden) group.bus.disconnect();
    const stop = document.hidden ? now : now+.06;
    for (const source of group.sources) source.stop(stop);
  }

  function voice(group,time,length,pan,volume,from,to,q,attack=.003) {
    const gain = context.createGain();
    const stereo = context.createStereoPanner();
    stereo.pan.value = pan;
    gain.connect(stereo).connect(group.bus);
    const end = time+length;
    gain.gain.setValueAtTime(0,time);
    gain.gain.linearRampToValueAtTime(volume,time+attack);
    if (q) gain.gain.linearRampToValueAtTime(volume*.76,time+length*.85);
    gain.gain.exponentialRampToValueAtTime(.00001,end);
    let source, pitch;
    if (q) {
      source = context.createBufferSource();
      source.buffer = noise;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = q;
      source.connect(filter).connect(gain);
      pitch = filter.frequency;
      source.start(time,random(0,noise.duration-length));
    } else {
      source = context.createOscillator();
      source.connect(gain);
      pitch = source.frequency;
      source.start(time);
    }
    pitch.setValueAtTime(from,time);
    pitch.exponentialRampToValueAtTime(to,end);
    source.stop(end);
    group.sources.add(source);
    source.onended = () => {
      source.disconnect();
      group.sources.delete(source);
      if (group.released && !group.sources.size) group.bus.disconnect();
    };
  }

  function click() {
    if (!active() || !ambience) return;
    const t = context.currentTime;
    if (t<nextClick) return;
    nextClick = t+.055;
    voice(ambience,t,.042,0,.09,2200,800,1.3);
    voice(ambience,t+.009,.085,0,.052,540,225);
  }
  function china(group,t,pan,level) {
    const note = random(1260,1640);
    voice(group,t,.27,pan,level,note,note);
    voice(group,t,.16,pan,level*.47,note*2.39,note*2.39);
    voice(group,t,.05,pan,level*2,3500,1800,1.5);
  }
  function room() {
    const t = context.currentTime;
    for (const side of [-1,1]) {
      const pan = random(.33,.86)*side;
      voice(ambience,t,4.7,pan,.054,random(220,430),random(310,650),1.2,1.2);
      voice(ambience,t+random(.1,.8),2.6,pan,.012,random(680,1250),510,2,.56);
    }
    if (Math.random()<.36) {
      const pan = random(-.82,.82), strike = t+random(.4,1.7);
      china(ambience,strike,pan,.009);
      china(ambience,strike+random(.09,.29),pan,.005);
    }
    nextRoom = t+random(2.1,2.9);
    scheduleRoom();
  }
  function scheduleRoom() {
    roomTimer = setTimeout(room,Math.max(0,nextRoom-context.currentTime)*1000);
  }
  function steam(group,t) {
    voice(group,t,1.85,.24,.057,2650,5300,.85,.14);
    voice(group,t+.14,1.28,.17,.061,940,1800,1.4,.22);
  }
  function machine(phase) {
    release(brew);
    brew = null;
    if (phase==='idle') return;
    brew = scene();
    const t = context.currentTime+.035;
    if (phase==='extract') return steam(brew,t);
    voice(brew,t,1.05,-.21,.16,390,930,1.6,.09);
    voice(brew,t,.92,-.16,.077,180,287,5,.075);
    for (let dt=.04;dt<.74;dt+=random(.034,.083)) {
      voice(brew,t+dt,.09,random(-.31,-.08),.068,random(1200,2400),650,2);
    }
    steam(brew,t+.82);
  }
  function liquid(phase) {
    release(pour);
    pour = null;
    if (phase==='idle') return;
    pour = scene();
    const now = context.currentTime;
    if (phase==='served') return china(pour,now,.12,.016);
    const milk = phase==='milk';
    const t = now+(milk ? 1.13 : 0), length = milk ? 4.1 : 1.42;
    voice(pour,t,length,.09,.092,milk ? 480 : 780,1120,1.1,.12);
    voice(pour,t,length,-.1,.032,1820,3150,1.6,.17);
    for (let dt=.06;dt<length;dt+=random(.09,.24)) {
      const pitch = random(390,830)*(1+.4*dt/length);
      voice(pour,t+dt,.069,random(-.2,.2),random(.007,.017),pitch,pitch*1.72);
    }
  }

  function active() { return enabled && !document.hidden; }
  function suspend() {
    context.suspend().catch(unavailable);
  }
  function sync() {
    clearTimeout(muteTimer);
    clearTimeout(roomTimer);
    if (!context) return;
    const now = context.currentTime;
    output.gain.setTargetAtTime(active() ? .64 : 0,now,.009);
    // Visibility pauses the audio clock alongside latte.pause(). Only an
    // explicit mute discards the remaining pour and the room's pending cues.
    if (!enabled) {
      release(brew);
      release(pour);
      release(ambience);
      brew = pour = ambience = null;
    }
    if (!active()) {
      nextClick = 0;
      if (document.hidden) suspend();
      else muteTimer = setTimeout(suspend,65);
      return;
    }
    // Queue transport changes in gesture order, never start voices from a
    // resume promise that might resolve after a subsequent mute.
    context.resume().catch(unavailable);
    if (ambience) scheduleRoom();
    else {
      ambience = scene();
      room();
    }
  }
  button.hidden = !Audio || !Audio.prototype.createStereoPanner;
  button.setAttribute('aria-checked','false');
  if (!button.hidden) {
    button.addEventListener('click',event => {
      if (!event.isTrusted || button.hidden || document.hidden) return;
      try {
        if (!context) open();
      } catch {
        unavailable();
        return;
      }
      enabled = !enabled;
      button.setAttribute('aria-checked',String(enabled));
      sync();
      if (enabled) {
        click();
        if (hero && hero.getBoundingClientRect().bottom>innerHeight*.65) machine('grind');
      }
    });
    document.addEventListener('visibilitychange',sync);
    box.addEventListener('brewphase',e => { if (active()) machine(e.detail); });
    box.addEventListener('pourphase',e => {
      if (!enabled) return;
      if (document.documentElement.dataset.motion==='off' || e.detail==='idle') liquid('idle');
      else if (!document.hidden) liquid(e.detail);
    });
  }
  return {click};
};
