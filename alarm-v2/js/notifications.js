/**
 * notifications.js — Browser Notification Manager
 */
const NotifMgr = (() => {
  let _notif = null;
  return {
    init: () => {
      const btn=document.getElementById('btn-notif');
      const p=Notification?.permission;
      if(btn) { btn.textContent=p==='granted'?'🔔':p==='denied'?'🚫':'🔕'; btn.classList.toggle('active',p==='granted'); }
    },
    request: async () => {
      if(!('Notification' in window)){ App.showToast('❌ Browser notifications support nahi karta'); return; }
      if(Notification.permission==='denied'){ App.showToast('⚠️ Browser settings se allow karo'); return; }
      const p=await Notification.requestPermission();
      NotifMgr.init();
      if(p==='granted') App.showToast('✅ Notifications ON! Background mein bhi bajega');
    },
    fireAlarm: (alarm) => {
      if(Notification?.permission!=='granted') return;
      if(_notif) try{_notif.close()}catch{}
      try {
        _notif=new Notification(`⏰ ${alarm.label||'Alarm'} — ${alarm.time12}`,{
          body:'Tap to dismiss. Alarm band nahi hoga jab tak dismiss na karo!',
          requireInteraction:true,
          tag:'zenwake-alarm',
          silent:false,
        });
        _notif.onclick=()=>{ window.focus(); AlarmEngine.dismiss(); _notif.close(); };
      }catch{}
    },
    fire: (title,body='') => {
      if(Notification?.permission!=='granted') return;
      try{ new Notification(title,{body,tag:'zenwake-info'}); }catch{}
    },
    close: () => { if(_notif){try{_notif.close()}catch{}} _notif=null; },
  };
})();
