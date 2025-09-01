let sellingPlanSelectors = document.querySelectorAll('[name="selling-plan"]');
sellingPlanSelectors.forEach(function (element, index) {
  element.addEventListener('change', function (e) {
    let data = {
      line: e.target.dataset.line,
      quantity: e.target.dataset.quantity,
      id: e.target.value,
    };
    fetch('/cart/change.js', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
      .then((response) => {
        // Refresh page, or re-render cart
      })
      .catch((error) => {
        console.error('Error:', error);
      });
  });
});


// Quantity Update
const cartBtns = document.querySelectorAll('.quantity-counter-main .button');
const cartInputs = document.querySelectorAll('#inventoryQuantityData');
let form = document.querySelector('.cart-form-main');
cartInputs.forEach(input => {
  let maxMsg = document.createElement("small")
  maxMsg.textContent = "Max limit"
  input.parentElement.append(maxMsg)
  let key = input.parentElement.closest(".cart-item-main").getAttribute("data-key")
  input.addEventListener("change", (e) => {
    changeItemQuantity(key, e.target.value)
  })
})

cartBtns.forEach((btn) => {
  const input = btn.parentElement.querySelector("input")

  btn.addEventListener('click', (e) => {
    const isPlus = btn.classList.contains("plus");
    const value = Number(input.value)
    let max = input.getAttribute("max")
    const key = btn.closest(".cart-item-main").getAttribute("data-key")

    if (isPlus) {
      let newValue = ""
      if (value < max) {
        newValue = value + 1
      } else {
        input.parentElement.querySelector("small").style.opacity = "1"
        newValue = max
      }
      input.value = newValue
      changeItemQuantity(key, newValue)
    } else if (value > 0) {
      const newValue = value - 1
      if (input.parentElement.querySelector("small")) {
        input.parentElement.querySelector("small").style.opacity = "0"
      }
      input.value = newValue
      changeItemQuantity(key, newValue)
    }
  });
});




let cartGoal = document.querySelector(".cart-goal")
let goalMsg = ""
let goalProgress = ""
let freeDel = ""
if (cartGoal) {
  freeDel = cartGoal.getAttribute("data-free")
  goalMsg = cartGoal.querySelector(".goal-msg")
  goalProgress = cartGoal.querySelector("progress")
}

document.querySelectorAll(".trash-item").forEach(remove => {
  remove.addEventListener("click", (e) => {
    e.preventDefault();
    const item = remove.closest(".cart-item-main")
    const key = item.getAttribute("data-key")

    axios.post("/cart/change.js", {
      id: key,
      quantity: 0
    }).then(res => {      
      if (res.data.items.length === 0) {
        document.querySelector(".cart-header").remove();
        document.querySelector(".cart-form-main").remove();
        document.querySelector(".cart-empty").style.display = "flex";
      } else {
        const format = document.querySelector("[data-money-format]").getAttribute("data-money-format")
        const itemsQuantity = res.data.item_count
        const itemsSubtotalPrice = newFormatMoney(res.data.items_subtotal_price)
        const totalDiscount = newFormatMoney(res.data.total_discount)
        const totalPrice = newFormatMoney(res.data.total_price)
        freeDelivery(res.data.total_price, format)
        document.querySelector("#total-price").textContent = totalPrice
        document.querySelector("#total-discount").textContent = totalDiscount
        document.querySelector('#original-total-price').textContent = newFormatMoney(res.data.original_total_price);

        if (document.querySelector("#discount-amount")) {
          document.querySelectorAll("#discount-amount li").forEach(listItem => {
            let itemTotalDiscountArray = []
            let discountTitle = listItem.getAttribute("data-title")
            const itemDiscounts = res.data.cart_level_discount_applications.filter(item => item.discount_application.title == discountTitle)
            itemDiscounts.forEach((discount, index) => {
              itemTotalDiscountArray.push(discount.discount_application.total_allocated_amount)
            })
            let itemTotalDiscountAmt = itemTotalDiscountArray.reduce((a, b) => a + b, 0)
            let itemTotalDiscount = newFormatMoney(itemTotalDiscountAmt)
            listItem.querySelector("span").textContent = itemTotalDiscount
          })
        }
        item.remove();
      }
    }).catch(error => {
      console.error('Error updating quantity:', error);
    });
  })
})

function freeDelivery(totalPrice, format) {
  if (cartGoal) {
    if (totalPrice >= freeDel) {
      goalMsg.innerHTML = "You've got free shipping"
      goalProgress.value = totalPrice
    } else {
      let goalDiff = freeDel - totalPrice
      goalMsg.innerHTML = `You're only ${newFormatMoney(goalDiff)} away from free shipping.`
      goalProgress.value = totalPrice
    }
  }
}

function debounce(func, wait, immediate) {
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
};

let note = document.querySelector("[name='note']")

if (note) {
  note.addEventListener("keyup", debounce((e) => {
    axios.post("/cart/update.js", {
      note: e.target.value
    })
  }, 500))

}

function changeItemQuantity(key, quantity) {
  axios.post("/cart/change.js", {
    id: key,
    quantity
  }).then(res => {
    if (res.data.items.length === 0) {
      document.querySelector(".cart-header").remove();
      document.querySelector(".cart-form-main").remove();
      document.querySelector(".cart-empty").style.display = "flex";
    } else {
      const format = document.querySelector("[data-money-format]").getAttribute("data-money-format")
      const totalDiscount = newFormatMoney(res.data.total_discount)
      const totalPrice = newFormatMoney(res.data.total_price)
      const item = res.data.items.find(item => item.id === Number(key))
      let itemPrice
   
        if(item && item.quantity > 0){
          itemPrice = newFormatMoney(item.final_line_price)
          document.querySelector(`[data-key="${key}"] .line_item_price`).textContent = itemPrice
        }else{
          document.querySelector(`[data-key="${key}"]`).remove()
        }
      freeDelivery(res.data.total_price, format)
      document.querySelector("#total-price").textContent = totalPrice
      document.querySelector("#total-discount").textContent = totalDiscount
      document.querySelector('#original-total-price').textContent = newFormatMoney(res.data.original_total_price);

      if (document.querySelector("#discount-amount")) {
        document.querySelectorAll("#discount-amount li").forEach(listItem => {
          let itemTotalDiscountArray = []
          let discountTitle = listItem.getAttribute("data-title")
          const itemDiscounts = res.data.cart_level_discount_applications.filter(item => item.discount_application.title == discountTitle)
          itemDiscounts.forEach((discount, index) => {
            itemTotalDiscountArray.push(discount.discount_application.total_allocated_amount)
          })
          let itemTotalDiscountAmt = itemTotalDiscountArray.reduce((a, b) => a + b, 0)
          let itemTotalDiscount = newFormatMoney(itemTotalDiscountAmt)
          listItem.querySelector("span").textContent = itemTotalDiscount
        })
      }

    }

  }).catch(error => {
    console.error('Error updating quantity:', error);
  });
}



function lineItemPrice() {

  let cartItems = document.querySelectorAll(".cart-item-main")

  cartItems.forEach(item => {
    let key = item.getAttribute("data-key")
    let quantity = item.querySelector(".quantity-counter-main input").value

    changeItemQuantity(key, quantity)

  })

}

lineItemPrice();




