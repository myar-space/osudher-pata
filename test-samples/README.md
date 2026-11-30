# Fictional prescriptions for testing

These ten text-based PDF prescriptions are fictional examples generated with Doctorer Pata for testing Osudher Pata. Names, clinical details and instructions are fictional. They are not treatment recommendations. Never use them for patient care or enter real patient data.

## Try the web app with a PDF

1. Download a PDF from the `prescriptions/` folder. For a first run, try [tele3.pdf](prescriptions/tele3.pdf).
2. Open the [Osudher Pata web app](https://osudher-pata-web.netlify.app/) in Chrome and choose **Import a PDF**.
3. Select the downloaded PDF. The app supports text-based PDFs; extraction runs locally. Select and import the relevant medicine text, or use the available AI option on a compatible device.
4. Review the original prescription and every suggested field. Preview or print only after completing all required review steps.

## Try the Chrome extension with Doctorer Pata

1. Download the working extension from the [extension download link](https://www.dropbox.com/scl/fi/wgz726wm92juabu5xxzij/Osudher-Pata-Extension-Final-Large.zip?rlkey=ni3sbsc5hvp09dn8j12m1vzzd&dl=0), extract it, visit `chrome://extensions`, enable Developer mode and select **Load unpacked**. Choose the extracted folder containing `manifest.json`.
2. Open [Doctorer Pata](https://doctorer-pata.surge.sh/) and choose any ready-made fictional prescription.
3. Select its medicine instructions on the webpage, open the Osudher Pata side panel and import the selected text. Review every field before previewing.

The extension's selected-text workflow is distinct from PDF import in the web app. On-device AI requires compatible hardware, browser and model readiness. Hybrid mode requires consent and may run on-device or fall back to cloud; check the displayed source.

## Samples

| File | Example |
| --- | --- |
| [tele3.pdf](prescriptions/tele3.pdf) | A starting point with five medicine lines |
| [numeric.pdf](prescriptions/numeric.pdf) | Numeric schedules |
| [words.pdf](prescriptions/words.pdf) | Instructions written in words |
| [liquid.pdf](prescriptions/liquid.pdf) | Liquid and tablet examples |
| [mixed.pdf](prescriptions/mixed.pdf) | Mixed writing styles |
| [long.pdf](prescriptions/long.pdf) | Longer prescription |
| [tele1.pdf](prescriptions/tele1.pdf), [tele2.pdf](prescriptions/tele2.pdf) | Teleconsultation examples |
| [challenge.pdf](prescriptions/challenge.pdf), [level3.pdf](prescriptions/level3.pdf) | Ambiguous or complex instructions needing careful review |

A prior manual rule-based review test successfully completed the five lines in tele3. Other examples included fields that needed additional review or completion; these PDFs are not a guarantee that automatic extraction or AI inference will succeed. Use only the instructions visible in the fictional source and do not invent missing information.
