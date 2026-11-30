// Exchange only an App Check token with the trusted bridge. Never send patient text.
const BRIDGE='https://osudher-audio-pata.vercel.app';
let pending=null;
window.getOsudherAppCheckToken=()=>{
 if(pending)return pending;
 pending=new Promise((resolve,reject)=>{
  const frame=document.createElement('iframe');frame.hidden=true;frame.src=BRIDGE+'/extension-app-check.html';
  const nonce=crypto.randomUUID();let timer;
  function cleanup(){clearTimeout(timer);window.removeEventListener('message',onMessage);frame.remove();}
  function onMessage(e){if(e.origin!==BRIDGE||e.source!==frame.contentWindow||!e.data||e.data.nonce!==nonce)return;
    if(e.data.type==='osudher-app-check-result'&&typeof e.data.token==='string'&&Number.isFinite(e.data.expireTimeMillis)){cleanup();resolve({token:e.data.token,expireTimeMillis:e.data.expireTimeMillis})}
    else if(e.data.type==='osudher-app-check-error'){cleanup();reject(new Error('App Check verification failed. Try again or use the web app.'))}}
  window.addEventListener('message',onMessage);frame.onload=()=>frame.contentWindow.postMessage({type:'osudher-app-check-request',nonce},BRIDGE);
  frame.onerror=()=>{cleanup();reject(Error('App Check bridge could not load.'))};timer=setTimeout(()=>{cleanup();reject(Error('App Check bridge timed out.'))},30000);document.body.append(frame);
 }).finally(()=>{pending=null});return pending;
};
