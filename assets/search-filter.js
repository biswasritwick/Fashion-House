// assets/search-filters.js

class SearchFilters extends HTMLElement {
  connectedCallback () {
    this.loading = false
    this.form = this.querySelector('#search_filters')
    if (!this.form) return

    this.wrapper = this.closest('.main__search')
    this.filterBtn = this.wrapper.querySelector('.search_filter_btn')
    this.filterModal = this.wrapper.querySelector('.search_filter_modal')
    this.closeBtn = this.wrapper.querySelector('.close-sidebar')
    
    if(this.filterModal && this.filterBtn && this.closeBtn){
      this.wire();
    }
    // debounce apply (similar to collection-filters ~300ms)
    this.debouncedApply = this._debounce(this._applyFilters.bind(this), 300)

    this._bindFormEvents()
    this._initPriceSliders()
    this._input = this.wrapper.querySelector('.search__input')
    this.searchWrapper = this.wrapper.querySelector('.search__main-wrapper')
    this.searchGrid = this.wrapper.querySelector('.search-grid')
    this.searchFilterModal = this.wrapper.querySelector('.filter-options')
    // Debounce wrapper
    this.debouncedSearch = this._debounce(
      this._fetchSearchResults.bind(this),
      600
    )

    if (this._input) {
      this._input.addEventListener('keyup', (e) => {
        if(this._input.value != ""){
          this.debouncedSearch()
        }
      })
    }
  }

    disconnectedCallback() {
      this.unwire();
    }


   wire() {
      if (!this.filterBtn || !this.filterModal) return;
      this.filterBtn.addEventListener('click', (e)=>{
        this.modalOpen()
      });
      if (this.closeBtn) this.closeBtn.addEventListener('click', ()=>{
        this.modalClose()
      });
      window.addEventListener('keyup', this.onKeyUp);
    }

    unwire() {
      if (this.filterBtn) this.filterBtn.removeEventListener('click', ()=>{
        this.modalOpen()
      });
      if (this.closeBtn) this.closeBtn.removeEventListener('click', ()=>{
        this.modalClose()
      });
      window.removeEventListener('keyup', this.onKeyUp);
    }

    modalOpen () {
    if (!this.filterModal) return
    this.filterModal.classList.add("modal-active")
    if (this.filterBtn) this.filterBtn.classList.add("hide")
    if (this.searchGrid) this.searchGrid.classList.add("borderActive")
    }

   modalClose () {    
    if (!this.filterModal) return
    this.filterModal.classList.remove("modal-active")
    if (this.filterBtn) this.filterBtn.classList.remove("hide")
    if (this.searchGrid) this.searchGrid.classList.remove("borderActive")
  }

  onKeyUp (e) {
    if (e.key === 'Escape') this.modalClose()
  }

  // Generic debounce function
  _debounce (fn, delay) {
    let timer
    return (...args) => {
      clearTimeout(timer)
      timer = setTimeout(() => fn.apply(this, args), delay)
    }
  }

  _fetchSearchResults () {
    let form = this._input.closest('form')
    let queryText = this._input.value
    const queryString = new URLSearchParams(new FormData(form)).toString()
    if (!queryString) {
      return
    }

    fetch('/search/?' + queryString)
      .then(resp => resp.text())
      .then(html => {
        const tempDiv = document.createElement('div')
        tempDiv.innerHTML = html

        let wrapper = tempDiv.querySelector('.search__main-wrapper')
        const searchResults = tempDiv.querySelectorAll('.search__results')
        if (searchResults) {
            let curResults = this.searchWrapper.querySelectorAll(".search__results")
            searchResults.forEach((el,index)=>{
               curResults[index].innerHTML = el.innerHTML
            })
          }

        console.log(wrapper.classList.contains('empty_search'))

        if (!wrapper || wrapper.classList.contains('empty_search')) {
          this.searchWrapper.classList.add("empty_search")
        } else {
             this.searchWrapper.classList.remove("empty_search")
             if(wrapper.classList.contains("has__products")){
              this.searchWrapper.classList.add("has__products")
             }else{
              this.searchWrapper.classList.remove("has__products")
              this.modalClose()
             }
          // Inject updated search grid
          const newGrid = tempDiv.querySelector('.search-grid')
          if (newGrid && this.searchGrid) {
            this.searchGrid.innerHTML = newGrid.innerHTML
          }

          // Inject updated filters
          const newFilters = tempDiv.querySelector('.search_filter_modal')
          if (newFilters && this.searchFilterModal) {
            this.searchFilterModal.innerHTML = newFilters.innerHTML
          }
        }

      let url = new URLParse(window.location.href, true)
      url.query.q = queryText
      window.history.replaceState(null, null, url.toString())

      })
      .catch(err => {
        console.error('Search fetch error:', err)
      })
  }

  /* -------------------- Events & Apply -------------------- */

  _bindFormEvents () {
    this.form.addEventListener('change', e => {
      const t = e.target
      if (
        t &&
        (t.matches('input') || t.matches('select') || t.matches('textarea'))
      ) {
        if (!t.matches("input[type='range']")) {
          this._applyFilters()
        }
      }
    })

    this.form.addEventListener('input', e => {
      if (e.target && e.target.type === 'range') {
        this.debouncedApply()
      }
    })
  }

