# 🏗️ FakeShield Architecture Documentation

## System Component Diagram

```
+-----------------------------------------------------------------------------------+
|                               Chrome / Web Browser                                |
|                                                                                   |
|   +-----------------------+     +-----------------------+                         |
|   |   Extension Popup UI  |     |  Background Service   |                         |
|   |  (popup.html/css/js)  | <-> |  Worker (background)  |                         |
|   +-----------------------+     +-----------------------+                         |
|                                             ^                                     |
|                                             v                                     |
|   +---------------------------------------------------------------------------+   |
|   |                   Content Script (extension/content.js)                   |   |
|   |                                                                           |   |
|   |   +--------------------+    +--------------------+    +------------------+   |   |
|   |   |   Video Detector   | -> |   Platform Adapter | -> |  Active <video>  |   |   |
|   |   +--------------------+    +--------------------+    +------------------+   |   |
|   |                                                                |              |   |
|   |                                                                v              |   |
|   |   +--------------------+    +--------------------+    +------------------+   |   |
|   |   |   Face Detector    | -> | Landmark Analyzer  | -> | Texture Analyzer |   |   |
|   |   +--------------------+    +--------------------+    +------------------+   |   |
|   |                                                                |              |   |
|   |                                                                v              |   |
|   |   +--------------------+    +--------------------+    +------------------+   |   |
|   |   | Temporal Analyzer  | -> |  ONNX Model Inter. | -> |   Risk Engine    |   |   |
|   |   +--------------------+    +--------------------+    +------------------+   |   |
|   |                                                                |              |   |
|   |                                                                v              |   |
|   |                             +--------------------------------------+          |   |
|   |                             | DOM Overlay Badge & Audio Alert Synt.|          |   |
|   |                             +--------------------------------------+          |   |
|   +---------------------------------------------------------------------------+   |
+-----------------------------------------------------------------------------------+
```

---

## 🔬 Detection Pipeline Stages

### 1. WebRTC / Video Stream Interception
- `VideoDetector` queries active DOM elements using targeted platform adapters (`GoogleMeet`, `Zoom`, `Teams`, `Generic`).
- Filters out hidden, offscreen, or paused thumbnail videos.

### 2. Facial Landmark & Pose Extraction
- `FaceDetector` crops candidate skin regions and calculates facial bounding box.
- `LandmarkAnalyzer` measures EAR (Eye Aspect Ratio), MAR (Mouth Aspect Ratio), head pose yaw/pitch angle, and bilateral facial symmetry.

### 3. Boundary & Texture Analysis
- `TextureAnalyzer` runs Sobel gradient edge filtering along the face crop boundary.
- Evaluates color temperature mismatch between inner face and background surround.

### 4. Temporal Motion Consistency Engine
- `TemporalAnalyzer` maintains a 30-frame rolling window of landmark centroids and boundary disparities.
- Calculates spatial position jitter and frame-to-frame boundary flickering variance.
- Applies Exponential Moving Average (EMA) and hysteresis confirmation (requiring multi-frame persistence).

### 5. Risk Engine & Explainability
- Combines heuristic anomaly scores into a normalized 0–100 score.
- Dynamic weighting handles presence/absence of ONNX ML model.
- Generates human-readable explainability list of triggered flags.

### 6. Live Overlay & Web Audio Alerts
- `OverlayManager` updates injected floating DOM badge displaying live status, authenticity %, FPS, and warnings.
- `AudioAlertManager` synthesizes warning tones on HIGH or CRITICAL risk state transitions.
