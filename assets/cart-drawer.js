class ShopifyCartDrawer extends HTMLElement {
  constructor() {
    super();
    this.onGlobalClick = this.onGlobalClick.bind(this);
    this.onGlobalKeyup = this.onGlobalKeyup.bind(this);
    this.onGlobalSubmit = this.onGlobalSubmit.bind(this);
    this.debouncedNoteHandler = null;
    this._globalsWired = false;

    this._delegatedBound = false;
  }

  connectedCallback() {
    this.initDrawerBindings();

    if (!window.__shopifyCartDrawerGlobalsWired__) {
      document.addEventListener("click", this.onGlobalClick, true);
      document.addEventListener("keyup", this.onGlobalKeyup);
      document.addEventListener("submit", this.onGlobalSubmit, true);
      window.__shopifyCartDrawerGlobalsWired__ = true;
      this._globalsWired = true;
    }

    if (!window.cartCountUpdate) {
      window.cartCountUpdate = (count) => {
        const el = document.querySelector("shopify-cart-drawer");
        if (el) el.cartCountUpdate(count);
      };
    }
    if (!window.updateCartDrawer) {
      window.updateCartDrawer = async () => {
        const el = document.querySelector("shopify-cart-drawer");
        if (el) return el.updateCartDrawer();
      };
    }
    if (!window.cartDrawerMoneyFormat) {
      window.cartDrawerMoneyFormat = (cents, format) => {
        const el = document.querySelector("shopify-cart-drawer");
        return el ? el.moneyFormat(cents, format) : String(cents);
      };
    }

    this.initialLineItemPrice();
  }

  disconnectedCallback() {
    if (this._globalsWired) {
      document.removeEventListener("click", this.onGlobalClick, true);
      document.removeEventListener("keyup", this.onGlobalKeyup);
      document.removeEventListener("submit", this.onGlobalSubmit, true);
      window.__shopifyCartDrawerGlobalsWired__ = false;
      this._globalsWired = false;
    }
  }

  moneyFormat(cents, format) {
    if (typeof cents === "string") cents = cents.replace(".", "");
    let value = "";
    const placeholderRegex = /\{\{\s*(\w+)\s*\}\}/;
    const formatString =
      format ||
      this.money_format ||
      this.querySelector("[data-money-format]")?.getAttribute(
        "data-money-format"
      ) ||
      "{{ amount }}";

    const def = (opt, d) => (typeof opt === "undefined" ? d : opt);
    function withDelims(number, precision, thousands, decimal) {
      precision = def(precision, 2);
      thousands = def(thousands, ",");
      decimal = def(decimal, ".");
      if (isNaN(number) || number == null) return 0;
      number = (number / 100.0).toFixed(precision);
      const parts = number.split(".");
      const dollars = parts[0].replace(
        /(\d)(?=(\d\d\d)+(?!\d))/g,
        "$1" + thousands
      );
      const cents = parts[1] ? decimal + parts[1] : "";
      return dollars + cents;
    }

    const token = (formatString.match(placeholderRegex) || [, "amount"])[1];
    switch (token) {
      case "amount":
        value = withDelims(cents, 2);
        break;
      case "amount_no_decimals":
        value = withDelims(cents, 0);
        break;
      case "amount_with_comma_separator":
        value = withDelims(cents, 2, ".", ",");
        break;
      case "amount_no_decimals_with_comma_separator":
        value = withDelims(cents, 0, ".", ",");
        break;
      default:
        value = withDelims(cents, 2);
    }
    return formatString.replace(placeholderRegex, value);
  }

  postJSON(url, data) {
    if (!window.axios)
      throw new Error("Axios not found. Load axios before this file.");
    return window.axios.post(url, data);
  }

  debounce(func, wait, immediate) {
    let t;
    return (...args) => {
      const later = () => {
        t = null;
        if (!immediate) func.apply(this, args);
      };
      const callNow = immediate && !t;
      clearTimeout(t);
      t = setTimeout(later, wait);
      if (callNow) func.apply(this, args);
    };
  }

  getFormatString() {
    return (
      this.querySelector(".cart_drawer_main [data-money-format]")?.getAttribute(
        "data-money-format"
      ) ||
      this.querySelector("[data-money-format]")?.getAttribute(
        "data-money-format"
      ) ||
      "{{ amount }}"
    );
  }

  readMinMax(input) {
    let min = 0;
    if (input.hasAttribute("min")) {
      const m = Number(input.getAttribute("min"));
      if (!isNaN(m)) min = m;
    }
    let max = Infinity;
    if (input.hasAttribute("max")) {
      const raw = input.getAttribute("max");
      if (raw !== null && raw !== "") {
        const mx = Number(raw);
        if (!isNaN(mx) && mx >= 0) max = mx;
      }
    }
    if (max < min) max = min;
    return { min, max };
  }

  parseIntSafe(v, fallback = 0) {
    const n = Number(v);
    return isNaN(n) ? fallback : Math.trunc(n);
  }

  clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  initDrawerBindings() {
    this.bindDelegatedListenersOnce();
    this.bindDirectDomListeners();
  }

  bindDelegatedListenersOnce() {
    if (this._delegatedBound) return;

    this.addEventListener("click", (e) => {
      const btn = e.target.closest(".quantity-counter-drawer button");
      if (!btn || !this.contains(btn)) return;

      const input = btn.parentElement?.querySelector("input");
      if (!input) return;

      const { min, max } = this.readMinMax(input);
      const isPlus = btn.classList.contains("input-number-increment");
      const row = btn.closest(".cart-item-drawer");
      const key = row?.getAttribute("data-key");
      if (!key) return;

      const current = this.parseIntSafe(input.value, min);
      const next = this.clamp(current + (isPlus ? 1 : -1), min, max);

      if (next === current) return;

      input.value = String(next);
      this.changeItemQuantity(key, next);
    });

    this.addEventListener("input", (e) => {
      const input = e.target.closest(".quantity-counter-drawer input");
      if (!input || !this.contains(input)) return;

      const row = input.closest(".cart-item-drawer");
      const key = row?.getAttribute("data-key");
      if (!key) return;

      const { min, max } = this.readMinMax(input);

      if (input.value === "") return;

      const val = this.clamp(this.parseIntSafe(input.value, min), min, max);
      if (String(val) !== input.value) input.value = String(val);
      this.changeItemQuantity(key, val);
    });

    this.addEventListener("click", (e) => {
      const remove = e.target.closest(".drawer-trash-item");
      if (!remove || !this.contains(remove)) return;
      e.preventDefault();

      const item = remove.closest(".cart-item-drawer");
      const key = item?.getAttribute("data-key");
      if (!key) return;

      this.postJSON("/cart/change.js", { id: key, quantity: 0 })
        .then((res) => {
          this.onCartResponse(res);
          if (res.data.items.length > 0 && item && item.isConnected)
            item.remove();
        })
        .catch((err) => console.error("Error updating quantity:", err));
    });

    this._delegatedBound = true;
  }

  bindDirectDomListeners() {
    const note = this.querySelector(
      ".cart_drawer_main [name='note'], [name='note']"
    );
    if (note) {
      if (!this.debouncedNoteHandler) {
        this.debouncedNoteHandler = this.debounce((val) => {
          this.postJSON("/cart/update.js", { note: val }).catch(console.error);
        }, 500);
      }
      note.onkeyup = (e) => this.debouncedNoteHandler(e.target.value);
    }

    const closeBtn = this.querySelector("#cartClose");
    if (closeBtn) closeBtn.onclick = () => this.close();
  }

  initialLineItemPrice() {
    const items = this.querySelectorAll(".cart-item-drawer");
    if (!items.length) return;
    items.forEach((item) => {
      const key = item.getAttribute("data-key");
      const input = item.querySelector(".quantity-counter-drawer input");
      if (!key || !input) return;
      const { min, max } = this.readMinMax(input);
      const qty = this.clamp(this.parseIntSafe(input.value, min), min, max);
      if (String(qty) !== input.value) input.value = String(qty);
      this.changeItemQuantity(key, qty);
    });
  }

  onGlobalClick(e) {
    const toggleBtn = e.target.closest(".cart_drawer_btn");
    if (toggleBtn) this.toggle();
  }

  onGlobalKeyup(e) {
    if (e.key === "Escape") this.close();
  }

  async onGlobalSubmit(e) {
    const form = e.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (!form.matches("form[action='/cart/add']")) return;

    e.preventDefault();

    const submitBtn =
      e.submitter ||
      form.querySelector(
        'button[type="submit"], .product-add, [data-add-to-cart]'
      );
    const labelEl = submitBtn
      ? submitBtn.querySelector(".text") || submitBtn
      : null;

    if (submitBtn) {
      submitBtn.setAttribute("aria-busy", "true");
      submitBtn.setAttribute("disabled", "disabled");
    }
    if (labelEl) labelEl.textContent = "Adding...";

    try {
      const fd = new FormData(form);
      await window.axios.post("/cart/add", fd);

      const { data: cart } = await window.axios.get("/cart.json");
      this.cartCountUpdate(cart.item_count);

      if (labelEl) labelEl.textContent = "Added to Cart!";
      setTimeout(() => {
        if (!submitBtn || !submitBtn.isConnected) return;
        if (labelEl) labelEl.textContent = "Add to Cart";
        submitBtn.removeAttribute("aria-busy");
        submitBtn.removeAttribute("disabled");
      }, 1500);

      await this.updateCartDrawer();
      this.bindDirectDomListeners();

      if (!form.closest("#quickView")) this.open();
    } catch (err) {
      console.error(err);
      if (labelEl) labelEl.textContent = "Try again";
      if (submitBtn) {
        submitBtn.removeAttribute("aria-busy");
        submitBtn.removeAttribute("disabled");
      }
    }
  }

  async updateCartDrawer() {
    let htmlStr = "";
    try {
      const r = await window.axios.get("/?section_id=cart-drawer");
      htmlStr = r.data;
    } catch {
      const r2 = await window.axios.get("/?sections=cart-drawer");
      htmlStr =
        typeof r2.data === "string" ? r2.data : r2.data?.["cart-drawer"] || "";
    }

    const temp = document.createElement("div");
    temp.innerHTML = htmlStr;

    const incoming = temp.querySelector("#cartDrawer");
    this.innerHTML = incoming ? incoming.innerHTML : temp.innerHTML;

    this.bindDirectDomListeners();
    this.refreshTotalsFromDOM();
  }

  changeItemQuantity(key, quantity) {
    return this.postJSON("/cart/change.js", { id: key, quantity })
      .then((res) => {
        const format = this.getFormatString();
        this.cartCountUpdate(res.data.item_count);

        const totalDiscount = this.moneyFormat(res.data.total_discount, format);
        const totalPrice = this.moneyFormat(res.data.total_price, format);
        const totalPriceEl = this.querySelector("#drawer-total-price");
        if (totalPriceEl) totalPriceEl.textContent = totalPrice;
        const totalDiscountEl = this.querySelector("#drawer-total-discount");
        if (totalDiscountEl) totalDiscountEl.textContent = totalDiscount;

        const item = res.data.items.find((i) => i.id === Number(key));
        if (item && item.quantity > 0) {
          const itemPrice = this.moneyFormat(item.final_line_price, format);
          const priceEl = this.querySelector(
            `[data-key="${key}"] .drawer_line_item_price`
          );
          if (priceEl) priceEl.textContent = itemPrice;
        } else {
          this.querySelector(`[data-key="${key}"]`)?.remove();
        }

        this.freeDeliveryDrawer(res.data.total_price, format);
        if (res.data.items.length === 0)
          this.showEmptyState(res.data.item_count);
      })
      .catch((err) => console.error("Error updating quantity:", err));
  }

  onCartResponse(res) {
    const data = res.data;
    const format = this.getFormatString();

    this.cartCountUpdate(data.item_count);

    if (data.items.length === 0) {
      this.showEmptyState(data.item_count);
      return;
    }

    const totalDiscount = this.moneyFormat(data.total_discount, format);
    const totalPrice = this.moneyFormat(data.total_price, format);
    const totalPriceEl = this.querySelector("#drawer-total-price");
    if (totalPriceEl) totalPriceEl.textContent = totalPrice;
    const totalDiscountEl = this.querySelector("#drawer-total-discount");
    if (totalDiscountEl) totalDiscountEl.textContent = totalDiscount;

    this.querySelector(".cart-drawer-empty")?.classList.remove(
      "drawer_empty_main"
    );
    this.freeDeliveryDrawer(data.total_price, format);
  }

  freeDeliveryDrawer(totalPrice, format) {
    const goal = this.querySelector(".cart-drawer-goal");
    if (!goal) return;

    const drawerFreeDel = Number(goal.getAttribute("data-free") || 0);
    const msg = goal.querySelector(".drawer-goal-msg");
    const progress = goal.querySelector("progress");
    if (!drawerFreeDel || !msg || !progress) return;

    if (totalPrice >= drawerFreeDel) {
      msg.innerHTML = "You've got free shipping";
      progress.value = Math.min(totalPrice, drawerFreeDel);
    } else {
      const diff = drawerFreeDel - totalPrice;
      msg.innerHTML = `You're only ${this.moneyFormat(
        diff,
        format
      )} away from free shipping.`;
      progress.value = totalPrice;
    }
  }

  refreshTotalsFromDOM() {}

  showEmptyState(count = 0) {
    this.querySelector(".cart-drawer-header")?.remove();
    this.querySelector(".cart-drawer-form")?.remove();

    this.cartCountUpdate(count);

    const empty = this.querySelector(".cart-drawer-empty");
    if (empty) {
      empty.style.display = "flex";
      empty.classList.add("drawer_empty_main");
    }
    document
      .querySelectorAll(".cart-icon-status")
      .forEach((i) => i.classList.add("hidden"));
  }
  open() {
    this.classList.add("cart_active");
    document.documentElement.style.overflow = "hidden";
  }
  close() {
    this.classList.remove("cart_active");
    document.documentElement.style.overflow = "auto";
  }
  toggle() {
    this.classList.contains("cart_active") ? this.close() : this.open();
  }

  cartCountUpdate(count) {
    document.querySelectorAll(".cart_count").forEach((el) => {
      if (count > 0) {
        if (count > 99) {
          el.textContent = "99+";
          el.style.setProperty("font-size", "12px", "important");
          el.style.width = "26px";
          el.style.height = "26px";
        } else {
          el.textContent = count;
          el.style.setProperty("font-size", "14px", "important");
          el.style.width = "22px";
          el.style.height = "22px";
        }
        el.classList.remove("hidden");
      } else {
        el.textContent = count;
        el.classList.add("hidden");
      }
    });
  }
}

if (!customElements.get("shopify-cart-drawer")) {
  customElements.define("shopify-cart-drawer", ShopifyCartDrawer);
}

(function upgradeCartDrawerRoot() {
  const root = document.getElementById("cartDrawer");
  if (!root) return;
  if (root.tagName.toLowerCase() === "shopify-cart-drawer") return;
  const wrapper = document.createElement("shopify-cart-drawer");
  for (const attr of Array.from(root.attributes)) {
    wrapper.setAttribute(attr.name, attr.value);
  }
  wrapper.innerHTML = root.innerHTML;
  root.replaceWith(wrapper);
})();
