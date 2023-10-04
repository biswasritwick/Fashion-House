function quickMoneyFormat(cents, format) {
    if (typeof cents == 'string') { cents = cents.replace('.',''); }
    let value = '';
    let placeholderRegex = /\{\{\s*(\w+)\s*\}\}/;
    let formatString = (format || this.money_format);
  
    function defaultOption(opt, def) {
       return (typeof opt == 'undefined' ? def : opt);
    }
  
    function formatWithDelimiters(number, precision, thousands, decimal) {
      precision = defaultOption(precision, 2);
      thousands = defaultOption(thousands, ',');
      decimal   = defaultOption(decimal, '.');
  
      if (isNaN(number) || number == null) { return 0; }
  
      number = (number/100.0).toFixed(precision);
  
      let parts   = number.split('.'),
          dollars = parts[0].replace(/(\d)(?=(\d\d\d)+(?!\d))/g, '$1' + thousands),
          cents   = parts[1] ? (decimal + parts[1]) : '';
  
      return dollars + cents;
    }
  
    switch(formatString.match(placeholderRegex)[1]) {
      case 'amount':
        value = formatWithDelimiters(cents, 2);
        break;
      case 'amount_no_decimals':
        value = formatWithDelimiters(cents, 0);
        break;
      case 'amount_with_comma_separator':
        value = formatWithDelimiters(cents, 2, '.', ',');
        break;
      case 'amount_no_decimals_with_comma_separator':
        value = formatWithDelimiters(cents, 0, '.', ',');
        break;
    }
  
    return formatString.replace(placeholderRegex, value);
  };

let btns = document.querySelectorAll(".quick_view_btn")
btns.forEach(btn=>{
    btn.addEventListener("click",(e)=>{
        let quickViewModal = document.querySelector("#quickView")
        let product = btn.getAttribute("data-handle")
        if(product){            
            quickViewModal.classList.add("quickview_active")
            quickView(product)
        }
    })
})

