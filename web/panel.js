const $ = id => document.getElementById(id);
const input = $('prescription');
let preparedSource = null;
function showPrepare(show){$('prepare').hidden=!show;const help=document.querySelector('#review .manual-help');if(help)help.hidden=!show;}
window.addEventListener('osudher-session-reset',()=>{preparedSource=null;showPrepare(true)});
function highlightMissing(target){
 if(!target)return;const mark=target.type==='checkbox'?(target.closest('label')||target):target;
 document.querySelectorAll('.workflow-attention').forEach(el=>{if(el!==mark)el.classList.remove('workflow-attention')});
 mark.classList.remove('workflow-attention','missing-shake');void mark.offsetWidth;mark.classList.add('workflow-attention','missing-shake');
 mark.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
 if(!target.disabled)target.focus({preventScroll:true});
 const clear=()=>mark.classList.remove('workflow-attention','missing-shake');target.addEventListener('input',clear,{once:true});target.addEventListener('change',clear,{once:true});if(target.tagName==='BUTTON')target.addEventListener('click',clear,{once:true});
}
window.highlightMissing=highlightMissing;

const bengali = new Intl.NumberFormat('en-US');
const printDoseLabel = (value, form) => { const v = bengaliDigits(value); if(form==='spoon') return v.replace(/\bspoons?\b/i,'চামচ').replace(/\bml\b/i,'মি.লি.'); return ['tablet','capsule'].includes(form) && /^[০-৯]+(?:[.,][০-৯]+)?$/.test(v.trim()) ? v.trim()+'টা' : v; };
const updateCount = () => $('character-count').textContent = `${bengali.format(input.value.length)} characters`;
input.addEventListener('input', updateCount);
// Source edits invalidate a prior preview, even when the slip cards were not edited.
input.addEventListener('input',()=>{$('print-preview').hidden=true;if(preparedSource!==input.value)showPrepare(true);});
$('verified-notes').addEventListener('input',()=>{$('print-preview').hidden=true;});
$('clear').addEventListener('click', () => { input.value = ''; input.dispatchEvent(new Event('input', {bubbles:true})); input.focus(); });
$('sample').addEventListener('click', () => {
  if (input.value.trim() && !confirm('Replace your current text with a fictional sample?')) return;
  input.value = 'Example medicine A 500 mg — 1 tablet in the morning and 1 at night, after food, for 5 days.\nExample medicine B 20 mg — 1 tablet at noon, after food, for 7 days.';
  input.dispatchEvent(new Event('input', {bubbles:true}));
});
$('import').addEventListener('click', async () => {
  $('import-status').textContent = 'Reading selected text…';
  try {
    const [tab] = await chrome.tabs.query({active: true, lastFocusedWindow: true});
    if (!tab?.id) throw new Error('No active browser tab found. Open the prescription webpage and try again.');
    const result = await chrome.scripting.executeScript({target: {tabId:tab.id}, func: () => window.getSelection()?.toString().trim() || ''});
    const selected = result[0]?.result;
    if (!selected) throw new Error('Select only the medicine instructions on the webpage, then click Import again.');
    if (selected.length > input.maxLength) throw Error('Selected medicine text is too long; no text was imported.');
    $('import-status').textContent='Processing selection on this device…';
    const ok=await window.osudherCleanAndPrepare(selected);
    if(ok){$('import-status').textContent='Import complete. Review the medicine cards, advice and original.';}
    else {$('import-status').textContent='Local AI could not prepare the selection. Open manual options to import it without AI.'; if(!input.value.trim()&&confirm('Local AI did not complete. Import the selected raw text for manual review instead? It may contain identifiers.')){input.value=selected;input.dispatchEvent(new Event('input',{bubbles:true}));}}
  } catch (e) { $('import-status').textContent = 'Could not read this website selection. For a PDF, open PDF manual options below. Chrome PDF viewer selections cannot be read directly.'; }
});
$('import-advice').addEventListener('click', async () => {
  const status = $('advice-import-status'), target = $('verified-notes');
  status.textContent = 'Reading selected advice…';
  try {
    const [tab] = await chrome.tabs.query({active:true, lastFocusedWindow:true});
    if (!tab?.id) throw Error('Open the prescription webpage and try again.');
    const result = await chrome.scripting.executeScript({target:{tabId:tab.id}, func:()=>window.getSelection()?.toString().trim() || ''});
    const selected = result[0]?.result;
    if (!selected) throw Error('Select the Notes / Advises text on the webpage first.');
    if (selected.length > target.maxLength) throw Error('Selected advice is too long; no text was imported.');
    if (target.value.trim() && !confirm('Replace the current advice with the selected text?')) { status.textContent='Import cancelled.'; return; }
    target.value = selected;
    target.dispatchEvent(new Event('input', {bubbles:true}));
    status.textContent = 'Advice imported. Check it against the original prescription.';
  } catch(e) { status.textContent = `Import failed: ${e.message} If selection is unavailable, copy and paste the advice instead. Chrome internal pages and the PDF viewer are not supported.`; }
});
const text = (tag, value, cls) => { const e=document.createElement(tag); if(cls)e.className=cls; e.textContent=value; return e; };
function addField(container, label, key, placeholder, kind='input') {
  const wrapper=document.createElement('div'); wrapper.className='field';
  const title=document.createElement('label'); title.textContent=label;
  const control=document.createElement(kind === 'form' ? 'select' : kind); control.dataset.key=key;
  if (kind==='form') { [['','Select / not specified'],['tablet','Tablet'],['capsule','Capsule'],['spoon','Syrup / liquid — spoon or mL'],['puff','Inhaler — puff'],['cream','Cream'],['ointment','Ointment'],['other','Other']].forEach(([value,label])=>{const option=text('option',label);option.value=value;control.append(option)}); }
  else if (kind==='select') { [['','Select / not specified'],['after','After food'],['before','Before food'],['empty','Empty stomach'],['with','With food'],['either','With or without food'],['other','Other — see original']].forEach(([value,label])=>{const option=text('option',label);option.value=value;control.append(option)}); }
  else { control.placeholder=placeholder; control.autocomplete='off'; }
  title.append(control); wrapper.append(title);container.append(wrapper);
}
function createDoseRow(list, presetTime="", presetQuantity="") {
  if (list.children.length >= 4) return;
  const row=document.createElement('div'); row.className='dose-editor';
  const time=document.createElement('select');time.className='dose-select'; time.setAttribute('aria-label','Dose time');
  [['','Select time'],['morning','🌅 Morning'],['noon','☀️ Noon'],['night','🌙 Night'],['bedtime','🛏️ Before bed']].forEach(([v,label])=>{const o=text('option',label);o.value=v;time.append(o)});
  const quantity=document.createElement('input');quantity.className='dose-input';quantity.placeholder='e.g. 1, 2, 3';quantity.inputMode='decimal';quantity.setAttribute('aria-label','Dose quantity');
  const unit=document.createElement('select');unit.className='dose-unit';unit.setAttribute('aria-label','Liquid dose unit');unit.hidden=true;
  [['','Unit'],['spoon','spoon'],['mL','mL']].forEach(([v,label])=>{const o=text('option',label);o.value=v;unit.append(o)});
  const remove=text('button','×','dose-remove');remove.type='button';remove.setAttribute('aria-label','Remove dose');remove.addEventListener('click',()=>row.remove());
  time.value=presetTime; quantity.value=presetQuantity; row.append(time,quantity,unit,remove);list.append(row);
  syncDoseUnits(list.closest('.editor'));
}
function syncDoseUnits(card){
  if(!card)return;const liquid=card.querySelector('[data-key="form"]').value==='spoon';
  card.querySelectorAll('.dose-editor').forEach(row=>{const q=row.querySelector('.dose-input'),unit=row.querySelector('.dose-unit');
    if(liquid){const match=q.value.trim().match(/^([0-9০-৯]+(?:\.[0-9০-৯]+)?)\s*(mL|spoons?|চামচ)$/i);if(match){q.value=match[1];unit.value=/^ml$/i.test(match[2])?'mL':'spoon'}unit.hidden=false;q.placeholder='e.g. 5';}
    else{if(!unit.hidden&&unit.value&&q.value.trim())q.value=q.value.trim()+' '+unit.value;unit.value='';unit.hidden=true;q.placeholder='e.g. 1, 2, 3';}
  });
}
function doseQuantity(row,liquid){const value=row.querySelector('.dose-input').value.trim();const unit=row.querySelector('.dose-unit').value;return liquid&&value&&unit?value+' '+unit:value;}

