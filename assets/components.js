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
    if(!this.video) return;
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
    if(video_control){
      video_control.style.bottom = `${value + 25}px`;
    }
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

export class InputGroup extends HTMLElement {
  constructor () {
    super()
    this.type = null
    this.name = null
    this.wrapper = null
    this.options = []
  }

  connectedCallback () {
    this.type = this.dataset.type
    this.options = this.querySelectorAll('.input-option-main')
    this.name = this.dataset.name
    this.setOptions(this.options)
  }
  setOptions (options) {
    this.options = options
    if (this.type != 'select') {
      this.wrapper = this.querySelector('.input-group__box')
      this.options.forEach(option => {
        let label = option.textContent
        let id = option.getAttribute('id')
        let value = option.getAttribute('value')
        let inputWrapper = document.createElement('span')
        inputWrapper.classList.add('input-option-wrapper')
        inputWrapper.classList.add(`input-option-${this.type}`)
        let input = document.createElement('input')
        let labelElement = document.createElement('label')
        labelElement.setAttribute('for', id)
        labelElement.textContent = label
        labelElement.classList.add('input-option-label')
        input.type = this.type
        input.id = id
        if (this.type === 'checkbox') {
          let svg = `<svg class="icon-check icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><!--!Font Awesome Free v7.0.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free Copyright 2025 Fonticons, Inc.--><path d="M530.8 134.1C545.1 144.5 548.3 164.5 537.9 178.8L281.9 530.8C276.4 538.4 267.9 543.1 258.5 543.9C249.1 544.7 240 541.2 233.4 534.6L105.4 406.6C92.9 394.1 92.9 373.8 105.4 361.3C117.9 348.8 138.2 348.8 150.7 361.3L252.2 462.8L486.2 141.1C496.6 126.8 516.6 123.6 530.9 134z"/></svg>`
          labelElement.innerHTML = labelElement.innerHTML + svg
          input.name = `contact[${this.name}-${value}]`
        } else {
          let svg = `<svg class="icon-radio icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><!--!Font Awesome Free v7.0.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free Copyright 2025 Fonticons, Inc.--><path d="M64 320C64 178.6 178.6 64 320 64C461.4 64 576 178.6 576 320C576 461.4 461.4 576 320 576C178.6 576 64 461.4 64 320z"/></svg>`
          labelElement.innerHTML = labelElement.innerHTML + svg
          input.name = `contact[${this.name}]`
        }
        input.value = value
        input.classList.add('input-option-main')
        inputWrapper.appendChild(labelElement)
        inputWrapper.appendChild(input)
        if (this.wrapper) {
          this.wrapper.appendChild(inputWrapper)
        } else {
          this.appendChild(inputWrapper)
        }
        option.parentNode.remove()
        option.remove()
      })
    }
  }
}

if ('customElements' in window) {
  customElements.define('input-group', InputGroup)
}

export class ShareButton extends HTMLElement {
  #controller = new AbortController()
  #shareUrl = null
  #shareText = null
  #button = null

  connectedCallback () {
    const { signal } = this.#controller
    this.#button = this.querySelector('button') || this
    this.#shareUrl = this.dataset.shareUrl || window.location.href
    this.#shareText = this.dataset.shareText || document.title

    this.#button.addEventListener('click', this.#handleShareClick, { signal })
  }

  disconnectedCallback () {
    this.#controller.abort()
  }

  #handleShareClick = async event => {
    event.preventDefault()
    if (navigator.share) {
      try {
        await navigator.share({
          title: this.#shareText,
          url: this.#shareUrl
        })
      } catch (error) {
        console.error('Error sharing:', error)
      }
    } else {
      console.warn('Web Share API not supported in this browser.')
    }
  }
}

if (!customElements.get('share-button')) {
  customElements.define('share-button', ShareButton)
}

class CloseButton extends HTMLElement {
  connectedCallback () {
    this.addEventListener('click', this.#handleClick)
  }

  disconnectedCallback () {
    this.removeEventListener('click', this.#handleClick)
  }

  #handleClick = event => {
    event.preventDefault()
    const targetItem = this.getAttribute('aria-controls')
    let target = null
    if (targetItem) {
      target = document.getElementById(targetItem)
    } else {
      // Find closest section ancestor
      target = this.closest('.shopify-section')
    }
    if (target) {
      target.classList.add('close__item')
    }
  }
}

if (!customElements.get('close-button')) {
  customElements.define('close-button', CloseButton)
}
