# FakeShield ML Models Directory

This directory hosts machine learning models for FakeShield deepfake detection.

## Current Model Status: NOT LOADED

By default, FakeShield operates in **"ML MODEL: NOT LOADED"** mode using real-time computer vision heuristics (facial landmark tracking, eye blinking EAR, texture edge variance, and temporal consistency).

---

## How to Drop In a Trained Deepfake Detection Model

FakeShield supports ONNX model files via **ONNX Runtime Web**.

### Step 1: Place ONNX Model File
Place your trained ONNX model binary in this directory:
```
models/fakeshield_mobilenet.onnx
```

### Step 2: Include ONNX Runtime Web Script
Add ONNX Runtime Web (`ort.min.js`) into `extension/manifest.json` under `content_scripts`:
```json
"content_scripts": [
  {
    "matches": ["<all_urls>"],
    "js": [
      "lib/ort.min.js",
      "detection/model-interface.js",
      ...
    ]
  }
]
```

---

## Expected ONNX Model Specification

| Parameter | Specification |
| :--- | :--- |
| **Input Tensor Shape** | `[1, 3, 224, 224]` (Batch Size=1, Channels=3 RGB, Height=224, Width=224) |
| **Input Data Type** | `float32` |
| **Normalization** | ImageNet Mean `[0.485, 0.456, 0.406]`, Std `[0.229, 0.224, 0.225]` |
| **Output Tensor Shape** | `[1, 2]` (Softmax Logits for `[Class 0: Authentic, Class 1: Deepfake]`) |
| **Target Architecture** | MobileNetV3-Small / EfficientNet-Lite0 / ResNet18-ONNX |

When `models/fakeshield_mobilenet.onnx` is present, `detection/model-interface.js` automatically loads the session, executes inference per frame, and combines model prediction into the Risk Engine.
