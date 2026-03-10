/**
 * ambience.js — Sleep Sounds Engine
 * Pure Web Audio API — no external files.
 * Sounds: Rain, Ocean, Campfire, White Noise, Forest
 */
const Ambience = (() => {
  let _ctx = null;
  let _nodes = [];
  let _current = null;
  let _stopTimer = null;

  const ctx = () => {
    if(!_ctx||_ctx.state==='closed') _ctx = new(window.AudioContext||window.webkitAudioContext)();
    if(_ctx.state==='suspended') _ctx.resume();
    return _ctx;
  };

  const makeNoise = (type='white') => {
    const c = ctx();
    const buf = c.createBuffer(1, c.sampleRate*3, c.sampleRate);
    const d = buf.getChannelData(0);
    let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
    for(let i=0;i<d.length;i++) {
      const white = Math.random()*2-1;
      if(type==='pink') {
        b0=.99886*b0+white*.0555179; b1=.99332*b1+white*.0750759;
        b2=.96900*b2+white*.1538520; b3=.86650*b3+white*.3104856;
        b4=.55000*b4+white*.5329522; b5=-.7616*b5-white*.0168980;
        d[i]=(b0+b1+b2+b3+b4+b5+b6+white*.5362)*0.11; b6=white*.115926;
      } else if(type==='brown') {
        d[i]=(b0+(.02*white))/1.02; b0=d[i]; d[i]*=3.5;
      } else {
        d[i]=white;
      }
    }
    return buf;
  };

  const playLoopingNoise = (bufType, gainVal, filterFreq, filterType='lowpass') => {
    const c = ctx();
    const src = c.createBufferSource();
    src.buffer = makeNoise(bufType);
    src.loop = true;

    const filter = c.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;

    const gain = c.createGain();
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.linearRampToValueAtTime(gainVal, c.currentTime+1.5);

    src.connect(filter); filter.connect(gain); gain.connect(c.destination);
    src.start();
    _nodes.push({src, gain});
    return {src, gain};
  };

  const addTone = (freq, gainVal, type='sine') => {
    const c = ctx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type=type; o.frequency.value=freq;
    g.gain.setValueAtTime(0,c.currentTime);
    g.gain.linearRampToValueAtTime(gainVal,c.currentTime+1.5);
    o.connect(g); g.connect(c.destination);
    o.start();
    _nodes.push({src:o,gain:g});
  };

  const stopAll = (cb) => {
    _nodes.forEach(n => {
      try{
        n.gain.gain.linearRampToValueAtTime(0, (ctx().currentTime||0)+0.8);
        setTimeout(()=>{ try{n.src.stop()}catch{} }, 900);
      }catch{}
    });
    setTimeout(()=>{ _nodes=[]; if(cb) cb(); }, 950);
  };

  const SOUNDS = {
    rain: () => {
      playLoopingNoise('white',.5,1800); // high hiss
      playLoopingNoise('brown',.3,200);  // deep rumble
      addTone(55,.05,'sine');            // sub rumble
    },
    ocean: () => {
      const c=ctx();
      const n=playLoopingNoise('pink',.4,800);
      // LFO for wave rhythm
      const lfo=c.createOscillator(); const lfoG=c.createGain();
      lfo.frequency.value=0.12; lfoG.gain.value=0.25;
      lfo.connect(lfoG); lfoG.connect(n.gain.gain);
      lfo.start(); _nodes.push({src:lfo,gain:lfoG});
      addTone(80,.06,'sine');
    },
    fire: () => {
      playLoopingNoise('brown',.4,400);
      playLoopingNoise('pink',.2,1200);
      // Crackle simulation
      const c=ctx();
      const crackle = ()=>{
        if(_current!=='fire') return;
        const o=c.createOscillator(); const g=c.createGain();
        o.type='square'; o.frequency.value=80+Math.random()*200;
        g.gain.setValueAtTime(.15,c.currentTime);
        g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.08);
        o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime+.1);
        setTimeout(crackle, 200+Math.random()*800);
      };
      crackle();
    },
    white: () => {
      playLoopingNoise('white',.35,3000);
    },
    forest: () => {
      playLoopingNoise('pink',.2,2000);
      // Bird-like chirps
      const c=ctx();
      const chirp = ()=>{
        if(_current!=='forest') return;
        const o=c.createOscillator(); const g=c.createGain();
        o.type='sine';
        const baseF=2000+Math.random()*2000;
        o.frequency.setValueAtTime(baseF,c.currentTime);
        o.frequency.exponentialRampToValueAtTime(baseF*1.5,c.currentTime+.1);
        g.gain.setValueAtTime(.08,c.currentTime);
        g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.2);
        o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime+.25);
        setTimeout(chirp, 1000+Math.random()*4000);
      };
      chirp(); chirp(); // two birds
    },
  };

  return {
    play: (type, btn) => {
      document.querySelectorAll('.amb-btn').forEach(b=>b.classList.remove('playing'));
      if(_current===type) { Ambience.stop(); return; }

      if(_stopTimer) clearTimeout(_stopTimer);
      stopAll(()=>{
        _current=type;
        if(SOUNDS[type]) SOUNDS[type]();
        if(btn) btn.classList.add('playing');
      });
    },

    stop: () => {
      _current=null;
      if(_stopTimer) clearTimeout(_stopTimer);
      stopAll();
      document.querySelectorAll('.amb-btn').forEach(b=>b.classList.remove('playing'));
    },

    toggle: () => {
      const panel=document.getElementById('ambience-panel');
      const btn=document.getElementById('btn-ambience-toggle');
      if(panel.classList.contains('hidden')) {
        panel.classList.remove('hidden');
        btn.classList.add('active');
      } else {
        panel.classList.add('hidden');
        btn.classList.remove('active');
        Ambience.stop();
      }
    },

    scheduleStop: (minutes) => {
      if(_stopTimer) clearTimeout(_stopTimer);
      if(minutes>0) _stopTimer=setTimeout(()=>Ambience.stop(), minutes*60000);
    },
  };
})();
