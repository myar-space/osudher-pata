import {initializeApp} from 'firebase/app';
import {initializeAppCheck, ReCaptchaEnterpriseProvider, getToken} from 'firebase/app-check';
const parentOrigin='chrome-extension://hplppknpbjomhcoieepbfddelfaajjcj';
const app=initializeApp({apiKey:'YOUR_FIREBASE_WEB_API_KEY',authDomain:'osudherpata.firebaseapp.com',projectId:'osudherpata',appId:'1:917906848316:web:ff86ec86e9d7a8edc0e139'},'extension-check-bridge');
const check=initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider('6LfB7TAuAAAAAIn5PeqzBaEENsxbGa4Y6lJqmXku'),isTokenAutoRefreshEnabled:false});
window.addEventListener('message',async event=>{
 if(event.origin!==parentOrigin||event.source!==window.parent||event.data?.type!=='osudher-app-check-request'||typeof event.data.nonce!=='string'||event.data.nonce.length>100)return;
 const nonce=event.data.nonce;
 try{const r=await getToken(check);const payload=JSON.parse(atob(r.token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));const expiry=Number(payload.exp)*1000;if(!Number.isFinite(expiry)||expiry<=Date.now())throw Error('Invalid token expiry');event.source.postMessage({type:'osudher-app-check-result',nonce,token:r.token,expireTimeMillis:expiry},parentOrigin)}catch(e){event.source.postMessage({type:'osudher-app-check-error',nonce},parentOrigin)}
});
