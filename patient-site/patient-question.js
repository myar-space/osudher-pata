const $=x=>document.getElementById(x);
const words={
 bn:{title:'নির্দেশনা নিয়ে প্রশ্ন করুন',desc:'সঠিক উত্তর দেওয়ার জন্য আপনার প্রশ্ন এবং যাচাইকৃত নির্দেশনা নিরাপদভাবে Firebase Cloud AI-তে পাঠানো হয়। শুধু কাল্পনিক তথ্য ব্যবহার করুন। AI ভুল করতে পারে; নিশ্চিত না হলে চিকিৎসককে জিজ্ঞেস করুন।',label:'আপনার প্রশ্ন',button:'প্রশ্ন করুন',wait:'উত্তর খোঁজা হচ্ছে…',empty:'প্রথমে প্রশ্ন লিখুন।',failed:'এখন উত্তর পাওয়া যাচ্ছে না। আবার চেষ্টা করুন অথবা চিকিৎসকের সঙ্গে যোগাযোগ করুন।',quote:'চিকিৎসকের লেখা থেকে: ',voice:'ডাক্তারের রেকর্ডিং',assistant:'সহায়ক AI',answer:'উত্তর',tip:'আগের কথোপকথন থেকে প্রসঙ্গ বোঝা হয়। পেজ রিফ্রেশ করলে কথোপকথন মুছে যাবে।',placeholder:'যেমন: সকালে কোন কোন ঔষধ খাবো?'},
 en:{title:'Ask about your instructions',desc:'Your question and the reviewed instructions are sent securely to Firebase Cloud AI to answer. Fictional data only. AI can make mistakes; ask your clinician if unsure.',label:'Your question',button:'Ask',wait:'Looking for an answer…',empty:'Please write a question first.',failed:'An answer is unavailable. Try again or contact your clinician.',quote:'From the clinician’s instructions: ',voice:'DOCTOR’S RECORDING',assistant:'AI ASSISTANT',answer:'ANSWER',tip:'Recent conversation provides context. Refreshing clears this conversation.',placeholder:'For example: Which medicines should I take in the morning?'}
};
const conversationHistory=[];
const lang=()=>document.documentElement.lang==='en'?'en':'bn';
function render(){const w=words[lang()];$('voice-kicker').textContent=w.voice;$('assistant-kicker').textContent=w.assistant;$('ask-tip').textContent=w.tip;$('ask-title').textContent=w.title;$('ask-description').textContent=w.desc;$('ask-label').textContent=w.label;$('ask-submit').textContent=w.button+' →';$('ask-question').placeholder=w.placeholder}
function el(tag,cls,value){let node=document.createElement(tag);node.className=cls;if(value!==undefined)node.textContent=value;return node}
// Quotes are already checked against the exact source by the AI module. JSON slip
// fields are displayed as a labelled rendering, never as a verbatim quotation.
function displayEvidence(instructions,quotes,language){
 const entries=[];const seen=new Set();const isBn=language==='bn';
 const bnDigits=t=>String(t).replace(/[0-9]/g,d=>'০১২৩৪৫৬৭৮৯'[+d]);
 const loc=(value,map)=>{const key=String(value).trim().toLowerCase();return Object.prototype.hasOwnProperty.call(map,key)?map[key]:null};
 const foodMap=isBn?{'after':'খাবারের পর','after food':'খাবারের পর','after meals':'খাবারের পর','after meal':'খাবারের পর','before':'খাবারের আগে','before food':'খাবারের আগে','before meals':'খাবারের আগে','before meal':'খাবারের আগে','with':'খাবারের সঙ্গে','with food':'খাবারের সঙ্গে','with meals':'খাবারের সঙ্গে','during meals':'খাবারের সঙ্গে','empty stomach':'খালি পেটে','without food':'খালি পেটে','before breakfast':'নাস্তার আগে','after breakfast':'নাস্তার পরে','before lunch':'দুপুরের খাবারের আগে','after lunch':'দুপুরের খাবারের পরে','before dinner':'রাতের খাবারের আগে','after dinner':'রাতের খাবারের পরে','ছারের পরে':'খাবারের পরে'}:{'after':'after food','after food':'after food','after meals':'after food','before':'before food','before food':'before food','before meals':'before food','with':'with food','with food':'with food','with meals':'with food','during meals':'with food','empty stomach':'on an empty stomach','without food':'on an empty stomach'};
 const timeMap=isBn?{morning:'সকাল',noon:'দুপুর',afternoon:'দুপুর',evening:'সন্ধ্যা',night:'রাত',dawn:'ভোর'}:{morning:'Morning',noon:'Noon',afternoon:'Afternoon',evening:'Evening',night:'Night',dawn:'Dawn'};
 const formMap=isBn?{tablet:'ট্যাবলেট',capsule:'ক্যাপসুল',syrup:'সিরাপ',suspension:'সাসপেনশন',injection:'ইনজেকশন',inhaler:'ইনহেলার',spray:'স্প্রে',drops:'ড্রপস',cream:'মলম',ointment:'মলম',gel:'জেল',patch:'প্যাচ'}:{};
 const durRe=/^(\d+(?:[-–]\d+)?)\s*(day|days|week|weeks|month|months)$/i;
 const durMap={day:'দিন',days:'দিন',week:'সপ্তাহ',weeks:'সপ্তাহ',month:'মাস',months:'মাস'};
 const locDuration=v=>{const m=String(v).trim().match(durRe);if(!m)return String(v).trim();const num=isBn?bnDigits(m[1].replace('-','–')):m[1];return num+' '+(isBn?durMap[m[2].toLowerCase()]:m[2].toLowerCase())};
 const locFood=v=>{const hit=loc(v,foodMap);if(hit)return hit;const lower=String(v).trim().toLowerCase();if(/\bafter\b/.test(lower))return isBn?'খাবারের পর':'after food';if(/\bbefore\b/.test(lower))return isBn?'খাবারের আগে':'before food';return String(v).trim()};
 const locTime=v=>{const hit=loc(v,timeMap);if(hit)return hit;return isBn?bnDigits(v):String(v)};
 const locQty=v=>isBn?bnDigits(v):String(v);
 const locForm=v=>{const hit=loc(v,formMap);return hit||String(v).trim()};
 const L=isBn?{medicine:'ওষুধ',strength:'শক্তি',form:'ধরন',duration:'মেয়াদ',food:'খাওয়ার নিয়ম',dose:'মাত্রা',asNeeded:'প্রয়োজনে',interval:'বিরতি',original:'মূল নির্দেশ',other:'অন্যান্য নির্দেশ',slip:'যাচাইকৃত স্লিপ — '}:{medicine:'Medicine',strength:'Strength',form:'Form',duration:'Duration',food:'Food',dose:'Dose',asNeeded:'As needed',interval:'Interval',original:'Original instruction',other:'Other instructions',slip:'Reviewed slip — '};
 for(const q of quotes||[]){
  if(typeof q!=='string'||!q.trim()||!instructions.includes(q))continue;
  const matches=instructions.split('\n').filter(line=>line.includes(q));
  let text=q.trim();
  if(matches.length===1&&matches[0].trim().startsWith('{')){
   try{const obj=JSON.parse(matches[0]),parts=[];
    const add=(label,value)=>{if(typeof value==='string'&&value.trim())parts.push(label+': '+value.trim())};
    add(L.medicine,obj.name);add(L.strength,obj.strength);add(L.form,typeof obj.form==='string'?locForm(obj.form):obj.form);add(L.duration,typeof obj.duration==='string'?locDuration(obj.duration):obj.duration);add(L.food,typeof obj.food==='string'?locFood(obj.food):obj.food);
    if(Array.isArray(obj.doses))for(const d of obj.doses){if(d&&typeof d==='object'){const values=[d.time!=null?locTime(d.time):null,d.quantity!=null?locQty(d.quantity):null,d.unit!=null?locForm(d.unit):null].filter(x=>typeof x==='string'&&x.trim());if(values.length)parts.push(L.dose+': '+values.join(' · '));}}
    if(obj.as_needed&&typeof obj.as_needed==='object'){const values=[obj.as_needed.quantity!=null?locQty(obj.as_needed.quantity):null,obj.as_needed.unit!=null?locForm(obj.as_needed.unit):null].filter(x=>typeof x==='string'&&x.trim());if(values.length)parts.push(L.asNeeded+': '+values.join(' '));}
    if(obj.interval&&typeof obj.interval==='object'){const v=obj.interval;const values=[v.hours&&((isBn?bnDigits(v.hours):String(v.hours))+' hours'),v.quantity!=null?locQty(v.quantity):null,v.unit!=null?locForm(v.unit):null].filter(x=>typeof x==='string'&&x.trim());if(values.length)parts.push(L.interval+': '+values.join(' · '));}
    add(L.original,obj.original_instruction);add(L.other,obj.other_instructions);
    if(!parts.length)continue;text=L.slip+parts.join(' · ');
   }catch{continue}
  }else if(/^\s*[\[{]/.test(text)||/"(?:name|doses|quantity|strength|time)"\s*:/.test(text)){continue;}
  if(!seen.has(text)){seen.add(text);entries.push(text)}
 }
 return entries;
}
$('ask-submit').onclick=async()=>{
 const w=words[lang()],language=lang(),field=$('ask-question'),q=field.value.trim(),instructions=window.patientVerifiedInstructions;
 if(!q){$('ask-feedback').textContent=w.empty;field.focus();return}
 if(!instructions)return;
 $('ask-feedback').textContent='';field.value='';
 const entry=el('div','conversation-turn'),question=el('p','question-bubble',q),bubble=el('div','answer-bubble'),label=el('span','answer-label',w.answer),answer=el('p','chat-answer',w.wait),quote=el('div','chat-quote');
 bubble.append(label,answer,quote);entry.append(question,bubble);$('conversation').hidden=false;$('conversation').append(entry);$('ask-submit').disabled=true;
 try{
  const {languageRequest}=await import('/patient-followup.js?v=advice-bn-4');
  const requestedLanguage=languageRequest(q),previous=conversationHistory.at(-1);
  const explicitLanguage=/(বাংলা(?:য়|য়|তে)?|bangla|bengali)/i.test(q)?'bn':/\b(?:in\s+)?english\b/i.test(q)?'en':null;
  const effectiveLanguage=requestedLanguage||explicitLanguage||language;
  const effectiveQuestion=requestedLanguage&&previous ? (previous.contextQuestion||previous.question) : q;
  const result=await (await import('/patient-ai-bundle.js?v=forms-11')).answerVerifiedQuestion(instructions,effectiveQuestion,effectiveLanguage,conversationHistory.slice(-4));
  answer.textContent=result.answer;if(result.quotes?.length){const readable=displayEvidence(instructions,result.quotes,effectiveLanguage);quote.textContent='';if(readable.length){const en=effectiveLanguage==='en';const det=document.createElement('details');det.className='chat-source';const sum=document.createElement('summary');sum.innerHTML='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg><span>'+(en?'Source':'উৎস দেখুন')+'</span>';const body=document.createElement('div');body.className='chat-source-body';body.textContent=readable.map(item=>'• '+item).join('\n');det.append(sum,body);quote.append(det);}else quote.textContent=effectiveLanguage==='en'?'Source could not be displayed; check the prescription.':'উৎস দেখানো যায়নি; প্রেসক্রিপশনটি আবার দেখুন।';}
  conversationHistory.push({question:q,contextQuestion:effectiveQuestion,answer:result.answer,time:result.time || null});if(conversationHistory.length>4)conversationHistory.shift();
 }

 catch(e){answer.textContent=w.failed}
 finally{$('ask-submit').disabled=false}
};
$('ask-question').addEventListener('keydown',e=>{if(e.key==='Enter' && !e.shiftKey && !e.isComposing && e.keyCode!==229){e.preventDefault();if(!$('ask-submit').disabled)$('ask-submit').click();}});
document.querySelectorAll('[data-language]').forEach(b=>b.addEventListener('click',render));render();
