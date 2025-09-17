class SlideShow extends HTMLElement {
  swiperInstance = null
  swiperThumbsInstance = null
  #controller = new AbortController()
  #circle = null
  #circleMax = 115
  #circleInterval = null
  #resizeObserver = null
  sliderDirection = null
  id = null 
  enableThumbs = false
  thumbCols = 3
  thumbDirection = 'horizontal'

  static #zoomImgStyle = `
    .swiper-slide img {
      transition: transform 0.8s cubic-bezier(.47,1.64,.41,.8);
      will-change: transform;
    }
  `

  #zoomEnabled = false
  #lastScrollY = window.scrollY
  #zoomValue = 1
  #zoomMin = 1
  #zoomMax = 1.1
  #scrollListener = null
  #isLoaded = false
  #slides
  #loader

  // wheel control (instance-scoped)
  _wheelListener = null
  _wheelLock = false
  _edgeScrollLock = false

  connectedCallback () {
    const { signal } = this.#controller
    this.#zoomEnabled = this.dataset.zoomEnabled === 'true'
    this.#loader = this.querySelector(":scope > .loader__swiper-div")
    this.#slides = this.querySelectorAll('.swiper-wrapper > *')
    this.id = this.querySelector(".swiper").getAttribute("id")
    this.enableThumbs = this.dataset.thumbs || false
    this.#hasAllClass(this.#slides)
    this.sliderDirection = this.dataset.direction
    this.#initSwiper()
    window.addEventListener('resize', this.#handleResize, { signal })
    
    this.addEventListener('mouseenter', () =>
      this.swiperInstance?.autoplay?.stop?.()
    )

    if(this.sliderDirection != "vertical"){
    this.addEventListener('mouseleave', () =>
      this.swiperInstance?.autoplay?.start?.()
    )
    }else{
      this.swiperInstance?.autoplay?.stop?.()
    }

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

    if (this.#zoomEnabled) this.#addScrollZoomListener()

    // Bind wheel scroll → slide change if vertical
    this.handleScroll(this.sliderDirection)
  }

  disconnectedCallback () {
    this.#controller.abort()
    this.#destroySwiper()
    this.#stopCircleAnimation()
    if (this.#zoomEnabled) this.#removeScrollZoomListener()
    if (this._wheelListener) {
      this.removeEventListener('wheel', this._wheelListener)
      this._wheelListener = null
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
    const paginationType = this.dataset.paginationType || 'bullets'
    
    const swiperOptions = {
      // vertical hero must not loop so that edges can release page scroll
      loop: this.sliderDirection === "vertical" ? false : (this.dataset.loop === 'true'),
      speed: parseInt(this.dataset.speed || '1200'),
      spaceBetween: parseInt(this.dataset.spaceBetween || '0'),
      slidesPerView: this.dataset.slidesPerView || 1,
      direction: `${this.sliderDirection}`,
      autoplay:
        this.dataset.autoplay == 'true'
          ? {
              delay: parseInt(this.dataset.autoplayDelay || '4000'),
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
        slideChange: (e) => {
          this.#playCurrentSlideVideo(e)
          this.#resetCircle()
          if (this.#zoomEnabled) this.#resetZoom()
        },
        init: (e) => {
          this.#playCurrentSlideVideo(e)
          this.#hideLoader()
        }
      },
      thumbs: this.enableThumbs && this.swiperThumbsInstance ? { swiper: this.swiperThumbsInstance } : false,
      breakpoints: this.#parseBreakpoints()
    }
    
    setTimeout(()=>{     
       if(this.enableThumbs && this.swiperThumbs){
      this.swiperThumbsInstance = new Swiper(this.swiperThumbs, {
        slidesPerView: this.thumbCols,
        spaceBetween: 12,
        freeMode: true,
        watchSlidesProgress: true,
      })
      }  
      this.swiperInstance = new Swiper(this.swiperContainer, swiperOptions)
    },600)
  }
  
  // === Vertical wheel logic + release to page at edges ===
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

        if ((goingDown && canSlideNext) || (!goingDown && canSlidePrev)) {
          e.preventDefault()
          e.stopPropagation()
          if (this._wheelLock) return
          this._wheelLock = true

          goingDown ? swiper.slideNext() : swiper.slidePrev()

          const cooldown = (swiper.params?.speed ?? 1200) + 150
          setTimeout(() => { this._wheelLock = false }, cooldown)
        } else {
          if (this._edgeScrollLock) return
          this._edgeScrollLock = true

          const target =
            goingDown
              ? (this.nextElementSibling || null)
              : (this.previousElementSibling || null)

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
    }
  }

  #hasAllClass (slides) {
    slides.forEach(slide => slide.classList.add('swiper-slide'))
    const allHaveClass = Array.from(slides).every(el => el.classList.contains('swiper-slide'))
    if (allHaveClass) this.#isLoaded = true
  }

  #destroySwiper () {
    if (this.swiperInstance) {
      this.swiperInstance.destroy(true, true)
      this.swiperInstance = null
    }
  }

  #handleResize = () => {
    this.#destroySwiper()
    this.#initSwiper()
    // rebind wheel if still vertical
    this.handleScroll(this.sliderDirection)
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

  #playCurrentSlideVideo (e) {   
    const slides = this.querySelectorAll('.swiper-slide')
    if(slides && this.id == "template--19472519397533__new-hero-section-swiper"){
    slides.forEach((slide,index) => {
       let video = slide.querySelector("video")
       if(index == e.activeIndex){
         if (video) video.play().catch(() => {})
      }else{
         if (video) video.pause()
       }
     })
    }
  }

  // ===== Scroll Zoom Logic =====
  #addScrollZoomListener () {
    this.#scrollListener = () => {
      if (!this.#isInViewport()) return
      const currScrollY = window.scrollY
      const direction = currScrollY > this.#lastScrollY ? 'down' : 'up'
      this.#lastScrollY = currScrollY

      const activeSlide = this.querySelector('.swiper-slide-active')
      if (!activeSlide) return
      const img = activeSlide.querySelector('img')
      if (!img) return

      if (direction === 'down') {
        this.#zoomValue = Math.min(this.#zoomValue + 0.03, this.#zoomMax)
      } else {
        this.#zoomValue = Math.max(this.#zoomValue - 0.03, this.#zoomMin)
      }
      img.style.transform = `scale(${this.#zoomValue})`
    }
    window.addEventListener('scroll', this.#scrollListener, { passive: true })
  }

  #removeScrollZoomListener () {
    window.removeEventListener('scroll', this.#scrollListener)
  }

  #resetZoom () {
    this.#zoomValue = 1
    const activeSlide = this.querySelector('.swiper-slide-active')
    if (activeSlide) {
      const img = activeSlide.querySelector('img')
      if (img) img.style.transform = 'scale(1)'
    }
  }

  #isInViewport () {
    const rect = this.getBoundingClientRect()
    return rect.top < window.innerHeight && rect.bottom > 0
  }
  // ===== End Scroll Zoom Logic =====

  // Circle SVG animation
  #startCircleAnimation () {
    let offset = this.#circleMax
    this.#circle.setAttribute('stroke-dashoffset', offset)

    this.#circleInterval = setInterval(() => {
      offset--
      if (offset <= 0) {
        offset = this.#circleMax
        this.swiperInstance?.slideNext()
      }
      this.#circle.setAttribute('stroke-dashoffset', offset)
    }, 40) // Adjust speed here
  }

  #resetCircle () {
    if (!this.#circle) return
    this.#circle.setAttribute('stroke-dashoffset', this.#circleMax)
  }

  #stopCircleAnimation () {
    clearInterval(this.#circleInterval)
  }
}

if (!customElements.get('slide-show')) {
  customElements.define('slide-show', SlideShow)
}
