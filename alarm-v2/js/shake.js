/**
 * shake.js — Shake to Snooze
 * Uses DeviceMotionEvent to detect phone shake.
 * Threshold tuned so it doesn't trigger accidentally.
 */
const ShakeDetector = (() => {
  let _enabled = false;
  let _lastX = null, _lastY = null, _lastZ = null;
  let _lastShake = 0;
  let _onShake = null;
  const THRESHOLD = 18;
  const COOLDOWN = 3000;

  const _handler = (e) => {
    if(!_enabled || !_onShake) return;
    const acc = e.accelerationIncludingGravity;
    if(!acc) return;
    const {x,y,z} = acc;
    if(_lastX===null){ _lastX=x;_lastY=y;_lastZ=z; return; }
    const delta = Math.abs(x-_lastX)+Math.abs(y-_lastY)+Math.abs(z-_lastZ);
    _lastX=x;_lastY=y;_lastZ=z;
    const now=Date.now();
    if(delta>THRESHOLD && now-_lastShake>COOLDOWN) {
      _lastShake=now;
      _onShake();
    }
  };

  return {
    start: (cb) => {
      _onShake = cb;
      _enabled = true;
      _lastX=_lastY=_lastZ=null;
      if(typeof DeviceMotionEvent!=='undefined' && DeviceMotionEvent.requestPermission) {
        DeviceMotionEvent.requestPermission().then(p=>{
          if(p==='granted') window.addEventListener('devicemotion',_handler);
        }).catch(()=>{});
      } else {
        window.addEventListener('devicemotion',_handler);
      }
    },
    stop: () => {
      _enabled = false;
      _onShake = null;
      window.removeEventListener('devicemotion',_handler);
    },
  };
})();
