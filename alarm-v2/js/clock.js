/**
 * clock.js — Smooth Clock + Alarm Marker Renderer
 */
const Clock = (() => {
  const DAYS  = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MONTHS= ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const DS    = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  let _raf=null, _lastMin=-1, _onMin=null;
  const CX=120,CY=120;

  const buildFace = () => {
    const ticks=document.getElementById('clock-ticks');
    const nums =document.getElementById('clock-nums');
    if(!ticks||!nums) return;
    for(let i=0;i<60;i++) {
      const a=(i*6-90)*Math.PI/180, isH=i%5===0;
      const r1=isH?96:100,r2=108;
      const l=document.createElementNS('http://www.w3.org/2000/svg','line');
      l.setAttribute('x1',(CX+r1*Math.cos(a)).toFixed(1));
      l.setAttribute('y1',(CY+r1*Math.sin(a)).toFixed(1));
      l.setAttribute('x2',(CX+r2*Math.cos(a)).toFixed(1));
      l.setAttribute('y2',(CY+r2*Math.sin(a)).toFixed(1));
      l.setAttribute('stroke',isH?'rgba(139,92,246,.7)':'rgba(255,255,255,.1)');
      l.setAttribute('stroke-width',isH?'2':'1');
      ticks.appendChild(l);
    }
    for(let i=1;i<=12;i++) {
      const a=(i*30-90)*Math.PI/180, r=82;
      const t=document.createElementNS('http://www.w3.org/2000/svg','text');
      t.setAttribute('x',(CX+r*Math.cos(a)).toFixed(1));
      t.setAttribute('y',(CY+r*Math.sin(a)).toFixed(1));
      t.setAttribute('text-anchor','middle');
      t.setAttribute('dominant-baseline','central');
      t.setAttribute('font-family','JetBrains Mono,monospace');
      t.setAttribute('font-size','9');t.setAttribute('font-weight','600');
      t.setAttribute('fill','rgba(232,232,248,.45)');
      t.textContent=i; nums.appendChild(t);
    }
  };

  const rot = (id,deg) => { const e=document.getElementById(id); if(e) e.style.transform=`rotate(${deg}deg)`; };

  const renderAlarmMarkers = () => {
    const g=document.getElementById('alarm-markers'); if(!g) return;
    g.innerHTML='';
    const alarms=Store.getAlarms().filter(a=>a.active);
    const today=new Date().getDay();
    alarms.forEach(a=>{
      if(!a.days.includes(today)&&a.days.length>0) return;
      const [h,m]=a.time.split(':').map(Number);
      const deg=((h%12)*30+m*.5-90)*Math.PI/180;
      const r=95;
      const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');
      circle.setAttribute('cx',(CX+r*Math.cos(deg)).toFixed(1));
      circle.setAttribute('cy',(CY+r*Math.sin(deg)).toFixed(1));
      circle.setAttribute('r','4');
      circle.setAttribute('fill',a.color||'#8b5cf6');
      circle.setAttribute('opacity','0.8');
      circle.setAttribute('filter','url(#glow)');
      g.appendChild(circle);
    });
  };

  const tick = () => {
    const now=new Date();
    const h=now.getHours(),m=now.getMinutes(),s=now.getSeconds(),ms=now.getMilliseconds();
    rot('h-second',(s+ms/1000)*6);
    rot('h-minute',m*6+s*.1);
    rot('h-hour',(h%12)*30+m*.5);
    const pad=n=>n.toString().padStart(2,'0');
    const hh=h%12||12,ampm=h<12?'AM':'PM';
    const dh=document.getElementById('d-h'); if(dh) dh.textContent=pad(hh);
    const dm=document.getElementById('d-m'); if(dm) dm.textContent=pad(m);
    const ds=document.getElementById('d-s'); if(ds) ds.textContent=pad(s);
    const da=document.getElementById('d-ampm'); if(da) da.textContent=ampm;
    const dd=document.getElementById('d-day'); if(dd) dd.textContent=DAYS[now.getDay()];
    const ddt=document.getElementById('d-date'); if(ddt) ddt.textContent=`${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
    if(m!==_lastMin){ _lastMin=m; if(_onMin) _onMin(now); }
    _raf=requestAnimationFrame(tick);
  };

  return {
    init: (onMin) => { _onMin=onMin; buildFace(); tick(); },
    renderAlarmMarkers,
    destroy: ()=>{ if(_raf) cancelAnimationFrame(_raf); },
    fmt12: (t) => {
      const [h,m]=t.split(':').map(Number);
      const a=h<12?'AM':'PM',hh=h%12||12;
      return { disp:`${hh.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}`,ampm:a,full:`${hh}:${m.toString().padStart(2,'0')} ${a}` };
    },
    countdown: (alarm) => {
      if(!alarm.active||!alarm.days.length) return null;
      const now=new Date();
      const [ah,am]=alarm.time.split(':').map(Number);
      let best=Infinity;
      for(let d=0;d<=7;d++) {
        const c=new Date(now); c.setDate(now.getDate()+d); c.setHours(ah,am,0,0);
        if(alarm.days.includes(c.getDay())&&c>now) { const diff=Math.round((c-now)/60000); if(diff<best) best=diff; }
      }
      if(best===Infinity) return null;
      const hh=Math.floor(best/60),mm=best%60;
      return hh>0?`${hh}h ${mm}m`:`${mm}m`;
    },
    DS, DAYS,
  };
})();
