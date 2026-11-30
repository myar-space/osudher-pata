(()=>{
 const dialog=document.getElementById('welcome-dialog'), open=document.getElementById('how-open'), close=document.getElementById('welcome-close'), key='osudher_web_welcome_seen_v1';
 let seen=false;try{seen=localStorage.getItem(key)==='yes'}catch(e){}
 function show(){if(!dialog.open)dialog.showModal()}
 function remember(){try{localStorage.setItem(key,'yes')}catch(e){}}
 open.addEventListener('click',show);
 close.addEventListener('click',()=>{remember();dialog.close()});
 dialog.addEventListener('cancel',remember);
 if(!seen)show();
})();
