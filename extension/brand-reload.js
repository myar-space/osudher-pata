function workspaceHasWork(){
 return document.getElementById('prescription').value.trim() || document.getElementById('verified-notes').value.trim() || Array.from(document.querySelectorAll('#editors input, #editors textarea, #editors select')).some(el => el.tagName === 'SELECT' ? el.selectedIndex > 0 : el.type === 'checkbox' ? el.checked : el.value.trim()) || !document.getElementById('audio-playback').hidden || !document.getElementById('stop-audio').disabled;
}
function allowLeaving(){return !workspaceHasWork() || window.confirm('Leave or reload the workspace? Unsaved work or an active recording may be lost. Saved pending sessions will remain on this device.');}
document.getElementById('brand-home').addEventListener('click',function(event){if(!allowLeaving())event.preventDefault()});
document.getElementById('workspace-reload').addEventListener('click',function(){
 if(!allowLeaving())return;
 history.replaceState(history.state,'',location.pathname+location.search);
 location.reload();
});
