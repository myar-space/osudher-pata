(async () => {
  const {printMarkup} = await chrome.storage.session.get('printMarkup');
  const content = document.getElementById('content');
  if (!printMarkup) { content.textContent = 'No print preview found. Return to the extension and create a preview first.'; return; }
  // The extension constructed the preview using textContent, not raw user HTML.
  content.innerHTML = printMarkup;
  requestAnimationFrame(() => setTimeout(() => window.print(), 150));
})();
document.getElementById('print-button').addEventListener('click', () => window.print());
