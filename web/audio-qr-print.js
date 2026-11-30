const status=document.getElementById('status');
chrome.storage.local.get('osudher_audio_demo_session_v2').then(x=>{const s=x.osudher_audio_demo_session_v2;if(!s||!/^[-\w]{43}$/.test(s.view||'')){status.textContent='Create a QR first.';return}const qr=qrcode(0,'M');qr.addData('https://osudher-audio-pata.vercel.app/a/'+s.view);qr.make();document.getElementById('qr').innerHTML=qr.createSvgTag({cellSize:4,margin:16,scalable:true});}).catch(()=>status.textContent='Could not load QR.');
document.getElementById('print').onclick=()=>window.print();
