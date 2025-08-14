class ProductStickyBar extends HTMLElement {
  connectedCallback() {
    this.init();
  }

  init() {
    const productDataEl = document.querySelector('#sticky-product-data');
    if (!productDataEl) return;

    const product = JSON.parse(productDataEl.dataset.product || '{}');
    if (!product || !product.variants) return;

    const variantSelect = document.querySelector('#variant_select_sticky');
    const quantityInput = document.querySelector("#quantity_sticky input[name='quantity']");
    const addToCartBtn = document.querySelector('#sticky_add');
    const addToCartText = addToCartBtn.querySelector('.text');
    const closeSticky = document.querySelector('.close_sticky');
    const stickyMain = document.querySelector('#product_sticky_main');

    const variants = product.variants.map(variant => ({
      id: variant.id.toString(),
      quantity: variant.inventory_quantity,
      available: variant.available
    }));

    const updateQuantityLimits = (variantId) => {
      const variant = variants.find(v => v.id === variantId);
      if (!variant || !quantityInput) return;

      quantityInput.setAttribute('max', variant.quantity);
      quantityInput.setAttribute('min', variant.quantity > 0 ? 1 : 0);
    };

    const updateAddToCartState = (variantId) => {
      const variant = variants.find(v => v.id === variantId);
      if (!variant || !addToCartBtn) return;

      if (!variant.available || variant.quantity < 1) {
        addToCartBtn.setAttribute('disabled', 'disabled');
        addToCartBtn.style.opacity = 0.7;
        addToCartText.innerText = 'Out of Stock';
      } else {
        addToCartBtn.removeAttribute('disabled');
        addToCartBtn.style.opacity = 1;
        addToCartText.innerText = 'Add to Cart';
      }
    };

    if (variantSelect) {
      variantSelect.addEventListener('change', (e) => {
        const selectedId = e.target.value;
        updateQuantityLimits(selectedId);
        updateAddToCartState(selectedId);
      });

      // Trigger update on load (for default selected variant)
      const initialId = variantSelect.value;
      updateQuantityLimits(initialId);
      updateAddToCartState(initialId);
    }

    if (closeSticky && stickyMain) {
      closeSticky.addEventListener('click', () => {
        stickyMain.classList.toggle('minimize_sticky');
      });
    }
  }
}

customElements.define('product-sticky-bar', ProductStickyBar);
