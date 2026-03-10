/**
 * audio.js — Advanced Web Audio Engine
 * Features: 4 sound types, continuous loop, gradual volume ramp, preview
 */
const AudioEng = (() => {
  let _ctx = null;
  let _looping = false;
  let _loopId = null;
  let _currentVol = 0.8;
  let _targetVol = 0.8;
  let _rampInterval = null;
  let _gradual = false;

  const PATTERNS = {
    // Classic beep-beep
    0: [
      {f:880,d:.10,g:.08,t:'square'},{f:880,d:.10,g:.08,t:'square'},
      {f:880,d:.10,g:.08,t:'square'},{f:0,d:0,g:.5}
    ],
    // Gentle melody
    1: [
      {f:523,d:.18,g:.04,t:'sine'},{f:659,d:.18,g:.04,t:'sine'},
      {f:784,d:.18,g:.04,t:'sine'},{f:1047,d:.35,g:.08,t:'sine'},{f:0,d:0,g:.6}
    ],
    // Urgent rapid
    2: [
      {f:1320,d:.06,g:.04,t:'sawtooth'},{f:880,d:.06,g:.04,t:'sawtooth'},
      {f:1320,d:.06,g:.04,t:'sawtooth'},{f:880,d:.06,g:.04,t:'sawtooth'},
      {f:1320,d:.06,g:.04,t:'sawtooth'},{f:880,d:.06,g:.04,t:'sawtooth'},
      {f:0,d:0,g:.4}
    ],
    // Gentle chime
    3: [
      {f:440,d:.5,g:.06,t:'sine',ramp:true},{f:550,d:.5,g:.06,t:'sine',ramp:true},
      {f:0,d:0,g:1.2}
    ],
  };

  const ctx = () => {
    if(!_ctx||_ctx.state==='closed') _ctx = new(window.AudioContext||window.webkitAudioContext)();
    if(_ctx.state==='suspended') _ctx.resume();
    return _ctx;
  };

  const playPattern = (soundId, vol) => {
    const pat = PATTERNS[soundId]||PATTERNS[0];
    const c = ctx();
    let t = c.currentTime;
    pat.forEach(step => {
      if(step.f && step.d) {
        const o = c.createOscillator();
        const g = c.createGain();
        o.connect(g); g.connect(c.destination);
        o.type = step.t||'sine';
        o.frequency.value = step.f;
        g.gain.setValueAtTime(vol, t);
        if(step.ramp) g.gain.exponentialRampToValueAtTime(.001, t+step.d);
        else { g.gain.setValueAtTime(vol, t+Math.max(0,step.d-.04)); g.gain.exponentialRampToValueAtTime(.001,t+step.d); }
        o.start(t); o.stop(t+step.d+.02);
      }
      t += (step.d||0)+(step.g||0);
    });
    return pat.reduce((s,p)=>s+(p.d||0)+(p.g||0),0);
  };

  return {
    startAlarm: (soundId=0, maxVol=0.8, gradual=false) => {
      if(_looping) AudioEng.stop();
      _looping = true;
      _targetVol = maxVol;
      _gradual = gradual;
      _currentVol = gradual ? 0.08 : maxVol;

      if(gradual) {
        // Ramp vol over 2 minutes
        _rampInterval = setInterval(() => {
          if(!_looping) return;
          _currentVol = Math.min(_currentVol + (_targetVol/24), _targetVol);
          // Update vol-fill bar
          const fill = document.getElementById('ring-vol-fill');
          if(fill) fill.style.width = ((_currentVol/_targetVol)*100)+'%';
        }, 5000);
      } else {
        const fill = document.getElementById('ring-vol-fill');
        if(fill) fill.style.width = '100%';
      }

      const fire = () => {
        if(!_looping) return;
        const dur = playPattern(soundId, _currentVol);
        _loopId = setTimeout(fire, Math.max(dur*1000, 600));
      };
      fire();

      if(navigator.vibrate) {
        const vib = () => { if(!_looping) return; navigator.vibrate([400,200,400,200,400]); setTimeout(vib,2500); };
        vib();
      }
    },

    stop: () => {
      _looping = false;
      if(_loopId) { clearTimeout(_loopId); _loopId=null; }
      if(_rampInterval) { clearInterval(_rampInterval); _rampInterval=null; }
      if(navigator.vibrate) navigator.vibrate(0);
      const fill = document.getElementById('ring-vol-fill');
      if(fill) fill.style.width = '0%';
    },

    preview: (soundId=0) => playPattern(soundId, 0.6),

    // Increase volume on wrong challenge answer
    punish: () => {
      _currentVol = Math.min(_currentVol + .15, 1.0);
    },

    isPlaying: () => _looping,
  };
})();
