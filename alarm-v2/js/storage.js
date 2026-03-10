/* storage.js — Persistent storage with versioning */
const Store = (() => {
  const K = {
    ALARMS:  'zw_alarms_v2',
    STATS:   'zw_stats_v2',
    FIRED:   'zw_fired_v2',
    WAKE_LOG:'zw_wakelog_v2',
    SETTINGS:'zw_settings_v2',
  };
  const g = (k,d=null) => { try{ const r=localStorage.getItem(k); return r?JSON.parse(r):d; }catch{ return d; }};
  const s = (k,v) => { try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch{ return false; }};

  return {
    getAlarms:    ()  => g(K.ALARMS, []),
    saveAlarms:   (v) => s(K.ALARMS, v),
    getStats:     ()  => g(K.STATS, { streak:0, totalSnooze:0, totalDismissed:0, weekScores:{}, lastWakeDate:null }),
    saveStats:    (v) => s(K.STATS, v),
    getWakeLog:   ()  => g(K.WAKE_LOG, []),
    saveWakeLog:  (v) => s(K.WAKE_LOG, v.slice(-30)), // keep last 30
    getFired:     ()  => g(K.FIRED, {}),
    saveFired:    (v) => s(K.FIRED, v),
    getSettings:  ()  => g(K.SETTINGS, { sleepHours:7.5, wakeTime:'07:00' }),
    saveSettings: (v) => s(K.SETTINGS, v),

    markFired: (id, key) => {
      const f = g(K.FIRED, {});
      if (!f[id]) f[id] = {};
      f[id][key] = Date.now();
      s(K.FIRED, f);
    },
    isFired: (id, key) => {
      const f = g(K.FIRED, {});
      return !!(f[id]&&f[id][key]);
    },
    cleanFired: () => {
      const f = g(K.FIRED, {});
      const cut = Date.now() - 172800000;
      for(const id in f) for(const k in f[id]) if(f[id][k]<cut) delete f[id][k];
      s(K.FIRED, f);
    },
    addWakeEntry: (entry) => {
      const log = g(K.WAKE_LOG, []);
      log.unshift(entry);
      s(K.WAKE_LOG, log.slice(0,30));
    },
  };
})();
