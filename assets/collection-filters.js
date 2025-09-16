// assets/collection-filters.js
  class CollectionFilters extends HTMLElement {
    constructor() {
      super();
      // binders
      this.triggerFilterUpdate = this.triggerFilterUpdate.bind(this);
      this.bindFormChangeHandlers = this.bindFormChangeHandlers.bind(this);
      this._onDomReady = this._onDomReady.bind(this);
      this.query = false
    }

    connectedCallback() {
      // Attributes (allow overriding selectors if your DOM differs)
      this.collectionHandle = this.getAttribute('data-collection-handle');
      this.gridSelector = this.getAttribute('data-grid-selector');
      this.filterSelector = this.getAttribute('data-filter-selector');
      this.filterCollectionSelector = this.getAttribute('data-filter-collection-selector');
      this.query = this.getAttribute("data-query")

      // Scope
      this.main = this.querySelector('.collection__filter') || this;
      this.form = this.querySelector(this.filterSelector);

      // Init once DOM is ready (in case this file loads before HTML)
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', this._onDomReady, { once: true });
      } else {
        this._onDomReady();
      }
    }

    disconnectedCallback() {
      // nothing persistent to clean up (listeners are on cloned nodes on each refresh)
    }

    _onDomReady() {
      this.bindFormChangeHandlers();
      this.setupPriceSliders(this);
    }

    // ---------- Helpers ----------
    $(sel, root = this) { return (root || this).querySelector(sel); }
    $all(sel, root = this) { return Array.from((root || this).querySelectorAll(sel)); }

    showLoader(root = this.main) {
      const loader = root.querySelector('.loader, .loader--main');
      if (loader) loader.classList.add('active');
      root.setAttribute('data-loading', 'true');
    }

    hideLoader(root = this.main) {
      const loader = root.querySelector('.loader, .loader--main');
      if (loader) loader.classList.remove('active');
      root.removeAttribute('data-loading');
    }

    toNumber(v, fallback = 0) {
      const n = parseFloat(String(v).replace(/,/g, ''));
      return Number.isFinite(n) ? n : fallback;
    }

    clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    }

    // ---------- Price Sliders ----------
    setupPriceSliders(scope = this) {
      this.$all('.price-slider', scope).forEach((container) => this.setupPriceSlider(container));
    }

    setupPriceSlider(container) {
      const maxAttr = container.getAttribute('data-max');
      const hardMax = this.toNumber(maxAttr, 0);

      const rangeMin = container.querySelector('.range-min');
      const rangeMax = container.querySelector('.range-max');
      const progress = container.querySelector('.progress');

      const fieldset = container.closest('fieldset') || container;
      const numMin = fieldset.querySelector(".price-min input[type='number']");
      const numMax = fieldset.querySelector(".price-max input[type='number']");

      if (!rangeMin || !rangeMax || !progress || !numMin || !numMax) return;

      [rangeMin, rangeMax, numMin, numMax].forEach((el) => {
        if (el && !el.hasAttribute('max')) el.setAttribute('max', hardMax);
        if (el && !el.hasAttribute('min')) el.setAttribute('min', 0);
      });

      const minGap = 0;

      const initMin = this.toNumber(numMin.value, 0);
      const initMax = this.toNumber(numMax.value || hardMax, hardMax);
      rangeMin.value = this.clamp(initMin, 0, hardMax);
      rangeMax.value = this.clamp(initMax, 0, hardMax);
      this.applyProgress(progress, rangeMin, rangeMax, hardMax);

      let debounceId;
      const debounceFetch = () => {
        clearTimeout(debounceId);
        debounceId = setTimeout(this.triggerFilterUpdate, 300);
      };

      rangeMin.addEventListener('input', () => {
        let minVal = this.toNumber(rangeMin.value, 0);
        let maxVal = this.toNumber(rangeMax.value, hardMax);
        if (minVal > maxVal - minGap) {
          minVal = Math.max(0, maxVal - minGap);
          rangeMin.value = minVal;
        }
        numMin.value = minVal;
        this.applyProgress(progress, rangeMin, rangeMax, hardMax);
        debounceFetch();
      });

      rangeMax.addEventListener('input', () => {
        let minVal = this.toNumber(rangeMin.value, 0);
        let maxVal = this.toNumber(rangeMax.value, hardMax);
        if (maxVal < minVal + minGap) {
          maxVal = Math.min(hardMax, minVal + minGap);
          rangeMax.value = maxVal;
        }
        numMax.value = maxVal;
        this.applyProgress(progress, rangeMin, rangeMax, hardMax);
        debounceFetch();
      });

      numMin.addEventListener('change', () => {
        let v = this.clamp(this.toNumber(numMin.value, 0), 0, this.toNumber(numMax.value || hardMax, hardMax));
        numMin.value = v;
        rangeMin.value = v;
        this.applyProgress(progress, rangeMin, rangeMax, hardMax);
        this.triggerFilterUpdate();
      });

      numMax.addEventListener('change', () => {
        let v = this.clamp(this.toNumber(numMax.value || hardMax, hardMax), this.toNumber(numMin.value, 0), hardMax);
        numMax.value = v;
        rangeMax.value = v;
        this.applyProgress(progress, rangeMin, rangeMax, hardMax);
        this.triggerFilterUpdate();
      });
    }

    applyProgress(progressEl, rangeMin, rangeMax, maxVal) {
      const minV = this.toNumber(rangeMin.value, 0);
      const maxV = this.toNumber(rangeMax.value, maxVal);
      const left = (minV / maxVal) * 100;
      const right = 100 - (maxV / maxVal) * 100;
      progressEl.style.left = left + '%';
      progressEl.style.right = right + '%';
    }
    
    updateMarkup(html,query){
          let newEls = html.querySelectorAll(query);
          let currentEls = document.querySelectorAll(query)
          if(newEls){
            newEls.forEach((el,index)=>{
               currentEls[index].innerHTML = el.innerHTML
            })
          }        
    }

    // ---------- Fetch + Swap ----------
    triggerFilterUpdate(e) {
      if (!this.form) this.form = this.querySelector(this.filterSelector);
      if (!this.form) return;

      const formData = new FormData(this.form);
      const queryString = new URLSearchParams(formData).toString();
      const handle = this.collectionHandle || '';
      let fullQuery
      if(this.query){
        fullQuery = '/collections/' + encodeURIComponent(handle) + '?' + queryString
      }else{
        fullQuery = e.target.value
      }

      this.showLoader(this.main);

      fetch(fullQuery)
        .then((r) => r.text())
        .then((html) => {
          const scratch = document.createElement('div');
          scratch.innerHTML = html;

          // Replace product grid (may live outside the component)
          const newGridWrap = scratch.querySelector(this.gridSelector);
          const curGridWrap = document.querySelector(this.gridSelector);
          if (newGridWrap && curGridWrap) {
            curGridWrap.innerHTML = newGridWrap.innerHTML;
          }

          // Replace filter form (inside this component)
          const newForm = scratch.querySelector(this.filterSelector);
          const curForm = this.querySelector(this.filterSelector);
          if (newForm && curForm) {
            curForm.innerHTML = newForm.innerHTML;
          }
          
          this.updateMarkup(scratch,".collection__container")

          // Optional: replace "filter_by_collection" area if present
          if (this.filterCollectionSelector) {
            const newFilterByCollection = scratch.querySelector(this.filterCollectionSelector);
            const curFilterByCollection = document.querySelector(this.filterCollectionSelector);
            if (newFilterByCollection && curFilterByCollection) {
              curFilterByCollection.innerHTML = newFilterByCollection.innerHTML;
            }
          }

          // Update URL without navigation
          const url = new URL(window.location.href);
          url.search = queryString;
          history.replaceState(null, '', url.toString());

          // Rebind events for newly injected DOM
          this.bindFormChangeHandlers();
          this.setupPriceSliders(this);
        })
        .catch((e) => console.error('Filter fetch error:', e))
        .finally(() => this.hideLoader(this.main));
    }

    // ---------- Event Bindings ----------
    bindFormChangeHandlers() {
      let form = this.querySelector(this.filterSelector);
      if (!form) return;

      // Reset listeners by cloning (prevents stacking after re-render)
      const clone = form.cloneNode(true);
      form.parentNode.replaceChild(clone, form);
      this.form = this.querySelector(this.filterSelector);
      
      // Change on any input/select/textarea triggers fetch
      this.form.addEventListener('change', (e) => {
        const t = e.target;
        if (t && (t.matches('input') || t.matches('select') || t.matches('textarea'))) {
          // Range inputs use debounced handler in setupPriceSlider; others go immediately
          if (!t.matches("input[type='range']")) {
            this.triggerFilterUpdate(e);
          }
        }
      });

      // Ensure price sliders are wired on fresh DOM
      this.setupPriceSliders(this.form);
    }
  }

  if(!customElements.get("collection-filters")){
    customElements.define('collection-filters', CollectionFilters);
  }

  // assets/collection-sort.js