function unsupportedSchedule(source) {
  // Conservative keyword guard: false positives are safer than converting an unknown instruction.
  const ambiguousBedtimePattern = /\b(?:before\s+bed|bedtime)\b/i.test(source) && /\d+(?:\.\d+)?\s*\+\s*\d+(?:\.\d+)?\s*\+\s*\d+(?:\.\d+)?/.test(source.replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c))));
  const unparsedBangla = /[\u0980-\u09ff]/.test(source.replace(/[০-৯]/g,''));
  return unparsedBangla || /\b(?:nasal\s*spray|sprays?|mouthwash|gargle)\b/i.test(source) || ambiguousBedtimePattern || /\b(?:as\s+needed|prn|hours?|hrs?|hourly|inhalers?|puffs?|creams?|ointments?|gels?|eye\s+drops?|ear\s+drops?|q\s*\d+\s*h)\b/i.test(source);
}
// Only a simple, unambiguous instruction is mapped; all other topical text stays source-only.
function simpleTopical(source) {
 const m=source.match(/^(.+?)\s+(\d+(?:\.\d+)?\s*%)\s+(cream|ointment)\s*[—–-]\s*apply\s+to\s+the\s+affected\s+area\s+(once|twice|one time|two times|1 time|2 times)\s+(?:a day|per day|daily)(?:\s+for\s+(\d+)\s+(day|days|week|weeks))?\s*[.]?$/i);
 if(!m)return null;
 return {name:m[1].trim(),strength:m[2],form:m[3].toLowerCase(),frequency:/^(?:once|one time|1 time)$/i.test(m[4])?'1':'2',duration:m[5]?m[5]+' '+m[6]:''};
}
function intervalHours(source) {
  if (/\b(?:as\s+needed|prn|inhaler|puffs?|before\s+bed|bedtime)\b/i.test(source)) return null;
  const match=source.match(/\bevery\s+(\d+)\s*(?:hours?|hrs?)\b/i);
  return match ? match[1] : null;
}
function simplePrnPuffs(source) {
  if(!/\b(?:as\s+needed|prn)\b/i.test(source) || !/\b(?:inhalers?|puffs?)\b/i.test(source)) return null;
  if(/\b(?:hours?|hrs?|daily|every|maximum|max|up\s+to|repeat|after|before|twice|once|times?\s+(?:a|per))\b/i.test(source)) return null;
  const all=[...source.matchAll(/\b([1-4])\s+puffs?\b/gi)];
  return all.length===1 ? all[0][1] : null;
}
function bengaliDigits(value) { return String(value).replace(/[0-9]/g,c=>'০১২৩৪৫৬৭৮৯'[Number(c)]); }
function displayDuration(value) {
  const v=value.trim();
  if (/^as\s+needed[.!]?$/i.test(v)) return 'প্রয়োজনমতো';
  const m=v.match(/^(\d+|[০-৯]+)\s*(days?|weeks?|months?|years?)$/i);
  if(!m) return v;
  const unit=/^day/i.test(m[2])?'দিন':/^week/i.test(m[2])?'সপ্তাহ':/^month/i.test(m[2])?'মাস':'বছর';
  return `${bengaliDigits(m[1])} ${unit}`;
}
function inferDraft(source) {
  // Narrow, deterministic prototype. Anything not explicitly recognized stays blank.
  const normalized=source.replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c)));
  const strengthMatch=normalized.match(/\b(\d+(?:\.\d+)?\s*(?:mg|mcg|g|iu)(?:\s*\/\s*\d+(?:\.\d+)?\s*ml)?(?:\s*\+\s*\d+(?:\.\d+)?\s*(?:mg|mcg|g|iu))*)\b/i);
  const name=strengthMatch ? normalized.slice(0,strengthMatch.index).replace(/^\s*\d+[.)]\s*/, '').replace(/^(?:tab|cap)\.\s*/i, '').replace(/[\s–—:,-]+$/g,'').trim() : '';
  const pattern=normalized.match(/(?:^|[^\d])(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)(?![\d])/);
  const doses=[];
  if (!unsupportedSchedule(normalized)) {
    if (pattern) {
      ['morning','noon','night'].forEach((t,i)=>{const v=pattern[i+1]; if(Number(v)>0 && Number.isFinite(Number(v))) doses.push([t,v]);});
    } else {
      // Conservative: infer a dose only when one explicit whole tablet/capsule quantity
      // and exactly one named time occur in the same instruction.
      const quantity=normalized.match(/\b([1-4])\s+(?:tablet|tablets|capsule|capsules)\b/i);
      const mentioned=[['morning',/\bmorning\b/i],['noon',/\b(?:noon|midday)\b/i],['night',/\bnight\b/i],['bedtime',/\b(?:before\s+bed|(?:at\s+)?bedtime)\b/i]].filter(([,re])=>re.test(normalized));
      const quantities=[...normalized.matchAll(/\b[1-4]\s+(?:tablet|tablets|capsule|capsules)\b/gi)];
      if(quantity && mentioned.length===1 && quantities.length===1) doses.push([mentioned[0][0],quantity[1]]);
    }
  }
  const duration=normalized.match(/(?:\bfor\s+|(?:^|\s))(\d+)\s*(days?|weeks?|months?)\b/i);
  const foodMatches=[];
  if(/\bafter\s+(?:food|meals?|breakfast|lunch|dinner)\b/i.test(normalized)) foodMatches.push('after');
  if(/\bbefore\s+(?:food|meals?|breakfast|lunch|dinner)\b/i.test(normalized)) foodMatches.push('before');
  if(/\b(?:on\s+an?\s+)?empty\s+stomach\b/i.test(normalized)) foodMatches.push('empty');
  const tablet=/\b(?:tablets?|tab\.)/i.test(normalized),capsule=/\b(?:capsules?|cap\.)/i.test(normalized),liquid=/\b(?:syrup|suspension|liquid)\b/i.test(normalized) && !/\b(?:nasal\s*)?sprays?\b/i.test(normalized);
  const forms=[tablet&&'tablet',capsule&&'capsule',liquid&&'spoon'].filter(Boolean);
  // A named meal may apply to one dose only; require a human to choose.
  const namedMeal=/\b(before|after|with)\s+(breakfast|lunch|dinner)\b/i.exec(normalized);
  // A named meal can be applied only to a single matching dose, never to all
  // doses of a multi-dose medicine. Anything ambiguous remains for review.
  const mealTime={breakfast:'morning',lunch:'noon',dinner:'night'};
  const namedFood=namedMeal && doses.length===1 && doses[0][0]===mealTime[namedMeal[2].toLowerCase()] ? namedMeal[1].toLowerCase() : '';
  return {name, strength:strengthMatch?.[1]||'', doses, duration:duration ? `${duration[1]} ${duration[2]}` : '', food:foodMatches.length===1&&!namedMeal?foodMatches[0]:foodMatches.length===1&&namedMeal?namedFood:'', form:forms.length===1?forms[0]:''};
}
function createSlip(line='', aiDraft=null) {
  const topical=simpleTopical(line);
  const i=$('editors').children.length;
  const card=document.createElement('div');card.className='editor';
  card.append(text('h3',`Medicine ${bengali.format(i+1)}`));
  if(line) { card.append(text('p',line,'source')); if(intervalHours(line)) card.append(text('p','Interval instruction: review the interval and quantity below. It will not be converted into morning/noon/night.','unsupported-warning')); else if(simplePrnPuffs(line)) card.append(text('p','As-needed inhaler: verify the puff quantity and original conditions; no fixed schedule is assumed.','unsupported-warning')); else if(topical) card.append(text('p','Topical application: check the form, frequency, site and duration against the original. No times are assumed.','unsupported-warning')); else if(unsupportedSchedule(line)) card.append(text('p','This instruction cannot be safely converted to fixed-time pictograms. Keep the original instruction as text and confirm it against the prescription; no fixed schedule will be invented.','unsupported-warning')); }
  addField(card,'Medicine name','name','e.g. Example medicine');
  addField(card,'Strength','strength','e.g. 500 mg');
  addField(card,'Medicine form (select only if specified)','form','','form');
  addField(card,'Other instructions (optional)','otherInstructions','Optional: add verified instructions');
  const otherField=card.querySelector('[data-key="otherInstructions"]').closest('.field');otherField.hidden=true;
  if(topical){
    addField(card,'Applications per day — verify original','topicalFrequency','1 or 2');
    addField(card,'Application site — verify original','topicalSite','e.g. affected area');
    card.querySelector('[data-key="topicalFrequency"]').value=topical.frequency;
    card.querySelector('[data-key="topicalSite"]').value='affected area';
  }
  const otherReview=document.createElement('label');otherReview.className='other-source-review';otherReview.hidden=true;
  const otherCheck=document.createElement('input');otherCheck.type='checkbox';
  otherReview.append(otherCheck,document.createTextNode(' I checked the original instruction and any added text against the prescription.'));
  card.append(otherReview);
  function showOther(){const active=card.querySelector('[data-key="form"]').value==='other';otherField.hidden=!active;otherReview.hidden=!(unsupportedSchedule(line)&&!simplePrnPuffs(line)&&!intervalHours(line));if(otherReview.hidden)otherCheck.checked=false;}
  card.querySelector('[data-key="form"]').addEventListener('change',showOther);
  const doseTitle=text('div','Doses','dose-title'); const list=document.createElement('div');list.className='dose-list';
  const addDose=text('button','+ Add dose','add-dose');addDose.type='button';addDose.addEventListener('click',()=>createDoseRow(list));
  if(simplePrnPuffs(line)) {
    addField(card,'Puffs when needed — verify original','prnPuffs','e.g. 2');
  } else if(intervalHours(line)) {
    addField(card,'Interval in hours — verify original','intervalHours','e.g. 8');
    addField(card,'Quantity per interval — verify original','intervalQty','e.g. 1');
  } else card.append(doseTitle,list,addDose);
  const unitReview=document.createElement('label');unitReview.className='ai-review-confirm liquid-unit-review';unitReview.hidden=true;
  const unitCheck=document.createElement('input');unitCheck.type='checkbox';unitCheck.className='ai-reviewed';
  unitReview.append(unitCheck,document.createTextNode(' ⚠️ Check each liquid dose time, amount and unit against the prescription, then confirm.'));
  const unitMessage=text('p','','status liquid-unit-message');unitMessage.setAttribute('role','status');unitMessage.hidden=true;
  card.append(unitReview,unitMessage);
  const invalidLiquidFields=row=>{
    const time=row.querySelector('.dose-select'),amount=row.querySelector('.dose-input'),unit=row.querySelector('.dose-unit');
    const normalized=amount.value.trim().replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c)));
    return [!time.value&&time,(!/^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)$/.test(normalized)||Number(normalized)<=0)&&amount,!unit.value&&unit].filter(Boolean);
  };
  const updateUnitReview=()=>{const liquid=card.querySelector('[data-key="form"]').value==='spoon';unitReview.hidden=!liquid;unitCheck.disabled=!liquid;const rows=[...list.querySelectorAll('.dose-editor')];if(!liquid||!rows.length||rows.some(row=>invalidLiquidFields(row).length))unitCheck.checked=false;};
  unitReview.addEventListener('click',e=>{
    const rows=[...list.querySelectorAll('.dose-editor')];
    if(!rows.length){e.preventDefault();unitCheck.checked=false;unitMessage.textContent='Add a dose and complete its time, amount and unit before confirming.';unitMessage.hidden=false;highlightMissing(addDose);return;}
    const missing=rows.flatMap(invalidLiquidFields);
    if(!missing.length){unitMessage.hidden=true;unitMessage.textContent='';list.querySelectorAll('.workflow-attention').forEach(field=>field.classList.remove('workflow-attention','missing-shake'));return;}
    e.preventDefault();unitCheck.checked=false;
    list.querySelectorAll('.workflow-attention').forEach(el=>el.classList.remove('workflow-attention','missing-shake'));
    unitMessage.textContent='Complete the time, positive amount and unit for every dose, or remove an unused row. If not specified, check with the clinician; do not guess.';unitMessage.hidden=false;
    for(const field of missing){
      field.classList.remove('workflow-attention','missing-shake');void field.offsetWidth;field.classList.add('workflow-attention','missing-shake');
      const clear=()=>field.classList.remove('workflow-attention','missing-shake');field.addEventListener('input',clear,{once:true});field.addEventListener('change',clear,{once:true});
    }
    missing[0].scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});missing[0].focus({preventScroll:true});
  },true);
  card.querySelector('[data-key="form"]').addEventListener('change',()=>{unitCheck.checked=false;updateUnitReview()});
  list.addEventListener('input',e=>{if(e.target.matches('.dose-input,.dose-select,.dose-unit')){unitCheck.checked=false;unitMessage.hidden=true;unitMessage.textContent='';updateUnitReview()}});
  list.addEventListener('change',e=>{if(e.target.matches('.dose-input,.dose-select,.dose-unit')){unitCheck.checked=false;unitMessage.hidden=true;unitMessage.textContent='';updateUnitReview()}});
  list.addEventListener('click',e=>{if(e.target.closest('.dose-remove')){unitCheck.checked=false;updateUnitReview()}});
  addDose.addEventListener('click',()=>{unitCheck.checked=false;updateUnitReview()});
  addField(card,'Duration (include days or months)','duration','e.g. ৫ দিন');
  addField(card,'Food instruction','food','','select');
  const actions=document.createElement('div'); actions.className='card-actions';
  const remove=text('button','Remove slip','remove-slip');remove.type='button';
  remove.addEventListener('click',()=>{card.remove();$('print-preview').hidden=true;if(!$('editors').children.length){$('preview').hidden=true;showPrepare(true);}});
  actions.append(remove);card.append(actions);
  if(line){const draft=inferDraft(line);for (const key of ['name','strength','duration','food','form']) card.querySelector(`[data-key="${key}"]`).value=draft[key];
    if(simplePrnPuffs(line)) { card.querySelector('[data-key="prnPuffs"]').value=simplePrnPuffs(line); card.querySelector('[data-key="form"]').value='puff'; }
    else if(intervalHours(line)) { card.querySelector('[data-key="intervalHours"]').value=intervalHours(line); const explicit=line.match(/\b([1-4])\s+(?:tablet|tablets|capsule|capsules)\b/i); if(explicit)card.querySelector('[data-key="intervalQty"]').value=explicit[1]; }
    else if(draft.doses.length)draft.doses.forEach(([time,quantity])=>createDoseRow(list,time,quantity));else createDoseRow(list);}
  else createDoseRow(list);
  if(aiDraft && line){
    for(const key of ['name','strength','duration']) {
      if(aiDraft[key]) card.querySelector(`[data-key="${key}"]`).value=aiDraft[key];
    }
    function requireGuessReview(field, label) {
      const group=field.closest('.field');
      const review=document.createElement('label'); review.className='ai-review-confirm';
      const check=document.createElement('input'); check.type='checkbox';check.className='ai-reviewed';
      review.append(check,document.createTextNode(' ⚠ '+label+' — checked'));
      group.append(review);
    }
    // Use AI-extracted explicit dose only after source and schedule checks; never guess.
    // A 1+0+1 pattern continues to use the existing deterministic mapping.
    if(!unsupportedSchedule(line) && !/\d+\s*\+\s*\d+\s*\+\s*\d+/.test(line) && Array.isArray(aiDraft.doses) && aiDraft.doses.length){
      list.replaceChildren();
      for(const d of aiDraft.doses){if(d && ['morning','noon','night','bedtime'].includes(d.time) && typeof d.quantity==='string')createDoseRow(list,d.time,d.quantity+(d.unit==='mL'||d.unit==='spoon'?' '+d.unit:''));}
    }
    const nameField=card.querySelector('[data-key="name"]');
    const nameNow=nameField.value.trim();
    const genericAfterStrength=line.match(/\b\d+(?:\.\d+)?\s*(?:mg|mcg|g|iu)\s*\(([^()]{1,60})\)/i);
    if(nameNow && genericAfterStrength && !nameNow.includes('(') && line.toLowerCase().includes(nameNow.toLowerCase()) && /^[A-Za-z][A-Za-z .-]*$/.test(genericAfterStrength[1].trim())) nameField.value=`${nameNow} (${genericAfterStrength[1].trim()})`;
    const sourceOnly=unsupportedSchedule(line) && !intervalHours(line);
    const explicitForm=/\b(?:tablets?|capsules?|syrup|suspension|liquid|spoons?|inhalers?|puffs?)\b|\b(?:tab|cap)\./i.test(line);
    if(aiDraft.form && (!explicitForm || !aiDraft.formInferred) && !sourceOnly) {
      const field=card.querySelector('[data-key="form"]');
      if(aiDraft.formInferred || !explicitForm){ const labels={tablet:'Tablet',capsule:'Capsule',spoon:'Syrup / liquid',puff:'Inhaler',other:'Other'}; field.closest('.field').append(text('span',`⚠ Suggestion: ${labels[aiDraft.form] || aiDraft.form}. Verify and select.`, 'ai-warning')); }
      else field.value=aiDraft.form;
    }
    if(!sourceOnly){
      const food=card.querySelector('[data-key="food"]');
      // General meal instructions can apply to the whole card. Named meals can be
      // specific to one dose: never silently generalize without doctor review.
      const generic=[];
      if(/\bafter\s+(?:food|meals?)\b/i.test(line))generic.push('after');
      if(/\bbefore\s+(?:food|meals?)\b/i.test(line))generic.push('before');
      if(/\b(?:on\s+an?\s+)?empty\s+stomach\b/i.test(line))generic.push('empty');
      if(/\bwith\s+(?:food|meals?)\b/i.test(line))generic.push('with');
      const named=/\b(before|after|with)\s+(breakfast|lunch|dinner)\b/i.exec(line);
      const anyFood=/\b(food|meals?|breakfast|lunch|dinner|stomach|খাবার|খালি\s+পেটে)\b/i.test(line);
      if(generic.length===1 && !named){food.value=generic[0];}
      else if(named && generic.length===0){
        const firstDose=aiDraft.doses?.length===1?aiDraft.doses[0]:null; const matched={breakfast:'morning',lunch:'noon',dinner:'night'}; const scoped=inferDraft(line).food || (firstDose && firstDose.time===matched[named[2].toLowerCase()] && aiDraft.food_quote && line.toLowerCase().includes(aiDraft.food_quote.toLowerCase()) && aiDraft.food_quote.toLowerCase().includes(named[0].toLowerCase()) ? named[1].toLowerCase() : '');food.value=scoped;
        if(scoped) requireGuessReview(food,'Check meal timing for this dose');
      } else if(generic.length || anyFood){
        food.value='';
        // Ambiguous food wording must be resolved manually rather than guessed.
      } else if(['before','after','empty','with'].includes(aiDraft.food)){
        // Unsupported food relations are NEVER preselected. The doctor must
        // choose a value intentionally; an AI suggestion is not an instruction.
        food.value='';
        const labels={before:'Before food',after:'After food',empty:'Empty stomach',with:'With food'};
        food.closest('.field').append(text('span',`⚠️ AI suggestion (not applied): ${labels[aiDraft.food]}. Verify independently and select only if appropriate.`, 'ai-warning'));
      } else food.value='';
    }
  }
  if(topical){
    card.querySelector('[data-key="name"]').value=topical.name;
    card.querySelector('[data-key="strength"]').value=topical.strength;
    card.querySelector('[data-key="form"]').value=topical.form;
    card.querySelector('[data-key="duration"]').value=topical.duration;
    doseTitle.hidden=true;list.hidden=true;addDose.hidden=true;
    card.querySelector('[data-key="food"]').closest('.field').hidden=true;
  }
  syncDoseUnits(card);showOther();updateUnitReview();
  if(topical) otherField.hidden=true;
  if(aiDraft && Array.isArray(aiDraft.doses) && aiDraft.doses.length && !unsupportedSchedule(line) && card.querySelector('[data-key="form"]').value!=='spoon'){
    const review=document.createElement('label');review.className='ai-review-confirm dose-ai-review';const check=document.createElement('input');check.type='checkbox';check.className='ai-reviewed';review.append(check,document.createTextNode(' ⚠️ Check these AI-suggested doses and times against the original.'));list.after(review);
    for(const event of ['input','change','click'])list.addEventListener(event,()=>{check.checked=false});addDose.addEventListener('click',()=>{check.checked=false});
  }
  // Make missing values visible immediately; never preselect or guess them.
  if(line){
    const keys=['name','strength','form'];
    if(!simplePrnPuffs(line) && !topical)keys.push('duration','food');
    for(const key of keys){
      const field=card.querySelector(`[data-key="${key}"]`);
      const complete=()=>!!field.value.trim() && !(key==='duration' && /^[0-9০-৯]+$/.test(field.value.trim()));
      if(complete())continue;
      const review=document.createElement('label');review.className='ai-review-confirm draft-required-review';
      const check=document.createElement('input');check.type='checkbox';check.className='ai-reviewed';check.disabled=true;
      const label=document.createTextNode(' ⚠️ Complete this field, then check it against the original.');review.append(check,label);field.closest('.field').append(review);
      const update=()=>{check.disabled=!complete();if(check.disabled)check.checked=false;};
      field.addEventListener('input',update);field.addEventListener('change',update);update();
    }
  }
  card.querySelector('[data-key="form"]').addEventListener('change',()=>syncDoseUnits(card));
  // A correction invalidates the preview and the confirmation for that field,
  // not confirmations on unrelated fields. Checking a box is not an edit.
  function cardEdited(e){
    if(e.target.type==='checkbox') { if(!e.target.checked)$('print-preview').hidden=true; return; }
    const field=e.target.closest('.field');
    field?.querySelectorAll('.ai-reviewed').forEach(c=>c.checked=false);
    otherCheck.checked=false;
    $('print-preview').hidden=true;
  }
  card.addEventListener('input',cardEdited);
  card.addEventListener('change',cardEdited);
  card.addEventListener('click',e=>{if(e.target.closest('.add-dose, .dose-remove')){otherCheck.checked=false;$('print-preview').hidden=true;}});
  $('editors').append(card);$('preview').hidden=false;
}
$('add-slip').addEventListener('click',()=>{ if($('editors').children.length>=20){$('review-status').textContent='This demo supports up to 20 slips.';return;} createSlip();$('print-preview').hidden=true; });
window.groupPrescriptionLines = source => {
  const raw=source.split(/\n/).map(x=>x.trim().replace(/^[•●]\s*/, '')).filter(Boolean);
  const notesAt=raw.findIndex(line=>/^(notes?|advice|পরামর্শ|নোট)(\s*[:：])?$/i.test(line));
  const entries=notesAt>=0?raw.slice(0,notesAt):raw;
  const numbered=/^\d{1,2}[.)]\s+\S/;
  if(entries.some(x=>numbered.test(x))){const grouped=[];for(const line of entries){if(numbered.test(line))grouped.push(line);else if(grouped.length)grouped[grouped.length-1]+=' '+line;else throw Error('Select medicine instructions starting with a numbered medicine.')}return grouped;}
  if(entries.some(x=>/^[0-9০-৯]+\s*\+\s*[0-9০-৯]+\s*\+\s*[0-9০-৯]+/.test(x)))throw Error('Join each dose to its medicine, or use numbered medicine headings.');
  return entries;
};
window.osudherPrepareDrafts = () => {
  const allLines=input.value.split(/\n/).map(x=>x.trim().replace(/^[•●]\s*/, '')).filter(Boolean);
  const notesAt=allLines.findIndex(line=>/^(notes?|advice|পরামর্শ|নোট)(\s*[:：])?$/i.test(line));
  const rawLines=notesAt>=0?allLines.slice(0,notesAt):allLines;
  // Numbered prescriptions often wrap name and dose onto separate PDF lines.
  // Only group when every medicine has an explicit numbered heading; otherwise
  // keep the original one-line-per-medicine workflow and reject orphan doses.
  const numbered=/^\d{1,2}[.)]\s+\S/;
  const hasNumbered=rawLines.some(x=>numbered.test(x));
  let lines=[];
  if(hasNumbered){
    for(const part of rawLines){if(numbered.test(part))lines.push(part);else if(lines.length)lines[lines.length-1]+=' '+part;else { $('review-status').textContent='Text before the first numbered medicine cannot be safely grouped. Select only medicine instructions and try again.'; return; }}
  }else{
    if(rawLines.some(x=>/^[0-9০-৯]+\s*\+\s*[0-9০-৯]+\s*\+\s*[0-9০-৯]+/.test(x))){$('review-status').textContent='A dose is on a separate line. Join each dose to its medicine, or use numbered medicine headings, then try again.';return;}
    lines=rawLines;
  }
  if (!lines.length) { $('review-status').textContent='Add medicine instructions in section 01 first.'; highlightMissing(input); return; }
  if (lines.length>20) { $('review-status').textContent=`Found ${lines.length} lines; maximum is 20. Put each medicine on one line, then try again.`; return; }
  const modified=[...$('editors').querySelectorAll('input,select')].some(el=>el.type==='checkbox' ? el.checked : el.value.trim());
  if (modified && !confirm('Replace your current slips with drafts from the prescription?')) { $('review-status').textContent='Kept existing slips; no changes made.'; return; }
  const oldCards=[...$('editors').childNodes]; $('editors').replaceChildren();
  const cache=window.aiDraftCache;
  const useAI=!!(cache && cache.source===input.value.trim() && Array.isArray(cache.lines) && cache.lines.length===lines.length && cache.lines.every((line,i)=>line===lines[i]));
  try { lines.forEach((line,i)=>createSlip(line,useAI?cache.items[i]:null)); } catch(e) { $('editors').replaceChildren(...oldCards); $('review-status').textContent='Could not prepare drafts. Existing cards were kept. Check the medicine text and try again.'; console.error('Draft preparation failed',e); return; }
  preparedSource=input.value;
  $('cloud-reminder').hidden=!(window.osudherLocalUnavailable===true && !window.osudherCloudTried && !window.osudherCloudReminderDeclined && !useAI);
  showPrepare(!useAI);
  $('print-preview').hidden=true; $('preview-status').textContent='';
  $('review-status').textContent=useAI ? `${lines.length} AI drafts ready. Review all fields; confirm ⚠️ items.` : `${lines.length} draft(s) ready below. Check every field against the original.${hasNumbered?' Wrapped lines grouped by medicine number; verify every group.':''}${notesAt>=0?' Notes were excluded.':''}`;
  $('review-status').scrollIntoView({block:'nearest'});
};
$('prepare').addEventListener('click',()=>window.osudherPrepareDrafts());
// Serialize exactly the reviewed editor values, not inferred values from the source.
window.getReviewedSlipData=()=>[...document.querySelectorAll('#editors .editor')].map(card=>{
  const value=k=>card.querySelector(`[data-key="${k}"]`)?.value.trim()||'';
  const form=value('form');
  const item={name:value('name'),strength:value('strength'),form,food:value('food')||null,duration:value('duration')||null};
  const rows=[...card.querySelectorAll('.dose-editor')];
  if(simpleTopical(card.querySelector('.source')?.textContent||'')){
    // Existing patient time-list understands 'other' and marks source-only schedules as uncertain.
    item.form='other';item.source_only=true;
    item.topical={form:simpleTopical(card.querySelector('.source').textContent).form,site:value('topicalSite'),applications_per_day:Number(value('topicalFrequency'))};
    item.food=null;item.original_instruction=card.querySelector('.source').textContent;item.doses=[];return item;
  }
  if(unsupportedSchedule(card.querySelector('.source')?.textContent||'') && !simplePrnPuffs(card.querySelector('.source')?.textContent||'') && !intervalHours(card.querySelector('.source')?.textContent||'')){item.food=null;item.duration=null;item.source_only=true;item.original_instruction=card.querySelector('.source')?.textContent||'';item.other_instructions=value('otherInstructions')||null;item.doses=[];return item;}
  if(form==='other' && value('otherInstructions'))item.other_instructions=value('otherInstructions');
  if(rows.length)item.doses=rows.map(row=>({time:row.querySelector('.dose-select').value,quantity:row.querySelector('.dose-input').value.trim(),unit:form==='spoon'?row.querySelector('.dose-unit').value:form}));
  if(card.querySelector('[data-key="prnPuffs"]'))item.as_needed={quantity:value('prnPuffs'),unit:'puff'};
  if(card.querySelector('[data-key="intervalHours"]'))item.interval={hours:value('intervalHours'),quantity:value('intervalQty'),unit:form==='spoon'?null:form};
  return item;
});
$('preview').addEventListener('click',()=>{
  if(preparedSource!==null && preparedSource!==input.value){$('preview-status').textContent='The prescription text changed. Prepare draft slips again before preview.';highlightMissing($('prepare'));return;}
  const cards=[...document.querySelectorAll('.editor')]; if (!cards.length) return;
  for (const card of cards) {
    const original=card.querySelector('.source')?.textContent || '';
    const form=card.querySelector('[data-key="form"]');
    if(!form.value){
      const msg='Verify the medicine form from the original or with the clinician, then select it before preview. Do not guess.';
      $('preview-status').textContent=msg;
      document.querySelectorAll('.form-attention-message').forEach(n=>n.remove());
      document.querySelectorAll('.workflow-attention').forEach(n=>n.classList.remove('workflow-attention'));
      form.classList.add('workflow-attention');
      const note=text('p',msg,'form-attention-message');note.setAttribute('role','alert');form.closest('.field').append(note);
      highlightMissing(form);
      form.addEventListener('change',()=>{form.classList.remove('workflow-attention');note.remove();},{once:true});return;
    }
    if(simpleTopical(original)){
      if(form.value!==simpleTopical(original).form){$('preview-status').textContent='Select the form specified in the original instruction.';highlightMissing(form);return;}
      for(const [key,msg] of [['name','Enter the medicine name.'],['strength','Verify the strength.'],['topicalSite','Verify the application site.'],['topicalFrequency','Enter 1 or 2 applications per day.']]){
        const field=card.querySelector(`[data-key="${key}"]`);
        if(!field.value.trim() || (key==='topicalFrequency'&&!/^[12]$/.test(field.value.trim()))){$('preview-status').textContent=msg;highlightMissing(field);return;}
      }
      if(!card.querySelector('.other-source-review input').checked){$('preview-status').textContent='Check and confirm the topical instructions against the original before preview.';highlightMissing(card.querySelector('.other-source-review input'));return;}
      continue;
    }
    const otherSourceOnly=unsupportedSchedule(original) && !simplePrnPuffs(original) && !intervalHours(original);
    for(const [key,msg] of (otherSourceOnly ? [['name','Enter the medicine name from the original.']] : [['name','Enter the medicine name from the original.'],['strength','Enter the medicine strength from the original. If unclear, verify it before proceeding.']])){
      const field=card.querySelector(`[data-key="${key}"]`);
      if(!field.value.trim()){$('preview-status').textContent=msg;highlightMissing(field);return;}
    }
    if(otherSourceOnly){if(!card.querySelector('.other-source-review input').checked){$('preview-status').textContent='Check and confirm the original instruction before preview.';highlightMissing(card.querySelector('.other-source-review input'));return;}continue;}
    if(unsupportedSchedule(original) && !simplePrnPuffs(original) && !intervalHours(original)){
      $('preview-status').textContent='Check and confirm the original instruction before preview.';highlightMissing(card.querySelector('.other-source-review input'));return;
    }
    if(!simplePrnPuffs(original)){
      for(const [key,msg] of [['food','Choose the verified food instruction. If it is not specified, check with the clinician; do not guess.'],['duration','Enter the verified duration with its unit. If it is not specified, check with the clinician; do not guess.']]){
        const field=card.querySelector(`[data-key="${key}"]`);
        if(!field.value.trim() || (key==='duration' && /^[0-9০-৯]+$/.test(field.value.trim()))){$('preview-status').textContent=msg;highlightMissing(field);return;}
      }
    }
    const unchecked=card.querySelector('.ai-reviewed:not(:checked):not(:disabled)');
    if(unchecked){$('preview-status').textContent='Confirm or correct each ⚠️ field before preview.'; highlightMissing(unchecked); return;}
    if(simplePrnPuffs(original)){const n=card.querySelector('[data-key="prnPuffs"]').value.trim();if(!/^[1-4]$/.test(n)){$('preview-status').textContent='Verify the as-needed puff quantity (1–4) against the original.';highlightMissing(card.querySelector('[data-key="prnPuffs"]'));return;}continue;}
    if(intervalHours(original)) { const h=card.querySelector('[data-key="intervalHours"]').value.trim(); const q=card.querySelector('[data-key="intervalQty"]').value.trim(); if(!/^[1-9][0-9]?$/.test(h) || !q) { $('preview-status').textContent='Enter a positive interval in hours and quantity for the interval instruction.'; highlightMissing(card.querySelector(!/^[1-9][0-9]?$/.test(h)?'[data-key="intervalHours"]':'[data-key="intervalQty"]')); return; } continue; }
    if(unsupportedSchedule(original)) continue;
    const seen=new Set();
    if(!card.querySelector('.dose-editor')){$('preview-status').textContent='Add and complete at least one verified dose.';highlightMissing(card.querySelector('.add-dose'));return;}
    for (const dose of card.querySelectorAll('.dose-editor')) {
      const time=dose.querySelector('.dose-select').value, quantity=dose.querySelector('.dose-input').value.trim();
      if (!time || !quantity || /^[0০]+(?:[.,][0০]+)?$/.test(quantity)) { $('preview-status').textContent='Complete both time and quantity for every dose, or remove the empty dose.'; highlightMissing(dose.querySelector(!time?'.dose-select':'.dose-input')); return; }
      if(card.querySelector('[data-key="form"]').value==='spoon'){const normalized=quantity.replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c)));if(!/^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)$/.test(normalized)||Number(normalized)<=0||!dose.querySelector('.dose-unit').value){$('preview-status').textContent='Enter a positive liquid amount and choose spoon or mL for each dose.';highlightMissing(dose.querySelector(!dose.querySelector('.dose-unit').value?'.dose-unit':'.dose-input'));return;}}
      if (seen.has(time)) { $('preview-status').textContent='A time is repeated for the same medicine. Please review the original instruction.'; highlightMissing(dose.querySelector('.dose-select')); return; }
      seen.add(time);
    }
  }
  $('preview-status').textContent='Review every field against the original. Hourly schedules are shown as intervals; as-needed and inhaler instructions remain original text only.';
  const sheet=$('print-sheet');sheet.replaceChildren();sheet.append(text('div','ঔষধের পাতা','print-title'),text('p','নমুনা — চিকিৎসার জন্য নয়।','paper-warning'));
  const slips=document.createElement('div');slips.className='slips';
  cards.forEach(card=>{
    const get=k=>card.querySelector(`[data-key="${k}"]`).value.trim();
    const slip=document.createElement('article');slip.className='slip';slip.append(text('div','ঔষধের পাতা · নমুনা','slip-top'));
    const sourceLine=card.querySelector('.source')?.textContent || '';
    if(simpleTopical(sourceLine)){
      const topical=simpleTopical(sourceLine);
      slip.append(text('div',get('name'),'slip-name'),text('div',`শক্তি: ${get('strength')}`,'slip-small'));
      const wrap=document.createElement('div');wrap.className='topical-line';
      const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 64 64');icon.setAttribute('width','36');icon.setAttribute('height','36');icon.setAttribute('aria-hidden','true');
      const shape=document.createElementNS('http://www.w3.org/2000/svg','path');shape.setAttribute('d','M39 5 L59 25 L35 49 Q30 54 25 49 L15 39 Q10 34 15 29 Z M39 5 L59 25 M15 39 L8 46 L18 56 L25 49 M12 58 Q5 59 5 62 Q13 62 18 57');shape.setAttribute('fill','none');shape.setAttribute('stroke','currentColor');shape.setAttribute('stroke-width','3');shape.setAttribute('stroke-linejoin','round');icon.append(shape);
      wrap.append(icon,text('span',topical.form==='cream'?'ক্রিম':'অয়েন্টমেন্ট','dose-value'));slip.append(wrap);
      const site=get('topicalSite');slip.append(text('div',site.toLowerCase()==='affected area'?'আক্রান্ত স্থানে লাগান':site,'slip-food'));
      slip.append(text('div',`দিনে ${bengaliDigits(get('topicalFrequency'))} বার`,'slip-food'));
      if(get('duration'))slip.append(durationLine(displayDuration(get('duration'))));else slip.append(text('div','সময়কাল উল্লেখ নেই — যাচাই করুন','empty-warning'));
      slip.append(text('div',`Original: ${sourceLine}`,'slip-original'));slips.append(slip);return;
    }
    if (intervalHours(sourceLine)) {
      slip.append(text('div',get('name')||'নাম দেওয়া নেই — যাচাই করুন','slip-name'));
      slip.append(text('div',get('strength')?`শক্তি: ${get('strength')}`:'শক্তি: যাচাই করুন','slip-small'));
      const hours=get('intervalHours'); const q=get('intervalQty');
      const bnHours=hours.replace(/[0-9]/g,c=>'০১২৩৪৫৬৭৮৯'[Number(c)]);
      slip.append(text('div',`প্রতি ${bnHours} ঘণ্টা পরপর`,'slip-time'));
      const alarm=document.createElement('div');alarm.className='slip-alarm';
      alarm.append(printIcon('alarm'),text('span','সময় মনে রাখতে ফোনে অ্যালার্ম সেট করতে পারেন।','alarm-label'));slip.append(alarm);
      const normalized=q.replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c))).trim();
      const match=normalized.match(/^([1-4])(?:\s*(?:টা|টি|tablet|tablets|capsule|capsules))?$/i);
      const dose=document.createElement('div');dose.className='quantity-line';
      if(match && ['tablet','capsule'].includes(get('form')))dose.append(pillIcons(Number(match[1]), get('form')));
      dose.append(text('span',printDoseLabel(q, get('form')),'dose-value'));slip.append(dose);
      const foodLabels={after:'খাবার পরে',before:'খাবার আগে',empty:'খালি পেটে',with:'খাবারের সঙ্গে',either:'খাবারের সঙ্গে বা ছাড়া',other:'অন্যান্য — মূল লেখা দেখুন'};
      const intervalFood=document.createElement('div'); intervalFood.className='slip-food'; if(['before','after'].includes(get('food')) && ['tablet','capsule','spoon'].includes(get('form'))) intervalFood.append(foodIllustration(get('food'),get('form'))); intervalFood.append(text('div',foodLabels[get('food')]||'খাবার নির্দেশনা: যাচাই করুন','food-label')); slip.append(intervalFood);
      slip.append(durationLine(get('duration')||'সময়কাল: যাচাই করুন'));
      slip.append(text('div',`Original: ${sourceLine}`,'slip-original'));slips.append(slip);return;
    }
    if (simplePrnPuffs(sourceLine)) {
      slip.append(text('div',get('name') || 'ইনহেলার','slip-name'));
      if(get('strength'))slip.append(text('div',`শক্তি: ${get('strength')}`,'slip-small'));
      slip.append(text('div','প্রয়োজনমতো','slip-time'));
      if(/\b(?:for\s+)?shortness\s+of\s+breath\b/i.test(sourceLine)) slip.append(text('div','শ্বাসকষ্ট হলে','prn-condition'));
      const q=get('prnPuffs');const dose=document.createElement('div');dose.className='quantity-line';
      dose.append(pillIcons(Number(q),'puff'),text('span',`${bengaliDigits(q)} পাফ`,'dose-value'));slip.append(dose);
      const duration=get('duration');if(duration)slip.append(durationLine(displayDuration(duration)));
      slip.append(text('div',`Original: ${sourceLine}`,'slip-original'));slips.append(slip);return;
    }
    if (unsupportedSchedule(sourceLine)) {
      slip.append(text('div',get('name') || 'বিশেষ নির্দেশনা','slip-name'));
      slip.append(text('div','সময়/মাত্রা যাচাই করুন','empty-warning'));
      slip.append(text('div','পিক্টোগ্রাম তৈরি করা হয়নি। যাচাই করা মূল নির্দেশনা দেখুন।','slip-food'));
      if(get('strength'))slip.append(text('div',`শক্তি: ${get('strength')}`,'slip-small'));
      if(get('otherInstructions'))slip.append(text('div',get('otherInstructions'),'slip-food'));
      slip.append(text('div',`Original: ${sourceLine}`,'slip-original'));
      slips.append(slip); return;
    }
    slip.append(text('div',get('name')||'নাম দেওয়া নেই — যাচাই করুন','slip-name'));
    slip.append(text('div',get('strength')?`শক্তি: ${get('strength')}`:'শক্তি: যাচাই করুন','slip-small'));
    let any=false; const times={morning:'সকালে',noon:'দুপুরে',night:'রাতে',bedtime:'ঘুমানোর আগে'};
    const foodLabels={after:'খাবার পরে',before:'খাবার আগে',empty:'খালি পেটে',with:'খাবারের সঙ্গে',either:'খাবারের সঙ্গে বা ছাড়া',other:'মূল লেখা দেখুন'};
    const grid=document.createElement('div');grid.className='dose-table';
    card.querySelectorAll('.dose-editor').forEach(dose=>{
      const key=dose.querySelector('.dose-select').value, v=doseQuantity(dose,get('form')==='spoon');
      if(!v || !key || /^(0|০)(\s*(টা|টি))?$/.test(v)) return;
      any=true;
      const row=document.createElement('div');row.className='dose-table-row';
      const timeRow=document.createElement('div');timeRow.className='dose-cell time-cell';timeRow.append(printIcon(key),text('span',times[key],'time-label'));row.append(timeRow);
      const foodCell=document.createElement('div');foodCell.className='dose-cell food-cell';foodCell.append(text('span',foodLabels[get('food')] || 'যাচাই করুন','food-label'));row.append(foodCell);
      const quantityRow=document.createElement('div');quantityRow.className='dose-cell quantity-cell';
      const normalized=v.replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c))).trim();
      const form=get('form');
      const pattern=form==='tablet'?/^([1-4])(?:\s*(?:টা|টি|tablet|tablets))?$/i:form==='capsule'?/^([1-4])(?:\s*(?:টা|টি|capsule|capsules))?$/i:form==='spoon'?/^([1-3])\s*(?:spoon|spoons|চামচ)$/i:form==='puff'?/^([1-3])\s*(?:puff|puffs|পাফ)$/i:null;
      const matched=pattern && normalized.match(pattern);
      if(matched) quantityRow.append(pillIcons(Number(matched[1]),form));
      quantityRow.append(text('span',printDoseLabel(v, form),'dose-value')); row.append(quantityRow); grid.append(row);
    });
    if(any) slip.append(grid); else slip.append(text('div','সময় ও পরিমাণ দেওয়া নেই — যাচাই করুন','empty-warning'));
    if (!get('form')) slip.append(text('div','ওষুধের ধরন যাচাই করুন','slip-small'));
    else if (['other','any'].includes(get('form'))) {slip.append(text('div','পরিমাণ ও ওষুধের ধরন যাচাই করুন','slip-small'));if(get('otherInstructions'))slip.append(text('div',get('otherInstructions'),'slip-food'));}
    if(any && ['before','after'].includes(get('food')) && ['tablet','capsule','spoon'].includes(get('form'))) slip.append(foodIllustration(get('food'),get('form')));
    if(!any) slip.append(text('div',foodLabels[get('food')] || 'খাবার নির্দেশনা: যাচাই করুন','slip-food'));
    const duration=get('duration');
    slip.append(durationLine(duration ? (/^[0-9০-৯]+$/.test(duration) ? `${duration} — দিন/মাস যাচাই করুন` : `${duration}`) : 'সময়কাল: যাচাই করুন'));
    const original=card.querySelector('.source')?.textContent?.trim();
    if(original) slip.append(text('div',`Original: ${original}`,'slip-original'));
    slips.append(slip);
  });sheet.append(slips);$('print-preview').hidden=false;$('print-preview').scrollIntoView({behavior:'smooth'});
});
// Simple black vector symbols render independently of colour emoji fonts.
function printIcon(kind) {
  const paths = {
    morning:'<path d="M4 31h40M9 27a15 15 0 0 1 30 0M24 3v6M9 10l4 4M39 10l-4 4"/>',
    noon:'<circle cx="24" cy="24" r="10"/><path d="M24 3v6M24 39v6M3 24h6M39 24h6M9 9l4 4M35 35l4 4M39 9l-4 4M9 39l4-4"/>',
    night:'<path d="M32 5a18 18 0 1 0 11 27A17 17 0 0 1 32 5Z"/>',
    tablet:'<circle cx="24" cy="24" r="16"/><path d="M13 35 35 13"/>',
    bedtime:'<path d="M33 5a7 7 0 1 0 9 9A6 6 0 0 1 33 5Z"/><path d="M5 24v17M5 36h38M43 31v10M5 30h38v6H5z"/><circle cx="12" cy="26" r="3"/><path d="M16 25h9c3 0 5 2 5 5H16"/>',
    alarm:'<circle cx="24" cy="25" r="15"/><path d="M24 16v10l7 4M10 6 5 11M38 6l5 5M13 39l-3 4M35 39l3 4"/>',
    calendar:'<rect x="6" y="9" width="36" height="33" rx="3"/><path d="M6 18h36M15 5v9M33 5v9M15 25h4M27 25h4M15 33h4M27 33h4"/>',
    pill:'<rect x="6" y="15" width="36" height="18" rx="9" transform="rotate(-35 24 24)"/><path d="M20 17l8 14"/>',
    rice:'<path d="M6 24h36c-1 11-7 16-18 16S7 35 6 24ZM12 20c0-4 4-6 7-5 2-6 9-6 11 0 4-1 7 2 7 5"/><path d="M10 43h28"/>',
    check:'<path d="M9 25l10 10L40 13"/>',
    right:'<path d="M5 24h35M30 14l10 10-10 10"/>',
    left:'<path d="M43 24H8M18 14L8 24l10 10"/>'
  };
  const span=document.createElement('span'); span.className='vector-icon';
  span.setAttribute('aria-hidden','true');
  span.innerHTML=`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${paths[kind] || ''}</svg>`;
  return span;
}
function pillIcons(count, form) {
  const box=document.createElement('span'); box.className='dose-icons';
  for(let i=0;i<count;i++){ const img=document.createElement('img'); img.className='dose-picture'; img.src=chrome.runtime.getURL(`assets/${form}.png`); img.alt=''; box.append(img); }
  return box;
}
function durationLine(value) {
  const line=document.createElement('div'); line.className='slip-duration';
  line.append(printIcon('calendar'),text('span',displayDuration(value),'duration-label')); return line;
}
function foodIllustration(type, form) {
  const wrap=document.createElement('div'); wrap.className='slip-food-image';
  const img=document.createElement('img'); img.className='food-illustration';
  img.src=chrome.runtime.getURL(`assets/${form==='spoon'?'syrup':'pill'}-${type}.png?v=character-pointer-9`);
  img.alt='';
  wrap.append(img,text('div',type==='before'?'খাবার আগে':'খাবার পরে','food-caption'));
  return wrap;
}
const syncPrintAvailability=()=>{ $('print').disabled=$('print-preview').hidden; };
new MutationObserver(syncPrintAvailability).observe($('print-preview'),{attributes:true,attributeFilter:['hidden']});
syncPrintAvailability();
// Pack at the original full-size dimensions into the A4 printable area.
// Oversize cards stay on the browser's normal print path instead of being clipped.
function packA4PrintSheet(doc){
  const list=doc.querySelector('#print-sheet .slips');if(!list)return false;
  const cards=[...list.querySelectorAll(':scope > .slip')];if(!cards.length)return false;
  const probe=doc.createElement('div');probe.style.cssText='position:absolute;left:-10000px;top:0;visibility:hidden;width:92.5mm;';
  doc.body.append(probe);
  const mm=doc.createElement('div');mm.style.height='1mm';probe.append(mm);const unit=mm.getBoundingClientRect().height;mm.remove();
  const max=274*unit,gap=5*unit,heights=[];
  for(const card of cards){const clone=card.cloneNode(true);clone.style.margin='0';clone.style.width='100%';probe.append(clone);heights.push(clone.getBoundingClientRect().height);clone.remove();}
  probe.remove();if(!unit||heights.some(h=>!h||h>max))return false;
  const pages=[];let remaining=cards.map((card,i)=>({card,height:heights[i]}));
  while(remaining.length){
    const columns=[[],[]],used=[0,0];let progressed=false;
    for(let i=0;i<remaining.length;){
      const item=remaining[i],first=used[0]<=used[1]?0:1,second=1-first;
      let col=[first,second].find(j=>used[j]+(columns[j].length?gap:0)+item.height<=max);
      if(col===undefined){i++;continue;}
      used[col]+=(columns[col].length?gap:0)+item.height;columns[col].push(item.card);remaining.splice(i,1);progressed=true;
    }
    if(!progressed)return false;pages.push(columns);
  }
  list.replaceChildren();list.classList.add('print-paginated');
  for(const cols of pages){const page=doc.createElement('div');page.className='print-page';for(const entries of cols){const col=doc.createElement('div');col.className='print-column';for(const card of entries)col.append(card);page.append(col)}list.append(page)}
  return true;
}

