OSUDHER PATA — WEB APP TEST GUIDE

This is an experimental demonstration for fictional data only, not patient care. AI output can be wrong or incomplete. Review all medicine fields and advice against the original, remove identifying information, and check before printing or syncing.

RUN
Serve the extracted folder over HTTPS or localhost (for example, python3 -m http.server 8000). Open it in Chrome. Do not open index.html directly as a file. Microphone access, Firebase App Check, and local-model availability depend on browser, origin, device, and configuration.

INPUT AND PDF
Enter fictional text, use the sample, or import a text-based PDF. PDF text extraction occurs on the device; scanned image-only PDFs require OCR, which is not included. Manual import and draft preparation remain available without AI. Cross-website selection import is an extension feature, not a web-app feature.

AI
The app uses Firebase AI Logic. On-device AI requires a compatible Chrome/device and may require a model download. The local extraction mode accepts English medicine text and attempts to extract directly supported details, including dose, time and food. Unclear fields remain for manual review. This latest expanded extraction change has been tested with simulated responses; verify it with the real supported local model on the intended device.

The cloud-enabled option requires review of the medicine text and explicit confirmation. It uses PREFER_ON_DEVICE: the result may run on-device or in the cloud. Check the displayed inference source; the button name does not guarantee cloud execution. It may send reviewed medicine text to Firebase cloud, but this AI action does not send the PDF file, advice box or audio. App Check remains enabled. The user reported successful local and cloud workflows on supported devices in an earlier tested build; availability can vary by device and origin.

REVIEW, PRINT, RECORD AND SYNC
Review all fields and warnings. Preview slips before Print A4. Record and save demo audio before creating its QR. Sync now uploads the reviewed fictional slip data, medicine text, advice and recording after the final review and confirmation. Save for later keeps the session in browser storage until uploaded. A QR does not work for patient access until upload succeeds. Anyone with the link can access the session; do not use real patient data. Browser storage can be cleared or lost.

PATIENT CHAT
The patient page uses cloud AI to answer questions from the reviewed written instructions; audio is playable, not AI evidence. The user reported successful chat and phone QR tests. Individual AI answers can be incorrect and must not replace clinician advice.

For full test steps, see TESTING-GUIDE.txt. Do not commit API secrets, App Check debug tokens, private recordings or real patient data to a public repository. Review the applicable licenses and contest requirements before publishing.
