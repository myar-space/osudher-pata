/* Web adapter for v0.80. No extension privileges or cross-tab access. */
(()=>{
 const c=globalThis.chrome||(globalThis.chrome={});
 c.runtime={getURL:path=>new URL(path,document.baseURI).href};
 const prefix='osudher-web-prototype:';
 const area={
  async get(keys){const result={};const list=typeof keys==='string'?[keys]:Array.isArray(keys)?keys:Object.keys(keys||{});for(const key of list){const item=localStorage.getItem(prefix+key);if(item!==null){try{result[key]=JSON.parse(item)}catch{}}else if(keys && typeof keys==='object'&&!Array.isArray(keys))result[key]=keys[key]}return result},
  async set(values){for(const [key,value] of Object.entries(values))localStorage.setItem(prefix+key,JSON.stringify(value))},
  async remove(keys){for(const key of (Array.isArray(keys)?keys:[keys]))localStorage.removeItem(prefix+key)}
 };
 c.storage={local:area,session:area};
 c.tabs={create:async({url})=>{window.open(url,'_blank','noopener');}};
 window.firebaseDraftReady=false;
})();
