# Osudher Pata (ঔষধের পাতা): Visual & Voice-Guided Medicine Slips

**Privacy-first, offline-capable Hybrid AI helping elderly and low-literacy patients in Bangladesh understand prescriptions via pictogram-based Bengali slips, doctor-recorded audio QRs, and bilingual AI chat. Built for [#BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/).**

![Osudher Pata — Clear medicine, finally understood](docs/images/hero-banner.jpg)

> *Experimental prototype for fictional demo data only, not clinical care. AI outputs must always be reviewed by a human.*

---

## Try the Live Demo

- **Project Website:** https://osudher-pata.vercel.app/
- **Clinician Web App:** https://osudher-pata-web.netlify.app/
- **Fictional Prescriptions (for testing Web & Extension):** https://doctorer-pata.surge.sh/
- **Sample Patient Audio & AI Chat Page:** https://osudher-audio-pata.vercel.app/a/r5HCi85tlxU59fDaPX5Qxm4gc78ARM5SJgfNpL6TcPU

---

## Why Osudher Pata? (Kamal Mia's Story)

![Kamal Mia's folded prescription, reading glasses, and tea on a wooden table](docs/images/story-kamal-mia.jpg)

After dusk, without his glasses nearby, tiny English letters and `1+0+1` dosing shorthand blur together for Kamal Mia. Unsure which pill is for morning, night, or after a meal, he hesitates before asking his son or a neighbor for help.

Kamal Mia is not alone. Approximately **6.4 million elderly citizens in Bangladesh** [[1]](#references) and low-literacy patients face this uncertainty daily. Lower literacy rates among older adults, especially older women [[2]](#references)[[3]](#references), make English prescriptions even harder to read, and public health research in Bangladesh shows a substantial share of chronic-care patients struggle to understand their medication regimens [[4]](#references). Even when a doctor explains everything in the chamber, half the advice fades by the time the patient reaches home, and family members who could not attend have no idea what precautions were given.

**Osudher Pata** (*"Medicine Leaf/Medicine's Page"*, inspired by hand-drawn medicine instructions the creator made for his grandmother) solves this end-to-end:

1. **Pictogram-Based Bengali Slips on A4 Sheets:** Turns dense prescription text into clear, illustrated Bengali slips packed onto printable A4 sheets (multiple cut-out slips per page with sun, moon, meal timing, and pill/syrup/puff icons, plus the original English line at the bottom for reference). Clinical trials including **PictureRx** and **IMAGE-CHD** show illustrated medication lists significantly improve comprehension and adherence [[5]](#references)[[6]](#references).
2. **Chamber Audio + QR Sync:** Inside the chamber, doctors record their counseling audio once (a saved recording is required to generate the QR code and sync). After clicking **Sync now & start next**, **Last synced QR** provides both a scannable QR code and an **Open patient page** link. Back home, patients and families can re-listen to their doctor's calm, familiar voice and ask follow-up questions in Bengali, English, or Bangla transliteration (e.g., *"sokaler osudh konta?"*).
3. **Offline-First & Built for Real Clinics:** Runs locally in the browser once loaded, supports `"Save for later & start next"` offline queueing, and syncs when connectivity returns.

---

## Firebase AI Logic Hybrid Architecture

Osudher Pata uses **`firebase/ai`** (`firebase@^13.4.0`) across **all three inference modes** at runtime, protected by **Firebase App Check**:

| Component | Runtime Source | Inference Mode | Model | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Clinician Web App** | [`web/hybrid-src/hybrid-engine.js`](web/hybrid-src/hybrid-engine.js) | `ONLY_ON_DEVICE` & `PREFER_ON_DEVICE` | Gemini Nano / `gemini-3.5-flash-lite` | Smart auto-routed prescription extraction with PII protection |
| **Chrome Extension** | [`extension/hybrid-src/hybrid-engine.js`](extension/hybrid-src/hybrid-engine.js) | `ONLY_ON_DEVICE` & `PREFER_ON_DEVICE` | Gemini Nano / `gemini-3.5-flash-lite` | Side-panel extraction from selected webpage/EHR text |
| **Patient QR Chat** | [`patient-src/patient-ai.js`](patient-src/patient-ai.js) | `ONLY_IN_CLOUD` | `gemini-3.5-flash-lite` | Bilingual (BN/EN/transliteration) Q&A grounded in verified slip data |

### Smart Hybrid Auto-Routing & Privacy Flow

```mermaid
flowchart TD
    A["Prescription Input<br/>(Local PDF in Web / Selected Text in Extension)"] --> B{"Is Gemini Nano<br/>Available On-Device?"}
    B -->|"Yes (Default Open)"| C["InferenceMode.ONLY_ON_DEVICE<br/>(Cloud AI stays collapsed)"]
    C --> D["Strips PII locally & verifies<br/>inferenceSource == ON_DEVICE"]
    D --> E["Anti-Hallucination Quote Validator"]

    B -->|"No (Auto-Switches)"| F["On-Device collapsed; Cloud-enabled AI opens"]
    F --> G["User selects non-PII boxes only<br/>+ Privacy Checkbox + Explicit Confirm"]
    G --> H["InferenceMode.PREFER_ON_DEVICE<br/>(Fallback: gemini-3.5-flash-lite)"]
    H --> E

    E --> I["Clinician Review + Printable A4 Bengali Slips"]
    I --> J["Record Chamber Audio (Required for QR & Sync)"]
    J --> K["Sync Now (Last Synced QR) or Save Offline for Later"]
    K --> M["Patient & Family Scan QR<br/>Listen to Doctor's Voice + Ask Patient Chat (ONLY_IN_CLOUD)"]
```

### Engineering Highlights
- **Automatic Capability-Aware UI Routing:** On-device AI stays open and Cloud AI stays collapsed when Gemini Nano is available; if unavailable, the UI automatically collapses On-device AI and guides the user to non-PII selection plus explicit permission for Cloud fallback.
- **Runtime Source Verification (`InferenceSource`):** Every clinician AI call inspects `r.response.inferenceSource` (`InferenceSource.ON_DEVICE` vs `InferenceSource.IN_CLOUD`). In `ONLY_ON_DEVICE` mode, any non-device response is rejected.
- **Anti-Hallucination Evidence Guards:** Clinician extraction ([`web/local-ai.js`](web/local-ai.js), [`extension/local-ai.js`](extension/local-ai.js)) requires verbatim `evidence` substrings, and patient chat ([`patient-src/patient-ai.js`](patient-src/patient-ai.js)) rejects any answer whose `quotes` are not exact contiguous substrings of the clinician-reviewed instructions.
- **Firebase App Check:** `ReCaptchaEnterpriseProvider` on Web & Patient Site; `CustomProvider` bridge in the Chrome Extension ([`extension/hybrid-src/app-check-bridge.js`](extension/hybrid-src/app-check-bridge.js)).

---

## Repository Structure

```text
osudher-pata/
├── web/                  # Clinician Web App (local PDF.js + Firebase Hybrid AI + A4 print + QR)
├── extension/            # Chrome Manifest V3 Side Panel Extension
├── patient-site/         # Landing page & Patient-facing QR web app (audio + grounded AI chat)
├── patient-src/          # Unbundled Firebase AI Logic source for patient chat & diagnostics
├── doctorer-pata/        # Fictional prescription generator & ready-made demo templates
├── supabase/             # Edge Functions (demo-session, demo-audio, demo-instructions) & schema.sql
├── test-samples/         # 10 fictional sample prescription PDFs for testing
├── tests/                # Backend smoke tests (node tests/backend-smoke.cjs)
├── licenses/             # Third-party font & library license notices
├── LICENSE               # Apache License 2.0
└── README.md
```

---

## Getting Started Locally

> **Firebase Config Note:** In accordance with hackathon rules, the live Firebase Web API key has been replaced with `YOUR_FIREBASE_WEB_API_KEY` in this public repository. Use the live hosted URLs above to test full AI features immediately, or replace `YOUR_FIREBASE_WEB_API_KEY` with your own Firebase Web API key to run Cloud AI locally.

### 1. Run the Clinician Web App (`web/`)
Serve `web/` over `localhost` or HTTPS (do not open `index.html` via `file://`):
```bash
cd web
python -m http.server 8000
```
Open `http://localhost:8000` in Google Chrome. Click **Use sample**, drop any fictional PDF from `test-samples/prescriptions/`, or download a ready-made PDF from https://doctorer-pata.surge.sh/.

### 2. Load the Chrome Extension (`extension/`)
1. Open `chrome://extensions` in Google Chrome and enable **Developer mode**.
2. Click **Load unpacked** and select `extension/`.
3. Open https://doctorer-pata.surge.sh/, highlight any sample prescription, and click the **Osudher Pata** side panel icon.

### 3. Run the Backend Smoke Tests (`tests/`)
```bash
node tests/backend-smoke.cjs
```

### 4. (Optional) Rebuild Firebase AI Logic Bundles
Pre-built bundles are included for instant local running. To rebuild from source with `esbuild`:
```bash
cd web/hybrid-src
npm install
npx esbuild hybrid-engine.js --bundle --format=iife --outfile=../firebase-local-bundle.js
```

---

## References

1. BBS / BSS, *Bangladesh Sample Vital Statistics 2023*: https://www.bssnews.net/news/180472
2. World Bank data, *Literacy among people aged 65+ (Bangladesh, 2019)*: https://tradingeconomics.com/bangladesh/elderly-literacy-rate-population-65-years-both-sexes-percent-wb-data.html
3. World Bank data, *Literacy among women aged 65+ (Bangladesh, 2019)*: https://tradingeconomics.com/bangladesh/elderly-literacy-rate-population-65-years-female-percent-wb-data.html
4. *Medication knowledge among patients with chronic conditions in Bangladesh* (Journal of Public Health Research, 2020): https://doi.org/10.4081/jphr.2020.1792
5. *PictureRx: Improving medication understanding through illustrated medication lists* (AJMC): https://www.ajmc.com/view/improving-medication-understanding-among-latinos-through-illustrated-medication-lists
6. *IMAGE-CHD: Illustrated medication schedules trial*: https://pmc.ncbi.nlm.nih.gov/articles/PMC3509298/

---

## License & Author

- **Author:** Md Yeamin Alam Rohan
- **Repository:** https://github.com/myar-space/osudher-pata
- **License:** Licensed under the **Apache License 2.0**. See [`LICENSE`](LICENSE). Third-party font and library notices are included in [`licenses/`](licenses/).
