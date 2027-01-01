// Integration candidate only. Not imported until approved backend, verified VAPID key & device test.
const SDK='https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging.js';
const key='tabung-push-consent-v1';
export function createTabungPush({app,auth,url,vapidKey}){
  if(typeof url!=='string'||!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)||!/^[-_A-Za-z0-9]{70,120}$/.test(vapidKey||''))throw Error('Push backend belum disediakan.');
  function read(){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
  function store(data){if(data)localStorage.setItem(key,JSON.stringify(data));else localStorage.removeItem(key);}
  function user(){const u=auth.currentUser;if(!u?.uid||!u?.emailVerified)throw Error('Sila log masuk semula.');return u;}
  async function sdk(){const m=await import(SDK);if(!await m.isSupported())throw Error('Pelayar tidak menyokong push.');return {m,messaging:m.getMessaging(app)};}
  async function call(action,deviceId,fields={}){
    const u=user(),token=await u.getIdToken();
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),30000);
    try{
      const resp=await fetch(url,{method:'POST',body:JSON.stringify({action,deviceId,idToken:token,...fields}),credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
      if(!resp.ok)throw Error('Sambungan push tidak tersedia.');
      const data=await resp.json();
      if(data.ok!==true)throw Error('Push belum dikemas kini: '+String(data.code||'unavailable'));
      return data;
    }finally{clearTimeout(timeout);}
  }
  function installedOnIos(){return !(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))||navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;}
  async function register(prefs,withGesture){
    if(!installedOnIos())throw Error('Pasang Tabung Kita pada Skrin Utama dahulu.');
    if(!('Notification'in window)||!('serviceWorker'in navigator))throw Error('Peranti ini tidak menyokong push.');
    const u=user(),prior=read();
    if(prior&&prior.uid!==u.uid)throw Error('Matikan push akaun lama pada peranti ini dahulu.');
    // Request from direct tap before any await not belonging to requestPermission.
    if(withGesture&&Notification.permission==='default'&&await Notification.requestPermission()!=='granted')throw Error('Kebenaran push tidak diberikan.');
    if(Notification.permission!=='granted')throw Error('Kebenaran push tidak diberikan.');
    if(!withGesture&&!prior?.consent)throw Error('Aktifkan push terlebih dahulu.');
    const {m,messaging}=await sdk(),registration=await navigator.serviceWorker.ready;
    const deviceId=prior?.deviceId||crypto.randomUUID();
    const token=await m.getToken(messaging,{vapidKey,serviceWorkerRegistration:registration});
    if(!token)throw Error('Token push belum tersedia.');
    if(user().uid!==u.uid)throw Error('Sesi akaun berubah.');
    const result=await call('register',deviceId,{consent:true,token,prefs:prefs||prior?.prefs});
    store({uid:u.uid,deviceId,consent:true,prefs:result.prefs});
    return result;
  }
  return {
    // Call directly from a user-tapped button to preserve iOS permission gesture.
    enable:p=>register(p,true),
    renew:()=>register(undefined,false),
    async status(){const d=read();if(d?.uid!==auth.currentUser?.uid||!d?.consent)return {active:false};return call('status',d.deviceId);},
    async updatePrefs(prefs){const d=read();if(d?.uid!==user().uid)throw Error('Belum diaktifkan.');const r=await call('prefs',d.deviceId,{prefs});store({...d,prefs:r.prefs});return r;},
    async disable(){const d=read();if(d?.uid!==user().uid)throw Error('Log masuk ke akaun yang mengaktifkan push.');let remote=false,deleted=false;try{await call('unregister',d.deviceId);remote=true;}catch{}try{const {m,messaging}=await sdk();deleted=await m.deleteToken(messaging);}catch{}if(!remote&&!deleted)throw Error('Push belum dapat dinyahaktifkan. Semak tetapan notifikasi peranti.');store(null);return {active:false};},
    async nudge(){const d=read();if(d?.consent&&d.uid===auth.currentUser?.uid)try{await call('nudge',d.deviceId);}catch{}}
  };
}
