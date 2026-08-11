// FakeShield Microsoft Teams Web Platform Adapter
window.FakeShield = window.FakeShield || {};
window.FakeShield.PlatformAdapters = window.FakeShield.PlatformAdapters || {};

window.FakeShield.PlatformAdapters.Teams = {
  name: 'Microsoft Teams Web',

  isApplicable() {
    return window.location.hostname.includes('teams.microsoft.com') || window.location.hostname.includes('teams.live.com');
  },

  findVideos() {
    if (!this.isApplicable()) return [];

    const teamsSelectors = [
      'div[data-cid="video-tile"] video',
      'div[role="region"] video',
      'video[id*="stage"]',
      'video'
    ];

    const found = new Set();
    for (const selector of teamsSelectors) {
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

    videos.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      return (rb.width * rb.height) - (ra.width * ra.height);
    });

    return videos[0];
  }
};
