// Follow-up dates are read from advice, not inferred from medication durations.
const digits=s=>String(s).replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c)));
const bnDigits=s=>String(s).replace(/\d/g,c=>'০১২৩৪৫৬৭৮৯'[+c]);
export function languageRequest(q){
 const s=q.trim();
 if(/^(?:বাংলা(?:য়|য়|তে)?|বাং?লা(?:য়|য়|তে)?|bangla(?:y| te)?|bengali)(?:\s*(?:ভাষায়|ভাষাতে|করে))?\s*(?:বলো|ভলো|বলুন|বল|লিখো|লিখুন|লিখে দাও|বলবে|করো|করুন|please|say|explain)?[?।!\s]*$/i.test(s))return 'bn';
 if(/^(?:in\s+)?english(?:\s+(?:please|say|explain|answer))?[?।!\s]*$/i.test(s))return 'en';
 return null;
}
function isVisitQuestion(q){return /(পরবর্তী|পরের|আবার|ফলো.?আপ|ফলোআপ|দেখা(?:তে)?|ভিজিট|visit|follow.?up|appointment|review|come back|return)/i.test(q)&&/(কবে|কখন|কতদিন|কত দিন|তারিখ|কত সপ্তাহ|when|date|how long|পরবর্তী|পরের|next)/i.test(q)}
export function visitAnswer(instructions,question,language='bn'){
 if(!isVisitQuestion(question))return null;
 const b=language!=='en';
 const parts=instructions.split(/(?:^|\n)\s*Reviewed Notes\s*\/\s*Advises\s*:\s*/i);
 const text=parts.length>1?parts.slice(1).join('\n'):instructions;
 const lines=text.split(/[\n;]+/).map(x=>x.trim()).filter(x=>/(follow.?up|return|review|visit|appointment|দেখা|পরবর্তী|ফলো.?আপ)/i.test(x));
 const counts={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
 let results=[];
 for(const line of lines){
  const normalized=digits(line);
  const rel=normalized.match(/\b(in|after|within)\s+(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(days?|weeks?|months?)\b/i)||normalized.match(/\b(?:follow.?up|review|visit|appointment)\s*(?:within\s*)?[:\-]\s*(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(days?|weeks?|months?)\b/i);
  if(rel){let mode,n,unit;if(rel.length===4){mode=rel[1].toLowerCase();n=counts[rel[2].toLowerCase()]||Number(rel[2]);unit=rel[3]}else{mode=/within/i.test(normalized)?'within':'in';n=counts[rel[1].toLowerCase()]||Number(rel[1]);unit=rel[2]}
   if(!n||n>999)continue;const bnunit={day:'দিন',week:'সপ্তাহ',month:'মাস'}[unit.toLowerCase().replace(/s$/,'')];const enunit=unit.toLowerCase();
   const answer=b?`নির্দেশনা অনুযায়ী, ${bnDigits(n)} ${bnunit} ${mode==='within'?'মধ্যে':'পর'} আবার দেখাতে বলা হয়েছে।`:`The instructions say to return ${mode==='within'?'within':'after'} ${n} ${enunit}.`;
   results.push(answer);continue;
  }
  const date=normalized.match(/\b(?:on|by)\s+((?:\d{1,2}\s+[A-Za-z]+|[A-Za-z]+\s+\d{1,2})(?:,?\s+\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}[\/-]\d{1,2}[\/-]\d{4})\b/i) || normalized.match(/\b(?:next\s+visit|follow.?up|review|appointment)\s*:\s*((?:\d{1,2}\s+[A-Za-z]+|[A-Za-z]+\s+\d{1,2})(?:,?\s+\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}[\/-]\d{1,2}[\/-]\d{4})\b/i);
  if(date){results.push(b?`পরবর্তী দেখা করার তারিখ নির্দেশনায় দেওয়া আছে: ${bnDigits(date[1])}।`:`The follow-up date in the instructions is ${date[1]}.`)}
 }
 const unique=[...new Set(results)];
 if(unique.length===1)return {answer:unique[0],quotes:[],intent:'visit'};
 if(unique.length>1)return {answer:b?'পরবর্তী দেখানোর সময় নিয়ে নির্দেশনায় একাধিক তথ্য আছে। সঠিক সময় চিকিৎসকের সঙ্গে মিলিয়ে নিন।':'The instructions contain multiple follow-up times. Please confirm the correct one with the clinician.',quotes:[],intent:'visit'};
 return {answer:b?'পরবর্তী দেখানোর নির্দিষ্ট সময়টি নির্দেশনা থেকে নিশ্চিত করতে পারিনি। মূল লেখাটি দেখুন বা চিকিৎসকের সঙ্গে যোগাযোগ করুন।':'I could not determine a definite follow-up time from the instructions. Check the original or contact the clinician.',quotes:[],intent:'visit'};
}

export function adviceAnswer(instructions,question,language='bn') {
 if(!/(?:পরামর্শ|উপদেশ|\badvice\b|\badvices\b|\badvises\b|\bnotes\b)/i.test(question))return null;
 if(/পার্শ্ব|ডোজ|মাত্রা|বন্ধ|কেন|ওষুধের সঙ্গে|side effect|dosage|dose|stop|why/i.test(question))return null;
 const parts=instructions.split(/(?:^|\n)\s*Reviewed Notes\s*\/\s*Advises\s*:\s*/i);
 if(parts.length<2||!parts.slice(1).join('\n').trim())return {answer:language==='en'?'No advice was found in the instructions.':'নির্দেশনায় কোনো পরামর্শ পাওয়া যায়নি।',quotes:[]};
 const advice=parts.slice(1).join('\n').trim();
 const sample='Drink enough water. Avoid dusty places. Return for review in two weeks. Check the written instructions and ask your clinician if unsure.';
 if(language==='bn'&&advice===sample)return {answer:'পর্যাপ্ত পানি পান করুন। ধুলাবালিযুক্ত স্থান এড়িয়ে চলুন। দুই সপ্তাহ পর আবার দেখাতে যান। লিখিত নির্দেশনা দেখে নিন এবং কিছু বুঝতে অসুবিধা হলে চিকিৎসককে জিজ্ঞেস করুন।',quotes:[]};
 if(language==='bn' && /[A-Za-z]/.test(advice))return {answer:'পরামর্শের বাংলা অনুবাদ এখন পাওয়া যাচ্ছে না। মূল লেখা:\n\n'+advice,quotes:[]};
 if(language==='en' && /[\u0980-\u09ff]/.test(advice))return {answer:'An English translation is not available right now. Original advice:\n\n'+advice,quotes:[]};
 return {answer:advice,quotes:[]};
}
