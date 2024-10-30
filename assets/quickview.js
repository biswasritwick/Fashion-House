function quickMoneyFormat(cents, format) {
  if (typeof cents == "string") {
    cents = cents.replace(".", "");
  }
  let value = "";
  let placeholderRegex = /\{\{\s*(\w+)\s*\}\}/;
  let formatString = format || this.money_format;

  function defaultOption(opt, def) {
    return typeof opt == "undefined" ? def : opt;
  }

  function formatWithDelimiters(number, precision, thousands, decimal) {
    precision = defaultOption(precision, 2);
    thousands = defaultOption(thousands, ",");
    decimal = defaultOption(decimal, ".");

    if (isNaN(number) || number == null) {
      return 0;
    }

    number = (number / 100.0).toFixed(precision);

    let parts = number.split("."),
      dollars = parts[0].replace(/(\d)(?=(\d\d\d)+(?!\d))/g, "$1" + thousands),
      cents = parts[1] ? decimal + parts[1] : "";

    return dollars + cents;
  }

  switch (formatString.match(placeholderRegex)[1]) {
    case "amount":
      value = formatWithDelimiters(cents, 2);
      break;
    case "amount_no_decimals":
      value = formatWithDelimiters(cents, 0);
      break;
    case "amount_with_comma_separator":
      value = formatWithDelimiters(cents, 2, ".", ",");
      break;
    case "amount_no_decimals_with_comma_separator":
      value = formatWithDelimiters(cents, 0, ".", ",");
      break;
  }

  return formatString.replace(placeholderRegex, value);
}
async function quickviewOpen(bool) {
  return bool;
}

let btns = document.querySelectorAll(".quick_view_btn");
btns.forEach((btn) => {
  btn.addEventListener("click", async (e) => {
    let quickViewModal = document.querySelector("#quickView");
    let html = document.querySelector("html");
    let product = btn.getAttribute("data-handle");
    if (product) {
      await quickView(product);
      quickColorSwatch(btn)
      quickViewModal.classList.add("quickview_active");
    }

    if (quickViewModal.classList.contains("quickview_active")) {
      html.style.overflow = "hidden";
    }
  });
});

function quickColorSwatch(btn){
           let colorArr = [];
         let colorSwatches = btn.closest(".product_item_main").querySelectorAll(".item-color_value")
                      colorSwatches.forEach(swatch=>{
                        let color = swatch.getAttribute("data-color")
                        let val = swatch.getAttribute("data-val")
                        colorArr.push({
                          name:`${val}`,
                          colorVal: `${color}`
                        })
                      })
            if(colorArr.length > 0){             
                let quickview = document.querySelector("#quickView")
                if(quickview){
              let fields = quickview.querySelectorAll("fieldset")
              if(fields){
                fields.forEach(field=>{
                  if(field.querySelector("legend").textContent.includes("Color")){
                    field.querySelectorAll("input").forEach((input,index)=>{
                          let label = input.closest("li").querySelector(".color_input")
                          label.classList.add("color-active")
                          if(colorArr.length > 0){
                            let colorVal
                            if(colorArr[index] && colorArr[index].colorVal){
                              colorVal = colorArr[index].colorVal
                            }else{
                              colorVal = '#c4c4c4'
                            }
                            label.style.backgroundColor = `${colorVal}`
                          }
                         if(!colorArr[index] || !colorArr[index].colorVal){
                          label.classList.add("default_color")
                         }
                      })
                  }
                })
              }
            }                              
            }
}

let quickOpen = false;

