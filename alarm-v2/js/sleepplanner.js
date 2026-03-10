/**
 * sleepplanner.js — Sleep Cycle Calculator + Bedtime Suggester
 * Sleep cycle = 90 minutes. Best to wake at end of a cycle.
 */
const SleepPlanner = (() => {
  let _hours = 7.5;
  let _wakeTime = '07:00';

  const calc = (wakeTime, hours) => {
    const [wh,wm]=wakeTime.split(':').map(Number);
    const wakeMs = wh*3600000+wm*60000;
    const sleepMs = hours*3600000;
    const bedMs = ((wakeMs-sleepMs)+86400000)%86400000;
    const bh=Math.floor(bedMs/3600000);
    const bm=Math.floor((bedMs%3600000)/60000);
    return { h:bh, m:bm };
  };

  const fmt12=(h,m)=>{
    const ampm=h<12?'PM':'AM'; // bed time is typically PM
    const hh=h%12||12;
    return `${hh}:${m.toString().padStart(2,'0')} ${h<12?'AM':'PM'}`;
  };

  const getCycles=(wakeTime)=>{
    const [wh,wm]=wakeTime.split(':').map(Number);
    const wakeMs=wh*3600000+wm*60000;
    const cycles=[];
    for(let c=2;c<=6;c++) {
      const ms=c*90*60000;
      const bedMs=((wakeMs-ms)+86400000)%86400000;
      const bh=Math.floor(bedMs/3600000);
      const bm=Math.floor((bedMs%3600000)/60000);
      cycles.push({cycles:c,hours:(c*90/60).toFixed(1),bedH:bh,bedM:bm});
    }
    return cycles;
  };

  return {
    setHours:(h)=>{
      _hours=h;
      document.querySelectorAll('.sh-btn').forEach(b=>{
        b.classList.toggle('on',parseFloat(b.textContent)===h);
      });
      SleepPlanner.recalc();
    },

    recalc:()=>{
      const wt=document.getElementById('sp-wake-time')?.value||'07:00';
      _wakeTime=wt;
      const {h,m}=calc(wt,_hours);
      const timeStr=`${h%12||12}:${m.toString().padStart(2,'0')} ${h<12?'AM':'PM'}`;
      document.getElementById('br-time').textContent=timeStr;
      document.getElementById('br-sub').textContent=`${_hours} ghante neend milegi`;

      // Update bedtime pill on main screen
      const pill=document.getElementById('bedtime-pill');
      const pillT=document.getElementById('bedtime-text');
      if(pill&&pillT){ pillT.textContent=`So ja ${timeStr} tak`; pill.classList.remove('hidden'); }
      Store.saveSettings({sleepHours:_hours,wakeTime:wt});

      // Cycles
      const grid=document.getElementById('cycles-grid');
      if(grid) {
        const cycles=getCycles(wt);
        grid.innerHTML=cycles.map(c=>{
          const t=`${c.bedH%12||12}:${c.bedM.toString().padStart(2,'0')} ${c.bedH<12?'AM':'PM'}`;
          const best=(Math.abs(c.hours-_hours)<0.5);
          return `<div class="cycle-pill${best?' best':''}" title="${c.cycles} cycles = ${c.hours}h">${t}<br><small style="font-size:9px;opacity:.6">${c.hours}h • ${c.cycles} cycles</small></div>`;
        }).join('');
      }
    },

    setBedtimeAlarm:()=>{
      const wt=document.getElementById('sp-wake-time')?.value||'07:00';
      const {h,m}=calc(wt,_hours);
      const bedStr=`${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}`;
      // Add as reminder alarm with label
      const id=Date.now().toString(36)+'bedtime';
      AlarmEngine.add({
        id, time:bedStr, label:'🌙 Bedtime!', days:[0,1,2,3,4,5,6],
        sound:3, volume:50, color:'#8b5cf6',
        challenge:false, gradual:false, shake:false, smart:false, active:true,
        repeat:true, diff:'easy',
      });
      App.showToast(`🌙 Bedtime reminder set: ${Clock.fmt12(bedStr).full}`);
    },
  };
})();
