# J.A.R.V.I.S. — Personal AI Assistant for Android (HTML / CSS / JS Prototype)

A futuristic, Iron Man–inspired personal AI assistant web app built specifically with **Android phones** in mind. It features a dark obsidian-navy theme with calm arc-blue luminescence, a reactive Canvas Arc Reactor HUD, **English & తెలుగు (Telugu)** bilingual UI and replies, voice input, text-to-speech, local notes, live countdown timers, and offline-ready PWA support.

## Project Structure

```text
jarvis-assistant/
├── index.html              # Semantic HUD shell, PWA meta tags, drawers & composer
├── manifest.json           # Web App Manifest for Android "Install App / Add to Home Screen"
├── sw.js                   # Service Worker for offline app-shell caching
├── README.md               # Project documentation & run instructions
├── assets/
│   └── icons/
│       ├── icon.svg        # Scalable Arc Reactor vector icon
│       ├── icon-192.png    # Android PWA icon (192x192)
│       └── icon-512.png    # Android PWA icon (512x512)
├── css/
│   ├── theme.css           # Dark blue color tokens, typography (Inter + Noto Sans Telugu)
│   ├── hud.css             # Top bar, Arc Reactor stage, telemetry grid & boot animation
│   └── app.css             # Responsive mobile-first chat stream, voice bar & sheets
└── js/
    ├── config.js           # Default settings, persona prompt & storage keys
    ├── i18n.js             # Complete English & Telugu dictionary + script/Tenglish detector
    ├── store.js            # Persistent localStorage layer (chat, notes, timers, settings)
    ├── brain.js            # Calm, intelligent bilingual AI engine + safe math parser
    ├── speech.js           # SpeechRecognition, speechSynthesis, mic visualizer & chimes
    ├── reactor.js          # 60fps audio-reactive Canvas Arc Reactor visualization
    └── app.js              # Main UI controller, live telemetry, timers & SW registration
```

## Features

- **Iron Man–inspired HUD:** Animated Arc Reactor canvas that shifts smoothly across `STANDBY`, `LISTENING`, `PROCESSING`, and `SPEAKING` states, plus live time, network, and battery status (on supported Android browsers).
- **Full Bilingual Support (English & తెలుగు):** Instant UI toggle in the top bar plus automatic language detection (Telugu Unicode script and common Tenglish phrases).
- **Voice Input & Text-to-Speech:** Web Speech API recognition (`en-IN` / `te-IN`) with live transcript bar, microphone audio reactivity, calm speech cadence sliders, per-language voice selection, and subtle Web Audio chimes.
- **Calm, Intelligent Local Engine:** Works immediately offline with zero API keys—handles greetings, morning briefings, time & date, live countdown timers, local notes, safe arithmetic (`18% of 4500`, `(24 * 15) + 60`), calm breathing/focus pacing, diagnostics, and Android launcher links.
- **Optional Live AI Hook:** Open **Settings → Optional Live AI Connection** to attach any OpenAI-compatible chat completions endpoint and API key (saved locally on your device only).
- **Android-Ready PWA:** Uses `100dvh`, safe-area insets, 16px input font (prevents auto-zoom), bottom-sheet drawers on mobile, `manifest.json`, and `sw.js`.

## How to Run It

Because this prototype uses **ES Modules** (`<script type="module">`) and a **Service Worker**, serve it over `http://localhost` (do not double-click `index.html` over `file://`).

### Option 1: Python (built into most systems)
```bash
cd jarvis-assistant
python3 -m http.server 8080
```
Open `http://localhost:8080` in Chrome or Edge.

### Option 2: Node.js (`serve`)
```bash
cd jarvis-assistant
npx serve -l 8080 .
```

### Option 3: VS Code Live Server
Open the `jarvis-assistant/` folder in VS Code, right-click `index.html`, and select **Open with Live Server**.

### Running on an Android Phone
1. Start the server on your computer (note your PC's local IP, e.g. `192.168.1.25`).
2. Connect your Android phone to the **same Wi-Fi network** and open `http://192.168.1.25:8080` in **Chrome for Android**.
   - *Note:* Microphone access (`SpeechRecognition`) and Service Workers require `localhost` or **HTTPS**. For full voice input on a real Android phone over the network, either deploy to a free HTTPS host (GitHub Pages, Netlify, Cloudflare Pages) or forward the port via USB (`adb reverse tcp:8080 tcp:8080` and open `http://localhost:8080` on the phone).
3. Tap **⋮ Menu → Install app** (or **Add to Home screen**) to launch J.A.R.V.I.S. full-screen with its Arc Reactor icon.

### Enabling Telugu Speech on Android
- On Android, go to **Settings → System → Languages & input → Text-to-speech output → Google Speech Services → Install voice data → Telugu (India)**.
- Once installed, J.A.R.V.I.S. will automatically select the Telugu voice when replying in తెలుగు.

## Optional: Wrapping as a Native Android APK
When you are ready to ship this prototype as an APK with native Android permissions (wake word, alarms, app launching), wrap the folder with **Capacitor** or **Android Studio WebView**:
```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init JARVIS com.example.jarvis --web-dir .
npx cap add android
npx cap open android
```

## Disclaimer
This is an independent fan-inspired UI/assistant prototype built for educational and personal use.
