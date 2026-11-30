// Time-list retrieval is deterministic; it does not ask the model to choose medicines.
const times={morning:{bn:'সকালে',en:'Morning'},noon:{bn:'দুপুরে',en:'Noon'},night:{bn:'রাতে',en:'Night'}};
const numeric=s=>String(s).replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c)));
export function questionTime(q){
 const s=q.toLowerCase().trim();
 // Complex questions are left to the conversational assistant, not silently reinterpreted.
 if(/কেন|কতদিন|কত দিন|পার্শ্ব|বন্ধ|বদল|উপকার|কিভাবে|কীভাবে|কেমন|খাবারের আগে|খাবারের পরে|খাবার আগে|খাবার পরে|খাওয়ার আগে|খাওয়ার পরে|why|how long|side effect|stop|change|benefit|before|after|খাবারের আগ|খাবারের পর|খাওয়ার আগ|খাওয়ার পর/i.test(s))return null;
 const found=[];
 if(/সকাল|ভোর|morning|breakfast|sokal|shokal/i.test(s))found.push('morning');
 if(/দুপুর|মধ্যাহ্ন|noon|midday|lunch|dupur/i.test(s))found.push('noon');
 if(/রাত|রাত্রি|night|evening|dinner|raat|rat(e|er)?\b/i.test(s))found.push('night');
 return found.length===1?found[0]:null;
}
function reviewedLines(instructions){
 const header='Reviewed slip data (one JSON object per medicine):\n',end='\n\nOriginal medicine instructions:\n';
 if(!instructions.startsWith(header))return null;
 const cut=instructions.indexOf(end,header.length);if(cut<0)return {invalid:true,items:[]};
 const lines=instructions.slice(header.length,cut).split('\n').filter(Boolean),items=[];
 try{for(const line of lines){const item=JSON.parse(line);if(!item || typeof item.name!=='string'||!item.name.trim()||!['tablet','capsule','spoon','puff','cream','ointment','other'].includes(item.form)||(!Array.isArray(item.doses)&&!item.as_needed&&!item.interval))throw Error();items.push(item);}if(!items.length||items.length>20)throw Error();return {invalid:false,items,original:instructions.slice(cut+end.length).split('\n\nReviewed Notes / Advises:')[0]};}catch{return {invalid:true,items:[]}}
}
const food={before:['খাবারের আগে','before food'],after:['খাবারের পরে','after food'],with:['খাবারের সঙ্গে','with food'],empty:['খালি পেটে','on an empty stomach'],either:['খাবারের সঙ্গে বা ছাড়া','with or without food'],other:['খাবারের নির্দেশনা মূল লেখায় দেখুন','see original food instruction']};
const units={tablet:['টা ট্যাবলেট','tablet(s)'],capsule:['টা ক্যাপসুল','capsule(s)'],spoon:['চামচ','spoon(s)'],mL:['মি.লি.','mL'],puff:['পাফ','puff(s)']};
const bnDigits=s=>String(s).replace(/[0-9]/g,c=>'০১২৩৪৫৬৭৮৯'[+c]);
function displayDuration(value,language){
 if(!value||language!=='bn')return value;
 const m=String(value).trim().match(/^(\d+|[০-৯]+)\s*(days?|weeks?|months?|years?)$/i);
 if(!m)return value;
 const unit={day:'দিন',week:'সপ্তাহ',month:'মাস',year:'বছর'}[m[2].toLowerCase().replace(/s$/,'')];
 return bnDigits(m[1])+' '+unit;
} 
function outputItem(item,d,language){
 const b=language==='bn',q=b?bnDigits(d.quantity):String(d.quantity),unit=units[d.unit]?.[b?0:1]||(b?'একক যাচাই করুন':'unit needs checking');
 const name=[item.name,item.strength].filter(Boolean).join(' ');const f=food[item.food]?.[b?0:1];const dur=displayDuration(item.duration,language);
 return `${name} — ${q} ${unit}${f?' · '+f:''}${dur?' · '+dur:''}`;
}
function legacyItem(line,p,time,language){
 const b=language==='bn', index={morning:1,noon:2,night:3}[time];
 let name=line.split(/\s*[—–]\s*/)[0].trim();if(name===line)name=line.slice(0,p.index).trim().replace(/[—–:-]+\s*$/,'');
 if(!name)return line;
 const v=b?bnDigits(p[index]):p[index];
 const forms=/\b(tablets?|capsules?|syrup|suspension|liquid|puffs?)\b/i.exec(name);const form=forms?.[1]?.toLowerCase()||'';
 const unit=/^tablets?$/.test(form)?(b?'টা ট্যাবলেট':'tablet(s)'):/^capsules?$/.test(form)?(b?'টা ক্যাপসুল':'capsule(s)'):(b?'পরিমাণ (একক উল্লেখ নেই)':'quantity (unit not stated)');
 const meal=/\b(before|after|with)\s+(food|meals?|breakfast|lunch|dinner)\b/i.exec(line);
 let mealText='';if(meal){const named={breakfast:'morning',lunch:'noon',dinner:'night'}[meal[2].toLowerCase()];if(!named||named===time)mealText=food[meal[1].toLowerCase()]?.[b?0:1]||'';}
 const dur=/\bfor\s+(\d+)\s+(days?|weeks?|months?)\b/i.exec(line);let duration=dur?(b?bnDigits(dur[1])+' '+({day:'দিন',week:'সপ্তাহ',month:'মাস'}[dur[2].toLowerCase().replace(/s$/,'')]||dur[2]):dur[1]+' '+dur[2]):'';
 return name+' — '+v+' '+unit+(mealText?' · '+mealText:'')+(duration?' · '+duration:'');
}
export function timeAnswer(instructions,question,language='bn'){
 const time=questionTime(question);if(!time)return null;const b=language!=='en',idx={morning:0,noon:1,night:2}[time],reviewed=reviewedLines(instructions),matches=[],uncertain=[];
 if(reviewed){
  if(reviewed.invalid)return {answer:b?'স্লিপের তথ্য পড়া যায়নি। অনুগ্রহ করে নির্দেশনা যাচাই করুন।':'The slip data could not be read. Please check the instructions.',quotes:[]};
  const original=reviewed.original.split('\n');
  for(const item of reviewed.items){
   if(item.source_only || item.form==='cream' || item.form==='ointment'){uncertain.push(item.name);continue;}
   if(item.as_needed||item.interval)continue;
   if(!Array.isArray(item.doses)){uncertain.push(item.name);continue}
   const rows=item.doses.filter(d=>d&&d.time===time);
   for(const d of rows){
    if(typeof d.quantity!=='string'||!d.quantity.trim()||!d.unit){uncertain.push(item.name);continue}
    const line=original.find(x=>x.toLowerCase().includes(item.name.toLowerCase()));
    const pat=line?.match(/(?:^|[^\d০-৯+])([0-9০-৯]+)\s*\+\s*([0-9০-৯]+)\s*\+\s*([0-9০-৯]+)(?!\s*\+|[0-9০-৯])/);
    if(pat && Number(numeric(pat[idx+1]))!==Number(numeric(d.quantity))){uncertain.push(item.name);continue}
    // Only flag a conflict when the original explicitly states a comparable food relation.
    const meal=line?.match(/\b(before|after|with)\s+(food|meals?|breakfast|lunch|dinner)\b/i);
    const mealTime=meal&&({breakfast:'morning',lunch:'noon',dinner:'night'}[meal[2].toLowerCase()]);
    const originalFood=meal && (!mealTime||mealTime===time) ? meal[1].toLowerCase() : null;
    if(originalFood && item.food && ['before','after','with'].includes(item.food) && originalFood!==item.food){
      uncertain.push(item.name);matches.push(outputItem({...item,food:'other'},d,language));
    } else matches.push(outputItem({...item,food:originalFood ? item.food : null},d,language));
   }
   const line=original.find(x=>x.toLowerCase().includes(item.name.toLowerCase()));const pat=line?.match(/(?:^|[^\d০-৯+])([0-9০-৯]+)\s*\+\s*([0-9০-৯]+)\s*\+\s*([0-9০-৯]+)(?!\s*\+|[0-9০-৯])/);
   if(pat && Number(numeric(pat[idx+1]))>0 && rows.length===0)uncertain.push(item.name);
  }
 }else{
  const marker=/^Reviewed medicine instructions:\s*$/im.exec(instructions);
  const raw=(marker?instructions.slice(marker.index+marker[0].length):instructions)
   .split(/\n\s*(?:Reviewed Notes\s*\/\s*Advises|notes?|advice|পরামর্শ|নোট)\s*:/i)[0];
  for(const line0 of raw.split('\n')){
   const line=line0.trim();if(!line||/^(?:Reviewed medicine instructions|notes?|advice|পরামর্শ|নোট)\s*:?$/i.test(line)||/^Fictional demonstration only\. Not medical advice\.?$/i.test(line))continue;
   if(/\b(as needed|when needed|if needed|every\s+\d+\s*(?:hours?|hrs?)|prn)\b/i.test(line))continue;
   const normalized=numeric(line),p=normalized.match(/(?:^|[^\d+])(\d+)\s*\+\s*(\d+)\s*\+\s*(\d+)(?!\s*\+|\d)/);
   if(p){
    const mentioned=[/\b(morning|breakfast)\b/i,/\b(noon|midday|lunch)\b/i,/\b(night|dinner|bedtime)\b/i];
    if(mentioned.some((rx,i)=>rx.test(line)&&Number(p[i+1])===0)){uncertain.push(line);continue}
    if(Number(p[idx+1])>0)matches.push(legacyItem(line,p,time,language));
   }else if((time==='morning'&&/\b(morning|breakfast)\b/i.test(line))||(time==='noon'&&/\b(noon|midday|lunch)\b/i.test(line))||(time==='night'&&/\b(night|dinner|bedtime)\b/i.test(line)))matches.push(line);
   else uncertain.push(line);
  }
 }
 let answer=(b?({morning:'সকালের ওষুধগুলো:',noon:'দুপুরের ওষুধগুলো:',night:'রাতের ওষুধগুলো:'}[time]):`Medicines for ${times[time].en.toLowerCase()}:`);
 if(matches.length)answer+='\n\n'+matches.map(x=>'• '+x).join('\n');
 else answer=b?`${times[time].bn} খাওয়ার কোনো ওষুধ নির্দেশনায় পাওয়া যায়নি।`:`No medicine was found for ${times[time].en.toLowerCase()} in the instructions.`;
 if(uncertain.length)answer+=b?'\n\nকিছু নির্দেশনা বা স্লিপের তথ্য অস্পষ্ট / অমিল হতে পারে। সম্পূর্ণ তালিকা নিশ্চিত করতে চিকিৎসকের সঙ্গে মিলিয়ে নিন।':'\n\nSome instructions or slip details may be unclear or conflicting. Check the complete list with the clinician.';
 return {answer,quotes:[],retrieval:true,time};
}

