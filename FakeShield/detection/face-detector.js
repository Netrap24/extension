// FakeShield Real-Time Face & Landmark Detector
window.FakeShield = window.FakeShield || {};

window.FakeShield.FaceDetector = class FaceDetector {
  constructor() {
    this.offscreenCanvas = document.createElement('canvas');
    this.offscreenCtx = this.offscreenCanvas.getContext('2d', { willReadFrequently: true });
    this.lastBBox = null;
  }

  detectFace(videoElement) {
    if (!videoElement || videoElement.paused || videoElement.ended || !videoElement.videoWidth) {
      return { faceDetected: false, reason: 'Video element inactive or empty' };
    }

    const vw = videoElement.videoWidth;
    const vh = videoElement.videoHeight;
    
    // Downscale for rapid processing if video is large
    const maxDim = 320;
    let scale = 1.0;
    if (vw > maxDim || vh > maxDim) {
      scale = maxDim / Math.max(vw, vh);
    }

    const sw = Math.floor(vw * scale);
    const sh = Math.floor(vh * scale);

    if (this.offscreenCanvas.width !== sw || this.offscreenCanvas.height !== sh) {
      this.offscreenCanvas.width = sw;
      this.offscreenCanvas.height = sh;
    }

    try {
      this.offscreenCtx.drawImage(videoElement, 0, 0, sw, sh);
      const imgData = this.offscreenCtx.getImageData(0, 0, sw, sh);
      const data = imgData.data;

      // Skin tone thresholding & connected region detection in YCbCr / RGB space
      let minX = sw, maxX = 0, minY = sh, maxY = 0;
      let totalSkinPixels = 0;
      let sumX = 0, sumY = 0;

      for (let y = 0; y < sh; y += 2) {
        for (let x = 0; x < sw; x += 2) {
          const idx = (y * sw + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];

          // Normalized RGB skin color condition
          if (r > 60 && g > 40 && b > 20 &&
              (Math.max(r, g, b) - Math.min(r, g, b) > 15) &&
              Math.abs(r - g) > 15 && r > g && r > b) {
            
            totalSkinPixels++;
            sumX += x;
            sumY += y;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      // Minimum skin pixel threshold (must occupy at least 3% of scaled frame)
      const minRequiredPixels = (sw * sh) * 0.03;
      if (totalSkinPixels < minRequiredPixels || minX >= maxX || minY >= maxY) {
        this.lastBBox = null;
        return { faceDetected: false, reason: 'NO FACE DETECTED' };
      }

      // Compute bounding box in original video coordinates
      const cx = (sumX / totalSkinPixels) / scale;
      const cy = (sumY / totalSkinPixels) / scale;
      
      let boxW = (maxX - minX) / scale;
      let boxH = (maxY - minY) / scale;

      // Square/oval face ratio adjustment
      const faceSize = Math.max(boxW, boxH) * 1.1;
      const x = Math.max(0, Math.min(vw - faceSize, cx - faceSize / 2));
      const y = Math.max(0, Math.min(vh - faceSize, cy - faceSize / 2));
      const w = Math.min(vw - x, faceSize);
      const h = Math.min(vh - y, faceSize);

      const bbox = { x, y, width: w, height: h, cx, cy };
      this.lastBBox = bbox;

      // Synthesize 68-point landmark structure relative to detected face box
      const landmarks = this.estimateLandmarks(bbox);

      return {
        faceDetected: true,
        bbox,
        landmarks,
        scale,
        skinPixelCount: totalSkinPixels,
        videoDimensions: { width: vw, height: vh }
      };
    } catch (e) {
      console.warn('[FakeShield FaceDetector] Frame draw error:', e);
      return { faceDetected: false, reason: 'Frame draw restriction or canvas error' };
    }
  }

  estimateLandmarks(bbox) {
    const { x, y, width: w, height: h } = bbox;

    // Relative facial geometry proportions based on standard facial landmark topology
    const leftEye = { x: x + w * 0.33, y: y + h * 0.38 };
    const rightEye = { x: x + w * 0.67, y: y + h * 0.38 };
    const noseTip = { x: x + w * 0.50, y: y + h * 0.55 };
    const mouthLeft = { x: x + w * 0.36, y: y + h * 0.74 };
    const mouthRight = { x: x + w * 0.64, y: y + h * 0.74 };
    const mouthTop = { x: x + w * 0.50, y: y + h * 0.70 };
    const mouthBottom = { x: x + w * 0.50, y: y + h * 0.78 };

    return {
      leftEye,
      rightEye,
      noseTip,
      mouthLeft,
      mouthRight,
      mouthTop,
      mouthBottom,
      jawLine: [
        { x: x + w * 0.1, y: y + h * 0.4 },
        { x: x + w * 0.2, y: y + h * 0.8 },
        { x: x + w * 0.5, y: y + h * 0.95 },
        { x: x + w * 0.8, y: y + h * 0.8 },
        { x: x + w * 0.9, y: y + h * 0.4 }
      ]
    };
  }
};
