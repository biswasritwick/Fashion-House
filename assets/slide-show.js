class SlideShow extends HTMLElement {
  swiperInstance = null
  swiperThumbsInstance = null
  #controller = new AbortController()
  #circle = null
  #circleMax = 115
  #circleRafId = null
  #zoomEnabled = false
  #lastScrollY = window.scrollY
  #zoomValue = 1
  #zoomMin = 1
  #zoomMax = 1.1
  #isLoaded = false
  #slides
  #loader

  sliderDirection = null
  id = null
  enableThumbs = false
  thumbCols = 3
  thumbDirection = 'horizontal'
  _isMobile = null

  // wheel control (instance-scoped)
  _wheelListener = null
  _wheelLockUntil = 0
  _edgeScrollLock = false

  static #zoomImgStyle = `
    .swiper-slide img {
      transition: transform 0.8s cubic-bezier(.47,1.64,.41,.8);
      will-change: transform;
    }
  `

  // ===== lifecycle =====
  connectedCallback () {
    const { signal } = this.#controller
    this.#zoomEnabled = this.dataset.zoomEnabled === 'true'
    this.#loader = this.querySelector(":scope > .loader__swiper-div")
    this.#slides = this.querySelectorAll('.swiper-wrapper > *')
    const swiperEl = this.querySelector(".swiper")
    if (swiperEl) this.id = swiperEl.getAttribute("id")
    this.enableThumbs = !!this.dataset.thumbs
    this.#hasAllClass(this.#slides)
    this.sliderDirection = this.dataset.direction || 'horizontal'
    this._isMobile = window.innerWidth <= 768

    // init swiper
    this.#initSwiper()

    // hover autoplay control
    this._mouseEnter = () => this.swiperInstance?.autoplay?.stop?.()
    this._mouseLeave = () => {
      if (this.sliderDirection !== "vertical") this.swiperInstance?.autoplay?.start?.()
    }
    this.addEventListener('mouseenter', this._mouseEnter)
    this.addEventListener('mouseleave', this._mouseLeave)

    // when vertical, ensure autoplay is stopped
    if (this.sliderDirection === "vertical") this.swiperInstance?.autoplay?.stop?.()

    // Circle SVG Animation
    this.#circle = this.querySelector('.circle-svg__circle-1')
    if (this.#circle && this.dataset.autoplay === 'true') this.#startCircleAnimation()

    // Inject transition style for smooth zoom (only once)
    if (!document.getElementById('slide-show-zoom-style')) {
      const style = document.createElement('style')
      style.id = 'slide-show-zoom-style'
      style.innerHTML = SlideShow.#zoomImgStyle
      document.head.appendChild(style)
    }

    // Scroll zoom listener (throttled by RAF)
    if (this.#zoomEnabled) {
      this._onScrollZoom = this.#throttleRAF(this.#onScrollZoom.bind(this))
      window.addEventListener('scroll', this._onScrollZoom, { passive: true })
    }

    // Wheel for vertical slides
    this.handleScroll(this.sliderDirection)
  }

  disconnectedCallback () {
    this.#controller.abort()
    this.#destroySwiper()
    this.#stopCircleAnimation()

    // remove mouse listeners
    this.removeEventListener('mouseenter', this._mouseEnter)
    this.removeEventListener('mouseleave', this._mouseLeave)

    // remove scroll zoom listener
    if (this.#zoomEnabled && this._onScrollZoom) {
      window.removeEventListener('scroll', this._onScrollZoom)
      this._onScrollZoom = null
    }

    if (this._wheelListener) {
      this.removeEventListener('wheel', this._wheelListener)
      this._wheelListener = null
    }

    // cancel any RAFs
    if (this.#circleRafId) {
      cancelAnimationFrame(this.#circleRafId)
      this.#circleRafId = null
    }
  }

  get swiperContainer () {
    return this.querySelector(`#${this.id}`)
  }

  get swiperThumbs () {
   return this.querySelector(`#${this.id}-thumbs-swiper`)
  }

  #hideLoader () {
    if (this.#loader) {
      this.#loader.classList.add("hide_loader")
    }
  }

  // ===== Swiper init/destroy =====
  #initSwiper () {
    if (!this.swiperContainer) return

    const isMobile = window.innerWidth <= 768
    const disableMobile = this.dataset.disableOnMobile === 'true'
    const disableDesktop = this.dataset.disableOnDesktop === 'true'
    if ((isMobile && disableMobile) || (!isMobile && disableDesktop)) return

    if (typeof Swiper === 'undefined') {
      console.error('[slide-show] Swiper not loaded.')
      return
    }

    if (this.swiperInstance && this._isMobile === isMobile) {
      if (this.enableThumbs && !this.swiperThumbsInstance && this.swiperThumbs) {
        this._initThumbs()
        this.swiperInstance.thumbs.swiper = this.swiperThumbsInstance
      }
      return
    }

    this._isMobile = isMobile

    const paginationType = this.dataset.paginationType || 'bullets'
    const swiperOptions = {
      loop: this.sliderDirection === "vertical" ? false : (this.dataset.loop === 'true'),
      speed: parseInt(this.dataset.speed || '1200', 10),
      spaceBetween: parseInt(this.dataset.spaceBetween || '0', 10),
      slidesPerView: parseFloat(this.dataset.slidesPerView || '1'),
      direction: this.sliderDirection,
      autoplay:
        this.dataset.autoplay === 'true'
          ? {
              delay: parseInt(this.dataset.autoplayDelay || '4000', 10),
              disableOnInteraction: false
            }
          : false,
      pagination: {
        el: this.querySelector(`#${this.id} > .base-slider-controls .swiper-pagination-el`),
        clickable: true,
        type: paginationType
      },
      navigation: {
        nextEl: this.querySelector(`#${this.id} > .base-slider-controls .swiper-button-next`),
        prevEl: this.querySelector(`#${this.id} > .base-slider-controls .swiper-button-prev`)
      },
      parallax: true,
      on: {
        slideChange: (s) => {
          this.#playCurrentSlideVideo(s)
          this.#resetCircle()
          if (this.#zoomEnabled) this.#resetZoom()
        },
        init: (s) => {
          this.#playCurrentSlideVideo(s)
          this.#hideLoader()
        }
      },
      thumbs: false,
      breakpoints: this.#parseBreakpoints()
    }

    this.#destroySwiper()

    if (this.enableThumbs && this.swiperThumbs) {
      this._initThumbs()
      swiperOptions.thumbs = { swiper: this.swiperThumbsInstance }
    }

    const initFn = () => {
      try {
        this.swiperInstance = new Swiper(this.swiperContainer, swiperOptions)
      } catch (err) {
        console.error('[slide-show] Failed to init Swiper', err)
      }
    }

    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => initFn(), { timeout: 600 })
    } else {
      setTimeout(() => initFn(), 200)
    }
  }

  _initThumbs () {
    if (!this.swiperThumbs || this.swiperThumbsInstance) return
    try {
      this.swiperThumbsInstance = new Swiper(this.swiperThumbs, {
        slidesPerView: this.thumbCols,
        spaceBetween: 12,
        freeMode: true,
        watchSlidesProgress: true,
      })
    } catch (err) {
      console.warn('[slide-show] Failed to init thumbs', err)
      this.swiperThumbsInstance = null
    }
  }

  #destroySwiper () {
    if (this.swiperThumbsInstance) {
      try { this.swiperThumbsInstance.destroy(true, true) } catch(e) {}
      this.swiperThumbsInstance = null
    }
    if (this.swiperInstance) {
      try { this.swiperInstance.destroy(true, true) } catch(e) {}
      this.swiperInstance = null
    }
  }

  // ===== Custom Breakpoints Logic =====
  #parseBreakpoints () {
    const customize = this.dataset.customizeBreakpoints === 'true'
    if (customize) {
      const spvMobile = parseInt(this.dataset.slidesPerViewMobile || '1', 10)
      const spvTablet = parseInt(this.dataset.slidesPerViewTablet || '2', 10)
      const spvDesktop = parseInt(this.dataset.slidesPerViewDesktop || '3', 10)
      return {
        0: { slidesPerView: spvMobile },
        640: { slidesPerView: spvTablet },
        1024: { slidesPerView: spvDesktop }
      }
    } else {
      const spvDesktop = parseInt(this.dataset.slidesPerView || '3', 10)
      return {
        0: { slidesPerView: 1 },
        640: { slidesPerView: 1 },
        1024: { slidesPerView: spvDesktop }
      }
    }
  }

  // ===== Video control (opt) =====
  #playCurrentSlideVideo (swiperInstance) {
    if (!swiperInstance || this.id !== "template--19472519397533__new-hero-section-swiper") return
    try {
      const activeIndex = swiperInstance.activeIndex
      const prevIndex = typeof swiperInstance.previousIndex !== 'undefined' ? swiperInstance.previousIndex : null
      if (prevIndex !== null) {
        const prevSlideEl = this.querySelectorAll('.swiper-slide')[prevIndex]
        prevSlideEl?.querySelector('video')?.pause()
      }
      const activeSlideEl = this.querySelectorAll('.swiper-slide')[activeIndex]
      activeSlideEl?.querySelector('video')?.play()?.catch(() => {})
    } catch (e) {
      const slides = this.querySelectorAll('.swiper-slide')
      slides.forEach((slide, index) => {
        const v = slide.querySelector('video')
        if (!v) return
        if (index === swiperInstance.activeIndex) v.play().catch(()=>{})
        else v.pause()
      })
    }
  }

  // ===== Scroll Zoom Logic (throttled with RAF) =====
  #onScrollZoom () {
    if (!this.#isInViewport()) return
    const currScrollY = window.scrollY
    const direction = currScrollY > this.#lastScrollY ? 'down' : 'up'
    this.#lastScrollY = currScrollY

    const activeSlide = this.querySelector('.swiper-slide-active')
    if (!activeSlide) return
    const img = activeSlide.querySelector('img')
    if (!img) return

    img.style.willChange = 'transform'
    if (direction === 'down') {
      this.#zoomValue = Math.min(this.#zoomValue + 0.03, this.#zoomMax)
    } else {
      this.#zoomValue = Math.max(this.#zoomValue - 0.03, this.#zoomMin)
    }
    img.style.transform = `scale(${this.#zoomValue})`
  }

  #resetZoom () {
    this.#zoomValue = 1
    const activeSlide = this.querySelector('.swiper-slide-active')
    if (activeSlide) {
      const img = activeSlide.querySelector('img')
      if (img) {
        img.style.transform = 'scale(1)'
        img.style.willChange = 'auto'
      }
    }
  }

  #isInViewport () {
    const rect = this.getBoundingClientRect()
    return rect.top < window.innerHeight && rect.bottom > 0
  }

  // ===== Vertical wheel logic + release to page at edges =====
  handleScroll(direction) {
    if (direction === "vertical") {
      if (this._wheelListener) return

      this._wheelListener = (e) => {
        const swiper = this.swiperInstance
        if (!swiper) return

        const rect = this.getBoundingClientRect()
        const inView = rect.top < window.innerHeight && rect.bottom > 0
        if (!inView) return

        if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return

        const goingDown = e.deltaY > 0

        if (swiper.animating) {
          e.preventDefault()
          return
        }

        const atBeginning = swiper.isBeginning
        const atEnd = swiper.isEnd
        const canSlideNext = !atEnd
        const canSlidePrev = !atBeginning

        const now = performance.now()
        if (now < this._wheelLockUntil) {
          e.preventDefault()
          return
        }

        if ((goingDown && canSlideNext) || (!goingDown && canSlidePrev)) {
          e.preventDefault()
          e.stopPropagation()
          const speed = (swiper.params?.speed ?? 1200)
          this._wheelLockUntil = now + speed + 150
          goingDown ? swiper.slideNext() : swiper.slidePrev()
        } else {
          if (this._edgeScrollLock) return
          this._edgeScrollLock = true

          const target = goingDown ? (this.nextElementSibling || null) : (this.previousElementSibling || null)
          if (target && typeof target.scrollIntoView === 'function') {
            target.scrollIntoView({
              behavior: 'smooth',
              block: goingDown ? 'start' : 'end'
            })
          }
          setTimeout(() => { this._edgeScrollLock = false }, 350)
        }
      }
      this.addEventListener('wheel', this._wheelListener, { passive: false })
    } else {
      if (this._wheelListener) {
        this.removeEventListener('wheel', this._wheelListener)
        this._wheelListener = null
      }
    }
  }

  #hasAllClass (slides) {
    slides.forEach(slide => slide.classList.add('swiper-slide'))
    const allHaveClass = Array.from(slides).every(el => el.classList.contains('swiper-slide'))
    if (allHaveClass) this.#isLoaded = true
  }

  // ===== Circle animation (use RAF for smoothness) =====
  #startCircleAnimation () {
    if (!this.#circle) return
    let offset = this.#circleMax
    this.#circle.setAttribute('stroke-dashoffset', offset)

    const step = () => {
      offset--
      if (offset <= 0) {
        offset = this.#circleMax
        this.swiperInstance?.slideNext()
      }
      this.#circle.setAttribute('stroke-dashoffset', offset)
      this.#circleRafId = requestAnimationFrame(step)
    }
    if (!this.#circleRafId) this.#circleRafId = requestAnimationFrame(step)
  }

  #resetCircle () {
    if (!this.#circle) return
    this.#circle.setAttribute('stroke-dashoffset', this.#circleMax)
  }

  #stopCircleAnimation () {
    if (this.#circleRafId) {
      cancelAnimationFrame(this.#circleRafId)
      this.#circleRafId = null
    }
  }

  // ===== Helpers =====
  #throttleRAF(fn) {
    let ticking = false
    return (...args) => {
      if (!ticking) {
        ticking = true
        requestAnimationFrame(() => {
          fn.apply(this, args)
          ticking = false
        })
      }
    }
  }
}

if (!customElements.get('slide-show')) {
  customElements.define('slide-show', SlideShow)
}
