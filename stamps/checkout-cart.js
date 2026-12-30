/* Iron Roots cart + PayPal checkout overlay.
   STRIPE_ENABLED = false. Add Stripe as a primary button only after Stripe is connected. */
/*
   Uses the existing on-site order list. Sanctioned stamps never enter PayPal checkout. */
(function () {
  var API = "https://ironroots-checkout.ironroots-co.workers.dev";
  var CLIENT = "BAAgZwxdFK_V0gS6S3cwhbzVnAQHhvMajIMLnIG5Q_ohu3BfEX_us7e01V1v_6Q76PR-WNTm06DeNThaXg";
  var MAIL = "antiqueohio003@outlook.com";
  var SANCTIONED = { "Lot02": 1, "IR-0661": 1, "bag21-34": 1 };
  var site = document.documentElement.getAttribute("data-ir-store") || "";
  if (site !== "cards" && site !== "stamps") return;

  var githubStamps = site === "stamps" && !document.getElementById("inventory-data");
  var LIST_KEY = site === "cards" ? "ironroots-card-list-v1" : (githubStamps ? "ir-stamp-list" : "ironroots-stamp-list-v1");
  var byId = {};
  function indexRows(DATA) {
    byId = {};
    DATA.forEach(function (r, i) {
      if (site === "cards") {
        var key = r.Item ? "i" + r.Item : "n" + i;
        byId[key] = r;
      } else if (githubStamps) {
        byId[r.sku] = r;
      } else {
        byId[r.SKU] = r;
      }
    });
  }
  function startWith(DATA) {
    indexRows(DATA);
    boot();
    try { window.dispatchEvent(new Event("ir-cart-analytics-ready")); } catch (e) {}
  }

  function money(n) { return "$" + (Math.round(n * 100) / 100).toFixed(2); }
  function priceOf(r) {
    var raw = site === "cards" ? r.Price : (githubStamps ? r.price : r["Price (USD)"]);
    var n = parseFloat(raw);
    return Number.isFinite(n) ? n : 0;
  }
  function titleOf(r) {
    if (site === "cards") return [r.Name || "Card", r.Number || "", r.Set || ""].filter(Boolean).join(" ");
    if (githubStamps) return String(r.title || r.sku || "Stamp").replace(/\s*-IronRoots\s*$/i, "");
    return String(r.Title || r.SKU || "Stamp").replace(/\s*-IronRoots\s*$/i, "");
  }
  function skuOf(r, key) {
    if (site === "cards") return (r.SKU || "").trim() || key;
    if (githubStamps) return r.sku || key;
    return r.SKU || key;
  }
  function apiId(key) {
    if (site === "cards") return key.indexOf("i") === 0 ? key.slice(1) : key;
    return key;
  }
  function isSanctioned(key) {
    if (site !== "stamps") return false;
    var r = byId[key] || {};
    return !!SANCTIONED[r.SKU || r.sku || key];
  }
  /* Production-only cart analytics. Product data only; analytics failures never affect checkout. */
  var analyticsCatalogExcluded = [];
  function analyticsNorm(v) { return String(v == null ? "" : v).trim().toLowerCase(); }
  function analyticsOn(v) {
    if (v === true || v === 1) return true;
    if (typeof v === "string") return !!v.trim() && !/^(false|0|no|n|none|off)$/i.test(v.trim());
    return false;
  }
  function analyticsExcluded(key, r) {
    var excluded = ["lot02", "ir-0661", "bag21-34"].concat(analyticsCatalogExcluded);
    try {
      document.querySelectorAll("#website-only .cat-sku").forEach(function (n) { excluded.push(analyticsNorm(n.textContent)); });
    } catch (e) { return true; }
    r = r || {};
    var ids = [key, r.sku, r.SKU, r.id];
    for (var i = 0; i < ids.length; i++) {
      if (ids[i] != null && excluded.indexOf(analyticsNorm(ids[i])) !== -1) return true;
    }
    var text = analyticsNorm([r.title, r.Title, r.Name, r.name, r.channel, r.Channel, r["Channel_Flag"], r["Platform(s)"], r.platform, r.status, r.notes, r.note].filter(function (v) { return v != null; }).join(" "));
    if (/sanction|website[\s_-]*only|own websites only/.test(text)) return true;
    for (var field in r) {
      if (!Object.prototype.hasOwnProperty.call(r, field)) continue;
      var f = field.toLowerCase().replace(/[\s_-]/g, "");
      if (/sanction|websiteonly|directorderonly|emailonly|excludefromanalytics|noanalytics|donottrack/.test(f) && analyticsOn(r[field])) return true;
    }
    return false;
  }
  window.irAnalyticsExcluded = function (key, r) {
    try { return analyticsExcluded(key, r); } catch (e) { return true; }
  };
  function analyticsEvent(name, items) {
    try {
      if (location.hostname !== "ironroots-co.github.io" || !items.length || typeof window.gtag !== "function") return;
      if (window["ga-disable-G-EX2PV6FHRQ"]) return;
      var cents = items.reduce(function (t, i) { return t + Math.round(i.price * 100); }, 0);
      var referrer = "";
      try {
        if (document.referrer) {
          var ref = new URL(document.referrer);
          if (ref.protocol === "https:" || ref.protocol === "http:") referrer = ref.origin + "/";
        }
      } catch (e) {}
      window.gtag("event", name, {
        send_to: "G-EX2PV6FHRQ",
        currency: "USD",
        value: cents / 100,
        items: items.slice(0, 200),
        page_location: location.origin + location.pathname,
        page_referrer: referrer
      });
    } catch (e) {}
  }
  function analyticsItem(key) {
    var r = byId[key];
    if (!r || isSanctioned(key) || analyticsExcluded(key, r)) return null;
    var price = priceOf(r);
    if (!Number.isFinite(price) || price <= 0) return null;
    var id = String(skuOf(r, key)), name = String(titleOf(r)).replace(/\s*-IronRoots\s*$/i, "");
    if (/@/.test(id + " " + name)) return null;
    return {
      item_id: id,
      item_name: name.slice(0, 100),
      item_category: site === "cards" ? "Trading cards" : "Stamps",
      price: Math.round(price * 100) / 100,
      quantity: 1
    };
  }

  function loadList() {
    try {
      var a = JSON.parse(localStorage.getItem(LIST_KEY));
      return Array.isArray(a) ? a.filter(function (k, n) { return typeof k === "string" && a.indexOf(k) === n && byId[k]; }) : [];
    } catch (e) { return []; }
  }
  function saveList(list) {
    try { localStorage.setItem(LIST_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function subtotalCents(payable) {
    return payable.reduce(function (t, k) { return t + Math.round(priceOf(byId[k]) * 100); }, 0);
  }

  function shippingFor(payable) {
    if (!payable.length) return { cents: 0, label: "" };
    if ((site === "cards" || site === "stamps") && subtotalCents(payable) > 3500) {
      var trackedFree = site === "cards" && payable.some(function (k) { return priceOf(byId[k]) >= 20; });
      return { cents: 0, label: trackedFree ? "Free tracked shipping" : "Free shipping" };
    }
    if (site === "stamps") return { cents: 100, label: "Buyer-paid envelope shipping" };
    var tracked = payable.some(function (k) { return priceOf(byId[k]) >= 20; });
    if (tracked) return { cents: 699, label: "Buyer-paid tracked shipping" };
    return { cents: 125, label: "Buyer-paid envelope shipping" };
  }

  function boot() {
    var css = document.createElement("style");
  css.textContent = [
    "#ir-cart-btn{position:fixed;right:16px;bottom:16px;z-index:40;background:#1F6F70;color:#fff;border:0;border-radius:999px;padding:12px 16px;font:600 15px/1.2 'Source Sans 3',Segoe UI,Helvetica,Arial,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.18);cursor:pointer}",
    "#ir-cart-btn[hidden]{display:none}",
    "body .sl-bar ~ #ir-cart-btn,#ir-cart-btn{bottom:78px}",
    "#ir-cart{position:fixed;inset:0;z-index:50;display:none}",
    "#ir-cart.open{display:block}",
    "#ir-cart .ir-back{position:absolute;inset:0;background:rgba(20,18,14,.45)}",
    "#ir-cart .ir-panel{position:absolute;top:0;right:0;height:100%;width:min(420px,100%);background:#fffdf8;color:#1E1E1E;box-shadow:-8px 0 24px rgba(0,0,0,.18);display:flex;flex-direction:column}",
    "#ir-cart header{display:flex;justify-content:space-between;align-items:center;padding:16px 18px;border-bottom:1px solid #ddd2b8;background:#F3EAD7}",
    "#ir-cart h2{margin:0;font-size:1.25rem}",
    "#ir-cart .ir-close{border:1px solid #1F6F70;background:#fff;color:#154f50;border-radius:8px;padding:6px 10px;cursor:pointer}",
    "#ir-cart .ir-body{padding:14px 18px 24px;overflow:auto;flex:1}",
    "#ir-cart ul{list-style:none;margin:0;padding:0}",
    "#ir-cart li{display:grid;grid-template-columns:1fr auto;gap:6px 10px;padding:10px 0;border-bottom:1px solid #efe4cd}",
    "#ir-cart .ir-name{font-weight:600}",
    "#ir-cart .ir-meta{display:block;color:#5c5852;font-size:.86rem;font-weight:400}",
    "#ir-cart .ir-rm{border:0;background:transparent;color:#154f50;text-decoration:underline;cursor:pointer;padding:0}",
    "#ir-cart .ir-sum{margin-top:14px;display:grid;gap:6px}",
    "#ir-cart .ir-row{display:flex;justify-content:space-between;gap:12px}",
    "#ir-cart .ir-total{font-weight:700;border-top:1px solid #ddd2b8;padding-top:8px}",
    "#ir-cart .ir-note{color:#5c5852;font-size:.9rem}",
    "#ir-cart .ir-free-note{margin:2px 0;padding:8px 10px;background:#F3EAD7;border-radius:6px;color:#3f3b32;font-size:.9rem;line-height:1.45}",
    "#ir-paypal{margin-top:12px;min-height:48px}",
    "#ir-cart .ir-status{min-height:1.2em}",
    "#ir-sanction{margin-top:14px;padding:12px;border:1px solid #C9A13B;background:#F3EAD7;border-radius:10px}",
    "#ir-sanction a{color:#154f50}",
    "#ir-alt-btn{display:block;width:100%;margin-top:12px;background:#fff;color:#154f50;border:1px solid #1F6F70;border-radius:8px;padding:11px 12px;font:600 15px/1.3 'Source Sans 3',Segoe UI,Helvetica,Arial,sans-serif;cursor:pointer}",
    "#ir-alt{margin-top:12px;padding:12px;border:1px solid #ddd2b8;background:#F3EAD7;border-radius:10px}",
    "#ir-alt h3{margin:0 0 8px;font-size:1.05rem}",
    "#ir-alt pre{white-space:pre-wrap;background:#fffdf8;border:1px solid #ddd2b8;border-radius:8px;padding:8px;font:13px/1.4 ui-monospace,Consolas,monospace;max-height:180px;overflow:auto}",
    "#ir-alt .ir-alt-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}",
    "#ir-alt a,#ir-alt button{border:1px solid #1F6F70;background:#fff;color:#154f50;border-radius:8px;padding:8px 10px;text-decoration:none;cursor:pointer;font:600 14px/1.2 'Source Sans 3',Segoe UI,Helvetica,Arial,sans-serif}",
    "#ir-sanction .ir-alt-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}",
    "#ir-sanction button{border:1px solid #1F6F70;background:#fff;color:#154f50;border-radius:8px;padding:8px 10px;cursor:pointer}",
    "#ir-help{margin-top:14px;border-top:1px solid #efe4cd;padding-top:8px;color:#5c5852;font-size:.92rem}",
    "#ir-help summary{cursor:pointer;color:#5c5852;font-weight:600}",
    "#ir-help #ir-alt{margin-top:8px}",
    "#ir-stripe-slot[hidden]{display:none}",
    "@media (max-width:480px){#ir-cart-btn{right:10px;bottom:10px;padding:11px 14px}}"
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
  wrap.innerHTML = '<div class="ir-back" data-close="1"></div><aside class="ir-panel" role="dialog" aria-modal="true" aria-labelledby="ir-cart-h"><header><h2 id="ir-cart-h">Your cart</h2><button type="button" class="ir-close" data-close="1">Close</button></header><div class="ir-body"><p id="ir-empty">Your cart is empty. Choose Add to list beside an item.</p><ul id="ir-items"></ul><div id="ir-paybox" hidden><div class="ir-sum"><div class="ir-row"><span>Subtotal</span><strong id="ir-sub"></strong></div><p class="ir-free-note" id="ir-free-note" aria-live="polite">Free shipping on card &amp; stamp orders over $35.</p><div class="ir-row"><span id="ir-ship-label">Buyer-paid shipping</span><strong id="ir-ship"></strong></div><div class="ir-row ir-total"><span>Total</span><strong id="ir-total"></strong></div></div><p class="ir-note">Free shipping on card &amp; stamp orders over $35. Any shipping charge is included in the total. PayPal checkout collects your shipping address. US addresses only. Card payments are entered in PayPal.</p><div id="ir-paypal"></div><!-- Stripe checkout slot: leave empty until Stripe is connected. Do not render a Stripe button before then. --><div id="ir-stripe-slot" hidden data-stripe-ready="false"></div><details id="ir-help"><summary>Payment help / other payment options</summary><div id="ir-alt"><p><strong>Don&#39;t have PayPal or Venmo? Request another payment method (must be approved)</strong></p><p>Email this itemized cart and subtotal to antiqueohio003@outlook.com to request an approved payment code or link. Any alternate payment method, such as Zelle or another direct method, must be approved by Iron Roots before the order is confirmed or shipped. Buyer pays shipping on orders of $35 or less. Free shipping on card &amp; stamp orders over $35.</p><pre id="ir-alt-text"></pre><div class="ir-alt-actions"><a id="ir-alt-mail" href="mailto:antiqueohio003@outlook.com">Email this cart</a><button type="button" id="ir-alt-copy">Copy list</button></div><p class="ir-status" id="ir-alt-status" role="status" aria-live="polite"></p></div></details><p class="ir-status" id="ir-status" role="status" aria-live="polite"></p></div><div id="ir-sanction" hidden></div><div id="ir-thanks" hidden></div></div></aside>';
  document.body.appendChild(wrap);

  var rendered = false;
  var sdkLoading = null;
  var pendingSanctioned = null;
  var altOpen = false;

  function openCart() {
    wrap.classList.add("open");
    wrap.setAttribute("aria-hidden", "false");
    draw();
  }
  function closeCart() {
    wrap.classList.remove("open");
    wrap.setAttribute("aria-hidden", "true");
  }
  btn.addEventListener("click", openCart);
  wrap.addEventListener("click", function (e) {
    if (e.target && e.target.getAttribute("data-close")) closeCart();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCart(); });

  function say(msg) { document.getElementById("ir-status").textContent = msg || ""; }

  function markSanctionedButtons() {
    if (site !== "stamps") return;
    document.querySelectorAll("button.add-list").forEach(function (b) {
      var sku = b.dataset.sku;
      if (!SANCTIONED[sku]) return;
      b.dataset.sanctioned = "1";
      if (b.textContent !== "Order by email") b.textContent = "Order by email";
      b.setAttribute("aria-label", "Order by email, SKU " + sku + ". Website-only stamp, not available with PayPal.");
      b.classList.remove("in-list");
    });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button.add-list");
    if (!b || site !== "stamps" || !SANCTIONED[b.dataset.sku]) return;
    e.preventDefault();
    e.stopPropagation();
    var sku = b.dataset.sku;
    pendingSanctioned = sku;
    openCart();
  }, true);

  function removeKey(key) {
    var btnRm = null;
    var rmSel = githubStamps ? "button.sl-rm" : "button.ol-rm";
    document.querySelectorAll(rmSel).forEach(function (b) {
      var id = site === "cards" ? b.dataset.key : b.dataset.sku;
      if (id === key) btnRm = b;
    });
    if (btnRm) btnRm.click();
    else saveList(loadList().filter(function (k) { return k !== key; }));
    draw();
  }


  function cartLines(keys) {
    return keys.map(function (k) {
      var r = byId[k];
      return titleOf(r) + " | SKU: " + skuOf(r, k) + " | Qty 1 | " + money(priceOf(r));
    });
  }
  function altMessage(keys) {
    var sub = keys.reduce(function (sum, k) { return sum + priceOf(byId[k]); }, 0);
    var lines = cartLines(keys);
    return "Hello Iron Roots,\r\n\r\nI would like to request another payment method for this cart. I understand any alternate payment method, such as Zelle or another direct method, must be approved by Iron Roots before the order is confirmed or shipped.\r\n\r\n" + lines.join("\r\n") + "\r\n\r\nSubtotal: " + money(sub) + " " + (shippingFor(keys).cents === 0 && keys.length ? "(free shipping)" : "(plus " + money(shippingFor(keys).cents / 100) + " shipping)") + "\r\n\r\nShip to (ZIP code or country): ";
  }
  function fillAlt(keys) {
    var text = altMessage(keys).replace(/\r\n/g, "\n");
    document.getElementById("ir-alt-text").textContent = text;
    var subj = encodeURIComponent("Payment method request: " + keys.length + (site === "cards" ? " card" : " stamp") + (keys.length === 1 ? "" : "s"));
    document.getElementById("ir-alt-mail").href = "mailto:" + MAIL + "?subject=" + subj + "&body=" + encodeURIComponent(altMessage(keys));
  }
  document.getElementById("ir-help").addEventListener("toggle", function () {
    altOpen = document.getElementById("ir-help").open;
    if (altOpen) draw();
  });
  document.getElementById("ir-alt-copy").addEventListener("click", function () {
    var text = document.getElementById("ir-alt-text").textContent;
    var status = document.getElementById("ir-alt-status");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { status.textContent = "List copied."; }).catch(function () { status.textContent = "Copy the list above and email it to " + MAIL + "."; });
    } else {
      status.textContent = "Copy the list above and email it to " + MAIL + ".";
    }
  });

  function draw() {
    markSanctionedButtons();
    var list = loadList();
    var sanctioned = list.filter(isSanctioned);
    if (sanctioned.length) {
      list = list.filter(function (k) { return !isSanctioned(k); });
      saveList(list);
    }
    var payable = list.filter(function (k) { return priceOf(byId[k]) > 0; });
    btn.textContent = payable.length ? "Cart (" + payable.length + ")" : "Cart";

    var ul = document.getElementById("ir-items");
    ul.textContent = "";
    payable.forEach(function (k) {
      var r = byId[k];
      var li = document.createElement("li");
      var left = document.createElement("div");
      var nm = document.createElement("span");
      nm.className = "ir-name";
      nm.textContent = titleOf(r);
      var meta = document.createElement("span");
      meta.className = "ir-meta";
      meta.textContent = "SKU: " + skuOf(r, k) + " · Qty 1";
      left.appendChild(nm);
      left.appendChild(meta);
      var right = document.createElement("div");
      var pr = document.createElement("div");
      pr.textContent = money(priceOf(r));
      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "ir-rm";
      rm.textContent = "Remove";
      rm.addEventListener("click", function () { removeKey(k); });
      right.appendChild(pr);
      right.appendChild(rm);
      li.appendChild(left);
      li.appendChild(right);
      ul.appendChild(li);
    });

    document.getElementById("ir-empty").hidden = payable.length > 0;
    document.getElementById("ir-paybox").hidden = payable.length === 0;
    var sub = payable.reduce(function (t, k) { return t + priceOf(byId[k]); }, 0);
    var ship = shippingFor(payable);
    document.getElementById("ir-sub").textContent = money(sub);
    document.getElementById("ir-ship").textContent = money(ship.cents / 100);
    document.getElementById("ir-ship-label").textContent = ship.label || "Buyer-paid shipping";
    document.getElementById("ir-total").textContent = money(sub + ship.cents / 100);
    var sc = subtotalCents(payable);
    var freeNote = "Free shipping on card & stamp orders over $35.";
    if (sc < 3500) freeNote += " Add " + money((3500 - sc) / 100) + " more for free shipping.";
    else if (sc === 3500) freeNote += " This order is $35.00; shipping is free above $35.";
    else freeNote = "Free shipping on card & stamp orders over $35. This order ships free.";
    document.getElementById("ir-free-note").textContent = freeNote;

    var help = document.getElementById("ir-help");
    if (help) {
      help.hidden = payable.length === 0;
      if (payable.length) fillAlt(payable);
    }

    if (pendingSanctioned && sanctioned.indexOf(pendingSanctioned) === -1) sanctioned.push(pendingSanctioned);
    var box = document.getElementById("ir-sanction");
    if (sanctioned.length) {
      box.hidden = false;
      box.innerHTML = "";
      var p = document.createElement("p");
      p.textContent = "Website-only stamps cannot be paid with PayPal or Venmo. Order by email. Any alternate payment method, such as Zelle or another direct method, must be approved by Iron Roots before the order is confirmed or shipped. Please include only the SKU in the payment memo. Buyer pays shipping.";
      box.appendChild(p);
      sanctioned.forEach(function (k) {
        var a = document.createElement("a");
        var sku = (byId[k] && byId[k].SKU) || k;
        a.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("Website-only stamp order " + sku) + "&body=" + encodeURIComponent("Hello Iron Roots,\r\n\r\nI would like to order this website-only stamp.\r\n\r\nSKU: " + sku + "\r\n\r\nPlease include only the SKU in the payment memo.");
        a.textContent = "Email order for SKU " + sku;
        box.appendChild(a);
        box.appendChild(document.createElement("br"));
      });
    } else {
      box.hidden = true;
      box.textContent = "";
    }

    if (payable.length) mountButtons(payable);
    else {
      var pp = document.getElementById("ir-paypal");
      pp.innerHTML = "";
      rendered = false;
    }
  }

  function sdk() {
    if (sdkLoading) return sdkLoading;
    sdkLoading = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = "https://www.paypal.com/sdk/js?client-id=" + encodeURIComponent(CLIENT) + "&currency=USD&intent=capture&components=buttons&enable-funding=venmo,card&disable-funding=paylater";
      s.async = true;
      s.onload = res;
      s.onerror = rej;
      document.head.appendChild(s);
    });
    return sdkLoading;
  }

  function mountButtons(payable) {
    if (rendered) return;
    sdk().then(function () {
      if (!window.paypal || rendered) return;
      rendered = true;
      var host = document.getElementById("ir-paypal");
      host.innerHTML = "";
      window.paypal.Buttons({
        style: { layout: "vertical", shape: "rect", label: "pay" },
        createOrder: function () {
          say("Starting checkout...");
          var ids = loadList().filter(function (k) { return !isSanctioned(k) && priceOf(byId[k]) > 0; }).map(apiId);
          return fetch(API + "/api/checkout/create", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ site: site, items: ids })
          }).then(function (r) {
            return r.json().then(function (j) {
              if (!r.ok || !j.id) throw new Error(j.error || "Checkout is not available right now.");
              say("");
              return j.id;
            });
          });
        },
        onShippingAddressChange: function (data, actions) {
          if (data && data.shippingAddress && data.shippingAddress.countryCode && data.shippingAddress.countryCode !== "US") {
            return actions.reject(data.errors.COUNTRY_ERROR);
          }
        },
        onApprove: function (data) {
          say("Finishing your payment...");
          return fetch(API + "/api/checkout/capture", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderID: data.orderID })
          }).then(function (r) { return r.json(); }).then(function (j) {
            if (!j.ok) throw new Error(j.error || "Payment could not be completed.");
            saveList([]);
            document.getElementById("ir-paybox").hidden = true;
            document.getElementById("ir-items").textContent = "";
            var thanks = document.getElementById("ir-thanks");
            thanks.hidden = false;
            thanks.innerHTML = "<h3>Thank you. Your order is paid.</h3><p>PayPal transaction ID: <strong></strong>. PayPal emails your receipt. We ship your order and add tracking in PayPal, and PayPal emails you when it ships.</p><p>After it arrives, a short review to <a href=\"mailto:" + MAIL + "\">" + MAIL + "</a> helps other collectors.</p>";
            thanks.querySelector("strong").textContent = String(j.transaction_id || "");
            btn.textContent = "Cart";
            say("Payment complete.");
          });
        },
        onCancel: function () { say("Checkout cancelled. Your cart is still here."); },
        onError: function (err) { say((err && err.message) || "Something went wrong with checkout. Nothing was charged."); }
      }).render("#ir-paypal").catch(function () {
        rendered = false;
        say("Checkout could not load. Please try again, or email us to buy.");
      });
    }).catch(function () { say("Checkout could not load. Please try again, or email us to buy."); });
  }

  document.addEventListener("click", function () { setTimeout(draw, 0); });
  window.addEventListener("storage", function (e) { if (e.key === LIST_KEY) draw(); });
  var obs = new MutationObserver(function () { markSanctionedButtons(); });
  obs.observe(document.body, { childList: true, subtree: true });
  draw();
  }
  try {
    if (location.hostname === "ironroots-co.github.io") {
      var analyticsReady = false;
      var analyticsPending = [];
      function analyticsStored() {
        try {
          var a = JSON.parse(localStorage.getItem(LIST_KEY) || "[]");
          return Array.isArray(a) ? a : [];
        } catch (e) { return []; }
      }
      function analyticsAdded(key, b) {
        try {
          if (!analyticsReady) { analyticsPending.push([key, b]); return; }
          if (loadList().indexOf(key) !== -1 || (b && b.classList.contains("is-on"))) {
            var item = analyticsItem(key);
            if (item) analyticsEvent("add_to_cart", [item]);
          }
        } catch (e) {}
      }
      window.addEventListener("ir-cart-analytics-ready", function () {
        analyticsReady = true;
        var pending = analyticsPending;
        analyticsPending = [];
        pending.forEach(function (p) { analyticsAdded(p[0], p[1]); });
      });
      window.addEventListener("click", function (e) {
        try {
          var target = e.target;
          if (!target || !target.closest) return;
          var add = target.closest("button.cat-add, button.add-list");
          if (add) {
            if (add.disabled || add.dataset.sanctioned === "1") return;
            var key = site === "cards" ? add.dataset.key : add.dataset.sku;
            if (!key || analyticsExcluded(key, byId[key])) return;
            if (add.classList.contains("is-on") || add.getAttribute("aria-pressed") === "true" || analyticsStored().indexOf(key) !== -1) return;
            setTimeout(function () { analyticsAdded(key, add); }, 0);
            return;
          }
          if (target.closest("#ir-cart-btn") && analyticsReady) {
            var cart = document.getElementById("ir-cart");
            if (cart && cart.classList.contains("open")) return;
            var items = loadList().map(function (k) {
              try { return analyticsItem(k); } catch (err) { return null; }
            }).filter(Boolean);
            analyticsEvent("begin_checkout", items);
          }
        } catch (err) {}
      }, true);
    }
  } catch (e) {}

  if (githubStamps) {
    fetch("/data/stamp-catalog.json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }).then(function (j) {
      try {
        if (Array.isArray(j.sanctioned)) analyticsCatalogExcluded = j.sanctioned.map(analyticsNorm);
      } catch (e) {}
      startWith(j.items || []);
    }).catch(function () {});
  } else {
    var dataEl = document.getElementById("inventory-data");
    if (!dataEl) return;
    startWith(JSON.parse(dataEl.textContent));
  }
})();
