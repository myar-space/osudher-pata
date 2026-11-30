import {initializeApp} from 'firebase/app';
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from 'firebase/app-check';
import {getAI,getGenerativeModel,GoogleAIBackend,InferenceMode,InferenceSource} from 'firebase/ai';
const app=initializeApp({apiKey:'YOUR_FIREBASE_WEB_API_KEY',authDomain:'osudherpata.firebaseapp.com',projectId:'osudherpata',appId:'1:917906848316:web:ff86ec86e9d7a8edc0e139'},'workspace-hybrid');
initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider('6LfB7TAuAAAAAIn5PeqzBaEENsxbGa4Y6lJqmXku'),isTokenAutoRefreshEnabled:true});
const ai=getAI(app,{backend:new GoogleAIBackend()});
const onDeviceParams={createOptions:{expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]}};
const local=getGenerativeModel(ai,{mode:InferenceMode.ONLY_ON_DEVICE,onDeviceParams});
const hybrid=getGenerativeModel(ai,{mode:InferenceMode.PREFER_ON_DEVICE,onDeviceParams,inCloudParams:{model:'gemini-3.5-flash-lite'}});
function result(r){const source=r.response.inferenceSource;if(source!==InferenceSource.ON_DEVICE&&source!==InferenceSource.IN_CLOUD)throw Error('Could not verify where this response ran.');return {text:r.response.text(),source:source===InferenceSource.ON_DEVICE?'device':'cloud'};}
window.firebaseLocalAI={initialize:p=>local.initializeDeviceModel(p),async prompt(text){const r=result(await local.generateContent(text));if(r.source!=='device')throw Error('On-device source could not be verified; result discarded.');return r.text;}};
// This method may fall back to cloud. Its only UI caller requires a privacy
// review and an explicit confirmation on every run, and never passes raw PDFs.
window.firebaseHybridAI={async prompt(text){return result(await hybrid.generateContent(text))}};
