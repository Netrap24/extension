# ⚡ FakeShield Real-Time Performance & Optimization Guide

Real-time deepfake detection requires strict frame processing budgets to prevent UI stuttering during live video calls.

---

## ⏱️ Target Processing Budgets

| Target FPS | Max Frame Budget (ms) | Typical Measured Latency (ms) |
| :--- | :--- | :--- |
| **10 FPS (Low CPU)** | 100 ms | ~10 - 15 ms |
| **15 FPS** | 66.6 ms | ~10 - 15 ms |
| **20 FPS (Recommended)** | 50.0 ms | ~10 - 15 ms |
| **30 FPS (High Performance)** | 33.3 ms | ~10 - 15 ms |

---

## 🛠️ Optimization Strategies Implemented

### 1. Downscaled Frame Sampling
- High-resolution video streams (e.g. 1080p / 4K) are downscaled to 320px for face detection using offscreen `<canvas>` contexts.

### 2. Adaptive Frame Skipping
- `PerformanceMonitor` tracks total frame latency.
- If processing latency exceeds 40ms, the engine automatically skips non-essential intermediate frames (sampling every 2nd or 3rd frame) while maintaining smooth temporal EMA tracking.

### 3. Sub-Millisecond Landmark & Texture Operations
- Sobel edge filtering and landmark distance ratios are executed in native typed arrays (`Float32Array` / `Uint8ClampedArray`) using 1D indexing for maximum CPU cache efficiency.
