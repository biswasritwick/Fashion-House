// assets/search-filters.js

class SearchFilters extends HTMLElement {
  connectedCallback () {
    this.loading = false
    this.form = this.querySelector('#search_filters')
    if (!this.form) return

    // debounce apply (similar to collection-filters ~300ms)
    this.debouncedApply = this._debounce(this._applyFilters.bind(this), 300)

    this._bindFormEvents()
    this._initPriceSliders()
    this._rebindQuickViewButtons()
  }

  /* -------------------- Events & Apply -------------------- */

  _bindFormEvents () {
    this.form.addEventListener('change', (e) => {
      const t = e.target
      if (t && (t.matches('input') || t.matches('select') || t.matches('textarea'))) {
        if (!t.matches("input[type='range']")) {
          this._applyFilters()
        }
      }
    })

    this.form.addEventListener('input', (e) => {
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
      .then((response) => response.text())
      .then((data) => {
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
      .catch((error) => console.error('Error:', error))
      .finally(() => {
        this.loading = false
      })
  }

  _upgradeAfterDOMSwap () {
    this.form = this.querySelector('#search_filters')
    if (!this.form) return

    this._bindFormEvents()
    this._initPriceSliders()
    this._rebindQuickViewButtons()
  }

  /* -------------------- Quick View rebind -------------------- */

  _rebindQuickViewButtons () {
    const buttons = document.querySelectorAll('.search-grid .quick_view_btn')
    buttons.forEach((btn) => {
      if (btn.__qvBound) return
      btn.__qvBound = true

      btn.addEventListener('click', () => {
        const quickViewModal = document.querySelector('#quickView')
        const product = btn.getAttribute('data-handle')
        if (product && quickViewModal) {
          quickViewModal.classList.add('quickview_active')
          if (typeof window.quickView === 'function') {
            window.quickView(product)
          }
        }
      })
    })
  }

  /* -------------------- Price Slider logic (from collection-filters) -------------------- */

  _initPriceSliders (scope = this) {
    this._$all('.price-slider', scope).forEach((container) => this._setupPriceSlider(container))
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

    ;[rangeMin, rangeMax, numMin, numMax].forEach((el) => {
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
      let v = this._clamp(this._toNumber(numMin.value, 0), 0, this._toNumber(numMax.value || hardMax, hardMax))
      numMin.value = v
      rangeMin.value = v
      this._applyProgress(progress, rangeMin, rangeMax, hardMax)
      this._applyFilters()
    })

    numMax.addEventListener('change', () => {
      let v = this._clamp(this._toNumber(numMax.value || hardMax, hardMax), this._toNumber(numMin.value, 0), hardMax)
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

if(!customElements.get("search-filters")){
  customElements.define('search-filters', SearchFilters)
}
