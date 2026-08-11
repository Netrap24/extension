// FakeShield Visual Texture & Boundary Analyzer
window.FakeShield = window.FakeShield || {};

window.FakeShield.TextureAnalyzer = class TextureAnalyzer {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
  }

  analyze(videoElement, detectionResult) {
    if (!detectionResult || !detectionResult.faceDetected || !detectionResult.bbox) {
      return {
        valid: false,
        anomalyScore: 0,
        flags: [],
        metrics: {}
      };
    }

    const { x, y, width: w, height: h } = detectionResult.bbox;
    const vw = videoElement.videoWidth;
    const vh = videoElement.videoHeight;

    // Crop face region with 20% margin for boundary comparison
    const marginX = w * 0.2;
    const marginY = h * 0.2;

    const cropX = Math.max(0, Math.floor(x - marginX));
    const cropY = Math.max(0, Math.floor(y - marginY));
    const cropW = Math.min(vw - cropX, Math.floor(w + 2 * marginX));
    const cropH = Math.min(vh - cropY, Math.floor(h + 2 * marginY));

    if (cropW < 20 || cropH < 20) {
      return { valid: false, anomalyScore: 0, flags: [], metrics: {} };
    }

    const targetDim = 120;
    if (this.canvas.width !== targetDim || this.canvas.height !== targetDim) {
      this.canvas.width = targetDim;
      this.canvas.height = targetDim;
    }

    try {
      this.ctx.drawImage(videoElement, cropX, cropY, cropW, cropH, 0, 0, targetDim, targetDim);
      const imgData = this.ctx.getImageData(0, 0, targetDim, targetDim);
      const data = imgData.data;

      // 1. Boundary Edge Gradient Discontinuity (Perimeter Sobel filter)
      let innerEdgeSum = 0;
      let borderEdgeSum = 0;
      let innerCount = 0;
      let borderCount = 0;

      for (let y = 1; y < targetDim - 1; y++) {
        for (let x = 1; x < targetDim - 1; x++) {
          const idx = (y * targetDim + x) * 4;
          const gray = (data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114);

          // Horizontal Sobel kernel
          const idxRight = (y * targetDim + (x + 1)) * 4;
          const idxLeft = (y * targetDim + (x - 1)) * 4;
          const grayRight = (data[idxRight] * 0.299 + data[idxRight + 1] * 0.587 + data[idxRight + 2] * 0.114);
          const grayLeft = (data[idxLeft] * 0.299 + data[idxLeft + 1] * 0.587 + data[idxLeft + 2] * 0.114);
          
          const gradX = Math.abs(grayRight - grayLeft);

          // Distance from center
          const distFromCenter = Math.hypot(x - targetDim / 2, y - targetDim / 2);
          if (distFromCenter > targetDim * 0.38) {
            borderEdgeSum += gradX;
            borderCount++;
          } else {
            innerEdgeSum += gradX;
            innerCount++;
          }
        }
      }

      const avgInnerEdge = innerCount ? innerEdgeSum / innerCount : 1;
      const avgBorderEdge = borderCount ? borderEdgeSum / borderCount : 1;
      const boundaryEdgeDisparity = avgBorderEdge / (avgInnerEdge || 1);

      // 2. Color Mismatch Disparity (RGB channel mean offset between inner face and outer ring)
      let innerR = 0, innerG = 0, innerB = 0;
      let outerR = 0, outerG = 0, outerB = 0;

      for (let y = 0; y < targetDim; y += 2) {
        for (let x = 0; x < targetDim; x += 2) {
          const idx = (y * targetDim + x) * 4;
          const dist = Math.hypot(x - targetDim / 2, y - targetDim / 2);
          if (dist < targetDim * 0.3) {
            innerR += data[idx]; innerG += data[idx + 1]; innerB += data[idx + 2];
          } else if (dist > targetDim * 0.42) {
            outerR += data[idx]; outerG += data[idx + 1]; outerB += data[idx + 2];
          }
        }
      }

      const countInner = (targetDim * 0.3) ** 2 * Math.PI / 4 || 1;
      const countOuter = (targetDim * 0.5) ** 2 * Math.PI / 4 - countInner || 1;

      const innerColorMean = [innerR / countInner, innerG / countInner, innerB / countInner];
      const outerColorMean = [outerR / countOuter, outerG / countOuter, outerB / countOuter];

      const colorDisparity = Math.hypot(
        innerColorMean[0] - outerColorMean[0],
        innerColorMean[1] - outerColorMean[1],
        innerColorMean[2] - outerColorMean[2]
      );

      // Heuristic Anomaly Evaluation
      const flags = [];
      let anomalyScore = 0;

      // High boundary edge disparity indicates unnatural overlay/cutout seam
      if (boundaryEdgeDisparity > 2.2) {
        flags.push('Face boundary edge artifact');
        anomalyScore += 35;
      }

      // High color disparity between face & background ring
      if (colorDisparity > 65) {
        flags.push('Face illumination/color mismatch');
        anomalyScore += 25;
      }

      return {
        valid: true,
        anomalyScore: Math.min(100, anomalyScore),
        flags,
        metrics: {
          boundaryEdgeDisparity: parseFloat(boundaryEdgeDisparity.toFixed(2)),
          colorDisparity: parseFloat(colorDisparity.toFixed(1)),
          avgInnerEdge: parseFloat(avgInnerEdge.toFixed(1)),
          avgBorderEdge: parseFloat(avgBorderEdge.toFixed(1))
        }
      };
    } catch (e) {
      console.warn('[FakeShield TextureAnalyzer] Error during canvas texture analysis:', e);
      return { valid: false, anomalyScore: 0, flags: [], metrics: {} };
    }
  }
};