// Group the already retrieved time-specific list, rather than asking a model to select it again.
export function mealGroupAnswer(instructions, question, language='bn', previousTime=null){
 const q=question.toLowerCase();
 if(!/(খাবার|খাওয়ার|খাওয়ার|খাবারটা|food|meal|breakfast|lunch|dinner)/i.test(q) || !/(আগে|আগের|পরে|পরের|সঙ্গে|ছাড়া|ছাড়া|before|after|with)/i.test(q)) return null;
 if(!/(গ্রুপ|আলাদা|ভাগ|তালিকা|লিস্ট|একসাথে|একসঙ্গে|এক সাথে|এক সঙ্গে|কিভাবে|কীভাবে|group|separate|list|together)/i.test(q))return null;
 if(/পার্শ্ব|বন্ধ|বদল|কতদিন|কত দিন|side effect|stop|change|how long/i.test(q))return null;
 const explicit=[];if(/সকাল|ভোর|morning|breakfast/i.test(q))explicit.push('morning');if(/দুপুর|noon|midday|lunch/i.test(q))explicit.push('noon');if(/রাত|রাত্রি|night|evening|dinner/i.test(q))explicit.push('night');
 if(explicit.length>1)return null;
 const time=explicit[0]||previousTime;if(!times[time])return null;
 const b=language!=='en', source=timeAnswer(instructions,({morning:'morning',noon:'noon',night:'night'})[time],language);
 if(!source?.retrieval)return source;
 const items=source.answer.split('\n').filter(line=>line.startsWith('• '));
 const groups={before:[],after:[],with:[],unknown:[]};
 for(const line of items){
  let key=/খালি পেটে|খাবারের আগে|before food|empty stomach/i.test(line)?'before':/খাবারের পরে|after food/i.test(line)?'after':/খাবারের সঙ্গে|with food|with or without food/i.test(line)?'with':'unknown';
  groups[key].push(line);
 }
 const labels=b?{before:'খাবারের আগে:',after:'খাবারের পরে:',with:'খাবারের সঙ্গে বা অন্য নির্দেশনা:',unknown:'খাবারের সময় উল্লেখ নেই বা যাচাই দরকার:'}:{before:'Before food:',after:'After food:',with:'With food or other instructions:',unknown:'Food timing not stated or needs checking:'};
 let answer=b?`${times[time].bn} পাওয়া ওষুধগুলো খাবারের সময় অনুযায়ী:`:`Medicines found for ${times[time].en.toLowerCase()}, grouped by food timing:`;
 for(const key of ['before','after','with','unknown'])if(groups[key].length)answer+='\n\n'+labels[key]+'\n'+groups[key].join('\n');
 if(!items.length)answer+=b?'\n\nনির্দিষ্ট কোনো ওষুধ পাওয়া যায়নি।':'\n\nNo medicine was identified.';
 if(/অস্পষ্ট|অমিল|unclear|conflicting/i.test(source.answer))answer+=b?'\n\nকিছু নির্দেশনা অস্পষ্ট বা অমিল হতে পারে। সম্পূর্ণ তালিকা চিকিৎসকের সঙ্গে মিলিয়ে নিন।':'\n\nSome instructions may be unclear or conflicting. Check the complete list with the clinician.';
 if(/একসাথে|একসঙ্গে|এক সাথে|এক সঙ্গে|together/i.test(q))answer+=b?'\n\nএকই সময়ে একসঙ্গে খাওয়া যাবে কি না এই নির্দেশনা থেকে নিশ্চিত নয়। চিকিৎসক বা ফার্মাসিস্টকে জিজ্ঞেস করুন।':'\n\nThese instructions do not confirm whether the medicines can be taken together. Ask a clinician or pharmacist.';
 return {answer,quotes:[],retrieval:true,time};
}

