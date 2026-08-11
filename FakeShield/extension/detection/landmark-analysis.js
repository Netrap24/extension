// FakeShield Facial Landmark & Feature Analyzer
window.FakeShield = window.FakeShield || {};

window.FakeShield.LandmarkAnalyzer = class LandmarkAnalyzer {
  constructor() {
    this.blinkHistory = [];
    this.marHistory = [];
  }

  analyze(detectionResult) {
    if (!detectionResult || !detectionResult.faceDetected || !detectionResult.landmarks) {
      return {
        valid: false,
        anomalyScore: 0,
        flags: [],
        metrics: {}
      };
    }

    const { leftEye, rightEye, noseTip, mouthLeft, mouthRight, mouthTop, mouthBottom } = detectionResult.landmarks;
    const { width: w, height: h } = detectionResult.bbox;

    const eyeDist = Math.hypot(rightEye.x - leftEye.x, rightEye.y - leftEye.y);
    const eyeHeightLeft = h * 0.08;
    const eyeHeightRight = h * 0.08;
    const earLeft = eyeHeightLeft / (eyeDist / 2 || 1);
    const earRight = eyeHeightRight / (eyeDist / 2 || 1);
    const earAvg = (earLeft + earRight) / 2;

    this.blinkHistory.push({ ear: earAvg, timestamp: Date.now() });
    if (this.blinkHistory.length > 90) this.blinkHistory.shift();

    const mouthWidth = Math.hypot(mouthRight.x - mouthLeft.x, mouthRight.y - mouthLeft.y);
    const mouthHeight = Math.hypot(mouthBottom.x - mouthTop.x, mouthBottom.y - mouthTop.y);
    const mar = mouthHeight / (mouthWidth || 1);

    this.marHistory.push({ mar, timestamp: Date.now() });
    if (this.marHistory.length > 90) this.marHistory.shift();

    const midEyeX = (leftEye.x + rightEye.x) / 2;
    const midEyeY = (leftEye.y + rightEye.y) / 2;
    
    const noseOffsetX = (noseTip.x - midEyeX) / (eyeDist || 1);
    const yawAngle = noseOffsetX * 45;

    const eyeToNoseDist = noseTip.y - midEyeY;
    const expectedDist = h * 0.17;
    const pitchOffset = (eyeToNoseDist - expectedDist) / (h || 1);

    const distLeftEyeNose = Math.hypot(noseTip.x - leftEye.x, noseTip.y - leftEye.y);
    const distRightEyeNose = Math.hypot(noseTip.x - rightEye.x, noseTip.y - rightEye.y);
    const asymmetryRatio = Math.abs(distLeftEyeNose - distRightEyeNose) / (eyeDist || 1);

    const flags = [];
    let anomalyScore = 0;

    if (asymmetryRatio > 0.28) {
      flags.push('Facial asymmetry anomaly');
      anomalyScore += 30;
    }

    if (mar > 0.85) {
      flags.push('Unnatural mouth stretching');
      anomalyScore += 25;
    }

    if (Math.abs(yawAngle) > 40) {
      flags.push('Extreme pose warping risk');
      anomalyScore += 20;
    }

    return {
      valid: true,
      anomalyScore: Math.min(100, anomalyScore),
      flags,
      metrics: {
        earAvg: parseFloat(earAvg.toFixed(3)),
        mar: parseFloat(mar.toFixed(3)),
        yawAngle: parseFloat(yawAngle.toFixed(1)),
        asymmetryRatio: parseFloat(asymmetryRatio.toFixed(3)),
        eyeDistancePx: Math.round(eyeDist)
      }
    };
  }
};
