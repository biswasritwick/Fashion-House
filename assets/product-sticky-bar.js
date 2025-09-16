class ProductStickyBar extends HTMLElement {
  connectedCallback() {
    this.sectionId = this.getAttribute("data-section")
    this.init();
  }

  init() {
    const productDataEl = this.querySelector('.product-json');
    if (!productDataEl) return;

    const product = JSON.parse(productDataEl.textContent || '{}');
    if (!product || !product.variants) return;

    const variantSelect = this.querySelector('.variant_select_sticky');
    const quantityInput = this.querySelector(".quantity_sticky input[name='quantity']");
    const addToCartBtn = this.querySelector('.sticky_add');
    const closeSticky = this.querySelector('.close_sticky');

    const variants = Array.from(variantSelect.querySelectorAll("option")).map(option => ({
      id: option.value.toString(),
      quantity: option.getAttribute("data-quantity"),
      available: option.getAttribute("data-available")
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
        addToCartBtn.querySelector(".btn-text").textContent = 'Out of Stock';
      } else {
        addToCartBtn.removeAttribute('disabled');
        addToCartBtn.style.opacity = 1;
        addToCartBtn.querySelector(".btn-text").textContent = 'Add to Cart';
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

    if (closeSticky) {
      closeSticky.addEventListener('click', () => {
        this.classList.toggle('minimize_sticky');
      });
    }

    this.stickyDisplay()
  }

  stickyDisplay(){
    let productMain = document.querySelector(`#${this.sectionId}`)
    let stickyBar = this
    let productTop = productMain.offsetTop;
    let productBottom = productMain.offsetTop + productMain.offsetHeight;
    if (window.scrollY > productBottom) {
      stickyBar.classList.add('sticky-active');
    } else {
      stickyBar.classList.remove('sticky-active');
    }
    window.addEventListener('scroll', (e) => {
      productTop = productMain.offsetTop;
      productBottom = productMain.offsetTop + productMain.offsetHeight;
      if (window.scrollY >= productBottom) {
        stickyBar.classList.add('sticky-active');
      } else {
        stickyBar.classList.remove('sticky-active');
      }
    });
  }
}

if(!customElements.get("product-sticky-bar")){
  customElements.define('product-sticky-bar', ProductStickyBar);
}