async function quickView(product_handle) {
  const response = await fetch("/products/" + product_handle + ".js");
  const product = await response.json();

  quickOpen = true;
  let quickViewModal = document.querySelector("#quickView");
  let format = quickViewModal.getAttribute("data-money-quickview");
  quickViewModal.setAttribute("data-id", product.id);
  let form = quickViewModal.querySelector("form");
  let title = quickViewModal.querySelector(".product_title");
  let description = quickViewModal.querySelector(".product_description");
  let img = quickViewModal.querySelector(".product_image");
  let price = quickViewModal.querySelector(".product_price");
  let stock = quickViewModal.querySelector(".product_stock");
  let quantity = quickViewModal.querySelector("#quickview_quantity");
  let variantSelect = quickViewModal.querySelector(
    ".product_options select[name='id']"
  );
  let stockFull = document.querySelector("svg.in-stock-icon");
  let stockEmpty = document.querySelector("svg.sold-out-icon");

  let compareAtPrice = "";
  let optionsList = quickViewModal.querySelector(".product_options_list");
  form.setAttribute("id", `product_form_${product.id}`);
  let newTitle;
  if (product.title.length > 40) {
    newTitle = `${product.title.substring(0, 40)}...`;
  } else {
    newTitle = product.title;
  }
  title.setAttribute("href", product.url)
  title.innerText = newTitle
  quantity.setAttribute("max", 100);
  function removeTags(str) {
    if (str === null || str === "") return false;
    else str = str.toString();
    return str.replace(/(<([^>]+)>)/gi, "");
  }
  if (removeTags(product.description) != false) {
    description.parentElement.style.display = "block";
    description.innerText = removeTags(product.description);
  } else {
    description.parentElement.style.display = "none";
    description.innerText = "";
  }
  price.innerText = quickMoneyFormat(product.price, format);
  if (
    product.compare_at_price != product.price &&
    product.compare_at_price > 0
  ) {
    compareAtPrice = document.createElement("span");
    compareAtPrice.innerText = quickMoneyFormat(
      product.compare_at_price,
      format
    );
    compareAtPrice.setAttribute("class", "line-through opacity-70");
    price.prepend(compareAtPrice);
  }
  if (product.available == true) {
    stock.innerText = "In Stock";
    stockEmpty.style.display = "none";
    stockFull.style.display = "inline-block";
  } else {
    stock.innerText = "Out of Stock";
    stockEmpty.style.display = "inline-block";
    stockFull.style.display = "none";
  }
  let add = document.querySelector("#quickView .product-add");
  let buy = document.querySelector("#quickView .product-buy");
  if (product.available) {
    add.querySelector(".text").textContent = "Add to Cart";
    buy.querySelector(".text").textContent = "Buy Now";
    buy.disabled = false;
    add.disabled = false;
  } else {
    add.querySelector(".text").textContent = "Out of Stock";
    add.disabled = true;
    buy.querySelector(".text").textContent = "Out of Stock";
    buy.disabled = true;
  }
  variantSelect.innerHTML = "";
  product.variants.forEach((variant) => {
    let option = document.createElement("option");
    option.setAttribute("value", variant.id);
    option.innerHTML = `${variant.title} - ${quickMoneyFormat(
      variant.price,
      format
    )}`;
    variantSelect.append(option);
  });
  optionsList.innerHTML = "";
  product.options.forEach(option => {
    let field = document.createElement("fieldset")
    let title = document.createElement("legend")
    let optionVal = document.createElement("span")
    optionVal.classList.add("option_val")
    title.innerText = `${option.name}:`
    title.append(optionVal)
    let list = document.createElement("ul")
    option.values.forEach(value => {
        let listItem = document.createElement("li")
        listItem.innerHTML = `<div class="${option.name == "Color" ? "color_input radio_input" : "radio_input"}"><input type="radio" value="${value}" name="${option.name}" /><label><span class="val">${value}</span></label></div>`
        list.append(listItem)
    })
    field.append(title)
    field.append(list)
    optionsList.append(field)
})

document
.querySelectorAll("#quickview_options .product_options_list fieldset ul li:first-child").forEach(item=>{
  let radio = item.querySelector("input[type='radio']");
  radio.click();
  variantSelectUpdate(radio)
})

function variantSelectUpdate(radio){
  let selectedOptions = [];

        document
          .querySelectorAll("#quickview_options input[type='radio']:checked")
          .forEach((radio) => {
            selectedOptions.push(radio.value);
          });

        // Match Variant with Selections

        let matchedVariant = product.variants.find((variant) => {
          let pass = true;

          for (let i = 0; i < selectedOptions.length; i++) {
            if (selectedOptions.indexOf(variant.options[i]) === -1) {
              pass = false;
              break;
            }
          }

          return pass;
        });
        // Change Product Variant ID

        radio.closest("fieldset").querySelector(".option_val").innerText =
          radio.value;
        if (matchedVariant) {
          document.querySelector("#quickview_product_id").value =
            matchedVariant.id;

          document.querySelector("#quickview_variant_select").value =
            matchedVariant.id;
        }

        // Change Variant Image

        if (matchedVariant && matchedVariant.featured_image) {
          img.setAttribute("src", matchedVariant.featured_image.src);
          img.setAttribute("alt", matchedVariant.featured_image.alt);
        }
        if (matchedVariant) {
          let url = new URLParse(window.location.href, true);
          url.query.variant = matchedVariant.id;
          window.history.replaceState(null, null, url.toString());
        }

        // Product Price

        if (matchedVariant) {
          price.innerText = quickMoneyFormat(matchedVariant.price, format);
          if (matchedVariant.compare_at_price) {
            compareAtPrice.innerText = formatMoney(
              matchedVariant.compare_at_price,
              format
            );
          }
        }

        // Change Variant
        if (matchedVariant) {
          if (matchedVariant.available) {
            stock.innerText = "In Stock";
            stockEmpty.style.display = "none";
            stockFull.style.display = "inline-block";
            add.querySelector(".text").textContent = "Add to Cart";
            buy.querySelector(".text").textContent = "Buy Now";
            buy.disabled = false;
            add.disabled = false;
          } else {
            stock.innerText = "Out of Stock";
            stockEmpty.style.display = "inline-block";
            stockFull.style.display = "none";
            add.querySelector(".text").textContent = "Out of Stock";
            add.querySelector(".text").textContent = "Out of Stock";
            add.disabled = true;
            buy.querySelector(".text").textContent = "Out of Stock";
            buy.disabled = true;
          }
        } else {
          stock.innerText = "Out of Stock";
          add.querySelector(".text").textContent = "Out of Stock";
          add.disabled = true;
          buy.querySelector(".text").textContent = "Out of Stock";
          buy.disabled = true;
        }
}

  document
    .querySelectorAll("#quickview_options input[type='radio']")
    .forEach((radio) => {
      radio.addEventListener("change", () => {
        variantSelectUpdate(radio);
      });
    });
  document
    .querySelector("#quickView .product-buy")
    .addEventListener("click", (e) => {
      e.preventDefault();

      let form = document.querySelector("#quickView form");

      let input = document.createElement("input");
      input.value = "/checkout";
      input.type = "hidden";
      input.name = "return_to";

      form.appendChild(input);
      form.submit();
    });

  img.setAttribute("src", `${product.featured_image}`);
}

let modalClose = document.querySelector("#quickView .modal-close");
modalClose.addEventListener("click", (e) => {
  let quickViewModal = document.querySelector("#quickView");
  const html = document.querySelector("html");
  quickViewModal.classList.remove("quickview_active");
  quickOpen = false;

  html.style.overflow = "auto";
});

window.addEventListener("keyup", (e) => {
  let quickViewModal = document.querySelector("#quickView");
  const html = document.querySelector("html");
  if (
    e.key == "Escape" &&
    quickViewModal.classList.contains("quickview_active")
  ) {
    quickViewModal.classList.remove("quickview_active");
    html.style.overflow = "auto";
    quickOpen = false;
  }
});