class CollectionSort extends HTMLElement {
  constructor() {
    super();
    this.loading = false;
    this.sort = this.getAttribute("data-default-sort") || "";
    this.sectionId = this.getAttribute("data-section-id");
    this.collectionHandle = this.getAttribute("data-collection-handle");
  }

  connectedCallback() {
    this.selectEl = this.querySelector("select.sort-by");
    this.selectEl.addEventListener("change", () => this.sortCollection());
  }

  async sortCollection() {
    if (this.loading) return;
    this.loading = true;

    try {
      const response = await fetch(
        `/collections/${this.collectionHandle}?sort_by=${this.selectEl.value}`
      );
      const data = await response.text();
      const htmlDiv = document.createElement("div");
      htmlDiv.innerHTML = data;

      const newGrid = htmlDiv.querySelector(
        `#${this.sectionId}-productGridContainer`
      )?.innerHTML;

      if (newGrid) {
        document.querySelector(
          `#${this.sectionId}-productGridContainer`
        ).innerHTML = newGrid;
        history.replaceState(null, null, `?sort_by=${this.selectEl.value}`);
      }
    } catch (err) {
      console.error("Error:", err);
    } finally {
      this.loading = false;
    }
  }
}

if(!customElements.get("collection-sort")){
  customElements.define("collection-sort", CollectionSort);
}
