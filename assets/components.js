export class Video extends HTMLElement {
  constructor() {
    super();
    this.button = this.querySelector('.video-btn');
    this.video = this.querySelector('video');
    this.progress = this.querySelector('.video_controls input[type="range"]');
    this.volumeBtn = this.querySelector('.volume-btn');
    this.videoBanner = this.querySelector('.video-content .video-banner-blocks');
    this.fullscreenBtn = this.querySelector('.fullscreen-btn');
    this.controlsWrapper = this.querySelector('.video_controls');

    this.togglePlay = this.togglePlay.bind(this);
    this.updateProgress = this.updateProgress.bind(this);
    this.seekVideo = this.seekVideo.bind(this);
    this.toggleMute = this.toggleMute.bind(this);
    this.toggleFullscreen = this.toggleFullscreen.bind(this);
  }

  connectedCallback() {
    // Hide controls initially
    if (this.controlsWrapper) {
      this.controlsWrapper.style.display = 'none';
    }

    if (this.button) {
      this.button.addEventListener('click', this.togglePlay);
    } else {
      this.togglePlay();
    }

    // Video events
    this.video.addEventListener('timeupdate', this.updateProgress);

    if (this.progress) {
      this.progress.addEventListener('input', this.seekVideo);
    }
    if (this.volumeBtn) {
      this.volumeBtn.addEventListener('click', this.toggleMute);
    }
    if (this.fullscreenBtn) {
      this.fullscreenBtn.addEventListener('click', this.toggleFullscreen);
    }
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) {
        this.videoBanner?.classList.remove('fullScreenActive');
        this.controlsWrapper?.classList.remove('fullScreenActive');
      }
    });
  }

  disconnectedCallback() {
    if (this.button) {
      this.button.removeEventListener('click', this.togglePlay);
    }
    this.video.removeEventListener('timeupdate', this.updateProgress);
    if (this.progress) {
      this.progress.removeEventListener('input', this.seekVideo);
    }
    if (this.volumeBtn) {
      this.volumeBtn.removeEventListener('click', this.toggleMute);
    }
    if (this.fullscreenBtn) {
      this.fullscreenBtn.removeEventListener('click', this.toggleFullscreen);
    }
  }

  togglePlay() {
    if (!this.video) return;

    if (this.video.paused) {
      // Play video
      this.classList.add('video-active');
      this.video.play();
      if (this.controlsWrapper) this.controlsWrapper.style.display = 'flex';
      this.button?.classList.add('is-playing'); // optional styling
    } else {
      // Pause video
      this.video.pause();
      this.classList.remove('video-active');
      this.button?.classList.remove('is-playing'); // optional styling
    }
  }

  updateProgress() {
    if (this.progress) {
      this.progress.value = (this.video.currentTime / this.video.duration) * 100;
    }
  }

  seekVideo(e) {
    const percent = e.target.value;
    this.video.currentTime = (percent / 100) * this.video.duration;
  }

  toggleMute() {
    this.video.muted = !this.video.muted;
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      // enter fullscreen on video only
      this.video.requestFullscreen?.();
      this.videoBanner?.classList.add('fullScreenActive');
      this.controlsWrapper?.classList.add('fullScreenActive');
    } else {
      // exit fullscreen
      document.exitFullscreen?.();
      this.videoBanner?.classList.remove('fullScreenActive');
      this.controlsWrapper?.classList.remove('fullScreenActive');
    }
  }

}

if (!customElements.get('video-component')) {
  customElements.define('video-component', Video);
}

adjustVideoLayout();

window.addEventListener('resize', adjustVideoLayout);

function adjustVideoLayout() {
  const video_banner = document.querySelector('video-component .video-content');
  const video = document.querySelector('video-component');
  const video_control = document.querySelector('.video_controls.video_controls_active');
  console.log(video_control);


  if (video_banner) {
    const height = video_banner.offsetHeight;
    const value = height / 2;
    video_banner.style.top = `calc(100% - ${value}px)`;
    video.style.marginBottom = `${value + 80}px`; // extra space for controls
    video_control.style.bottom = `${value + 25}px`
  }
}
