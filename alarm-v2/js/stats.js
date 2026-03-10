/**
 * stats.js — Wake Streak, Sleep Score, Weekly Chart, Consistency
 */
const Stats = (() => {
  const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  const getScore = (snoozeCount) => {
    if(snoozeCount===0) return 100;
    if(snoozeCount===1) return 80;
    if(snoozeCount===2) return 60;
    if(snoozeCount===3) return 40;
    return 20;
  };

  return {
    recordWake: (alarmLabel, snoozeCount) => {
      const stats = Store.getStats();
      const today = new Date().toDateString();

      // Streak
      const yesterday = new Date(Date.now()-86400000).toDateString();
      if(stats.lastWakeDate===yesterday) stats.streak++;
      else if(stats.lastWakeDate!==today) stats.streak=1;
      stats.lastWakeDate=today;

      stats.totalSnooze += snoozeCount;
      stats.totalDismissed++;

      // Weekly scores (keyed by day index 0-6)
      const dayKey = new Date().getDay();
      if(!stats.weekScores) stats.weekScores={};
      stats.weekScores[dayKey] = getScore(snoozeCount);

      Store.saveStats(stats);

      // Wake log entry
      const now=new Date();
      Store.addWakeEntry({
        date: today,
        timeStr: `${(now.getHours()%12||12)}:${now.getMinutes().toString().padStart(2,'0')} ${now.getHours()<12?'AM':'PM'}`,
        label: alarmLabel||'Alarm',
        snooze: snoozeCount,
        score: getScore(snoozeCount),
        color: snoozeCount===0?'#22c55e':snoozeCount<=2?'#eab308':'#ef4444',
      });

      Stats.render();
    },

    render: () => {
      const stats = Store.getStats();
      const log   = Store.getWakeLog();

      // Header
      document.getElementById('streak-num').textContent = stats.streak||0;

      // Sleep score (avg of last 7 scores)
      const scores = Object.values(stats.weekScores||{});
      const avg = scores.length ? Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) : null;
      document.getElementById('sleep-score-num').textContent = avg||'--';
      if(avg) {
        const arc = document.getElementById('sleep-score-arc');
        const r=24, circ=2*Math.PI*r;
        arc.style.strokeDashoffset = circ*(1-avg/100);
        arc.style.stroke = avg>=80?'#22c55e':avg>=60?'#eab308':'#ef4444';
      }
      document.getElementById('sleep-banner-sub').textContent =
        avg ? `${avg>=80?'Excellent':'avg>=60?'Good':'Needs work'} — ${stats.streak||0} day streak` : 'Set alarm to track';

      // Stats tab
      document.getElementById('stat-streak').textContent = stats.streak||0;
      document.getElementById('stat-snooze').textContent = stats.totalSnooze||0;
      document.getElementById('stat-dismissed').textContent = stats.totalDismissed||0;

      // Avg time from log
      if(log.length) {
        document.getElementById('stat-avg').textContent = log[0].timeStr;
      }

      // Weekly bars
      const bars = document.getElementById('week-bars');
      const lbls = document.getElementById('week-labels');
      if(bars&&lbls) {
        const today = new Date().getDay();
        bars.innerHTML=''; lbls.innerHTML='';
        for(let i=0;i<7;i++) {
          const score = (stats.weekScores||{})[i]||0;
          const bar = document.createElement('div');
          bar.className='wbar'+(i===today?' today':'');
          bar.style.height=(score||4)+'%';
          bar.title=`${DAYS[i]}: ${score||0}/100`;
          bars.appendChild(bar);
          const lbl=document.createElement('div');
          lbl.className='wlabel'; lbl.textContent=DAYS[i].slice(0,1);
          lbls.appendChild(lbl);
        }
      }

      // Consistency
      const total = stats.totalDismissed||0;
      const noSnooze = log.filter(l=>l.snooze===0).length;
      const pct = total>0 ? Math.round((noSnooze/Math.max(total,1))*100) : 0;
      const fill = document.getElementById('cons-fill');
      if(fill) fill.style.width=pct+'%';
      document.getElementById('cons-pct').textContent=pct+'%';
      document.getElementById('cons-sub').textContent =
        pct>=80?'🔥 Incredible discipline!' :
        pct>=60?'💪 Good, keep it up!' :
        pct>=40?'🌱 Getting better' : 'Start your streak!';

      // Wake log list
      const wll = document.getElementById('wake-log-list');
      if(wll) {
        wll.innerHTML = log.slice(0,7).map(e=>`
          <div class="wl-item">
            <div class="wl-dot" style="background:${e.color}"></div>
            <div class="wl-date">${e.date.split(' ').slice(0,3).join(' ')} — ${e.label}</div>
            <div class="wl-time">${e.timeStr}</div>
            <div class="wl-snooze">${e.snooze} snooze${e.snooze!==1?'s':''}</div>
          </div>
        `).join('')||'<div style="color:rgba(255,255,255,.2);font-size:12px;text-align:center;padding:12px">No history yet</div>';
      }
    },
  };
})();
