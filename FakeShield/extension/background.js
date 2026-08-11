// FakeShield Background Service Worker (Manifest V3)

// Default settings initialization
const DEFAULT_SETTINGS = {
  protectionActive: true,
  showOverlay: true,
  audioAlerts: true,
  sensitivity: 'BALANCED', // 'LOW', 'BALANCED', 'HIGH'
  targetFPS: 20,
  showTechnicalMetrics: true
};

// Initialize storage defaults on installation
chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(null);
  const updated = { ...DEFAULT_SETTINGS, ...existing };
  await chrome.storage.local.set(updated);
  console.log('[FakeShield ServiceWorker] Installed & Initialized settings:', updated);
  
  if (chrome.action && chrome.action.setBadgeText) {
    await chrome.action.setBadgeText({ text: 'ON' });
    await chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
  }
});

// Handle incoming messages from Content Script and Popup UI
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message.type === 'GET_SETTINGS') {
        const settings = await chrome.storage.local.get(null);
        sendResponse({ status: 'SUCCESS', settings: { ...DEFAULT_SETTINGS, ...settings } });
      } else if (message.type === 'UPDATE_SETTINGS') {
        await chrome.storage.local.set(message.settings);
        // Broadcast settings update to active tabs
        const tabs = await chrome.tabs.query({});
        for (const tab of tabs) {
          if (tab.id) {
            chrome.tabs.sendMessage(tab.id, { type: 'SETTINGS_CHANGED', settings: message.settings }).catch(() => {});
          }
        }
        
        if (chrome.action && chrome.action.setBadgeText) {
          const isActive = message.settings.protectionActive !== false;
          await chrome.action.setBadgeText({ text: isActive ? 'ON' : 'OFF' });
          await chrome.action.setBadgeBackgroundColor({ color: isActive ? '#10b981' : '#6b7280' });
        }
        
        sendResponse({ status: 'SUCCESS' });
      } else if (message.type === 'DETECTION_STATUS_UPDATE') {
        // Content script reported live risk state change
        if (chrome.action && chrome.action.setBadgeText) {
          if (message.riskLevel === 'HIGH' || message.riskLevel === 'CRITICAL') {
            await chrome.action.setBadgeText({ text: 'RISK' });
            await chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
          } else if (message.riskLevel === 'MEDIUM') {
            await chrome.action.setBadgeText({ text: 'WARN' });
            await chrome.action.setBadgeBackgroundColor({ color: '#f59e0b' });
          } else {
            await chrome.action.setBadgeText({ text: 'ON' });
            await chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
          }
        }
        sendResponse({ status: 'SUCCESS' });
      }
    } catch (err) {
      console.error('[FakeShield ServiceWorker] Error processing message:', err);
      sendResponse({ status: 'ERROR', error: err.message });
    }
  })();
  return true; // Keep message channel open for async response
});
