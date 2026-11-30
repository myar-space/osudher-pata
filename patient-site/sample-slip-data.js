// A structured representation for the site's own sample only. This does not
// alter the stored, immutable session or add information to another QR.
(() => {
 const raw=`Fictional demonstration only. Not medical advice.\n\nReviewed medicine instructions:\nParacetamol 500 mg tablet: 1+0+1. Take one tablet in the morning and one at night after food for 5 days.\nCetirizine 10 mg tablet: 0+0+1. Take one tablet at night for 7 days.\nOmeprazole 20 mg capsule: 1+0+0. Take one capsule before breakfast for 14 days.\n\nReviewed Notes / Advises:\nDrink enough water. Avoid dusty places. Return for review in two weeks. Check the written instructions and ask your clinician if unsure.`;
 const doses=(times,unit)=>times.map(time=>({time,quantity:'1',unit}));
 const slips=[
  {name:'Paracetamol',strength:'500 mg',form:'tablet',food:'after',duration:'5 days',doses:doses(['morning','night'],'tablet')},
  {name:'Cetirizine',strength:'10 mg',form:'tablet',food:null,duration:'7 days',doses:doses(['night'],'tablet')},
  {name:'Omeprazole',strength:'20 mg',form:'capsule',food:'before',duration:'14 days',doses:doses(['morning'],'capsule')}
 ];
 const original=raw.split('Reviewed medicine instructions:\n')[1].split('\n\nReviewed Notes / Advises:\n')[0];
 const notes=raw.split('\n\nReviewed Notes / Advises:\n')[1];
 window.osudherSampleWithSlipData=(token,source)=>token==='r5HCi85tlxU59fDaPX5Qxm4gc78ARM5SJgfNpL6TcPU'&&source.trim()===raw ? 'Reviewed slip data (one JSON object per medicine):\n'+slips.map(x=>JSON.stringify(x)).join('\n')+'\n\nOriginal medicine instructions:\n'+original+'\n\nReviewed Notes / Advises:\n'+notes : source;
})();
