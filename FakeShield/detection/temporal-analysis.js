// FakeShield Temporal Motion & Consistency Analyzer
window.FakeShield = window.FakeShield || {};

window.FakeShield.TemporalAnalyzer = class TemporalAnalyzer {
  constructor(windowSize = 30) {
    this.windowSize = windowSize;
    this.history = [];
    this.emaScore = 0;
    this.alpha = 0.2; // EMA smoothing factor
    this.consecutiveHighFrames = 0;
  }

  reset() {
    this.history = [];
    this.emaScore = 0;
    this.consecutiveHighFrames = 0;
  }

  processFrame(detectionResult, landmarkResult, textureResult) {
    if (!detectionResult || !detectionResult.faceDetected) {
      // Gracefully handle missing face without spiking score
      return {
        temporalScore: Math.round(this.emaScore * 0.8), // Decay score on tracking loss
        flags: [],
        metrics: { windowFrames: this.history.length, jitterPx: 0, trackingLoss: true }
      };
    }

    const { bbox } = detectionResult;
    const now = Date.now();

    this.history.push({
      bbox,
      landmarks: landmarkResult ? landmarkResult.metrics : null,
      texture: textureResult ? textureResult.metrics : null,
      timestamp: now
    });

    if (this.history.length > this.windowSize) {
      this.history.shift();
    }

    if (this.history.length < 5) {
      return {
        temporalScore: 0,
        flags: [],
        metrics: { windowFrames: this.history.length, jitterPx: 0, trackingLoss: false }
      };
    }

    // 1. Calculate Landmark / Center Jitter (Standard deviation of frame-to-frame box shifts)
    let totalShiftX = 0, totalShiftY = 0;
    for (let i = 1; i < this.history.length; i++) {
      const prev = this.history[i - 1].bbox;
      const curr = this.history[i].bbox;
      totalShiftX += Math.abs(curr.cx - prev.cx);
      totalShiftY += Math.abs(curr.cy - prev.cy);
    }

    const avgShiftX = totalShiftX / (this.history.length - 1);
    const avgShiftY = totalShiftY / (this.history.length - 1);
    const avgJitterPx = Math.hypot(avgShiftX, avgShiftY);

    // Normalize jitter relative to face width
    const currentFaceWidth = bbox.width || 100;
    const normalizedJitter = avgJitterPx / currentFaceWidth;

    // 2. Texture Disparity Fluctuation Variance
    let textureVariance = 0;
    let validTextureCount = 0;
    let prevTex = null;

    for (let i = 0; i < this.history.length; i++) {
      const tex = this.history[i].texture;
      if (tex && tex.boundaryEdgeDisparity) {
        if (prevTex !== null) {
          textureVariance += Math.abs(tex.boundaryEdgeDisparity - prevTex);
          validTextureCount++;
        }
        prevTex = tex.boundaryEdgeDisparity;
      }
    }

    const avgTextureVariance = validTextureCount ? textureVariance / validTextureCount : 0;

    // 3. Compute Frame Instantaneous Anomaly Score
    let instantScore = 0;
    const flags = [];

    // High position jitter without head rotation -> flickering face swap artifact
    if (normalizedJitter > 0.08) {
      flags.push('Temporal landmark position jitter');
      instantScore += 40;
    } else if (normalizedJitter > 0.04) {
      instantScore += 20;
    }

    // Sudden boundary texture variance spikes
    if (avgTextureVariance > 0.45) {
      flags.push('Temporal face-boundary flicker');
      instantScore += 35;
    }

    // 4. Apply Exponential Moving Average (EMA) & Hysteresis Smoothing
    this.emaScore = (1 - this.alpha) * this.emaScore + this.alpha * instantScore;

    // Hysteresis: require at least 3 consecutive anomalous frames before reaching high score
    if (instantScore > 30) {
      this.consecutiveHighFrames++;
    } else {
      this.consecutiveHighFrames = Math.max(0, this.consecutiveHighFrames - 1);
    }

    // Final smoothed temporal inconsistency score
    const finalTemporalScore = Math.min(100, Math.round(this.emaScore));

    return {
      temporalScore: finalTemporalScore,
      flags: this.consecutiveHighFrames >= 2 ? flags : [],
      metrics: {
        windowFrames: this.history.length,
        normalizedJitter: parseFloat(normalizedJitter.toFixed(4)),
        jitterPx: parseFloat(avgJitterPx.toFixed(1)),
        avgTextureVariance: parseFloat(avgTextureVariance.toFixed(3)),
        consecutiveHighFrames: this.consecutiveHighFrames
      }
    };
  }
};
