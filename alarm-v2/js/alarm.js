/**
 * alarm.js — Core Alarm Engine
 * Smart wake, gradual volume, shake snooze, challenge, particles, WakeLock
 */
const AlarmEngine = (() => {
  let _alarms = [];
  let _ringing = null;
  let _snoozeCount = 0;
  let _checkId = null;
  let _wakeLock = null;
  let _particleId = null;
  let _preAlarmFired = {};

  const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const D_FULL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

  // ─── Particle canvas effect ───
  const startParticles = () => {
    const canvas=document.getElementById('ring-particles');
    if(!canvas) return;
    const ctx=canvas.getContext('2d');
    canvas.width=window.innerWidth; canvas.height=window.innerHeight;
    const pts=Array.from({length:60},()=>({
      x:Math.random()*canvas.width, y:Math.random()*canvas.height,
      vx:(Math.random()-.5)*1.5, vy:(Math.random()-.5)*1.5,
      r:Math.random()*3+1, a:Math.random(),
    }));
    const draw=()=>{
      ctx.clearRect(0,0,canvas.width,canvas.height);
      pts.forEach(p=>{
        p.x+=p.vx; p.y+=p.vy; p.a+=.01;
        if(p.x<0||p.x>canvas.width) p.vx*=-1;
        if(p.y<0||p.y>canvas.height) p.vy*=-1;
        ctx.save(); ctx.globalAlpha=(.5+.5*Math.sin(p.a))*.4;
        ctx.fillStyle='#ef4444'; ctx.beginPath();
        ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill(); ctx.restore();
      });
      _particleId=requestAnimationFrame(draw);
    };
    draw();
  };
  const stopParticles=()=>{ if(_particleId){cancelAnimationFrame(_particleId);_particleId=null;} const c=document.getElementById('ring-particles'); if(c){const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);} };

  // ─── Wake Lock ───
  const grabWakeLock=async()=>{ try{ if('wakeLock' in navigator) _wakeLock=await navigator.wakeLock.request('screen'); }catch{} };
  const dropWakeLock=()=>{ if(_wakeLock){_wakeLock.release().catch(()=>{});_wakeLock=null;} };

  // ─── Show ringing overlay ───
  const showRinging=(alarm)=>{
    _ringing=alarm; _snoozeCount=0;
    const ov=document.getElementById('ringing-overlay');
    const {disp,ampm}=Clock.fmt12(alarm.time);
    const now=new Date();
    document.getElementById('ring-time').textContent=disp;
    document.getElementById('ring-ampm').textContent=ampm;
    document.getElementById('ring-label').textContent=alarm.label||'Alarm';
    document.getElementById('ring-date').textContent=`${D_FULL[now.getDay()]}, ${now.getDate()} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][now.getMonth()]}`;
    document.getElementById('ring-snooze-count').textContent=0;
    document.getElementById('ring-streak').textContent=Store.getStats().streak||0;
    document.getElementById('shake-hint').style.display=alarm.shake?'block':'none';
    ov.style.setProperty('--ring-color',alarm.color||'#8b5cf6');
    ov.classList.remove('hidden');
    startParticles();
    grabWakeLock();

    // Audio (gradual if enabled)
    AudioEng.startAlarm(alarm.sound||0, (alarm.volume||80)/100, alarm.gradual);

    // Notification
    NotifMgr.fireAlarm({...alarm, time12:Clock.fmt12(alarm.time).full});

    // Challenge mode
    if(alarm.challenge) {
      Challenge.start(alarm.diff||'medium', null); // onSuccess handled by tryDismiss
    } else {
      document.getElementById('challenge-box').classList.add('hidden');
      document.getElementById('ring-actions').style.opacity='1';
      document.getElementById('ring-actions').style.pointerEvents='auto';
      document.getElementById('btn-dismiss').onclick=()=>AlarmEngine.dismiss();
    }

    // Shake to snooze
    if(alarm.shake) ShakeDetector.start(()=>AlarmEngine.snooze(5, true));
  };

  // ─── Check loop ───
  const check=()=>{
    if(_ringing) return;
    const now=new Date();
    const h=now.getHours().toString().padStart(2,'0');
    const m=now.getMinutes().toString().padStart(2,'0');
    const curTime=`${h}:${m}`;
    const day=now.getDay();

    for(const a of _alarms) {
      if(!a.active) continue;
      if(!a.days.includes(day)&&a.days.length>0) continue;
      const fk=now.toDateString()+'_'+a.time;

      // Smart pre-alarm (30 min early, gentle)
      if(a.smart && !_preAlarmFired[fk]) {
        const [ah,am]=a.time.split(':').map(Number);
        const pre=new Date(now); pre.setHours(ah,am,0,0); pre.setMinutes(pre.getMinutes()-30);
        const preH=pre.getHours().toString().padStart(2,'0');
        const preM=pre.getMinutes().toString().padStart(2,'0');
        if(curTime===`${preH}:${preM}`) {
          _preAlarmFired[fk]=true;
          AudioEng.preview(3); // gentle chime
          App.showToast(`🌅 ${a.label||'Alarm'} 30 min mein — ready ho jao!`);
          NotifMgr.fire(`🌅 ${a.label||'Alarm'} 30 min mein!`,'Light sleep window shuru');
        }
      }

      if(a.time!==curTime) continue;
      if(Store.isFired(a.id,fk)) continue;
      Store.markFired(a.id,fk);
      if(a.repeat===false) AlarmEngine.setActive(a.id,false);
      showRinging(a);
      break;
    }
  };

  return {
    init:()=>{
      _alarms=Store.getAlarms();
      Store.cleanFired();
      _checkId=setInterval(check,8000);
      check();
      document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') setTimeout(check,300); });
      AlarmEngine.renderList();
    },
    getAlarms:()=>_alarms,

    add:(a)=>{ _alarms.push(a); Store.saveAlarms(_alarms); AlarmEngine.renderList(); Clock.renderAlarmMarkers(); UI.updateNextPill(); },
    update:(id,d)=>{ _alarms=_alarms.map(a=>a.id===id?{...a,...d}:a); Store.saveAlarms(_alarms); AlarmEngine.renderList(); Clock.renderAlarmMarkers(); UI.updateNextPill(); },
    delete:(id)=>{ _alarms=_alarms.filter(a=>a.id!==id); Store.saveAlarms(_alarms); AlarmEngine.renderList(); Clock.renderAlarmMarkers(); UI.updateNextPill(); App.showToast('🗑️ Alarm delete ho gaya'); },
    setActive:(id,v)=>{ _alarms=_alarms.map(a=>a.id===id?{...a,active:v}:a); Store.saveAlarms(_alarms); AlarmEngine.renderList(); Clock.renderAlarmMarkers(); UI.updateNextPill(); },

    tryDismiss:()=>{
      if(_ringing?.challenge && !Challenge._active===false) {
        // Challenge still active — just show toast
        App.showToast('❌ Math solve karo pehle!');
        return;
      }
      AlarmEngine.dismiss();
    },

    dismiss:()=>{
      if(!_ringing) return;
      AudioEng.stop();
      ShakeDetector.stop();
      Challenge.stop();
      NotifMgr.close();
      stopParticles();
      dropWakeLock();
      document.getElementById('ringing-overlay').classList.add('hidden');
      // Record wake
      Stats.recordWake(_ringing.label, _snoozeCount);
      const label=_ringing.label;
      _ringing=null;
      App.showToast(`✅ ${label||'Alarm'} dismiss! Wake streak updated 🔥`);
    },

    snooze:(mins, fromShake=false)=>{
      if(!_ringing) return;
      const alarm={..._ringing};
      _snoozeCount++;
      document.getElementById('ring-snooze-count').textContent=_snoozeCount;
      AudioEng.stop();
      ShakeDetector.stop();
      Challenge.stop();
      NotifMgr.close();
      stopParticles();
      dropWakeLock();
      document.getElementById('ringing-overlay').classList.add('hidden');
      _ringing=null;
      const msg=fromShake?`📳 Shake snooze! ${mins}m...`:`😴 Snooze ${mins}min — thodi der...`;
      App.showToast(msg);
      setTimeout(()=>showRinging(alarm), mins*60000);
    },

    renderList:()=>{
      const list=document.getElementById('alarms-list');
      const empty=document.getElementById('empty-state');
      if(!list) return;
      if(!_alarms.length){ list.innerHTML=''; if(empty) empty.classList.remove('hidden'); return; }
      if(empty) empty.classList.add('hidden');
      const sorted=[..._alarms].sort((a,b)=>a.time.localeCompare(b.time));
      const soundNames=['🔔','🎵','⚡','🌊'];
      list.innerHTML=sorted.map(a=>{
        const {disp,ampm}=Clock.fmt12(a.time);
        const cd=Clock.countdown(a);
        const chips=Clock.DS.map((d,i)=>`<span class="dchip${a.days.includes(i)?' on':''}">${d}</span>`).join('');
        const badges=[
          a.challenge?'<span class="ac-badge" title="Math Challenge">🧮</span>':'',
          a.smart?'<span class="ac-badge" title="Smart Wake">🎯</span>':'',
          a.gradual?'<span class="ac-badge" title="Gradual Volume">📈</span>':'',
          a.shake?'<span class="ac-badge" title="Shake Snooze">📳</span>':'',
        ].join('');
        return `<div class="alarm-card${a.active?'':' off'}" style="border-left-color:${a.color||'#8b5cf6'}">
          <div class="ac-top">
            <div class="ac-time-block">
              <div class="ac-time" style="color:${a.active?(a.color||'#8b5cf6'):'rgba(255,255,255,.25)'}">${disp}<span class="ac-ampm">${ampm}</span></div>
              <div class="ac-label">${a.label||'Alarm'}</div>
            </div>
            <div class="ac-right">
              ${cd?`<div class="ac-countdown">${cd}</div>`:'<div class="ac-countdown" style="color:var(--text3)">off</div>'}
              <label class="sw"><input type="checkbox" ${a.active?'checked':''} onchange="AlarmEngine.setActive('${a.id}',this.checked)"/><span class="sw-track"></span></label>
            </div>
          </div>
          <div class="ac-bottom">
            <div class="ac-days">${chips}</div>
            <div class="ac-badges">${soundNames[a.sound||0]} ${badges}</div>
            <div class="ac-actions">
              <button class="btn-ac" onclick="UI.loadEdit('${a.id}')">✏️</button>
              <button class="btn-ac btn-del" onclick="AlarmEngine.delete('${a.id}')">🗑</button>
            </div>
          </div>
        </div>`;
      }).join('');
    },
  };
})();
