// FakeShield Main Content Script Orchestrator
(function () {
  console.log('[FakeShield ContentScript] Initializing FakeShield Deepfake Protection...');

  const VideoDetector = window.FakeShield.VideoDetector;
  const FaceDetector = window.FakeShield.FaceDetector;
  const LandmarkAnalyzer = window.FakeShield.LandmarkAnalyzer;
  const TextureAnalyzer = window.FakeShield.TextureAnalyzer;
  const TemporalAnalyzer = window.FakeShield.TemporalAnalyzer;
  const ModelInterface = window.FakeShield.ModelInterface;
  const RiskEngine = window.FakeShield.RiskEngine;
  const OverlayManager = window.FakeShield.OverlayManager;
  const AudioAlertManager = window.FakeShield.AudioAlertManager;
  const PerformanceMonitor = window.FakeShield.PerformanceMonitor;
  const Settings = window.FakeShield.Settings;

  let detector, faceDetector, landmarkAnalyzer, textureAnalyzer, temporalAnalyzer;
  let modelInterface, riskEngine, overlayManager, audioAlertManager, perfMonitor;
  let currentSettings = {};
  let frameCounter = 0;
  let isRunning = false;

  async function init() {
    currentSettings = await Settings.load();
    
    detector = new VideoDetector();
    faceDetector = new FaceDetector();
    landmarkAnalyzer = new LandmarkAnalyzer();
    textureAnalyzer = new TextureAnalyzer();
    temporalAnalyzer = new TemporalAnalyzer();
    modelInterface = new ModelInterface();
    riskEngine = new RiskEngine();
    overlayManager = new OverlayManager();
    audioAlertManager = new AudioAlertManager();
    perfMonitor = new PerformanceMonitor();

    // Attempt to load ONNX ML model (falls back safely to NOT LOADED if missing)
    await modelInterface.loadModel();

    // Listen for settings changes from popup
    Settings.onChange(updatedSettings => {
      currentSettings = { ...currentSettings, ...updatedSettings };
      console.log('[FakeShield ContentScript] Settings updated:', currentSettings);
      if (!currentSettings.protectionActive) {
        overlayManager.remove();
      }
    });

    isRunning = true;
    startProcessingLoop();
  }

  async function processVideoFrame() {
    if (!isRunning || !currentSettings.protectionActive) {
      setTimeout(processVideoFrame, 500);
      return;
    }

    frameCounter++;
    const targetFPS = currentSettings.targetFPS || 20;
    const frameIntervalMs = 1000 / targetFPS;

    const { adapterName, video } = detector.detectVideo();

    if (!video) {
      overlayManager.update({
        status: 'NO_VIDEO',
        riskScore: 0,
        riskLevel: 'LOW',
        authenticConfidence: 100,
        explainability: ['⚠ Waiting for active video stream...'],
        modelLoaded: modelInterface.isModelLoaded()
      }, perfMonitor.getMetrics(), currentSettings);
      
      setTimeout(processVideoFrame, 500);
      return;
    }

    perfMonitor.recordVideoFrame();

    // Adaptive Frame Skipping check
    if (!perfMonitor.shouldProcessFrame(frameCounter)) {
      setTimeout(processVideoFrame, frameIntervalMs);
      return;
    }

    const t0 = performance.now();

    // Step 1: Face Detection
    const faceResult = faceDetector.detectFace(video);
    const t1 = performance.now();

    // Step 2: Landmark Analysis
    const landmarkResult = landmarkAnalyzer.analyze(faceResult);
    const t2 = performance.now();

    // Step 3: Texture & Boundary Analysis
    const textureResult = textureAnalyzer.analyze(video, faceResult);
    const t3 = performance.now();

    // Step 4: Temporal Analysis
    const temporalResult = temporalAnalyzer.processFrame(faceResult, landmarkResult, textureResult);
    const t4 = performance.now();

    // Step 5: ML Model Inference (if loaded)
    let modelResult = { modelLoaded: false, fakeProbability: null };
    if (modelInterface.isModelLoaded() && faceResult.faceDetected) {
      modelResult = await modelInterface.predict(video, faceResult.bbox);
    }
    const t5 = performance.now();

    // Latency Breakdown
    const latencyBreakdown = {
      faceDetection: t1 - t0,
      landmarkAnalysis: t2 - t1,
      textureAnalysis: t3 - t2,
      temporalAnalysis: t4 - t3,
      mlInference: t5 - t4,
      total: t5 - t0
    };

    perfMonitor.recordAnalysis(latencyBreakdown);

    // Step 6: Risk Evaluation
    const evaluation = riskEngine.evaluate(
      landmarkResult,
      textureResult,
      temporalResult,
      modelResult,
      currentSettings
    );

    // Step 7: Update Live Overlay
    const metrics = perfMonitor.getMetrics();
    overlayManager.update(evaluation, metrics, currentSettings);

    // Step 8: Audio Alert Check
    audioAlertManager.playAlert(evaluation.riskLevel, currentSettings);

    // Step 9: Report live status to background service worker / popup
    if (chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({
        type: 'DETECTION_STATUS_UPDATE',
        riskLevel: evaluation.riskLevel,
        riskScore: evaluation.riskScore,
        metrics,
        adapterName
      }).catch(() => {});
    }

    const elapsed = performance.now() - t0;
    const delay = Math.max(5, frameIntervalMs - elapsed);
    setTimeout(processVideoFrame, delay);
  }

  function startProcessingLoop() {
    processVideoFrame();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
