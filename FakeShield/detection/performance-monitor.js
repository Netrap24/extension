// FakeShield Real-Time Performance & Latency Monitor
window.FakeShield = window.FakeShield || {};

window.FakeShield.PerformanceMonitor = class PerformanceMonitor {
  constructor() {
    this.frameTimestamps = [];
    this.analysisTimestamps = [];
    this.latencies = {
      faceDetection: [],
      landmarkAnalysis: [],
      textureAnalysis: [],
      temporalAnalysis: [],
      mlInference: [],
      total: []
    };
    this.adaptiveSkipRatio = 1; // 1 = every frame, 2 = every 2nd frame, etc.
  }

  recordVideoFrame() {
    const now = performance.now();
    this.frameTimestamps.push(now);
    if (this.frameTimestamps.length > 60) this.frameTimestamps.shift();
  }

  recordAnalysis(latencyBreakdown) {
    const now = performance.now();
    this.analysisTimestamps.push(now);
    if (this.analysisTimestamps.length > 60) this.analysisTimestamps.shift();

    for (const key in latencyBreakdown) {
      if (this.latencies[key]) {
        this.latencies[key].push(latencyBreakdown[key]);
        if (this.latencies[key].length > 60) this.latencies[key].shift();
      }
    }

    // Adaptive Frame Skipping calculation:
    // Target 20 FPS = 50ms per frame. If total latency > 40ms, drop skip ratio
    const avgTotal = this.getAverage(this.latencies.total);
    if (avgTotal > 50) {
      this.adaptiveSkipRatio = 3;
    } else if (avgTotal > 30) {
      this.adaptiveSkipRatio = 2;
    } else {
      this.adaptiveSkipRatio = 1;
    }
  }

  shouldProcessFrame(frameCounter) {
    return frameCounter % this.adaptiveSkipRatio === 0;
  }

  getAverage(arr) {
    if (!arr || !arr.length) return 0;
    const sum = arr.reduce((a, b) => a + b, 0);
    return sum / arr.length;
  }

  getMetrics() {
    const now = performance.now();
    
    // Calculate Input Video FPS
    const inputFramesInLastSec = this.frameTimestamps.filter(t => now - t <= 1000).length;
    const inputFPS = inputFramesInLastSec;

    // Calculate Analysis FPS
    const analysisFramesInLastSec = this.analysisTimestamps.filter(t => now - t <= 1000).length;
    const analysisFPS = analysisFramesInLastSec;

    return {
      inputFPS,
      analysisFPS,
      avgLatencyMs: parseFloat(this.getAverage(this.latencies.total).toFixed(1)),
      faceDetectionMs: parseFloat(this.getAverage(this.latencies.faceDetection).toFixed(1)),
      heuristicAnalysisMs: parseFloat((this.getAverage(this.latencies.landmarkAnalysis) + this.getAverage(this.latencies.textureAnalysis)).toFixed(1)),
      temporalAnalysisMs: parseFloat(this.getAverage(this.latencies.temporalAnalysis).toFixed(1)),
      mlInferenceMs: parseFloat(this.getAverage(this.latencies.mlInference).toFixed(1)),
      adaptiveSkipRatio: this.adaptiveSkipRatio
    };
  }
};
