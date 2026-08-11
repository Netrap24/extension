# 🛡️ FakeShield — Real-Time Deepfake Detection Browser Extension

**FakeShield** is a real-time, on-device deepfake protection browser extension built on **Manifest V3**. It intercepts live video streams (Google Meet, Zoom Web, Microsoft Teams Web, or generic HTML5 WebRTC calls) and evaluates facial authenticity frame-by-frame using facial landmark tracking, visual texture boundary analysis, temporal motion consistency, and an optional ONNX Runtime Web ML model interface.

---

## 🎯 Key Features

- ⚡ **Real-Time On-Device Processing:** Runs completely in the browser; no video frames or biometric data are uploaded to external servers.
- 📐 **Facial Landmark Analysis:** Monitors Eye Aspect Ratio (EAR), mouth movement (MAR), pose yaw/pitch, and bilateral facial symmetry.
- 🔍 **Texture & Boundary Analysis:** Detects blending seam artifacts, high-frequency boundary edge discontinuities, and color temperature mismatches.
- ⏱️ **Temporal Motion Consistency:** Tracks spatial landmark jitter, frame-to-frame boundary flicker, and applies Exponential Moving Average (EMA) smoothing with hysteresis to prevent single-frame false spikes.
- 🧠 **Honest ML Model Interface:** Operates with **"ML MODEL: NOT LOADED"** when no ONNX binary is present, relying on verified computer vision heuristics without fabricating fake predictions.
- 📊 **Live Injected Video Overlay:** Floating glassmorphism badge displaying live authenticity %, risk level (LOW/MEDIUM/HIGH/CRITICAL), measured FPS, and explainable warning flags.
- 🔔 **Web Audio Alert Synthesizer:** Synthesizes non-intrusive warning tones during HIGH/CRITICAL risk state transitions.
- 🎛️ **Popup UI & Settings Persistence:** Full control over protection state, overlay visibility, audio alerts, sensitivity levels, and target FPS via `chrome.storage.local`.

---

## 🚀 Installation & Loading Instructions

1. **Clone/Download the repository** to your local machine.
2. Open Google Chrome or Chromium browser and navigate to:
   ```
   chrome://extensions
   ```
3. Enable **Developer Mode** using the toggle switch in the top-right corner.
4. Click **Load unpacked**.
5. Select the extension directory:
   ```
   C:\Users\AMIT\.gemini\antigravity\scratch\FakeShield\extension
   ```
6. The 🛡️ **FakeShield** icon will appear in your Chrome toolbar with status **ON**.

---

## 🛠️ Project Architecture

```
FakeShield/
├── extension/
│   ├── manifest.json                  # Manifest V3 extension spec
│   ├── popup.html / popup.css / popup.js # Glassmorphism control popup
│   ├── background.js                  # Service worker for settings sync & badge
│   ├── content.js                     # Main content script orchestrator
│   ├── detector.js                    # Video stream discovery & router
│   ├── overlay.js                     # DOM injected real-time video overlay
│   ├── audio-alert.js                 # Web Audio synthesizer for risk alerts
│   ├── settings.js                    # Storage persistence manager
│   └── platform-adapters/
│       ├── generic.js                 # HTML5 video adapter
│       ├── google-meet.js             # Google Meet participant grid adapter
│       ├── zoom.js                    # Zoom Web client video adapter
│       └── teams.js                   # Microsoft Teams web adapter
├── detection/
│   ├── face-detector.js               # Face region & landmark extractor
│   ├── landmark-analysis.js           # EAR, MAR, Pose & Symmetry analyzer
│   ├── texture-analysis.js            # Sobel perimeter & color mismatch analyzer
│   ├── temporal-analysis.js           # Ring-buffer jitter & EMA smoothing
│   ├── model-interface.js             # ONNX Runtime Web model interface
│   ├── risk-engine.js                 # Weighted risk calculation & explainability
│   └── performance-monitor.js         # Real FPS & latency tracker
├── models/
│   └── README.md                      # Guide for placing ONNX deepfake models
├── assets/
│   ├── icons/                         # Extension PNG icons (16, 48, 128px)
│   ├── generate_icons.py              # Icon generator script
├── test/
│   ├── benchmark.py / benchmark.js    # Automated benchmark & FPR calculator
│   ├── test-videos/                   # Folder for sample video clips
│   └── test-results/                  # Saved JSON benchmark outputs
├── README.md
├── ARCHITECTURE.md
├── TESTING.md
├── PERFORMANCE.md
└── MODEL.md
```

---

## 🔐 Privacy & Security Guarantees

- **100% Local Execution:** All video processing is performed in memory using offscreen `<canvas>` contexts.
- **Zero Remote Storage:** No video frames, face crops, or audio are recorded or transmitted.
- **Permissions:** Minimal permissions declared (`storage`, `activeTab`, `scripting`).

---

## 📜 License

MIT License
