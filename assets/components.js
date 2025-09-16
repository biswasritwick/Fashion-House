export class Video extends HTMLElement {
  constructor() {
    super();
    this.button = this.querySelector(".video-btn");
    this.status = this.querySelector(".play-status");
    this.video = this.querySelector("video");
    this.progress = this.querySelector('.video_controls input[type="range"]');
    this.volumeBtn = this.querySelector(".volume-btn");
    this.videoBanner = this.querySelector(
      ".video-content .video-banner-blocks"
    );
    this.fullscreenBtn = this.querySelector(".fullscreen-btn");
    this.controlsWrapper = this.querySelector(".video_controls");

    this.togglePlay = this.togglePlay.bind(this);
    this.updateProgress = this.updateProgress.bind(this);
    this.seekVideo = this.seekVideo.bind(this);
    this.toggleMute = this.toggleMute.bind(this);
    this.toggleFullscreen = this.toggleFullscreen.bind(this);
  }

  connectedCallback() {
    // Hide controls initially
    if (this.controlsWrapper) {
      this.controlsWrapper.style.display = "none";
    }

    if (this.button) {
      this.button.addEventListener("click", this.togglePlay);
    } else {
      this.togglePlay();
    }

    // Video events
    this.video.addEventListener("timeupdate", this.updateProgress);

    if (this.progress) {
      this.progress.addEventListener("input", this.seekVideo);
    }
    if (this.volumeBtn) {
      this.volumeBtn.addEventListener("click", this.toggleMute);
    }

    if (this.fullscreenBtn) {
      this.fullscreenBtn.addEventListener(
        "click",
        this.toggleFullscreen,
        () => {
          if (this.video.requestFullscreen) {
            this.video.requestFullscreen();
          } else if (this.video.webkitRequestFullscreen) {
            // Safari
            this.video.webkitRequestFullscreen();
          } else if (this.video.msRequestFullscreen) {
            // IE11
            this.video.msRequestFullscreen();
          }
        }
      );
    }
    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement) {
        this.videoBanner?.classList.remove("fullScreenActive");
        this.controlsWrapper?.classList.remove("fullScreenActive");
      }
    });
  }

  disconnectedCallback() {
    if (this.button) {
      this.button.removeEventListener("click", this.togglePlay);
    }
    this.video.removeEventListener("timeupdate", this.updateProgress);
    if (this.progress) {
      this.progress.removeEventListener("input", this.seekVideo);
    }
    if (this.volumeBtn) {
      this.volumeBtn.removeEventListener("click", this.toggleMute);
    }
    if (this.fullscreenBtn) {
      this.fullscreenBtn.removeEventListener("click", this.toggleFullscreen);
    }
  }

  togglePlay() {
    if (!this.video) return;

    if (this.video.paused) {
      // Play video
      this.classList.add("video-active");
      this.video.play();
      if (this.controlsWrapper) this.controlsWrapper.style.display = "flex";
      this.button?.classList.add("is-playing"); // optional styling
      this.status?.classList.add("play");
    } else {
      // Pause video
      this.video.pause();
      this.classList.remove("video-active");
      this.button?.classList.remove("is-playing"); // optional styling
      this.status?.classList.replace("play", "paush");
    }
  }

  updateProgress() {
    if (this.progress) {
      this.progress.value =
        (this.video.currentTime / this.video.duration) * 100;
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
      this.videoBanner?.classList.add("fullScreenActive");
      this.controlsWrapper?.classList.add("fullScreenActive");
    } else {
      // exit fullscreen
      document.exitFullscreen?.();
      this.videoBanner?.classList.remove("fullScreenActive");
      this.controlsWrapper?.classList.remove("fullScreenActive");
    }
  }
}

if (!customElements.get("video-component")) {
  customElements.define("video-component", Video);
}

adjustVideoLayout();

window.addEventListener("resize", adjustVideoLayout);

function adjustVideoLayout() {
  const video_banner = document.querySelector("video-component .video-content");
  const video = document.querySelector("video-component");
  const video_control = document.querySelector(
    ".video_controls.video_controls_active"
  );

  if (video_banner) {
    const height = video_banner.offsetHeight;
    const value = height / 2;
    video_banner.style.top = `calc(100% - ${value}px)`;
    video.style.marginBottom = `${value + 80}px`; // extra space for controls
    video_control.style.bottom = `${value + 25}px`;
  }
}

// product-recomendation js
class ProductRecommendations extends HTMLElement {
  constructor() {
    super();
    this._observer = null;
    this._handleIntersection = this._handleIntersection.bind(this);
  }

  connectedCallback() {
    this._observer = new IntersectionObserver(this._handleIntersection, {
      rootMargin: "0px 0px 200px 0px",
    });
    this._observer.observe(this);
  }

  disconnectedCallback() {
    if (this._observer) {
      this._observer.disconnect();
    }
  }

  _handleIntersection(entries, observer) {
    if (!entries[0].isIntersecting) return;
    observer.unobserve(this);
    const url = this.dataset.url;
    fetch(url)
      .then((response) => response.text())
      .then((text) => {
        const html = document.createElement("div");
        html.innerHTML = text;
        const recommendations = html.querySelector(".product-recommendations");
        if (recommendations && recommendations.innerHTML.trim().length) {
          this.innerHTML = recommendations.innerHTML;
        }
      })
      .catch((e) => {
        console.error(e);
      });
  }
}

if (!customElements.get("product-recommendations")) {
  customElements.define("product-recommendations",ProductRecommendations);
}

class LocalizationForm extends HTMLElement {
  constructor() {
    super();
    this.elements = {
      input: this.querySelector('input[name="language_code"], input[name="country_code"]'),
      button: this.querySelector('button'),
      panel: this.querySelector('ul'),
    };
    this.elements.button.addEventListener('click', this.openSelector.bind(this));
    this.elements.button.addEventListener('focusout', this.closeSelector.bind(this));
    this.addEventListener('keyup', this.onContainerKeyUp.bind(this));

    this.querySelectorAll('a').forEach((item) => item.addEventListener('click', this.onItemClick.bind(this)));
  }

  hidePanel() {
    this.elements.button.setAttribute('aria-expanded', 'false');
    this.elements.panel.setAttribute('hidden', true);
  }

  onContainerKeyUp(event) {
    if (event.code.toUpperCase() !== 'ESCAPE') return;

    this.hidePanel();
    this.elements.button.focus();
  }

  onItemClick(event) {
    event.preventDefault();
    const form = this.querySelector('form');
    this.elements.input.value = event.currentTarget.dataset.value;
    if (form) form.submit();
  }

  openSelector() {
    this.elements.button.focus();
    this.elements.panel.toggleAttribute('hidden');
    this.elements.button.setAttribute(
      'aria-expanded',
      (this.elements.button.getAttribute('aria-expanded') === 'false').toString()
    );
  }

  closeSelector(event) {
    const shouldClose = event.relatedTarget && event.relatedTarget.nodeName === 'BUTTON';
    if (event.relatedTarget === null || shouldClose) {
      this.hidePanel();
    }
  }
}

if (!customElements.get("localization-form")) {
  customElements.define("localization-form",LocalizationForm);
}