function quickView(product_handle){    
    jQuery.getJSON('/products/' + product_handle + '.js', function(product) {      
        
        let quickViewModal = document.querySelector("#quickView") 
        let format = quickViewModal.getAttribute("data-money-quickview")
        let form = quickViewModal.querySelector("form")
        let title = quickViewModal.querySelector(".product_title")
        let description = quickViewModal.querySelector(".product_description")
        let img = quickViewModal.querySelector(".product_image")
        let price = quickViewModal.querySelector(".product_price")
        let stock = quickViewModal.querySelector(".product_stock")
        let variantSelect = quickViewModal.querySelector(".product_options select[name='id']")
        let compareAtPrice = ""
        let optionsList = quickViewModal.querySelector(".product_options_list")      
        form.setAttribute("id",`product_form_${product.id}`)
        title.innerText = product.title
        description.innerText = product.description
        price.innerText = quickMoneyFormat(product.price,format)
        if(product.compare_at_price != product.price && product.compare_at_price > 0){
            compareAtPrice = document.createElement("span")
            compareAtPrice.innerText = quickMoneyFormat(product.compare_at_price,format)
            compareAtPrice.setAttribute("class","line-through opacity-70")
            price.prepend(compareAtPrice)
        }
        if(product.available == true){
            stock.innerText = "In Stock"
        }else{
            stock.innerText = "Out of Stock"            
        }
        let add = document.querySelector("#quickView .product-add");
        let buy = document.querySelector("#quickView .product-buy");
        if(product.available){
            add.querySelector(".text").textContent = "Add to Cart"
            buy.querySelector(".text").textContent = "Buy Now"               
            buy.disabled = false;
            add.disabled = false;
            }else{
            add.querySelector(".text").textContent = "Out of Stock"
            add.disabled = true;
            buy.querySelector(".text").textContent = "Out of Stock"
            buy.disabled = true;                
            }
        variantSelect.innerHTML = ""
        product.variants.forEach(variant=>{
            let option = document.createElement("option")
            option.setAttribute("value",variant.id)
            option.innerHTML = `${variant.title} - ${quickMoneyFormat(variant.price,format)}`
            variantSelect.append(option)
        })
            optionsList.innerHTML = ""
            product.options.forEach(option=>{
                let field = document.createElement("fieldset")
                let title = document.createElement("legend")
                let optionVal = document.createElement("span")
                optionVal.classList.add("option_val")
                title.innerText = `${option.name}:`
                title.append(optionVal)
                let list = document.createElement("ul")
                option.values.forEach(value=>{
                    let listItem = document.createElement("li")
                listItem.innerHTML = `<div class="${option.name == "Color" ? "color_input radio_input" : "radio_input"}"><input type="radio" value="${value}" name="${option.name}" /><label><span class="val">${value}</span></label></div>`
                list.append(listItem)
                })
                field.append(title)
                field.append(list)
                optionsList.append(field)
            })
            
            // Quantity Update

            let quantityBtns = quickViewModal.querySelectorAll(".quantity-counter button")

            quantityBtns.forEach(btn=>{
                btn.addEventListener("click",(e)=>{
                    let inputVal = btn.parentElement.querySelector("input")
                    let quantityVal = document.querySelector("#qv_quantity_count")
                    setTimeout(()=>{
                         quantityVal.textContent = inputVal.value;
                     },50)

                })
            })

            document.querySelectorAll("#quickview_options input[type='radio']").forEach(radio => {
                radio.addEventListener('change',()=>{
                
                let selectedOptions = [];
                
                document.querySelectorAll("#quickview_options input[type='radio']:checked").forEach(radio => {
                selectedOptions.push(radio.value)
                })
                
                // Match Variant with Selections
                
                let matchedVariant = product.variants.find(variant => {
                let pass = true
                
                for(let i = 0;i < selectedOptions.length;i++){
                if(selectedOptions.indexOf(variant.options[i]) === -1){
                pass = false;
                break
                }
                }
                
                return pass
                })
                // Change Product Variant ID
                                
                radio.closest("fieldset").querySelector(".option_val").innerText = radio.value

                document.querySelector("#quickview_product_id").value = matchedVariant.id;
                
                document.querySelector("#quickview_variant_select").value = matchedVariant.id;
                                
                // Change Variant Image
                
                if(matchedVariant.featured_image){
                img.setAttribute("src",matchedVariant.featured_image.src)
                img.setAttribute("alt",matchedVariant.featured_image.alt)                                        
                
                }
                
                let url = new URLParse(window.location.href,true)
                url.query.variant = matchedVariant.id;
                window.history.replaceState(null,null,url.toString());
                
                // Product Price
                
               
                price.innerText = quickMoneyFormat(matchedVariant.price,format);                
                
                compareAtPrice.innerText = formatMoney(matchedVariant.compare_at_price,format);                  
                
                // Change Variant                                
                
                if(matchedVariant.available){
                add.querySelector(".text").textContent = "Add to Cart"
                buy.querySelector(".text").textContent = "Buy Now"               
                buy.disabled = false;
                add.disabled = false;
                }else{
                add.querySelector(".text").textContent = "Out of Stock"
                add.disabled = true;
                buy.querySelector(".text").textContent = "Out of Stock"
                buy.disabled = true;                
                }
                
                })
                })
                document.querySelector("#quickView .product-buy").addEventListener("click",(e)=>{
                    e.preventDefault();
                    
                    let form = document.querySelector("#quickView form");
                    
                    let input = document.createElement("input")
                    input.value = "/checkout"
                    input.type = "hidden"
                    input.name = "return_to"
                    
                    form.appendChild(input)
                    form.submit();
                    })

        img.setAttribute("src",`${product.featured_image}`)
      } );
}

let modalClose = document.querySelector("#quickView .modal-close")
modalClose.addEventListener("click",(e)=>{
    let quickViewModal = document.querySelector("#quickView")
        quickViewModal.classList.remove("quickview_active")
})

window.addEventListener("keyup",(e)=>{
    let quickViewModal = document.querySelector("#quickView")
    if(e.key == "Escape" && quickViewModal.classList.contains("quickview_active")){
        quickViewModal.classList.remove("quickview_active")
    }
})
