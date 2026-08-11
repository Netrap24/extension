// FakeShield Extension Settings Manager
window.FakeShield = window.FakeShield || {};

window.FakeShield.Settings = {
  DEFAULT_SETTINGS: {
    protectionActive: true,
    showOverlay: true,
    audioAlerts: true,
    sensitivity: 'BALANCED',
    targetFPS: 20,
    showTechnicalMetrics: true
  },

  async load() {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(null, (items) => {
          resolve({ ...this.DEFAULT_SETTINGS, ...items });
        });
      } else {
        resolve({ ...this.DEFAULT_SETTINGS });
      }
    });
  },

  async save(newSettings) {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set(newSettings, () => {
          if (chrome.runtime && chrome.runtime.sendMessage) {
            chrome.runtime.sendMessage({ type: 'UPDATE_SETTINGS', settings: newSettings }, () => {});
          }
          resolve(true);
        });
      } else {
        resolve(false);
      }
    });
  },

  onChange(callback) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'local') {
          const updated = {};
          for (const key in changes) {
            updated[key] = changes[key].newValue;
          }
          callback(updated);
        }
      });
    }
  }
};
