/**
 * app.js — Main Application Bootstrapper
 */
const App = (() => {
  let _toastT=null;
  return {
    init:()=>{
      NotifMgr.init();
      AlarmEngine.init();
      Stats.render();
      SleepPlanner.recalc();
      UI.updateNextPill();

      Clock.init((now)=>{
        AlarmEngine.renderList();
        UI.updateNextPill();
      });
      Clock.renderAlarmMarkers();

      // Day buttons
      document.querySelectorAll('.dday').forEach(btn=>btn.addEventListener('click',()=>btn.classList.toggle('on')));

      // Ambience timer
      document.getElementById('amb-timer')?.addEventListener('change',e=>{
        Ambience.scheduleStop(parseInt(e.target.value));
      });

      // Service Worker
      if('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(()=>{});
      }

      // PWA install
      let deferredInstall=null;
      window.addEventListener('beforeinstallprompt',e=>{
        e.preventDefault(); deferredInstall=e;
        const btn=document.getElementById('btn-install');
        if(btn){ btn.classList.remove('hidden'); btn.onclick=()=>{ deferredInstall.prompt(); deferredInstall.userChoice.then(()=>{ deferredInstall=null; btn.classList.add('hidden'); }); }; }
      });

      // Message from SW (dismiss from notification tap)
      navigator.serviceWorker?.addEventListener('message',e=>{
        if(e.data?.type==='DISMISS_ALARM') AlarmEngine.dismiss();
      });

      console.log('[ZenWake] Initialized ✅');
    },

    showToast:(msg,dur=2800)=>{
      let t=document.getElementById('toast');
      if(!t){ t=document.createElement('div'); t.id='toast'; document.body.appendChild(t); }
      t.textContent=msg; t.classList.add('show');
      if(_toastT) clearTimeout(_toastT);
      _toastT=setTimeout(()=>t.classList.remove('show'),dur);
    },
  };
})();

document.addEventListener('DOMContentLoaded',()=>App.init());
