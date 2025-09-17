class QuickView extends HTMLElement {
  constructor() {
    super();
    this._onDocClick = this._onDocClick.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onClose = this._onClose.bind(this);
  }

  connectedCallback() {
    // Config
    this.btnSelector = this.getAttribute('data-buttons') || '.quickview_btn';

    // Modal is inside this element
    this.modal = this.querySelector('#quickView') || this.firstElementChild;
    if (!this.modal) return;

    // Cache nodes inside modal (matching your HTML)
    this.form = this.modal.querySelector('form');
    this.titleLink = this.modal.querySelector('.product_title'); // you use <a class="product_title">
    this.descEl = this.modal.querySelector('.product_description');
    this.imgEl = this.modal.querySelector('.product_image');
    this.priceEl = this.modal.querySelector('.product_price');
    this.stockEl = this.modal.querySelector('.product_stock');
    this.qtyEl = this.modal.querySelector('#quickview_quantity');
    this.variantSelect = this.modal.querySelector('.product_options select[name="id"]');
    this.optionsList = this.modal.querySelector('.product_options_list');
    this.buyBtn = this.modal.querySelector('.product-buy');
    this.addBtn = this.modal.querySelector('.product-add');
    this.closeBtn = this.modal.querySelector('.modal-close');
    this.moneyFormat = this.modal.getAttribute('data-money-quickview') || '{{ amount }}';

    // Events
    document.addEventListener('click', this._onDocClick);
    window.addEventListener('keyup', this._onKeyUp);
    this.closeBtn?.addEventListener('click', this._onClose); 
    document.addEventListener("quickview-variant",(e)=>{
    this.variantId = e.detail.variantId
     })
    this.addEventListener("quantity-change",(e)=>{
      this.quantity = e.target.querySelector("input").value
    }) 
     // Buy Now behavior: add return_to and submit
    if (this.buyBtn) {
      this.buyBtn.addEventListener('click', (e) => {
        // It's rendered as a submit, but we enforce /checkout return
         e.preventDefault();
        
         this._buyButton(this.variantId,this.quantity)
    })
  }
  }

  disconnectedCallback() {
    document.removeEventListener('click', this._onDocClick);
    window.removeEventListener('keyup', this._onKeyUp);
    this.closeBtn?.removeEventListener('click', this._onClose);
  }

  // ---------- Open triggers (document-level so buttons can be anywhere) ----------
  async _onDocClick(e) {
    const btn = e.target.closest(this.btnSelector);
    if (!btn) return;
    const handle = btn.getAttribute('data-handle');
    if (!handle) return;

    await this.renderQuickView(handle, btn);
    await this._applyColorSwatchesFromCard(btn);
    this._open();
  }

  _onKeyUp(e) {
    if (e.key === 'Escape' && this.modal.classList.contains('quickview_active')) {
      this.close();
    }
  }

  _onClose() {
    this.close();
  }

  _open() {
    this.modal.classList.add('quickview_active');
    document.documentElement.style.overflow = 'hidden';
    document.querySelectorAll(this.btnSelector).forEach(b => b.setAttribute('aria-expanded', 'true'));
  }

  close() {
    this.modal.classList.remove('quickview_active');
    document.documentElement.style.overflow = 'auto';
    document.querySelectorAll(this.btnSelector).forEach(b => b.setAttribute('aria-expanded', 'false'));
  }

  _buyButton(variantId,quantity) {
    if(!variantId || !quantity) return;
       
       fetch('/cart/clear.js', { method: 'POST' }) // optional: clear cart for true "Buy Now"
       .then(() => {
       return fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: variantId,
          quantity: quantity || 1
        })
      });
     })
    .then(res => res.json())
    .then(() => {
      window.location.href = '/checkout';
    })
    .catch(err => console.error('Buy Now error:', err));
  }

  // ---------- Utils ----------
  _money(cents, format) {
    if (typeof cents === 'string') cents = cents.replace('.', '');
    const fmt = format || this.moneyFormat;
    const token = (fmt.match(/\{\{\s*(\w+)\s*\}\}/) || [,'amount'])[1];

    const withDelims = (num, precision = 2, thousands = ',', decimal = '.') => {
      if (isNaN(num) || num == null) return 0;
      const parts = (num / 100).toFixed(precision).split('.');
      const dollars = parts[0].replace(/(\d)(?=(\d\d\d)+(?!\d))/g, `$1${thousands}`);
      return dollars + (parts[1] ? decimal + parts[1] : '');
    };

    let value = '';
    switch (token) {
      case 'amount': value = withDelims(cents, 2); break;
      case 'amount_no_decimals': value = withDelims(cents, 0); break;
      case 'amount_with_comma_separator': value = withDelims(cents, 2, '.', ','); break;
      case 'amount_no_decimals_with_comma_separator': value = withDelims(cents, 0, '.', ','); break;
      default: value = withDelims(cents, 2);
    }
    return fmt.replace(/\{\{\s*(\w+)\s*\}\}/, value);
  }

  _setPrice(priceCents, compareCents) {
    if (!this.priceEl) return;

    // Ensure a current price span so we can prepend compare at
    let current = this.priceEl.querySelector('.current-price');
    if (!current) {
      current = document.createElement('span');
      current.className = 'current-price';
      this.priceEl.append(current);
    }
    current.textContent = this._money(priceCents);

    // Compare-at
    let compareEl = this.priceEl.querySelector('.compare-at');
    if (compareCents && compareCents > 0 && compareCents !== priceCents) {
      if (!compareEl) {
        compareEl = document.createElement('span');
        compareEl.className = 'compare-at line-through opacity-70';
        this.priceEl.prepend(compareEl);
      }
      compareEl.textContent = this._money(compareCents);
    } else {
      compareEl?.remove();
    }
  }

  _setStock(available) {
    if (!this.stockEl || !this.addBtn || !this.buyBtn) return;
    let stockWrapper = this.stockEl.closest('.stock_div');
    if (available) {
      this.stockEl.textContent = 'In Stock';
      stockWrapper.classList.remove('out_of_stock');
      this.addBtn.disabled = false;
      this.buyBtn.disabled = false;
      this.addBtn.querySelector('.btn-text').textContent = "Add to Cart";
      this.buyBtn.querySelector('.btn-text').textContent = "Buy Now";
    } else {
      this.stockEl.textContent = 'Out of Stock';
      stockWrapper.classList.add('out_of_stock');
      this.addBtn.disabled = true;
      this.buyBtn.disabled = true;
      this.addBtn.querySelector('.btn-text').textContent = "Out of Stock";
      this.buyBtn.querySelector('.btn-text').textContent = "Out of Stock";
    }
  }

  async _applyColorSwatchesFromCard(triggerBtn) {
    const card = triggerBtn.closest('.product_item_main');
    if (!card) return;
    const options = card.querySelectorAll('.single-product-options .option__field');
    const swatches = card.querySelectorAll('.item-color_value');
    const swatchVals = Array.from(swatches).map(s => ({
      name: s.getAttribute('data-val'),
      swatchVal: s.getAttribute('data-swatch') || '#c4c4c4'
    }));
    if (!swatchVals.length) return;

    this.modal.querySelectorAll('fieldset').forEach((field) => {
      const legend = field.querySelector('legend');
      let matchingTitle = Array.from(options).find(option => option.querySelector(".color_label") && option.querySelector("legend").getAttribute("data-title") == legend.getAttribute("data-title"));
      if (!legend || !matchingTitle) return;
      const inputs = field.querySelectorAll('input');
      inputs.forEach((input, i) => {
        const label = input.closest('li')?.querySelector('.radio_input');
        if (!label) return;
        label.classList.add('color-input');
        label.querySelector(".label-inner").style.background = swatchVals[i]?.swatchVal || '#c4c4c4';
        if (!swatchVals[i]?.swatchVal) label.classList.add('default_color');
      });
    });
  }

  // ---------- Main render ----------
  async renderQuickView(handle, triggerBtn) {
    const res = await fetch(`/products/${handle}.js`);
    const product = await res.json();
    
    this.setAttribute("data-product-handle", handle);
    let productJson = this.querySelector('.product-json');
    productJson.innerHTML = JSON.stringify(product);
    
    // IDs, title, desc
    this.form?.setAttribute('id', `product_form_${product.id}`);
    if (this.titleLink) {
      this.titleLink.setAttribute('href', product.url);
      const t = product.title || '';
      this.titleLink.textContent = t.length > 40 ? `${t.substring(0, 40)}…` : t;
    }

    const strip = (s) => (s == null || s === '' ? '' : String(s).replace(/(<([^>]+)>)/gi, ''));
    if (this.descEl) {
      const plain = strip(product.description);
      this.descEl.parentElement.style.display = plain ? 'block' : 'none';
      this.descEl.textContent = plain || '';
    }

    // Variant hidden input
    const idInput = this.modal.querySelector('#quickview_product_id');
    if (idInput) idInput.value = product.variants[0]?.id || '';

    // Image
    if (this.imgEl && product.featured_image) {
      this.imgEl.setAttribute('src', `${product.featured_image}`);
    }

    // Price & stock
    this._setPrice(product.price, product.compare_at_price);
    this._setStock(product.available);

    // Variant select
    if (this.variantSelect) {
      this.variantSelect.innerHTML = '';
      let cardVariants = triggerBtn.closest('.product_item_main')?.querySelectorAll('.product-variant-select option');
      product.variants.forEach((v,index) => {
        const opt = document.createElement('option');
        opt.value = v.id;
        if(cardVariants && cardVariants[index]) {
            opt.setAttribute("data-quantity", cardVariants[index].getAttribute("data-quantity") || "0");
        }   
        opt.innerHTML = `${v.title} - ${this._money(v.price)}`;
        this.variantSelect.append(opt);
      });
    }

    // Build options (radios)
    if (this.optionsList) {
      this.optionsList.innerHTML = '';
      (product.options || []).forEach((opt,index) => {
        const field = document.createElement('fieldset');
        const legend = document.createElement('legend');
        const span = document.createElement('span');
        span.className = 'option_val';
        legend.textContent = `${opt.name}:`;
        legend.setAttribute('data-title', opt.name);
        legend.append(span);

        const ul = document.createElement('ul');
        opt.values.forEach((value) => {
          const li = document.createElement('li');
          li.innerHTML = `
            <div class="radio_input">
              <input type="radio" value="${value}" name="${opt.name}" id="${index}_${opt.name}--${value}" />
              <label for="${index}_${opt.name}--${value}"><span class="val label-inner">${value}</span></label>
            </div>`;
          ul.append(li);
        });
        field.append(legend, ul);
        this.optionsList.append(field);
      });
    }

    // Default first radio of each group & wire change
    const allRadios = this.modal.querySelectorAll('#quickview_options input[type="radio"]');
    const groups = new Map();
    allRadios.forEach(r => {
      (groups.get(r.name) || groups.set(r.name, []).get(r.name)).push(r);
    });
    groups.forEach((list) => {
      const first = list[0];
      if (first) {
        first.checked = true;
        first.closest('fieldset')?.querySelector('.option_val')?.replaceChildren(document.createTextNode(first.value));
      }
    });

    const updateForSelection = () => {
      const selected = Array.from(this.modal.querySelectorAll('#quickview_options input[type="radio"]:checked'))
        .map(r => r.value);

      // find matching variant
      const matched = product.variants.find(v => selected.every((val, i) => v.options[i] === val));

      // reflect selection under legends
      this.modal.querySelectorAll('fieldset').forEach(fs => {
        const checked = fs.querySelector('input[type="radio"]:checked');
        fs.querySelector('.option_val')?.replaceChildren(document.createTextNode(checked ? checked.value : ''));
      });

      if (matched) {
        // hidden & select
        idInput && (idInput.value = matched.id);
        const selectEl = this.modal.querySelector('#quickview_variant_select');
        if (selectEl) selectEl.value = matched.id;
        
        this.variantId = matched.id
        this.dispatchVariantChange()
        
        if(this.qtyEl){
          let newMax = Array.from(selectEl.querySelectorAll("option")).find(option=> option.value == matched.id).getAttribute("data-quantity")
          this.qtyEl.setAttribute("max",newMax)
          this.dispatchEvent(new CustomEvent("quantity_max:ready", { detail: { maxQuantity: parseInt(newMax) },bubbles: true }));
        }
        // image
        if (matched.featured_image) {
          this.imgEl?.setAttribute('src', matched.featured_image.src);
          this.imgEl?.setAttribute('alt', matched.featured_image.alt || '');
        }

        // url param
        const params = new URLSearchParams(window.location.search);
        params.set('variant', matched.id);
        window.history.replaceState(null, null, `${window.location.pathname}?${params.toString()}`);

        // price & stock
        this._setPrice(matched.price, matched.compare_at_price);
        this._setStock(matched.available);
      } else {
        // no matching variant
        this._setStock(false);
      }
    };

    allRadios.forEach(radio => radio.addEventListener('change', updateForSelection));
    updateForSelection(); // initialize with defaults   
    this.dispatchEvent(new CustomEvent("quickview:ready", { bubbles: true }));
}

  dispatchVariantChange () {
    this.dispatchEvent(
      new CustomEvent('quickview-variant', {
        detail: { variantId: parseInt(this.variantId) },
        bubbles: true
      })
    )
  }

}

if(!customElements.get("quick-view")){
  customElements.define('quick-view', QuickView);
}