$('print').addEventListener('click',()=>{
  if($('print-preview').hidden || [...document.querySelectorAll('.ai-reviewed:not(:disabled)')].some(c=>!c.checked)){$('preview-status').textContent='Review the cards and create a fresh preview before printing.';return;}
  const popup=window.open('', 'osudher-print', 'popup,width=850,height=900');
  if(!popup){$('preview-status').textContent='Print window was blocked. Allow pop-ups for the extension, then retry.';return;}
  const doc=popup.document; doc.title='ঔষধের পাতা — A4';
  // Do not expose unstyled SVGs while the print stylesheet and images load.
  const cover=doc.createElement('style');cover.textContent='body{visibility:hidden}';doc.head.append(cover);
  const style=doc.createElement('link');style.rel='stylesheet';style.href=chrome.runtime.getURL('print-popup.css?v=large-packed-4');
  const message=doc.createElement('p');message.className='print-help';message.textContent='If the print dialog does not appear, click Print.';
  const button=doc.createElement('button');button.type='button';button.className='print-help';button.textContent='Print';button.onclick=()=>popup.print();
  doc.body.append(message,button,$('print-sheet').cloneNode(true));
  popup.addEventListener('afterprint',()=>popup.close(),{once:true});
  let cssReady=false, imagesReady=false, started=false;
  const maybePrint=()=>{if(!cssReady || !imagesReady || started)return;started=true;packA4PrintSheet(doc);cover.remove();popup.focus();popup.print();};
  style.addEventListener('load',()=>{cssReady=true;maybePrint();},{once:true});
  style.addEventListener('error',()=>{doc.body.replaceChildren();cover.remove();const warning=doc.createElement('p');warning.textContent='Print styling could not load. Close this window, check your connection and try again.';doc.body.append(warning);},{once:true});
  doc.head.append(style);
  Promise.all([doc.fonts.ready,...Array.from(doc.images, img => img.complete ? Promise.resolve() : new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});}))]).then(()=>{imagesReady=true;maybePrint();});

});
// One locally saved recording. Nothing is uploaded.
let recorder = null, recordingStream = null, recordingUrl = null, chunks = [], startedAt = 0;
let recordingSaveFailed = false;
let recordingTimer = null, previousRecordLabel = "";
function stopRecordingTimer() { if (recordingTimer !== null) clearInterval(recordingTimer); recordingTimer = null; recordButton.classList.remove("is-recording"); if (previousRecordLabel) recordButton.innerHTML = previousRecordLabel; previousRecordLabel = ""; }
function startRecordingTimer() { previousRecordLabel = recordButton.innerHTML; recordButton.classList.add("is-recording"); recordButton.innerHTML = '<span class="record-dot" aria-hidden="true"></span> Recording <span id="record-timer" aria-label="Elapsed time">00:00</span>'; const tick = () => { const seconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000)); const timer = $("record-timer"); if (timer) timer.textContent = String(Math.floor(seconds / 60)).padStart(2,"0") + ":" + String(seconds % 60).padStart(2,"0"); }; tick(); recordingTimer = setInterval(tick, 1000); }
const recordButton = $('record-audio'), stopButton = $('stop-audio'), audioPlayer = $('audio-playback');
const deleteButton = $('delete-audio');
recordButton.disabled = true;
function openAudioDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('osudher-pata-audio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('recordings');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Local storage is blocked'));
  });
}
async function audioStorage(action, value) {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('recordings', action === 'get' ? 'readonly' : 'readwrite');
    const store = tx.objectStore('recordings');
    const request = action === 'get' ? store.get('current') : action === 'put' ? store.put(value, 'current') : store.delete('current');
    let result; request.onsuccess = () => { result = request.result; };
    tx.oncomplete = () => { db.close(); resolve(result); };
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error || new Error('Local storage failed')); };
  });
}
function showRecording(blob, seconds) {
  clearRecording(); recordingUrl = URL.createObjectURL(blob); audioPlayer.src = recordingUrl; audioPlayer.hidden = false;
  $('audio-size').textContent = `${seconds} sec · ${(blob.size / 1024).toFixed(1)} KB`;
  deleteButton.hidden = false; recordButton.innerHTML = '<span class="record-dot" aria-hidden="true"></span> Record again';
}
async function restoreRecording() {
  try {
    const saved = await audioStorage('get');
    if (saved?.blob instanceof Blob && saved.blob.size) { showRecording(saved.blob, saved.seconds); $('audio-status').textContent = 'Saved on this device. Listen and review.'; }
  } catch (e) { $('audio-status').textContent = 'Local storage unavailable. New recordings may not be saved.'; }
  recordButton.disabled = false;
  window.dispatchEvent(new Event('osudher-audio-saved'));
}
$('setup-microphone').addEventListener('click', async () => {
  $('setup-microphone').classList.remove('mic-attention');
  try { await chrome.tabs.create({url: chrome.runtime.getURL('microphone.html')}); $('audio-status').textContent = 'Use the microphone setup tab, then return here and press Start recording.'; }
  catch (e) { $('audio-status').textContent = `Could not open setup: ${e.message}`; }
});
function releaseStream() { if (recordingStream) { recordingStream.getTracks().forEach(track => track.stop()); recordingStream = null; } }
function clearRecording() {
  if (recordingUrl) URL.revokeObjectURL(recordingUrl);
  recordingUrl = null; audioPlayer.pause(); audioPlayer.removeAttribute('src'); audioPlayer.load(); audioPlayer.hidden = true;
  $('audio-size').textContent = ''; deleteButton.hidden = true;
}
recordButton.addEventListener('click', async () => {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { $('audio-status').textContent = 'Recording is not supported in this browser.'; return; }
  if (recordingUrl && !confirm('Replace the current recording after the new one is saved?')) return;
  recordButton.disabled = true; deleteButton.disabled = true; $('audio-status').textContent = 'Requesting microphone access…';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio: {channelCount: 1, echoCancellation: true, noiseSuppression: true}, video: false});
    recordingStream = stream;
    const formats = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/webm'];
    const mimeType = formats.find(type => MediaRecorder.isTypeSupported(type));
    recorder = new MediaRecorder(stream, {audioBitsPerSecond: 24000, ...(mimeType ? {mimeType} : {})});
    chunks = []; startedAt = Date.now();
    let failed = false;
    recorder.addEventListener('dataavailable', event => { if (event.data.size) chunks.push(event.data); });
    recorder.addEventListener('error', event => { failed = true; stopRecordingTimer(); $('audio-status').textContent = `Recording failed: ${event.error?.message || 'Unknown error'}`; releaseStream(); recordButton.disabled = false; deleteButton.disabled = false; stopButton.disabled = true; });
    recorder.addEventListener('stop', async () => {
      stopRecordingTimer();
      const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const blob = new Blob(chunks, {type: recorder.mimeType || chunks[0]?.type || 'audio/webm'});
      releaseStream(); stopButton.disabled = true;
      if (failed || !blob.size) { if (!failed) $('audio-status').textContent = 'No audio was captured. Please try again.'; recordButton.disabled = false; deleteButton.disabled = false; return; }
      $('audio-status').textContent = 'Saving on this device…';
      try { await audioStorage('put', {blob, seconds}); recordingSaveFailed = false; showRecording(blob, seconds); window.dispatchEvent(new Event('osudher-audio-saved')); $('audio-status').textContent = 'Saved on this device. Listen and review.'; }
      catch (e) { recordingSaveFailed = true; showRecording(blob, seconds); $('audio-status').textContent = 'Could not save. This recording will be lost when the panel closes; any previous saved recording remains.'; }
      recordButton.disabled = false; deleteButton.disabled = false;
    });
    recorder.start(); startRecordingTimer(); stopButton.disabled = false; $('audio-status').textContent = 'Recording… Press Stop and wait for saving before closing.';
  } catch (error) {
    stopRecordingTimer(); releaseStream(); recordButton.disabled = false; deleteButton.disabled = false; stopButton.disabled = true;
    $('audio-status').textContent = error.name === 'NotAllowedError' ? 'Microphone access was denied. Click Set up microphone below, then return here.' : `Could not start recording: ${error.message}`;
    if (error.name === 'NotAllowedError') { const setup = $('setup-microphone'); setup.classList.remove('mic-attention'); void setup.offsetWidth; setup.classList.add('mic-attention'); }
  }
});
stopButton.addEventListener('click', () => { if (recorder?.state === 'recording') { stopButton.disabled = true; recorder.stop(); } });
deleteButton.addEventListener('click', async () => {
  if (!confirm('Delete the recording from this device?')) return;
  recordButton.disabled = true; deleteButton.disabled = true;
  try { await audioStorage('delete'); clearRecording(); window.dispatchEvent(new Event('osudher-audio-deleted')); recordButton.innerHTML = '<span class="record-dot" aria-hidden="true"></span> Start recording'; $('audio-status').textContent = 'Recording deleted from this device.'; }
  catch (e) { $('audio-status').textContent = 'Could not delete the saved recording. Please try again.'; }
  recordButton.disabled = false; deleteButton.disabled = false;
});
window.addEventListener('pagehide', () => { stopRecordingTimer(); if (recorder?.state === 'recording') recorder.stop(); releaseStream(); });
restoreRecording();
createSlip();
updateCount();

$('cloud-reminder-yes').addEventListener('click',()=>{ $('cloud-reminder').hidden=true; $('ai-review-options').open=true; $('cloud-ai-option').open=true; const button=$('ai-draft'); button.scrollIntoView({behavior:'smooth',block:'center'}); button.focus({preventScroll:true}); button.classList.remove('cloud-attention'); void button.offsetWidth; button.classList.add('cloud-attention'); });
$('cloud-reminder-manual').addEventListener('click',()=>{window.osudherCloudReminderDeclined=true;$('cloud-reminder').hidden=true;$('editors').scrollIntoView({behavior:'smooth',block:'start'});});
$('ai-draft').addEventListener('animationend',()=>$('ai-draft').classList.remove('cloud-attention'));
window.addEventListener('osudher-session-reset',()=>{window.osudherCloudTried=false;window.osudherCloudReminderDeclined=false;$('cloud-reminder').hidden=true});
