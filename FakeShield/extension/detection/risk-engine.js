// FakeShield Risk Engine & Explainability Evaluator
window.FakeShield = window.FakeShield || {};

window.FakeShield.RiskEngine = class RiskEngine {
  constructor() {
    this.smoothedRisk = 0;
    this.alpha = 0.25;
  }

  evaluate(landmarkResult, textureResult, temporalResult, modelResult, settings = {}) {
    if (!landmarkResult || !landmarkResult.valid) {
      this.smoothedRisk = Math.max(0, this.smoothedRisk - 5);
      return {
        status: 'NO_FACE',
        riskScore: 0,
        riskLevel: 'LOW',
        authenticConfidence: 100,
        explainability: ['✓ No face detected'],
        modelLoaded: modelResult ? modelResult.modelLoaded : false
      };
    }

    const landmarkScore = landmarkResult.anomalyScore || 0;
    const textureScore = textureResult.anomalyScore || 0;
    const temporalScore = temporalResult.temporalScore || 0;
    const isModelLoaded = modelResult && modelResult.modelLoaded;

    let rawWeightedScore = 0;
    if (isModelLoaded && modelResult.fakeProbability !== null) {
      const mlScore = modelResult.fakeProbability * 100;
      rawWeightedScore = (landmarkScore * 0.20) + (textureScore * 0.20) + (temporalScore * 0.30) + (mlScore * 0.30);
    } else {
      rawWeightedScore = (landmarkScore * 0.30) + (textureScore * 0.30) + (temporalScore * 0.40);
    }

    const sensitivity = settings.sensitivity || 'BALANCED';
    let sensitivityMultiplier = 1.0;
    if (sensitivity === 'LOW') sensitivityMultiplier = 0.8;
    if (sensitivity === 'HIGH') sensitivityMultiplier = 1.25;

    const adjustedScore = Math.min(100, rawWeightedScore * sensitivityMultiplier);

    this.smoothedRisk = (1 - this.alpha) * this.smoothedRisk + this.alpha * adjustedScore;
    const finalRiskScore = Math.min(100, Math.max(0, Math.round(this.smoothedRisk)));
    const authenticConfidence = Math.max(0, 100 - finalRiskScore);

    let riskLevel = 'LOW';
    if (finalRiskScore >= 80) riskLevel = 'CRITICAL';
    else if (finalRiskScore >= 60) riskLevel = 'HIGH';
    else if (finalRiskScore >= 30) riskLevel = 'MEDIUM';

    const explainability = [];

    explainability.push('✓ Face detected & tracked');

    if (landmarkResult.flags && landmarkResult.flags.length) {
      landmarkResult.flags.forEach(f => explainability.push(`⚠ ${f}`));
    }
    if (textureResult.flags && textureResult.flags.length) {
      textureResult.flags.forEach(f => explainability.push(`⚠ ${f}`));
    }
    if (temporalResult.flags && temporalResult.flags.length) {
      temporalResult.flags.forEach(f => explainability.push(`⚠ ${f}`));
    }
    if (isModelLoaded && modelResult.fakeProbability > 0.6) {
      explainability.push(`⚠ ML Model Deepfake Probability: ${(modelResult.fakeProbability * 100).toFixed(1)}%`);
    }

    if (explainability.length === 1) {
      explainability.push('✓ Stable landmark & texture heuristics');
    }

    return {
      status: 'FACE_ANALYZED',
      riskScore: finalRiskScore,
      riskLevel,
      authenticConfidence,
      explainability,
      modelLoaded: isModelLoaded,
      breakdown: {
        landmarkScore,
        textureScore,
        temporalScore,
        mlScore: isModelLoaded ? Math.round(modelResult.fakeProbability * 100) : null
      }
    };
  }
};
