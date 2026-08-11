// FakeShield Generic Video Platform Adapter
window.FakeShield = window.FakeShield || {};
window.FakeShield.PlatformAdapters = window.FakeShield.PlatformAdapters || {};

window.FakeShield.PlatformAdapters.Generic = {
  name: 'Generic Web HTML5 Video',

  findVideos() {
    const videos = Array.from(document.querySelectorAll('video'));
    return videos.filter(v => {
      // Filter out hidden, background, tiny thumbnail videos
      const rect = v.getBoundingClientRect();
      const isVisible = rect.width > 120 && rect.height > 90 &&
                        window.getComputedStyle(v).display !== 'none' &&
                        window.getComputedStyle(v).visibility !== 'hidden';
      return isVisible && !v.paused && !v.ended && v.readyState >= 2;
    });
  },

  getPrimaryVideo() {
    const validVideos = this.findVideos();
    if (!validVideos.length) return null;

    // Pick largest active video by visible screen area
    validVideos.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      return (rb.width * rb.height) - (ra.width * ra.height);
    });

    return validVideos[0];
  }
};
