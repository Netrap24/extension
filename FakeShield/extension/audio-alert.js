// FakeShield Web Audio Alert Synthesizer
window.FakeShield = window.FakeShield || {};

window.FakeShield.AudioAlertManager = class AudioAlertManager {
  constructor() {
    this.audioCtx = null;
    this.lastAlertTime = 0;
    this.cooldownMs = 5000; // 5 second cooldown between audio warnings
  }

  initContext() {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
  }

  playAlert(riskLevel, settings = {}) {
    if (settings.audioAlerts === false || settings.protectionActive === false) return;
    if (riskLevel !== 'HIGH' && riskLevel !== 'CRITICAL') return;

    const now = Date.now();
    if (now - this.lastAlertTime < this.cooldownMs) return;

    try {
      this.initContext();
      if (!this.audioCtx) return;

      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }

      this.lastAlertTime = now;

      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = riskLevel === 'CRITICAL' ? 'sawtooth' : 'sine';
      
      const startTime = this.audioCtx.currentTime;
      if (riskLevel === 'CRITICAL') {
        // Dual-tone urgent alert (880Hz -> 440Hz)
        osc.frequency.setValueAtTime(880, startTime);
        osc.frequency.exponentialRampToValueAtTime(440, startTime + 0.3);
      } else {
        // Warning alert (587.33Hz D5)
        osc.frequency.setValueAtTime(587.33, startTime);
      }

      gain.gain.setValueAtTime(0.15, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.35);
    } catch (err) {
      console.warn('[FakeShield AudioAlertManager] Failed to synthesize audio alert:', err);
    }
  }
};
