// FakeShield Extension Popup Controller
document.addEventListener('DOMContentLoaded', async () => {
  const Settings = window.FakeShield.Settings;

  // DOM Elements
  const statusBadge = document.getElementById('status-badge');
  const riskScoreValue = document.getElementById('risk-score-value');
  const riskLevelLabel = document.getElementById('risk-level-label');
  const authenticConfidenceValue = document.getElementById('authentic-confidence-value');
  const riskMeterFill = document.getElementById('risk-meter-fill');
  
  const metricFPS = document.getElementById('metric-fps');
  const metricLatency = document.getElementById('metric-latency');
  const metricAdapter = document.getElementById('metric-adapter');

  const toggleProtection = document.getElementById('toggle-protection');
  const toggleOverlay = document.getElementById('toggle-overlay');
  const toggleAudio = document.getElementById('toggle-audio');
  const selectSensitivity = document.getElementById('select-sensitivity');
  const selectFPS = document.getElementById('select-fps');
  const toggleMetrics = document.getElementById('toggle-metrics');

  // Load initial settings
  const settings = await Settings.load();
  applySettingsToUI(settings);

  // Settings Event Listeners
  toggleProtection.addEventListener('change', saveCurrentUIState);
  toggleOverlay.addEventListener('change', saveCurrentUIState);
  toggleAudio.addEventListener('change', saveCurrentUIState);
  selectSensitivity.addEventListener('change', saveCurrentUIState);
  selectFPS.addEventListener('change', saveCurrentUIState);
  toggleMetrics.addEventListener('change', saveCurrentUIState);

  async function saveCurrentUIState() {
    const updated = {
      protectionActive: toggleProtection.checked,
      showOverlay: toggleOverlay.checked,
      audioAlerts: toggleAudio.checked,
      sensitivity: selectSensitivity.value,
      targetFPS: parseInt(selectFPS.value, 10),
      showTechnicalMetrics: toggleMetrics.checked
    };

    updateStatusBadge(updated.protectionActive);
    await Settings.save(updated);
  }

  function applySettingsToUI(s) {
    toggleProtection.checked = s.protectionActive !== false;
    toggleOverlay.checked = s.showOverlay !== false;
    toggleAudio.checked = s.audioAlerts !== false;
    selectSensitivity.value = s.sensitivity || 'BALANCED';
    selectFPS.value = String(s.targetFPS || 20);
    toggleMetrics.checked = s.showTechnicalMetrics !== false;

    updateStatusBadge(s.protectionActive !== false);
  }

  function updateStatusBadge(active) {
    if (active) {
      statusBadge.textContent = 'ACTIVE';
      statusBadge.className = 'badge active';
    } else {
      statusBadge.textContent = 'INACTIVE';
      statusBadge.className = 'badge inactive';
    }
  }

  // Receive Live Detection Metric Updates from Active Tab Content Script
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === 'DETECTION_STATUS_UPDATE') {
        const { riskLevel, riskScore, metrics, adapterName } = message;

        if (riskScore !== undefined) {
          riskScoreValue.textContent = riskScore;
          authenticConfidenceValue.textContent = `${Math.max(0, 100 - riskScore)}%`;

          riskMeterFill.style.width = `${riskScore}%`;
          
          if (riskLevel === 'HIGH' || riskLevel === 'CRITICAL') {
            riskMeterFill.className = 'meter-fill high';
            riskLevelLabel.textContent = `${riskLevel} RISK`;
            riskLevelLabel.style.color = '#ef4444';
            riskScoreValue.style.color = '#ef4444';
          } else if (riskLevel === 'MEDIUM') {
            riskMeterFill.className = 'meter-fill medium';
            riskLevelLabel.textContent = 'SUSPICIOUS';
            riskLevelLabel.style.color = '#f59e0b';
            riskScoreValue.style.color = '#f59e0b';
          } else {
            riskMeterFill.className = 'meter-fill low';
            riskLevelLabel.textContent = 'LOW RISK';
            riskLevelLabel.style.color = '#10b981';
            riskScoreValue.style.color = '#10b981';
          }
        }

        if (metrics) {
          metricFPS.textContent = metrics.analysisFPS || 0;
          metricLatency.textContent = `${metrics.avgLatencyMs || 0}ms`;
        }

        if (adapterName) {
          metricAdapter.textContent = adapterName;
        }
      }
    });
  }
});
