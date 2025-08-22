// search-filters.js
// No Shadow DOM. Works with your existing Liquid markup.

class SearchFilters extends HTMLElement {
  connectedCallback () {
    this.loading = false
    this.form = this.querySelector('#search_filters')
    if (!this.form) return

    // debounce apply (range inputs used to wait ~3000ms; we’ll use a snappier debounce)
    this.debouncedApply = this._debounce(this._applyFilters.bind(this), 700)

    this._bindFormEvents()
    this._initPriceSliders()
    this._rebindQuickViewButtons()
  }

  /* -------------------- Events & Apply -------------------- */

  _bindFormEvents () {
    // Any input change inside the form triggers debounced fetch
    this.form.addEventListener('change', (e) => {
      this.debouncedApply()
    })

    // Optional: live feedback while dragging range sliders
    this.form.addEventListener('input', (e) => {
      if (e.target && e.target.type === 'range') {
        // Live progress update handled in _initPriceSliders
        // Only fetch after user pauses (debounce)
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

        // Update filters (replacing the inner content of our form)
        const newFilters = htmlDiv.querySelector('#search_filters')
        const currentFilters = this.querySelector('#search_filters')
        if (newFilters && currentFilters) {
          currentFilters.innerHTML = newFilters.innerHTML
        }

        // Re-upgrade listeners because we replaced the inner nodes
        this._upgradeAfterDOMSwap()

        // Update URL
        history.replaceState(null, null, '?' + queryString)
      })
      .catch((error) => console.error('Error:', error))
      .finally(() => {
        this.loading = false
      })
  }

  _upgradeAfterDOMSwap () {
    // refresh form reference
    this.form = this.querySelector('#search_filters')
    if (!this.form) return

    // Bind again on the *new* form node
    this._bindFormEvents()
    this._initPriceSliders()
    this._rebindQuickViewButtons()
  }

  /* -------------------- Quick View rebind -------------------- */

  _rebindQuickViewButtons () {
    const buttons = document.querySelectorAll('.search-grid .quick_view_btn')
    buttons.forEach((btn) => {
      // ensure we don’t overbind — bind once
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

  /* -------------------- Price Slider logic -------------------- */

  _initPriceSliders () {
    const sliders = this.querySelectorAll('.price-slider')
    sliders.forEach((wrap) => {
      const max = Number(wrap.dataset.max || '0')
      const rangeMin = wrap.querySelector('.range-min')
      const rangeMax = wrap.querySelector('.range-max')
      const progress = wrap.querySelector('.progress')

      // find corresponding number inputs within the same price block
      const group = wrap.closest('.filter_group') || this
      // Shopify param names vary; we target the *actual* inputs present
      // By structure these are the two numeric inputs rendered below the slider:
      const numMin = group.querySelector('.price-min input[type="number"]')
      const numMax = group.querySelector('.price-max input[type="number"]')

      if (!rangeMin || !rangeMax || !numMin || !numMax) return

      const clamp = (v) => Math.max(0, Math.min(max, Number(isNaN(v) ? 0 : v)))

      const syncFromRanges = () => {
        const minVal = clamp(rangeMin.value)
        const maxVal = clamp(rangeMax.value)

        // keep order (no crossing)
        if (minVal > maxVal) {
          rangeMin.value = maxVal
        }
        if (maxVal < minVal) {
          rangeMax.value = minVal
        }

        // update number inputs
        numMin.value = Math.round(clamp(rangeMin.value))
        numMax.value = Math.round(clamp(rangeMax.value))

        // progress bar
        if (progress && max > 0) {
          const left = (clamp(rangeMin.value) / max) * 100
          const right = 100 - (clamp(rangeMax.value) / max) * 100
          progress.style.left = left + '%'
          progress.style.right = right + '%'
        }
      }

      const syncFromNumbers = () => {
        const minVal = clamp(numMin.value)
        const maxVal = clamp(numMax.value)

        const fixedMin = Math.min(minVal, maxVal)
        const fixedMax = Math.max(minVal, maxVal)

        rangeMin.value = fixedMin
        rangeMax.value = fixedMax
        syncFromRanges()
      }

      // initial sync
      syncFromRanges()

      ;['input', 'change'].forEach((evt) => {
        rangeMin.addEventListener(evt, () => {
          syncFromRanges()
        })
        rangeMax.addEventListener(evt, () => {
          syncFromRanges()
        })
      })

      ;['change', 'blur', 'input'].forEach((evt) => {
        numMin.addEventListener(evt, () => {
          syncFromNumbers()
        })
        numMax.addEventListener(evt, () => {
          syncFromNumbers()
        })
      })
    })
  }

  /* -------------------- Utils -------------------- */

  _debounce (fn, wait) {
    let t
    return (...args) => {
      clearTimeout(t)
      t = setTimeout(() => fn.apply(this, args), wait)
    }
  }
}

customElements.define('search-filters', SearchFilters)