  _applyFilters () {
    const formData = new FormData(this.form)
    const queryString = new URLSearchParams(formData).toString()
    this.loading = true

    fetch(`${window.location.origin}/search/?${queryString}`)
      .then(response => response.text())
      .then(data => {
        const htmlDiv = document.createElement('div')
        htmlDiv.innerHTML = data

        // Update search grid
        const newGrid = htmlDiv.querySelector('.search-grid')
        const oldGrid = document.querySelector('.search-grid')
        if (newGrid && oldGrid) {
          oldGrid.innerHTML = newGrid.innerHTML
        }

        // Update filters
        const newFilters = htmlDiv.querySelector('#search_filters')
        const currentFilters = this.querySelector('#search_filters')
        if (newFilters && currentFilters) {
          currentFilters.innerHTML = newFilters.innerHTML
        }

        this._upgradeAfterDOMSwap()

        history.replaceState(null, null, '?' + queryString)
      })
      .catch(error => console.error('Error:', error))
      .finally(() => {
        this.loading = false
      })
  }

  _upgradeAfterDOMSwap () {
    this.form = this.querySelector('#search_filters')
    if (!this.form) return

    this._bindFormEvents()
    this._initPriceSliders()
  }

  /* -------------------- Price Slider logic (from collection-filters) -------------------- */

  _initPriceSliders (scope = this) {
    this._$all('.price-slider', scope).forEach(container =>
      this._setupPriceSlider(container)
    )
  }

  _setupPriceSlider (container) {
    const maxAttr = container.getAttribute('data-max')
    const hardMax = this._toNumber(maxAttr, 0)

    const rangeMin = container.querySelector('.range-min')
    const rangeMax = container.querySelector('.range-max')
    const progress = container.querySelector('.progress')

    const fieldset = container.closest('fieldset') || container
    const numMin = fieldset.querySelector(".price-min input[type='number']")
    const numMax = fieldset.querySelector(".price-max input[type='number']")

    if (!rangeMin || !rangeMax || !progress || !numMin || !numMax) return
    ;[rangeMin, rangeMax, numMin, numMax].forEach(el => {
      if (el && !el.hasAttribute('max')) el.setAttribute('max', hardMax)
      if (el && !el.hasAttribute('min')) el.setAttribute('min', 0)
    })

    const minGap = 0

    const initMin = this._toNumber(numMin.value, 0)
    const initMax = this._toNumber(numMax.value || hardMax, hardMax)
    rangeMin.value = this._clamp(initMin, 0, hardMax)
    rangeMax.value = this._clamp(initMax, 0, hardMax)
    this._applyProgress(progress, rangeMin, rangeMax, hardMax)

    let debounceId
    const debounceFetch = () => {
      clearTimeout(debounceId)
      debounceId = setTimeout(() => this._applyFilters(), 300)
    }

    rangeMin.addEventListener('input', () => {
      let minVal = this._toNumber(rangeMin.value, 0)
      let maxVal = this._toNumber(rangeMax.value, hardMax)
      if (minVal > maxVal - minGap) {
        minVal = Math.max(0, maxVal - minGap)
        rangeMin.value = minVal
      }
      numMin.value = minVal
      this._applyProgress(progress, rangeMin, rangeMax, hardMax)
      debounceFetch()
    })

    rangeMax.addEventListener('input', () => {
      let minVal = this._toNumber(rangeMin.value, 0)
      let maxVal = this._toNumber(rangeMax.value, hardMax)
      if (maxVal < minVal + minGap) {
        maxVal = Math.min(hardMax, minVal + minGap)
        rangeMax.value = maxVal
      }
      numMax.value = maxVal
      this._applyProgress(progress, rangeMin, rangeMax, hardMax)
      debounceFetch()
    })

    numMin.addEventListener('change', () => {
      let v = this._clamp(
        this._toNumber(numMin.value, 0),
        0,
        this._toNumber(numMax.value || hardMax, hardMax)
      )
      numMin.value = v
      rangeMin.value = v
      this._applyProgress(progress, rangeMin, rangeMax, hardMax)
      this._applyFilters()
    })

    numMax.addEventListener('change', () => {
      let v = this._clamp(
        this._toNumber(numMax.value || hardMax, hardMax),
        this._toNumber(numMin.value, 0),
        hardMax
      )
      numMax.value = v
      rangeMax.value = v
      this._applyProgress(progress, rangeMin, rangeMax, hardMax)
      this._applyFilters()
    })
  }

  _applyProgress (progressEl, rangeMin, rangeMax, maxVal) {
    const minV = this._toNumber(rangeMin.value, 0)
    const maxV = this._toNumber(rangeMax.value, maxVal)
    const left = (minV / maxVal) * 100
    const right = 100 - (maxV / maxVal) * 100
    progressEl.style.left = left + '%'
    progressEl.style.right = right + '%'
  }

  /* -------------------- Utils -------------------- */

  _debounce (fn, wait) {
    let t
    return (...args) => {
      clearTimeout(t)
      t = setTimeout(() => fn.apply(this, args), wait)
    }
  }

  _$all (sel, root = this) {
    return Array.from((root || this).querySelectorAll(sel))
  }

  _toNumber (v, fallback = 0) {
    const n = parseFloat(String(v).replace(/,/g, ''))
    return Number.isFinite(n) ? n : fallback
  }

  _clamp (v, min, max) {
    return Math.max(min, Math.min(max, v))
  }
}

if (!customElements.get('search-filters')) {
  customElements.define('search-filters', SearchFilters)
}
