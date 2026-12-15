/* Iron Roots digital tracker ordering. Plain JavaScript, no libraries.
   Reads /tracker-config.js (window.IR_TRACKERS) and turns each
   <div class="tk-order"> box into a PayPal "Buy Now" form. Nothing is sent
   anywhere until the buyer presses the button, and the button stays off
   unless CHECKOUT_ENABLED is true and a real PayPal Merchant ID is set.
   Same pattern as book-checkout.js. The files themselves are never on this
   site: after PayPal confirms payment they are emailed to the buyer. */
(function () {
  "use strict";
  var cfg = window.IR_TRACKERS;
  var boxes = document.querySelectorAll(".tk-order");
  if (!boxes.length) return;

  var PAYPAL_URL = "https://www.paypal.com/cgi-bin/webscr";

  function money(v) {
    var n = Number(v);
    return isFinite(n) && n >= 0 ? n.toFixed(2) : null;
  }
  function validMerchantId(s) {
    /* Letters and digits only, so an email address or the placeholder is rejected. */
    return typeof s === "string" && !/paste|placeholder|here/i.test(s) &&
      /^[A-Za-z0-9]{8,32}$/.test(s);
  }
  function hidden(form, name, value) {
    var i = document.createElement("input");
    i.type = "hidden"; i.name = name; i.value = value;
    form.appendChild(i);
  }

  var ready = !!(cfg && cfg.CHECKOUT_ENABLED === true && validMerchantId(cfg.PAYPAL_MERCHANT_ID));
  if (!ready) return; /* the page already shows "Ordering opens soon" */

  var origin = window.location.origin;
  var thanks = origin + (cfg.THANKS_PAGE_PATH || "/trackers/thank-you/");

  Array.prototype.forEach.call(boxes, function (box) {
    var sku = box.getAttribute("data-sku");
    var name = box.getAttribute("data-name");
    var form = box.querySelector(".pb-form");
    var btn = box.querySelector(".pb-btn");
    var amountEl = box.querySelector(".pb-amount");
    var price = cfg.PRICES ? money(cfg.PRICES[sku]) : null;
    if (!sku || !name || !form || !btn || price === null || Number(price) <= 0) return;

    if (amountEl) amountEl.textContent = "$" + price;

    /* This text shows up in PayPal's email to the store and on the buyer's receipt. */
    var itemName = "Iron Roots " + name + " (digital download, emailed after payment)";
    var back = origin + window.location.pathname;

    form.setAttribute("action", PAYPAL_URL);
    form.setAttribute("method", "post");
    hidden(form, "cmd", "_xclick");
    hidden(form, "business", cfg.PAYPAL_MERCHANT_ID);
    hidden(form, "item_name", itemName.slice(0, 127));
    hidden(form, "item_number", sku);
    hidden(form, "amount", price);
    hidden(form, "currency_code", "USD");
    hidden(form, "quantity", "1");
    hidden(form, "no_shipping", "1"); /* 1 = do not ask for a shipping address: nothing is mailed */
    hidden(form, "no_note", "1");
    hidden(form, "custom", "DIGITAL-EMAIL | " + sku);
    hidden(form, "charset", "utf-8");
    hidden(form, "return", thanks);
    hidden(form, "cancel_return", back);
    hidden(form, "rm", "1");

    form.addEventListener("submit", function () {
      if (typeof gtag === "function") {
        gtag("event", "begin_checkout", {
          currency: "USD", value: Number(price),
          items: [{ item_id: sku, item_name: name, price: Number(price), quantity: 1, item_category: "digital tracker" }]
        });
      }
    });

    btn.type = "submit";
    btn.disabled = false;
    btn.removeAttribute("aria-disabled");
    btn.textContent = "Buy with PayPal";
  });
})();
