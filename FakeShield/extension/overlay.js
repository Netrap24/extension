// FakeShield Real-Time Injected Video Overlay
window.FakeShield = window.FakeShield || {};

window.FakeShield.OverlayManager = class OverlayManager {
  constructor() {
    this.overlayContainer = null;
    this.visible = true;
  }

  ensureContainer() {
    if (this.overlayContainer && document.body.contains(this.overlayContainer)) {
      return this.overlayContainer;
    }

    const container = document.createElement('div');
    container.id = 'fakeshield-injected-overlay';
    container.style.cssText = `
      position: fixed;
      top: 16px;
      right: 16px;
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 13px;
      color: #f8fafc;
      background: rgba(15, 23, 42, 0.88);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 10px;
      padding: 12px 14px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
      min-width: 240px;
      max-width: 320px;
      pointer-events: auto;
      user-select: none;
      transition: opacity 0.2s ease, transform 0.2s ease;
    `;

    document.body.appendChild(container);
    this.overlayContainer = container;
    return container;
  }

  update(evaluation, performanceMetrics, settings = {}) {
    if (settings.showOverlay === false || settings.protectionActive === false) {
      if (this.overlayContainer) {
        this.overlayContainer.style.display = 'none';
      }
      return;
    }

    const container = this.ensureContainer();
    container.style.display = 'block';

    const { riskScore, riskLevel, authenticConfidence, explainability, modelLoaded } = evaluation;
    const { analysisFPS, avgLatencyMs } = performanceMetrics || { analysisFPS: 0, avgLatencyMs: 0 };

    let statusColor = '#10b981'; // Green
    let statusText = '🟢 AUTHENTIC';
    let borderAccent = '1px solid rgba(16, 185, 129, 0.4)';

    if (riskLevel === 'CRITICAL' || riskLevel === 'HIGH') {
      statusColor = '#ef4444'; // Red
      statusText = riskLevel === 'CRITICAL' ? '🔴 CRITICAL RISK' : '🔴 HIGH RISK';
      borderAccent = '1px solid rgba(239, 68, 68, 0.5)';
    } else if (riskLevel === 'MEDIUM') {
      statusColor = '#f59e0b'; // Amber
      statusText = '🟠 SUSPICIOUS';
      borderAccent = '1px solid rgba(245, 158, 11, 0.5)';
    }

    container.style.border = borderAccent;

    let modelBadgeHtml = '';
    if (!modelLoaded) {
      modelBadgeHtml = `<span style="font-size: 10px; background: rgba(239, 68, 68, 0.2); color: #fca5a5; border: 1px solid rgba(239, 68, 68, 0.4); padding: 2px 6px; border-radius: 4px; font-weight: 600; margin-left: 6px;">ML MODEL: NOT LOADED</span>`;
    }

    let explainabilityHtml = '';
    if (explainability && explainability.length) {
      explainabilityHtml = explainability.map(item => `
        <div style="font-size: 11px; margin-top: 3px; color: ${item.startsWith('⚠') ? '#fcd34d' : '#94a3b8'};">
          ${item}
        </div>
      `).join('');
    }

    let techMetricsHtml = '';
    if (settings.showTechnicalMetrics !== false) {
      techMetricsHtml = `
        <div style="display: flex; justify-content: space-between; font-size: 10px; color: #64748b; margin-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.1); padding-top: 6px;">
          <span>FPS: <strong>${analysisFPS}</strong></span>
          <span>Latency: <strong>${avgLatencyMs}ms</strong></span>
        </div>
      `;
    }

    container.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
        <div style="font-weight: 700; font-size: 13px; color: ${statusColor};">
          ${statusText}
        </div>
        <div>${modelBadgeHtml}</div>
      </div>
      <div style="font-size: 12px; font-weight: 600; margin-bottom: 4px;">
        Authenticity: <span style="color: #f8fafc;">${authenticConfidence}%</span>
        <span style="font-size: 11px; color: #94a3b8;">(Risk: ${riskScore}%)</span>
      </div>
      ${explainabilityHtml}
      ${techMetricsHtml}
    `;
  }

  remove() {
    if (this.overlayContainer && document.body.contains(this.overlayContainer)) {
      document.body.removeChild(this.overlayContainer);
      this.overlayContainer = null;
    }
  }
};
