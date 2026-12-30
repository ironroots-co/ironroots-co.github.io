/* Iron Roots spreadsheet template cart. Plain JavaScript, no libraries.
   Reads /tracker-config.js (window.IR_TRACKERS). Turns each <div class="tk-order"> box into an
   "Add to cart" button and adds the same cart panel the stamp and card stores use (#ir-cart).
   Checkout uses PayPal's hosted cart (PayPal Payments Standard, cmd=_cart, upload=1) with the
   same PayPal Merchant ID the single "Buy with PayPal" buttons used, so a buyer can pay for
   one or more templates in one PayPal payment. Nothing is shipped: the files are
   emailed to the address on the buyer's PayPal account within one business day, as the pages say.
   The cart stays off, and the buttons keep saying "Ordering opens soon", unless
   CHECKOUT_ENABLED is true and a real PayPal Merchant ID is set. */
(function () {
  "use strict";
  var cfg = window.IR_TRACKERS;
  var boxes = document.querySelectorAll(".tk-order");
  if (!boxes.length) return;

  var PAYPAL_URL = "https://www.paypal.com/cgi-bin/webscr";
  var KEY = "ir-template-cart-v1";
  var MAIL = "antiqueohio003@outlook.com";

  function money(cents) { return "$" + (cents / 100).toFixed(2); }
  function priceCents(v) {
    var n = Number(v);
    return isFinite(n) && n > 0 ? Math.round(n * 100) : null;
  }
  function validMerchantId(s) {
    return typeof s === "string" && !/paste|placeholder|here/i.test(s) && /^[A-Za-z0-9]{8,32}$/.test(s);
  }
  var ready = !!(cfg && cfg.CHECKOUT_ENABLED === true && validMerchantId(cfg.PAYPAL_MERCHANT_ID));
  if (!ready) return; /* the page already shows "Ordering opens soon" */

  /* The templates and collector packs sold on these pages. Prices come from tracker-config.js. */
  var NAMES = {
    "TRK-RESELLER-PL": "Reseller Profit & Loss Tracker",
    "TRK-STAMP": "Stamp Collection Inventory & Value Tracker",
    "TRK-TCG": "TCG Card Collection & Grading Tracker",
    "TRK-TCG-PREP": "TCG Grading & Sale-Prep Pack",
    "TRK-STAMP-LEDGER": "Stamp Collector's Ledger"
  };
  var catalog = {};
  var order = [];
  Object.keys(NAMES).forEach(function (sku) {
    var cents = cfg.PRICES ? priceCents(cfg.PRICES[sku]) : null;
    if (cents === null) return;
    catalog[sku] = { sku: sku, name: NAMES[sku], cents: cents };
    order.push(sku);
  });
  /* Use the product name printed on this page when it is there. */
  Array.prototype.forEach.call(boxes, function (box) {
    var sku = box.getAttribute("data-sku");
    var name = box.getAttribute("data-name");
    if (!sku || !catalog[sku]) return;
    if (name) catalog[sku].name = name;
    var amountEl = box.querySelector(".pb-amount");
    if (amountEl) amountEl.textContent = money(catalog[sku].cents);
  });
  if (!order.length) return;

  function load() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(a) ? a.filter(function (k, n) { return typeof k === "string" && catalog[k] && a.indexOf(k) === n; }) : [];
    } catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }
  function subtotal(list) {
    return list.reduce(function (t, k) { return t + catalog[k].cents; }, 0);
  }

  /* Styles copied from the store cart so the panel looks the same. */
  var css = document.createElement("style");
  css.textContent = [
    "#ir-cart-btn{position:fixed;right:16px;bottom:16px;z-index:80;background:#1f4d45;color:#fff;border:0;border-radius:999px;padding:12px 18px;font:600 15px/1 Inter,system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.22);cursor:pointer}",
    "#ir-cart{position:fixed;inset:0;z-index:90;display:none}",
    "#ir-cart.open{display:block}",
    "#ir-cart .ir-back{position:absolute;inset:0;background:rgba(20,16,12,.45)}",
    "#ir-cart .ir-panel{position:absolute;top:0;right:0;height:100%;width:min(420px,100%);background:#fffdf8;color:#241c14;box-shadow:-8px 0 24px rgba(0,0,0,.18);display:flex;flex-direction:column}",
    "#ir-cart header{display:flex;justify-content:space-between;align-items:center;padding:16px 18px;border-bottom:1px solid #e4d8c4}",
    "#ir-cart header h2{margin:0;font-size:1.25rem}",
    "#ir-cart .ir-close{background:transparent;border:1px solid #cbbfae;border-radius:6px;padding:6px 10px;cursor:pointer}",
    "#ir-cart .ir-body{padding:14px 18px 24px;overflow:auto}",
    "#ir-cart ul{list-style:none;margin:0;padding:0}",
    "#ir-cart li{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #eee4d4}",
    "#ir-cart .ir-rm{background:none;border:0;color:#8a3b2a;cursor:pointer;text-decoration:underline;padding:0}",
    "#ir-cart .ir-row{display:flex;justify-content:space-between;margin:6px 0}",
    "#ir-cart .ir-total{font-size:1.08rem;border-top:1px solid #e4d8c4;padding-top:8px}",
    "#ir-cart .ir-note{font-size:.9rem;line-height:1.45;color:#3f3b32}",
    "#ir-cart .ir-checkout{display:block;width:100%;margin-top:12px;min-height:48px;background:#1f4d45;color:#fff;border:0;border-radius:6px;font:600 16px/1 Inter,system-ui,sans-serif;cursor:pointer}",
    "#ir-cart .ir-status{min-height:1.2em;font-size:.9rem}",
    ".tk-order .pb-btn.in-cart{background:#fff!important;color:#1f4d45!important;border:1px solid #1f4d45!important}"
  ].join("");
  document.head.appendChild(css);

  var btn = document.createElement("button");
  btn.type = "button";
  btn.id = "ir-cart-btn";
  btn.textContent = "Cart";
  document.body.appendChild(btn);

  var wrap = document.createElement("div");
  wrap.id = "ir-cart";
  wrap.setAttribute("aria-hidden", "true");
  wrap.innerHTML = '<div class="ir-back" data-close="1"></div><aside class="ir-panel" role="dialog" aria-modal="true" aria-labelledby="ir-cart-h"><header><h2 id="ir-cart-h">Your cart</h2><button type="button" class="ir-close" data-close="1">Close</button></header><div class="ir-body"><p id="ir-empty">Your cart is empty. Choose Add to cart beside a spreadsheet template.</p><ul id="ir-items"></ul><div id="ir-paybox" hidden><div class="ir-sum"><div class="ir-row"><span>Subtotal</span><strong id="ir-sub"></strong></div><div class="ir-row"><span id="ir-ship-label">Digital download, no shipping</span><strong id="ir-ship">$0.00</strong></div><div class="ir-row ir-total"><span>Total</span><strong id="ir-total"></strong></div></div><p class="ir-note">Nothing is shipped. After you pay with PayPal, Iron Roots emails your files to the address on your PayPal account within one business day. PayPal or card details are entered on PayPal, never on this site.</p><form id="ir-tpl-form" method="post"></form><p class="ir-note">Questions? Email <a href="mailto:' + MAIL + '">' + MAIL + '</a>.</p><p class="ir-status" id="ir-status" role="status" aria-live="polite"></p></div></div></aside>';
  document.body.appendChild(wrap);

  function openCart() { wrap.classList.add("open"); wrap.setAttribute("aria-hidden", "false"); draw(); }
  function closeCart() { wrap.classList.remove("open"); wrap.setAttribute("aria-hidden", "true"); }
  btn.addEventListener("click", openCart);
  wrap.addEventListener("click", function (e) { if (e.target && e.target.getAttribute("data-close")) closeCart(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCart(); });

  function hidden(form, name, value) {
    var i = document.createElement("input");
    i.type = "hidden"; i.name = name; i.value = value;
    form.appendChild(i);
  }
  function trackCart(name, keys) {
    try {
      if (location.hostname !== "ironroots-co.github.io" || typeof window.gtag !== "function" || window["ga-disable-G-EX2PV6FHRQ"]) return;
      var excluded = ["lot02", "ir-0661", "bag21-34"];
      var items = [];
      keys.forEach(function (k) {
        var p = catalog[k];
        if (!p || excluded.indexOf(String(k).trim().toLowerCase()) !== -1) return;
        if (p.sanctioned || p.websiteOnly || /sanction|website[\s_-]*only/i.test(p.name)) return;
        items.push({ item_id: k, item_name: String(p.name).replace(/\s*-IronRoots\s*$/i, "").slice(0, 100), price: p.cents / 100, quantity: 1, item_category: "digital tracker" });
      });
      if (!items.length) return;
      var referrer = "";
      try {
        var ref = new URL(document.referrer);
        if (ref.protocol === "https:" || ref.protocol === "http:") referrer = ref.origin + "/";
      } catch (e) {}
      window.gtag("event", name, {
        send_to: "G-EX2PV6FHRQ",
        currency: "USD",
        value: items.reduce(function (t, i) { return t + Math.round(i.price * 100); }, 0) / 100,
        items: items,
        page_location: location.origin + location.pathname,
        page_referrer: referrer
      });
    } catch (e) {}
  }

  function buildForm(list) {
    var form = document.getElementById("ir-tpl-form");
    form.innerHTML = "";
    form.setAttribute("action", PAYPAL_URL);
    var origin = window.location.origin;
    hidden(form, "cmd", "_cart");
    hidden(form, "upload", "1");
    hidden(form, "business", cfg.PAYPAL_MERCHANT_ID);
    list.forEach(function (k, n) {
      var p = catalog[k];
      hidden(form, "item_name_" + (n + 1), ("Iron Roots " + p.name + " (digital download, emailed after payment)").slice(0, 127));
      hidden(form, "item_number_" + (n + 1), p.sku);
      hidden(form, "amount_" + (n + 1), (p.cents / 100).toFixed(2));
      hidden(form, "quantity_" + (n + 1), "1");
    });
    hidden(form, "currency_code", "USD");
    hidden(form, "no_shipping", "1");
    hidden(form, "no_note", "1");
    hidden(form, "custom", ("DIGITAL-EMAIL | " + list.join(",")).slice(0, 255));
    hidden(form, "charset", "utf-8");
    hidden(form, "return", origin + (cfg.THANKS_PAGE_PATH || "/trackers/thank-you/"));
    hidden(form, "cancel_return", origin + window.location.pathname);
    hidden(form, "rm", "1");
    var b = document.createElement("button");
    b.type = "submit";
    b.className = "ir-checkout";
    b.textContent = "Check out with PayPal";
    form.appendChild(b);
    form.onsubmit = function () {
      trackCart("begin_checkout", list);
    };
  }

  function draw() {
    var list = load();
    btn.textContent = list.length ? "Cart (" + list.length + ")" : "Cart";
    var ul = document.getElementById("ir-items");
    ul.innerHTML = "";
    list.forEach(function (k) {
      var li = document.createElement("li");
      var left = document.createElement("div");
      var nm = document.createElement("div");
      nm.textContent = catalog[k].name;
      var sk = document.createElement("small");
      sk.textContent = k + " \u00b7 Digital download";
      left.appendChild(nm); left.appendChild(document.createElement("br")); left.appendChild(sk);
      var right = document.createElement("div");
      var pr = document.createElement("div");
      pr.textContent = money(catalog[k].cents);
      var rm = document.createElement("button");
      rm.type = "button"; rm.className = "ir-rm"; rm.textContent = "Remove";
      rm.setAttribute("aria-label", "Remove " + catalog[k].name);
      rm.addEventListener("click", function () { save(load().filter(function (x) { return x !== k; })); draw(); });
      right.appendChild(pr); right.appendChild(rm);
      li.appendChild(left); li.appendChild(right);
      ul.appendChild(li);
    });
    document.getElementById("ir-empty").hidden = list.length > 0;
    document.getElementById("ir-paybox").hidden = list.length === 0;
    if (list.length) {
      var sc = subtotal(list);
      document.getElementById("ir-sub").textContent = money(sc);
      document.getElementById("ir-total").textContent = money(sc);
      buildForm(list);
    }
    Array.prototype.forEach.call(boxes, function (box) {
      var b = box.querySelector(".pb-btn");
      var sku = box.getAttribute("data-sku");
      if (!b || !catalog[sku]) return;
      var inCart = list.indexOf(sku) !== -1;
      b.textContent = inCart ? "In cart \u00b7 View cart" : "Add to cart";
      b.classList.toggle("in-cart", inCart);
    });
  }

  Array.prototype.forEach.call(boxes, function (box) {
    var sku = box.getAttribute("data-sku");
    var b = box.querySelector(".pb-btn");
    var form = box.querySelector(".pb-form");
    if (!b || !catalog[sku]) return;
    if (form) { form.removeAttribute("action"); form.addEventListener("submit", function (e) { e.preventDefault(); }); }
    b.type = "button";
    b.disabled = false;
    b.removeAttribute("aria-disabled");
    b.addEventListener("click", function () {
      var list = load();
      if (list.indexOf(sku) === -1) { list.push(sku); save(list); trackCart("add_to_cart", [sku]); }
      draw();
      openCart();
    });
  });

  window.addEventListener("storage", function (e) { if (e.key === KEY) draw(); });
  draw();
})();
