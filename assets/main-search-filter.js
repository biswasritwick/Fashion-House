// assets/main-search.js
(function registerMainSearch() {
  if (customElements.get('main-search')) return;

  class MainSearch extends HTMLElement {
    constructor() {
      super();
      this.onSubmit = this.onSubmit.bind(this);
      this.onChange = this.onChange.bind(this);
      this.fetchAndSwap = this.fetchAndSwap.bind(this);
      this.openFilters = this.openFilters.bind(this);
      this.closeFilters = this.closeFilters.bind(this);
      this.onKeyUp = this.onKeyUp.bind(this);
      this.bindQuickViewButtons = this.bindQuickViewButtons.bind(this);
      this.showLoader = this.showLoader.bind(this);
      this.hideLoader = this.hideLoader.bind(this);
      this._onSectionLoad = this._onSectionLoad.bind(this);
    }

    connectedCallback() {
      this.formSelector = this.getAttribute('data-form-selector') || '#searchForm';
      this.gridSelector = this.getAttribute('data-grid-selector') || '#searchProductGrid';
      this.modalSelector = this.getAttribute('data-filter-modal-selector') || '.search_filter_modal';
      // this.filterBtnSelector = this.getAttribute('data-filter-button-selector') || '#search_filter_btn';
      this.endpoint = this.getAttribute('data-endpoint') || '/search/';

      this._cacheRefs();
      this._wire();

      // Theme editor hot reloads
      document.addEventListener('shopify:section:load', this._onSectionLoad);
      document.addEventListener('shopify:section:select', this._onSectionLoad);
    }

    disconnectedCallback() {
      this._unwire();
      document.removeEventListener('shopify:section:load', this._onSectionLoad);
      document.removeEventListener('shopify:section:select', this._onSectionLoad);
    }

    _onSectionLoad() {
      // Section was replaced; refresh refs and rebind
      this._unwire();
      this._cacheRefs();
      this._wire();
    }

    _cacheRefs() {
      this.form = this.querySelector(this.formSelector) || document.querySelector(this.formSelector);
      this.grid = document.querySelector(this.gridSelector) || this.querySelector(this.gridSelector);
      this.modal = this.querySelector(this.modalSelector) || document.querySelector(this.modalSelector);
      // this.filterBtn = this.querySelector(this.filterBtnSelector) || document.querySelector(this.filterBtnSelector);

      if (!this.form) console.warn('[main-search] Form not found at', this.formSelector);
      if (!this.grid) console.warn('[main-search] Grid not found at', this.gridSelector);
    }

    _wire() {
      if (this.form) {
        this.form.addEventListener('submit', this.onSubmit);
        this.form.addEventListener('change', this.onChange);
      }
      if (this.filterBtn && this.modal) {
        this.filterBtn.addEventListener('click', this.openFilters);
        const closeBtn = this.modal.querySelector('.close-sidebar');
        if (closeBtn) closeBtn.addEventListener('click', this.closeFilters);
        window.addEventListener('keyup', this.onKeyUp);
      }
      this.bindQuickViewButtons();
    }

    _unwire() {
      if (this.form) {
        this.form.removeEventListener('submit', this.onSubmit);
        this.form.removeEventListener('change', this.onChange);
      }
      if (this.filterBtn && this.modal) {
        this.filterBtn.removeEventListener('click', this.openFilters);
        const closeBtn = this.modal?.querySelector('.close-sidebar');
        if (closeBtn) closeBtn.removeEventListener('click', this.closeFilters);
        window.removeEventListener('keyup', this.onKeyUp);
      }
    }

    // ----- UI helpers -----
    showLoader() {
      const loader = this.querySelector('.loader, .loader--main') || document.querySelector('.loader, .loader--main');
      if (loader) loader.classList.add('active');
      this.setAttribute('data-loading', 'true');
    }
    hideLoader() {
      const loader = this.querySelector('.loader, .loader--main') || document.querySelector('.loader, .loader--main');
      if (loader) loader.classList.remove('active');
      this.removeAttribute('data-loading');
    }

    // ----- Filter modal behavior -----
    openFilters() {
      if (!this.modal || !this.filterBtn) return;
      const searchGrid = document.querySelector('.search-grid') || this.querySelector('.search-grid');
      this.modal.classList.add('modal-active');
      this.filterBtn.classList.add('hide');
      if (searchGrid) searchGrid.classList.add('borderActive');
    }
    closeFilters() {
      if (!this.modal || !this.filterBtn) return;
      const searchGrid = document.querySelector('.search-grid') || this.querySelector('.search-grid');
      this.modal.classList.remove('modal-active');
      this.filterBtn.classList.remove('hide');
      if (searchGrid) searchGrid.classList.remove('borderActive');
    }
    onKeyUp(e) {
      if (e.key === 'Escape' && this.modal) this.modal.classList.remove('modal-active');
    }

    // ----- Form interactions -----
    onSubmit(e) {
      e.preventDefault();
      this.fetchAndSwap();
    }
    onChange() {
      this.fetchAndSwap();
    }

    // ----- Fetch + swap -----
    fetchAndSwap() {
      if (!this.form) return;

      const fd = new FormData(this.form);
      const q = (fd.get('q') || '').toString().trim();
      if (!q) {
        // Don’t fetch empty; just update URL to clear search if needed
        history.replaceState(null, null, this.endpoint);
        return;
      }

      const qs = new URLSearchParams(fd).toString();
      const url = this.endpoint + (this.endpoint.includes('?') ? '&' : '?') + qs;

      this.showLoader();

      fetch(url)
        .then((r) => r.text())
        .then((html) => {
          const tmp = document.createElement('div');
          tmp.innerHTML = html;

          // swap results
          const newGrid = tmp.querySelector(this.gridSelector);
          const curGrid = document.querySelector(this.gridSelector) || this.querySelector(this.gridSelector);
          if (newGrid && curGrid) {
            curGrid.innerHTML = newGrid.innerHTML;
          } else {
            console.warn('[main-search] Grid swap failed. Check gridSelector:', this.gridSelector);
          }

          // rebind quick view
          this.bindQuickViewButtons();

          // optional theme helpers
          if (typeof window.filterButtonClick === 'function') {
            try { window.filterButtonClick(); } catch (e) { console.warn('filterButtonClick error', e); }
          }
          if (typeof window.searchPage === 'function') {
            try { window.searchPage(); } catch (e) { console.warn('searchPage error', e); }
          }

          // update URL
          history.replaceState(null, null, this.endpoint + '?' + qs);
        })
        .catch((err) => console.error('[main-search] fetch error:', err))
        .finally(() => this.hideLoader());
    }

    // ----- Quick View wiring -----
    bindQuickViewButtons() {
      const grid = document.querySelector(this.gridSelector) || this.querySelector(this.gridSelector);
      if (!grid) return;

      grid.querySelectorAll('.quick_view_btn').forEach((btn) => {
        // Remove old by cloning, then add listener (avoids stacked handlers)
        const clone = btn.cloneNode(true);
        btn.replaceWith(clone);
        clone.addEventListener('click', () => {
          const quickViewModal = document.querySelector('#quickView');
          const product = clone.getAttribute('data-handle');
          if (product && quickViewModal) {
            quickViewModal.classList.add('quickview_active');
            if (typeof window.quickView === 'function') {
              try { window.quickView(product); } catch (e) { console.warn('quickView error', e); }
            }
          }
        });
      });
    }
  }

  customElements.define('main-search', MainSearch);
})();
