/**
 * ui.js — UI Controller (form, tabs, state)
 */
const UI = (() => {
  let _color='#8b5cf6', _sound=0, _diff='medium', _editId=null;
  const gid=s=>document.getElementById(s);
  const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

  return {
    switchTab:(tab,btn)=>{
      document.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
      document.querySelectorAll('.tnav').forEach(b=>b.classList.remove('active'));
      gid('tab-'+tab)?.classList.add('active');
      if(btn) btn.classList.add('active');
      if(tab==='stats') Stats.render();
      if(tab==='sleep') SleepPlanner.recalc();
    },

    setDayPreset:(p)=>{
      const map={weekdays:[1,2,3,4,5],weekend:[0,6],all:[0,1,2,3,4,5,6],once:[]};
      document.querySelectorAll('.dday').forEach(b=>{
        b.classList.toggle('on',(map[p]||[]).includes(parseInt(b.dataset.d)));
      });
    },

    pickSound:(s,btn)=>{ _sound=s; document.querySelectorAll('.sbtn').forEach(b=>b.classList.remove('on')); btn?.classList.add('on'); },
    getSound:()=>_sound,
    pickColor:(c,el)=>{ _color=c; document.querySelectorAll('.cdot').forEach(d=>d.classList.remove('on')); el?.classList.add('on'); },
    pickDiff:(d,btn)=>{ _diff=d; document.querySelectorAll('.diff-btn').forEach(b=>b.classList.remove('on')); btn?.classList.add('on'); },

    getDays:()=>Array.from(document.querySelectorAll('.dday.on')).map(b=>parseInt(b.dataset.d)),

    loadEdit:(id)=>{
      const a=AlarmEngine.getAlarms().find(x=>x.id===id);
      if(!a) return;
      _editId=id; _color=a.color||'#8b5cf6'; _sound=a.sound||0; _diff=a.diff||'medium';
      gid('f-time').value=a.time;
      gid('f-label').value=a.label||'';
      gid('f-vol').value=a.volume||80;
      gid('fvol-label').textContent=(a.volume||80)+'%';
      gid('f-gradual').checked=a.gradual!==false;
      gid('f-challenge').checked=!!a.challenge;
      gid('f-smart').checked=!!a.smart;
      gid('f-mission').checked=!!a.mission;
      gid('f-shake').checked=a.shake!==false;
      gid('f-eid').value=id;
      document.querySelectorAll('.dday').forEach(b=>b.classList.toggle('on',a.days.includes(parseInt(b.dataset.d))));
      document.querySelectorAll('.sbtn').forEach(b=>b.classList.toggle('on',parseInt(b.dataset.s)===_sound));
      document.querySelectorAll('.cdot').forEach(d=>d.classList.toggle('on',d.dataset.c===_color));
      document.querySelectorAll('.diff-btn').forEach(b=>b.classList.toggle('on',b.dataset.diff===_diff));
      gid('form-htitle').textContent='✏️ Alarm Edit Karo';
      gid('btn-save').textContent='✓ UPDATE KARO';
      gid('btn-cancel').classList.remove('hidden');
      UI.switchTab('add',document.querySelector('[data-tab=add]'));
    },

    cancelEdit:()=>{ _editId=null; UI.resetForm(); UI.switchTab('alarms',document.querySelector('[data-tab=alarms]')); },

    resetForm:()=>{
      _editId=null; _color='#8b5cf6'; _sound=0; _diff='medium';
      gid('f-time').value='07:00'; gid('f-label').value='';
      gid('f-vol').value=80; gid('fvol-label').textContent='80%';
      gid('f-gradual').checked=true; gid('f-challenge').checked=true;
      gid('f-smart').checked=false; gid('f-mission').checked=false;
      gid('f-shake').checked=true; gid('f-eid').value='';
      document.querySelectorAll('.dday').forEach(b=>b.classList.toggle('on',[1,2,3,4,5].includes(parseInt(b.dataset.d))));
      document.querySelectorAll('.sbtn').forEach((b,i)=>b.classList.toggle('on',i===0));
      document.querySelectorAll('.cdot').forEach((d,i)=>d.classList.toggle('on',i===0));
      document.querySelectorAll('.diff-btn').forEach(b=>b.classList.toggle('on',b.dataset.diff==='medium'));
      gid('form-htitle').textContent='🆕 Naya Alarm';
      gid('btn-save').textContent='＋ ALARM SAVE KARO';
      gid('btn-cancel').classList.add('hidden');
    },

    updateNextPill:()=>{
      const alarms=AlarmEngine.getAlarms();
      let best=null,bestMin=Infinity;
      alarms.forEach(a=>{ if(!a.active) return; const c=Clock.countdown(a); if(!c) return;
        const m=(c.match(/(\d+)h/)?parseInt(c.match(/(\d+)h/)[1])*60:0)+(c.match(/(\d+)m/)?parseInt(c.match(/(\d+)m/)[1]):0);
        if(m<bestMin){bestMin=m;best=c;}
      });
      const pill=gid('next-pill');
      if(pill&&best){ gid('next-pill-text').textContent=`Next: ${best}`; pill.classList.remove('hidden'); }
      else if(pill) pill.classList.add('hidden');

      // Tagline
      const h=new Date().getHours();
      const tags=h<12?'Good morning ☀️':h<17?'Good afternoon 🌤️':h<21?'Good evening 🌆':'Good night 🌙';
      const tl=gid('app-tagline'); if(tl) tl.textContent=tags;
    },
  };
})();

/* AlarmMgr bridges form → AlarmEngine */
const AlarmMgr = {
  saveFromForm:()=>{
    const time=document.getElementById('f-time')?.value;
    const label=document.getElementById('f-label')?.value.trim()||'Alarm';
    if(!time){ App.showToast('⚠️ Time select karo!'); return; }
    const days=UI.getDays();
    const data={
      time, label, days,
      sound:UI.getSound(),
      volume:parseInt(document.getElementById('f-vol')?.value||80),
      color:document.querySelector('.cdot.on')?.dataset.c||'#8b5cf6',
      gradual:document.getElementById('f-gradual')?.checked,
      challenge:document.getElementById('f-challenge')?.checked,
      smart:document.getElementById('f-smart')?.checked,
      mission:document.getElementById('f-mission')?.checked,
      shake:document.getElementById('f-shake')?.checked,
      diff:document.querySelector('.diff-btn.on')?.dataset.diff||'medium',
      active:true, repeat:days.length>0,
    };
    const eid=document.getElementById('f-eid')?.value;
    if(eid){ AlarmEngine.update(eid,data); App.showToast('✅ Alarm update ho gaya!'); }
    else { AlarmEngine.add({...data, id:Date.now().toString(36)+Math.random().toString(36).slice(2,5)}); App.showToast(`✅ Alarm set: ${Clock.fmt12(time).full}`); }
    UI.resetForm();
    UI.switchTab('alarms',document.querySelector('[data-tab=alarms]'));
  },
};
