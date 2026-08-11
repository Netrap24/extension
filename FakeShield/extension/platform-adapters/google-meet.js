// FakeShield Google Meet Platform Adapter
window.FakeShield = window.FakeShield || {};
window.FakeShield.PlatformAdapters = window.FakeShield.PlatformAdapters || {};

window.FakeShield.PlatformAdapters.GoogleMeet = {
  name: 'Google Meet',

  isApplicable() {
    return window.location.hostname.includes('meet.google.com');
  },

  findVideos() {
    if (!this.isApplicable()) return [];
    
    // Selectors specific to Google Meet participant tiles
    const meetSelectors = [
      'div[data-participant-id] video',
      'video[data-self-name]',
      'div[data-requested-participant-id] video',
      'div[jsname="E2n2ec"] video',
      'video'
    ];

    const found = new Set();
    for (const selector of meetSelectors) {
      document.querySelectorAll(selector).forEach(v => {
        const rect = v.getBoundingClientRect();
        if (rect.width > 120 && rect.height > 90 && !v.paused && v.readyState >= 2) {
          found.add(v);
        }
      });
    }

    return Array.from(found);
  },

  getPrimaryVideo() {
    const videos = this.findVideos();
    if (!videos.length) return null;

    // Prioritize active speaker / large stage video over self-view thumbnail
    videos.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      return (rb.width * rb.height) - (ra.width * ra.height);
    });

    return videos[0];
  }
};