// Answer a before/after-meal question by filtering only the relevant time list.
export function mealRelationAnswer(instructions,question,language='bn',previousTime=null){
 const q=question.toLowerCase();
 if(!/(খাবার|খাওয়ার|খাওয়ার|ভাত|food|meal|breakfast|lunch|dinner)/i.test(q))return null;
 if(/গ্রুপ|আলাদা|ভাগ|group|separate|together|একসাথে|একসঙ্গে/i.test(q))return null;
 if(/কেন|পার্শ্ব|বন্ধ|বদল|কতদিন|why|side effect|stop|change|how long/i.test(q))return null;
 const before=/(আগে|আগের|before|prior to)/i.test(q),after=/(পরে|পরের|after)/i.test(q);
 if(before===after)return null;
 const explicit=[];if(/সকাল|ভোর|morning|breakfast/i.test(q))explicit.push('morning');if(/দুপুর|noon|midday|lunch/i.test(q))explicit.push('noon');if(/রাত|রাত্রি|night|evening|dinner/i.test(q))explicit.push('night');
 const b=language!=='en';if(explicit.length>1)return {answer:b?'কোন সময়ের খাবারের কথা জানতে চান: সকাল, দুপুর, না রাত?':'Which meal do you mean: morning, noon or evening?',quotes:[]};
 const broadList=/\b(list|medicines|medication|drugs)\b|ওষুধগুলো|ওষুধগুলা|ওষুধের তালিকা/i.test(q);
 if(!explicit.length && broadList){
  const groups=[];for(const t of ['morning','noon','night']){const r=mealRelationAnswer(instructions,(before?'before ':'after ')+t+' meal',language,null);if(r)groups.push(r.answer)}
  return {answer:groups.join('\n\n'),quotes:[]};
 }
 const time=explicit[0]||previousTime;
 if(!times[time])return {answer:b?'কোন সময়ের খাবারের কথা জানতে চান: সকাল, দুপুর, না রাত?':'Which meal do you mean: morning, noon or evening?',quotes:[]};
 const result=timeAnswer(instructions,time,language);if(!result?.retrieval)return result;
 const all=result.answer.split('\n').filter(s=>s.startsWith('• ')),selected=[],unknown=[];
 for(const line of all){const relation=line.split(' · ').slice(1).join(' · ');if(/খাবারের আগে|before food|empty stomach|খালি পেটে/i.test(relation)){if(before)selected.push(line)}else if(/খাবারের পরে|after food/i.test(relation)){if(after)selected.push(line)}else unknown.push(line)}
 const label=b?`${times[time].bn} খাবারের ${before?'আগে':'পরে'}:`:`${before?'Before':'After'} the ${time==='morning'?'morning meal':time==='noon'?'noon meal':'evening meal'}:`;
 let answer=label+'\n\n'+(selected.length?selected.join('\n'):(b?'এই সময়ের জন্য এমন কোনো ওষুধ নির্দিষ্ট করে পাওয়া যায়নি।':'No medicine was specifically identified for this timing.'));
 if(unknown.length)answer+='\n\n'+(b?'খাবারের সময় পরিষ্কার নয় বা অন্য নির্দেশনা আছে, যাচাই করুন:':'Food timing is unclear or has another instruction; please check:')+'\n'+unknown.join('\n');
 if(/অস্পষ্ট|অমিল|unclear|conflicting/i.test(result.answer))answer+='\n\n'+(b?'কিছু নির্দেশনা অস্পষ্ট বা অমিল হতে পারে। চিকিৎসকের সঙ্গে মিলিয়ে নিন।':'Some instructions may be unclear or conflicting. Check with the clinician.');
 return {answer,quotes:[],retrieval:true,time};
}
export function inhalerAnswer(instructions,question,language='bn'){
 if(!/\b(inhaler|puffs?)\b|ইনহেলার|পাফ/i.test(question))return null;
 if(!/(how|use|take|dose|কত|কিভাবে|কীভাবে|কেমন|ব্যবহার|নিব|নেব|খাব)/i.test(question))return null;
 const data=reviewedLines(instructions);if(!data||data.invalid)return null;
 const found=data.items.filter(x=>x.as_needed && x.as_needed.unit==='puff' && /^[1-4]$/.test(String(x.as_needed.quantity)));
 if(found.length!==1)return null;
 const item=found[0],line=data.original.split('\n').find(s=>s.toLowerCase().includes(item.name.toLowerCase()));
 if(!line || !/\b(?:as needed|prn)\b/i.test(line))return null;
 const sourcePuffs=[...line.matchAll(/\b([1-4])\s+puffs?\b/gi)];if(sourcePuffs.length!==1||sourcePuffs[0][1]!==String(item.as_needed.quantity))return null;
 const q=String(item.as_needed.quantity),name=[item.name,item.strength].filter(Boolean).join(' '),b=language!=='en';
 return {answer:b?`${name}: প্রয়োজনমতো ${bnDigits(q)} পাফ। ইনহেলার ব্যবহারের পদ্ধতি নির্দেশনায় না থাকলে চিকিৎসক বা ফার্মাসিস্টের কাছে জেনে নিন।`:`${name}: ${q} ${q==='1'?'puff':'puffs'} as needed. For the inhaler technique, ask your clinician or pharmacist.`,quotes:[]};
}
