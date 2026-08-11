# 🧠 FakeShield Machine Learning Model Integration Guide

FakeShield features an ML model interface (`detection/model-interface.js`) built for **ONNX Runtime Web**.

---

## 🎯 Model Interface Architecture

```javascript
const modelInterface = new window.FakeShield.ModelInterface();
await modelInterface.loadModel('models/fakeshield_mobilenet.onnx');

if (modelInterface.isModelLoaded()) {
  const prediction = await modelInterface.predict(videoElement, faceBBox);
  // prediction: { modelLoaded: true, realProbability: 0.94, fakeProbability: 0.06, inferenceTimeMs: 14.2 }
}
```

---

## 📋 Required ONNX Model Input / Output Specs

### Input Tensor
- **Name:** `input` (or default first input)
- **Shape:** `[1, 3, 224, 224]` (Batch Size=1, RGB Channels=3, Height=224, Width=224)
- **Datatype:** `float32`
- **Preprocessing Math:** ImageNet Normalization
  $$\text{Normalized} = \frac{\frac{\text{RGB}}{255.0} - \text{Mean}}{\text{Std}}$$
  - $\text{Mean} = [0.485, 0.456, 0.406]$
  - $\text{Std} = [0.229, 0.224, 0.225]$

### Output Tensor
- **Name:** `output` (or default first output)
- **Shape:** `[1, 2]`
- **Logits:** `[Class 0: Authentic, Class 1: Deepfake]`

---

## ⚠️ Honest Handling of Missing Models

If `models/fakeshield_mobilenet.onnx` is missing:
1. `isModelLoaded()` returns `false`.
2. UI displays **"ML MODEL: NOT LOADED"**.
3. Risk engine reallocates weights to landmark, texture, and temporal heuristics.
4. **NO fabricated numbers are produced.**
