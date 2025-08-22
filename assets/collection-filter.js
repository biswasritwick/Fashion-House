// assets/collection-filter.js
// Light-DOM web component to replace Alpine.js filtering logic.
// It reuses your existing HTML and selectors, no Shadow DOM.

class CollectionFilter extends HTMLElement {
  connectedCallback () {
    this.onRadioChange = this.onRadioChange.bind(this);

    // Elements/targets
    this.form = this.querySelector('form#filter_by_collection') || this.querySelector('form');
    this.gridTarget = document.querySelector('#productGridContainer');
    this.bannerTarget = document.querySelector('#productBanner');
    this.filterMainTarget = document.querySelector('#collection_filter_main');
    this.titleTarget = document.querySelector('#collectionTitle');

    // Try finding a loader either inside or globally
    this.loaderEl =
      this.querySelector('.loader--main') ||
      document.querySelector('.loader--main');

    // Initial bindings
    this.attachInputListeners();
    this.ensureTabIndex();
  }

  attachInputListeners () {
    const radios = this.querySelectorAll("input[name='collection_filter']");
    radios.forEach(radio => {
      radio.removeEventListener('change', this.onRadioChange);
      radio.addEventListener('change', this.onRadioChange);
    });
  }

  ensureTabIndex () {
    this.querySelectorAll('.filter-check-box').forEach(el => {
      el.setAttribute('tabindex', '0');
    });
  }

  onRadioChange (e) {
    const handle = e.target.getAttribute('data-handle');
    if (!handle) return;
    this.fetchAndSwap(handle);
  }

  showLoader (show) {
    if (!this.loaderEl) return;
    // Expecting your loader snippet to toggle with "hidden" class
    this.loaderEl.classList.toggle('hidden', !show);
    this.loaderEl.setAttribute('aria-hidden', show ? 'false' : 'true');
  }

  fetchAndSwap (handle) {
    this.showLoader(true);

    fetch(`/collections/${handle}`)
      .then(res => res.text())
      .then(html => {
        const temp = document.createElement('div');
        temp.innerHTML = html;

        const nextGrid = temp.querySelector('#productGridContainer');
        const nextBanner = temp.querySelector('#productBanner');
        const nextFilterMain = temp.querySelector('#collection_filter_main');
        const nextFilterCollection = temp.querySelector('#filter_by_collection');
        const nextTitle = temp.querySelector('#collectionTitle');

        if (nextGrid && this.gridTarget) this.gridTarget.innerHTML = nextGrid.innerHTML;
        if (nextBanner && this.bannerTarget) this.bannerTarget.innerHTML = nextBanner.innerHTML;
        if (nextFilterMain && this.filterMainTarget) this.filterMainTarget.innerHTML = nextFilterMain.innerHTML;
        if (nextFilterCollection && this.form) this.form.innerHTML = nextFilterCollection.innerHTML;
        if (nextTitle && this.titleTarget) this.titleTarget.innerHTML = nextTitle.innerHTML;

        // Update URL without full page reload
        history.replaceState(null, null, `/collections/${handle}`);

        // Re-run external helpers if they exist
        if (typeof window.filterRange === 'function') window.filterRange();
        if (typeof window.filterButtonClick === 'function') window.filterButtonClick();

        // Rebind quick view buttons for freshly injected products
        document.querySelectorAll('#productGridContainer .quick_view_btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const quickViewModal = document.querySelector('#quickView');
            const product = btn.getAttribute('data-handle');
            if (product && quickViewModal) {
              quickViewModal.classList.add('quickview_active');
              if (typeof window.quickView === 'function') window.quickView(product);
            }
          });
        });

        // Rebind radio listeners inside the updated form section
        this.attachInputListeners();
        this.ensureTabIndex();
      })
      .catch(err => {
        console.error('CollectionFilter error:', err);
      })
      .finally(() => {
        this.showLoader(false);
      });
  }
}

if (!customElements.get('collection-filter')) {
  customElements.define('collection-filter', CollectionFilter);
}
