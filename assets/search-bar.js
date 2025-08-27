// assets/search-controller.js
(function registerSearchController() {
  if (customElements.get('search-controller')) return;

  class SearchController extends HTMLElement {
    constructor() {
      super();

      // bind
      this.toggleSearch = this.toggleSearch.bind(this);
      this.closeSearch = this.closeSearch.bind(this);
      this.onKeyUp = this.onKeyUp.bind(this);
      this.onResize = this.onResize.bind(this);
      this.onInput = this.onInput.bind(this);
      this.fetchPredictiveSearch = this.fetchPredictiveSearch.bind(this);
      this.setSearchGridHeight = this.setSearchGridHeight.bind(this);

      this._listeners = [];
      this._debounce = null;
    }

    connectedCallback() {
      // configurable selectors via attributes
      this.iconSelector   = this.getAttribute('data-icon-selector')    || '.search-icon';
      this.barSelector    = this.getAttribute('data-bar-selector')     || '#search-bar';
      this.closeSelector  = this.getAttribute('data-close-selector')   || '#close-btn';
      this.inputSelector  = this.getAttribute('data-input-selector')   || '#searchInputField';
      this.resultsSelector= this.getAttribute('data-results-selector') || '#search_results';
      this.headerSelector = this.getAttribute('data-header-selector')  || 'header';

      // cache nodes
      this.searchIcons = document.querySelectorAll(this.iconSelector);
      this.searchBar   = document.querySelector(this.barSelector);
      this.searchClose = document.querySelector(this.closeSelector);
      this.predictiveSearchInput = document.querySelector(this.inputSelector);
      this.resultsEl   = document.querySelector(this.resultsSelector);
      this.header      = document.querySelector(this.headerSelector);

      if (!this.searchBar || !this.header) return;

      // listeners
      this.searchIcons.forEach((btn) => {
        const handler = () => this.toggleSearch(btn);
        btn.addEventListener('click', handler);
        this._listeners.push({ node: btn, type: 'click', handler });
      });

      if (this.searchClose) {
        this.searchClose.addEventListener('click', this.closeSearch);
        this._listeners.push({ node: this.searchClose, type: 'click', handler: this.closeSearch });
      }

      document.addEventListener('keyup', this.onKeyUp);
      this._listeners.push({ node: document, type: 'keyup', handler: this.onKeyUp });

      window.addEventListener('resize', this.onResize);
      this._listeners.push({ node: window, type: 'resize', handler: this.onResize });

      if (this.predictiveSearchInput) {
        this.predictiveSearchInput.addEventListener('input', this.onInput);
        this._listeners.push({ node: this.predictiveSearchInput, type: 'input', handler: this.onInput });
      }
    }

    disconnectedCallback() {
      this._listeners.forEach(({ node, type, handler }) => node.removeEventListener(type, handler));
      this._listeners = [];
      if (this._debounce) clearTimeout(this._debounce);
    }

    // ---------- UI helpers ----------
    setSearchHeight(searchBarHeight) {
      if (!this.searchBar || !this.header) return;
      if (!this.searchBar.classList.contains('el-hidden')) {
        this.header.style.setProperty('--headerBgHeight', `calc(100% + ${searchBarHeight}px)`);
      } else {
        this.header.style.setProperty('--headerBgHeight', `100%`);
      }
    }

    setSearchGridHeight() {
      if (!this.resultsEl) return;
      const header = this.resultsEl.closest('header');
      if (!header || !header.classList.contains('header_container')) return;

      const elTop = this.resultsEl.getBoundingClientRect().top;
      const isNarrow = window.matchMedia('(max-width: 980px)').matches;
      const offset = isNarrow ? 60 : 100;
      const searchHeight = window.innerHeight - elTop - offset;
      this.resultsEl.style.maxHeight = `${searchHeight}px`;
    }

    openSearch() {
      this.searchBar.classList.remove('el-hidden');
      this.header.classList.remove('hamburger-active');
      this.header.classList.add('search-active');
      const inner = this.searchBar.querySelector('.search_inner');
      if (this.header.classList.contains('header_full') && inner) {
        this.setSearchHeight(inner.offsetHeight);
      }
      const first = this.searchIcons?.[0];
      if (first) first.setAttribute('aria-expanded', 'true');
    }

    closeSearch(e) {
      if (e) e.preventDefault();
      this.searchBar.classList.add('el-hidden');
      this.header.classList.remove('search-active');
      if (this.header.classList.contains('header_full')) {
        this.header.style.setProperty('--headerBgHeight', `100%`);
      }
      if (this.resultsEl) {
        this.resultsEl.style.marginTop = '0px';
        this.resultsEl.style.transform = 'scaleY(0)';
        this.resultsEl.classList.remove('open');
        this.resultsEl.innerHTML = '';
      }
      this.searchBar.classList.remove('searching', 'search--empty');
      const first = this.searchIcons?.[0];
      if (first) first.setAttribute('aria-expanded', 'false');
    }

    toggleSearch(triggerBtn) {
      const isHidden = this.searchBar.classList.contains('el-hidden');
      if (isHidden) this.openSearch();
      else this.closeSearch();

      if (triggerBtn) triggerBtn.setAttribute('aria-expanded', String(isHidden));
    }

    onKeyUp(e) {
      if (e.key === 'Escape') this.closeSearch();
    }

    onResize() {
      this.setSearchGridHeight();
    }

    // ---------- Predictive search ----------
    onInput() {
      if (!this.predictiveSearchInput) return;
      if (this._debounce) clearTimeout(this._debounce);

      const val = this.predictiveSearchInput.value?.trim();

      if (val) {
        if (this.resultsEl) {
          this.resultsEl.style.marginTop = '40px';
          this.resultsEl.style.transform = 'scaleY(1)';
          this.resultsEl.classList.add('open');
        }
        if (this.header.classList.contains('header_full')) {
          const inner = this.searchBar.querySelector('.search_inner');
          if (inner) inner.style.background = `var(--header-accent)`;
        }
        if (this.header.classList.contains('header_container')) {
          this.setSearchGridHeight();
        }
        this._debounce = setTimeout(this.fetchPredictiveSearch, 250);
      } else {
        if (this.resultsEl) {
          this.resultsEl.style.marginTop = '0px';
          this.resultsEl.style.transform = 'scaleY(0)';
          this.resultsEl.innerHTML = '';
          this.resultsEl.classList.remove('open');
        }
        this.searchBar.classList.remove('searching', 'search--empty');
        if (this.header.classList.contains('header_full')) {
          const inner = this.searchBar.querySelector('.search_inner');
          if (inner) {
            inner.style.background = `transparent`;
            this.setSearchHeight(inner.offsetHeight - 60);
          }
        }
      }
    }

    fetchPredictiveSearch() {
      const q = encodeURIComponent(this.predictiveSearchInput.value || '');
      if (!q) return;

      fetch(`/search/suggest.json?q=${q}&resources[type]=product`)
        .then((resp) => resp.json())
        .then((data) => {
          const products = data?.resources?.results?.products || [];
          if (!this.resultsEl) return;

          this.resultsEl.innerHTML = '';
          if (products.length > 0) {
            this.searchBar.classList.add('searching');
            this.searchBar.classList.remove('search--empty');

            setTimeout(() => {
              const frag = document.createDocumentFragment();
              products.forEach((product) => {
                const wrap = document.createElement('div');
                wrap.className = 'search-item-single';
                const formattedPrice = this.formatPrice(product.price);

                wrap.innerHTML = `
                  <a rel="nofollow" href="${product.url}">
                    <img alt="${product.alt || ''}" src="${product.image || ''}">
                  </a>
                  <div class="search_content">
                    <div class="search_title"><h4>${product.title}</h4></div>
                    <div class="search_price"><p>${formattedPrice}</p></div>
                  </div>
                `;
                frag.appendChild(wrap);
              });
              this.resultsEl.appendChild(frag);
            }, 100);
          } else {
            this.searchBar.classList.remove('searching');
            this.searchBar.classList.add('search--empty');
            this.resultsEl.innerHTML = `
              <div class="search_empty col-span-full">
                <span class="icon"></span>
                <h4 class="text">Sorry, No Product Found :(</h4>
              </div>`;
          }
        })
        .catch(() => {
          if (!this.resultsEl) return;
          this.searchBar.classList.remove('searching');
          this.searchBar.classList.add('search--empty');
          this.resultsEl.innerHTML = `
            <div class="search_empty col-span-full">
              <span class="icon"></span>
              <h4 class="text">Search unavailable. Please try again.</h4>
            </div>`;
        });
    }

    // ---------- Price formatting ----------
    // Use global newFormatMoney if present; otherwise safe fallback to Intl.
    formatPrice(cents) {
      try {
        if (typeof window.newFormatMoney === 'function') {
          return window.newFormatMoney(cents);
        }
      } catch (_) {}

      // Fallback (won't run if your global exists)
      const body = document.body || document.documentElement;
      const currency = body.getAttribute('data-currency') || 'USD';
      const locale   = body.getAttribute('data-locale')   || 'en-US';
      const value = (typeof cents === 'string') ? Number(cents.replace('.', '')) : Number(cents);
      if (Number.isNaN(value)) return '';
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value / 100);
    }
  }

  customElements.define('search-controller', SearchController);
})();
