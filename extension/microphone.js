const button = document.getElementById('enable');
const status = document.getElementById('status');
button.addEventListener('click', async () => {
  button.disabled = true;
  status.textContent = 'Requesting access…';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio: true, video: false});
    stream.getTracks().forEach(track => track.stop());
    document.getElementById('setup-view').hidden = true;
    document.getElementById('success-view').hidden = false;
    document.getElementById('success-title').focus();
  } catch (error) {
    status.textContent = 'Could not access the microphone. Check Chrome and device permissions, then try again.';
    button.disabled = false;
  }
});
