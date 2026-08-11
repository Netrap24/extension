// FakeShield ML Model Interface (ONNX Runtime Web abstraction)
window.FakeShield = window.FakeShield || {};

window.FakeShield.ModelInterface = class ModelInterface {
  constructor() {
    this.session = null;
    this.modelLoaded = false;
    this.modelPath = null;
    this.inputShape = [1, 3, 224, 224];
  }

  async loadModel(modelPath = 'models/fakeshield_mobilenet.onnx') {
    this.modelPath = modelPath;
    
    // Check if ONNX Runtime Web library (ort) is loaded in global scope
    if (typeof ort === 'undefined') {
      console.warn('[FakeShield ModelInterface] ONNX Runtime Web (ort) script not found in window scope.');
      this.modelLoaded = false;
      return false;
    }

    try {
      // Resolve absolute extension URL if relative
      let fullPath = modelPath;
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
        fullPath = chrome.runtime.getURL(modelPath);
      }

      // Check if model file actually exists before attempting fetch
      const res = await fetch(fullPath, { method: 'HEAD' }).catch(() => null);
      if (!res || !res.ok) {
        console.warn(`[FakeShield ModelInterface] Model file not found at ${fullPath}. Operating in ML MODEL: NOT LOADED mode.`);
        this.modelLoaded = false;
        return false;
      }

      // Attempt loading session via ONNX Runtime Web
      this.session = await ort.InferenceSession.create(fullPath, {
        executionProviders: ['wasm', 'webgl']
      });

      this.modelLoaded = true;
      console.log('[FakeShield ModelInterface] Successfully loaded ONNX model:', fullPath);
      return true;
    } catch (err) {
      console.warn('[FakeShield ModelInterface] Failed to load ONNX model session:', err.message);
      this.modelLoaded = false;
      return false;
    }
  }

  isModelLoaded() {
    return this.modelLoaded;
  }

  preprocessFace(videoElement, bbox) {
    if (!bbox || !videoElement) return null;

    const canvas = document.createElement('canvas');
    canvas.width = 224;
    canvas.height = 224;
    const ctx = canvas.getContext('2d');

    // Crop face region and resize to 224x224
    ctx.drawImage(
      videoElement,
      bbox.x, bbox.y, bbox.width, bbox.height,
      0, 0, 224, 224
    );

    const imgData = ctx.getImageData(0, 0, 224, 224).data;
    const float32Data = new Float32Array(3 * 224 * 224);

    // Normalize ImageNet RGB: (val/255 - mean) / std
    const mean = [0.485, 0.456, 0.406];
    const std = [0.229, 0.224, 0.225];

    for (let i = 0; i < 224 * 224; i++) {
      const r = imgData[i * 4] / 255.0;
      const g = imgData[i * 4 + 1] / 255.0;
      const b = imgData[i * 4 + 2] / 255.0;

      float32Data[i] = (r - mean[0]) / std[0]; // Channel R
      float32Data[224 * 224 + i] = (g - mean[1]) / std[1]; // Channel G
      float32Data[2 * 224 * 224 + i] = (b - mean[2]) / std[2]; // Channel B
    }

    return float32Data;
  }

  async predict(videoElement, bbox) {
    // ABSOLUTE RULE: NO FABRICATED PREDICTIONS
    if (!this.modelLoaded || !this.session) {
      return {
        modelLoaded: false,
        realProbability: null,
        fakeProbability: null,
        inferenceTimeMs: 0
      };
    }

    const startTime = performance.now();
    try {
      const float32Data = this.preprocessFace(videoElement, bbox);
      if (!float32Data) {
        return { modelLoaded: true, realProbability: null, fakeProbability: null, inferenceTimeMs: 0 };
      }

      const inputTensor = new ort.Tensor('float32', float32Data, [1, 3, 224, 224]);
      const feeds = {};
      const inputName = this.session.inputNames[0] || 'input';
      feeds[inputName] = inputTensor;

      const outputMap = await this.session.run(feeds);
      const outputName = this.session.outputNames[0] || 'output';
      const outputTensor = outputMap[outputName];
      const outputData = outputTensor.data;

      // Softmax over 2 classes: [real_logit, fake_logit]
      const expReal = Math.exp(outputData[0]);
      const expFake = Math.exp(outputData[1]);
      const sumExp = expReal + expFake;

      const realProbability = expReal / sumExp;
      const fakeProbability = expFake / sumExp;
      const inferenceTimeMs = performance.now() - startTime;

      return {
        modelLoaded: true,
        realProbability: parseFloat(realProbability.toFixed(4)),
        fakeProbability: parseFloat(fakeProbability.toFixed(4)),
        inferenceTimeMs: parseFloat(inferenceTimeMs.toFixed(2))
      };
    } catch (err) {
      console.warn('[FakeShield ModelInterface] Inference runtime error:', err);
      return {
        modelLoaded: true,
        error: err.message,
        realProbability: null,
        fakeProbability: null,
        inferenceTimeMs: 0
      };
    }
  }

  dispose() {
    if (this.session) {
      try {
        this.session.release();
      } catch (e) {}
      this.session = null;
      this.modelLoaded = false;
    }
  }
};
