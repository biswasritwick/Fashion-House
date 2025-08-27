(function register() {
  if (customElements.get('search-filter-toggle')) return;

  class SearchFilterToggle extends HTMLElement {
    constructor() {
      super();
      this.open = this.open.bind(this);
      this.close = this.close.bind(this);
      this.onKeyUp = this.onKeyUp.bind(this);
    }

    connectedCallback() {
      // Selectors (override via data-* if you need different ones)
      this.buttonSel  = this.getAttribute('data-button') || '#search_filter_btn';
      this.sidebarSel = this.getAttribute('data-sidebar') || '.search_filter_modal';
      this.closeSel   = this.getAttribute('data-close') || '.close-sidebar';
      this.gridSel    = this.getAttribute('data-grid') || '.search-grid';

      // Classes to toggle (optional overrides)
      this.clsModalActive = this.getAttribute('data-class-active') || 'modal-active';
      this.clsBtnHide     = this.getAttribute('data-class-hide') || 'hide';
      this.clsGridBorder  = this.getAttribute('data-class-border') || 'borderActive';

      this.cacheNodes();
      this.wire();

      // Re-wire when Theme Editor hot-swaps sections
      this._onSectionLoad = () => { this.unwire(); this.cacheNodes(); this.wire(); };
      document.addEventListener('shopify:section:load', this._onSectionLoad);
      document.addEventListener('shopify:section:select', this._onSectionLoad);
    }

    disconnectedCallback() {
      this.unwire();
      document.removeEventListener('shopify:section:load', this._onSectionLoad);
      document.removeEventListener('shopify:section:select', this._onSectionLoad);
    }

    cacheNodes() {
      const scope = this;
      this.btn     = scope.querySelector(this.buttonSel)  || document.querySelector(this.buttonSel);
      this.sidebar = scope.querySelector(this.sidebarSel) || document.querySelector(this.sidebarSel);
      this.grid    = scope.querySelector(this.gridSel)    || document.querySelector(this.gridSel);
      this.closeBtn = this.sidebar ? (this.sidebar.querySelector(this.closeSel) || document.querySelector(this.closeSel)) : null;
    }

    wire() {
      if (!this.btn || !this.sidebar) return;
      this.btn.addEventListener('click', this.open);
      if (this.closeBtn) this.closeBtn.addEventListener('click', this.close);
      window.addEventListener('keyup', this.onKeyUp);
    }

    unwire() {
      if (this.btn) this.btn.removeEventListener('click', this.open);
      if (this.closeBtn) this.closeBtn.removeEventListener('click', this.close);
      window.removeEventListener('keyup', this.onKeyUp);
    }

    open() {
      if (!this.sidebar) return;
      this.sidebar.classList.add(this.clsModalActive);
      if (this.btn) this.btn.classList.add(this.clsBtnHide);
      if (this.grid) this.grid.classList.add(this.clsGridBorder);
    }

    close() {
      if (!this.sidebar) return;
      this.sidebar.classList.remove(this.clsModalActive);
      if (this.btn) this.btn.classList.remove(this.clsBtnHide);
      if (this.grid) this.grid.classList.remove(this.clsGridBorder);
    }

    onKeyUp(e) {
      if (e.key === 'Escape') this.close();
    }
  }

  customElements.define('search-filter-toggle', SearchFilterToggle);
})();
