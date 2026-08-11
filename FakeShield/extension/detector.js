// FakeShield Main Video Detector & Platform Router
window.FakeShield = window.FakeShield || {};

window.FakeShield.VideoDetector = class VideoDetector {
  constructor() {
    this.adapters = [
      window.FakeShield.PlatformAdapters.GoogleMeet,
      window.FakeShield.PlatformAdapters.Zoom,
      window.FakeShield.PlatformAdapters.Teams,
      window.FakeShield.PlatformAdapters.Generic
    ];
    this.activeAdapter = null;
    this.currentVideo = null;
  }

  detectVideo() {
    // Select active adapter based on domain / availability
    for (const adapter of this.adapters) {
      if (adapter.isApplicable && adapter.isApplicable()) {
        this.activeAdapter = adapter;
        break;
      }
    }

    if (!this.activeAdapter) {
      this.activeAdapter = window.FakeShield.PlatformAdapters.Generic;
    }

    const video = this.activeAdapter.getPrimaryVideo();

    if (video !== this.currentVideo) {
      this.currentVideo = video;
      if (video) {
        console.log(`[FakeShield VideoDetector] Active video detected via adapter (${this.activeAdapter.name}):`, video);
      }
    }

    return {
      adapterName: this.activeAdapter.name,
      video: this.currentVideo
    };
  }
};
