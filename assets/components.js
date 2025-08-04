  export class Video extends HTMLElement {
  constructor () {
    super()
    this.button = this.querySelector('.video-btn')
    this.video = this.querySelector('video')
  }

  connectedCallback () {
    if (this.button) {
      this.button.addEventListener('click', e => {
        this.classList.add('video-active')
        this.video.play()
      })
    } else {
      this.classList.add('video-active')
      this.video.play()
    }
  }

  disconnectedCallback () {
    this.button.removeEventListener('click', this.video)
  }
}

if (!customElements.get('video-component')) {
  customElements.define('video-component', Video)
}