  class CartSection extends HTMLElement {
    constructor() {
      super();
    }

    connectedCallback() {
      // scope to this section
      this.form = this.querySelector(".cart-form-main");

      this.initQuantityControls();
      this.initTrashItems();
      this.initCartNote();
      this.lineItemPrice();
    }

    initQuantityControls() {
      const cartBtns = this.querySelectorAll(".quantity-counter-main .button");
      const cartInputs = this.querySelectorAll(".quantity-input");

      cartInputs.forEach(input => {
        let maxMsg = document.createElement("small");
        maxMsg.textContent = "Max limit";
        input.parentElement.append(maxMsg);
        let key = input.closest(".cart-item-main").dataset.key;
        input.addEventListener("change", e => {
          this.changeItemQuantity(key, e.target.value);
        });
      });

      cartBtns.forEach(btn => {
        const input = btn.parentElement.querySelector(".quantity-input");
        btn.addEventListener("click", () => {
          const isPlus = btn.classList.contains("increase");
          const value = Number(input.value);
          let max = input.getAttribute("max");
          const key = btn.closest(".cart-item-main").dataset.key;

          if (isPlus) {
            let newValue = "";
            if (value < max) {
              newValue = value + 1;
            } else {
              input.parentElement.querySelector("small").style.opacity = "1";
              newValue = max;
            }
            input.value = newValue;
            this.changeItemQuantity(key, newValue);
          } else if (value > 0) {
            const newValue = value - 1;
            if (input.parentElement.querySelector("small")) {
              input.parentElement.querySelector("small").style.opacity = "0";
            }
            input.value = newValue;
            this.changeItemQuantity(key, newValue);
          }
        });
      });
    }

    initTrashItems() {
      this.querySelectorAll(".trash-item").forEach(remove => {
        remove.addEventListener("click", e => {
          e.preventDefault();
          const item = remove.closest(".cart-item-main");
          const key = item.dataset.key;

          axios.post("/cart/change.js", {
            id: key,
            quantity: 0
          }).then(res => {
            if (res.data.items.length === 0) {
              this.querySelector(".cart-header").remove();
              this.querySelector(".cart-form-main").remove();
              this.querySelector(".cart-empty").style.display = "flex";
            } else {
              this.updateCartUI(res);
              item.remove();
            }
          }).catch(error => {
            console.error("Error removing item:", error);
          });
        });
      });
    }

    initCartNote() {
      const note = this.querySelector(".cart-note");
      if (note) {
        note.addEventListener("keyup", this.debounce(e => {
          axios.post("/cart/update.js", { note: e.target.value });
        }, 500));
      }
    }

    changeItemQuantity(key, quantity) {
      axios.post("/cart/change.js", { id: key, quantity })
        .then(res => {
          if (res.data.items.length === 0) {
            this.querySelector(".cart-header").remove();
            this.querySelector(".cart-form-main").remove();
            this.querySelector(".cart-empty").style.display = "flex";
          } else {
            const item = res.data.items.find(i => i.id === Number(key));
            if (item && item.quantity > 0) {
              const itemPrice = newFormatMoney(item.final_line_price);
              this.querySelector(`[data-key="${key}"] .line_item_price`).textContent = itemPrice;
            } else {
              this.querySelector(`[data-key="${key}"]`).remove();
            }
            this.updateCartUI(res);
          }
        })
        .catch(err => console.error("Error updating qty:", err));
    }

    lineItemPrice() {
      this.querySelectorAll(".cart-item-main").forEach(item => {
        let key = item.dataset.key;
        let quantity = item.querySelector(".quantity-input").value;
        this.changeItemQuantity(key, quantity);
      });
    }

    updateCartUI(res) {
      const totalDiscount = newFormatMoney(res.data.total_discount);
      const totalPrice = newFormatMoney(res.data.total_price);
      this.querySelector(".total-price").textContent = totalPrice;
      this.querySelector(".total-discount").textContent = totalDiscount;
      this.querySelector(".original-total-price").textContent = newFormatMoney(res.data.original_total_price);
      this.freeDelivery(res.data.total_price);
    }

    freeDelivery(totalPrice) {
      const cartGoal = this.querySelector(".cart-goal");
      if (!cartGoal) return;
      const freeDel = cartGoal.dataset.free;
      const goalMsg = cartGoal.querySelector(".goal-msg");
      const goalProgress = cartGoal.querySelector("progress");

      if (totalPrice >= freeDel) {
        goalMsg.innerHTML = "You've got free shipping";
        goalProgress.value = totalPrice;
      } else {
        let goalDiff = freeDel - totalPrice;
        goalMsg.innerHTML = `You're only ${newFormatMoney(goalDiff)} away from free shipping.`;
        goalProgress.value = totalPrice;
      }
    }

    debounce(func, wait, immediate) {
      let timeout;
      return function () {
        let context = this, args = arguments;
        let later = function () {
          timeout = null;
          if (!immediate) func.apply(context, args);
        };
        let callNow = immediate && !timeout;
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
        if (callNow) func.apply(context, args);
      };
    }
  }

  if(!customElements.get("cart-section")){
    customElements.define("cart-section", CartSection);
  }
