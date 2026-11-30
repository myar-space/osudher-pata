OSUDHER PATA — CHROME EXTENSION TEST GUIDE

This is an experimental demonstration using fictional data only, not patient care. Check all AI results against the original prescription and remove identifying details before cloud processing or sync.

INSTALL
Unzip the package. In chrome://extensions enable Developer mode, disable or remove the previous test build, select Load unpacked and choose the extracted folder. Website access permits reading selected text when the user clicks an import action. Restricted browser pages and the built-in PDF viewer may not allow selection import. PDF import is not included in the extension; the separate web app supports text-based PDFs.

HYBRID AI
On-device and cloud-enabled processing use Firebase AI Logic. The on-device option requires supported Chrome/device and may need a model download. It attempts to extract explicit name, strength, duration, dose, time and food from English medicine text. Missing or ambiguous information must be reviewed, not guessed. The latest expanded extraction change was tested with simulated AI responses; verify it using the real local model on the intended device.

The cloud-enabled option uses PREFER_ON_DEVICE and may use the device or the cloud. Review the fictional medicine text, remove identifying information and explicitly approve the request first. Check the result's displayed source. When cloud is used, reviewed medicine text is sent to Firebase; this action does not send the PDF, advice box or audio. The hosted App Check bridge on osudher-audio-pata.vercel.app obtains an App Check token; it is not a prescription upload. App Check stays enabled. The user reported successful local and cloud workflows in an earlier tested build; results can vary with device and configuration.

REVIEW, PRINT AND SYNC
Review every field and warning. Preview before printing; clicking Print A4 without a preview guides you back to preview. Record and save fictional audio before creating a QR. Sync now uploads reviewed fictional slips, medicine text, advice and audio only after final review and confirmation. Save for later stores locally until upload. The patient page answers questions from written instructions; audio is playable, not AI evidence. Anyone with the QR link can access the session.

The fixed unpacked extension ID supports the hosted bridge; it is not a Chrome Web Store release-signing setup. ID/origin checks do not replace a security review. Never commit debug tokens, secrets, real patient data or private recordings to a public repository.
