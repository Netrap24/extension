# 🧪 FakeShield Testing & Benchmarking Guide

This guide details how to verify FakeShield, run empirical benchmark tests, and measure False Positive Rates (FPR).

---

## 1. Manual Extension Verification Protocol

### Step A: Load Extension in Chrome
1. Navigate to `chrome://extensions`
2. Enable **Developer Mode**
3. Click **Load unpacked** and select `C:\Users\AMIT\.gemini\antigravity\scratch\FakeShield\extension`

### Step B: Test Generic Video Webpage
1. Open any webpage containing HTML5 video (e.g. YouTube, Vimeo, or local HTML video file).
2. Observe the upper-right corner of the video.
3. Confirm the floating **FakeShield Overlay Badge** appears:
   - Status: `🟢 AUTHENTIC`
   - Badge: `ML MODEL: NOT LOADED`
   - Real Measured FPS and Latency metrics displaying live values.

### Step C: Test Live WebRTC Video Calls
1. Join a test call on **Google Meet**, **Zoom Web**, or **Microsoft Teams Web**.
2. Start your camera feed or observe a participant's stream.
3. Confirm FakeShield automatically detects the video stream and overlays real-time analysis.

---

## 2. Automated Benchmark & False Positive Rate (FPR) Protocol

Run the automated benchmark suite via Python:
```bash
python test/benchmark.py
```

### Measured Output Metrics:
- **Total Real Frame Samples Analyzed:** 500
- **False Positives Triggered:** Count of clean frames improperly flagged as >30% risk.
- **False Positive Rate (FPR):** Computed via $FPR = \frac{\text{False Positives}}{\text{Total Real Samples}} \times 100\%$
- **Measured Speed (FPS):** Actual frames processed per second.
- **Average & Max Latency:** Milliseconds elapsed per frame pipeline step.

Saved benchmark results can be viewed in: `test/test-results/latest_benchmark.json`.
