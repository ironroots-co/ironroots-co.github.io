// Live eBay Auctions broadside, in normal document flow directly under the homepage hero.
// Source: /data/live-auctions.json. Never fixed or floated, so it cannot cover the hero.
(function () {
  var box = document.getElementById('live-auctions');
  if (!box) return;
  var list = box.querySelector('[data-la-list]');
  var count = box.querySelector('[data-la-count]');
  var toggle = box.querySelector('[data-la-toggle]');
  var tabsBox = box.querySelector('[data-la-tabs]');
  var KEY = 'ir-live-auctions-collapsed';
  var TYPES = { stamps: 'Stamps', matchbooks: 'Matchbooks', cards: 'Trading Cards', antiques: 'Antiques', tools: 'Tools', books: 'Books', christmas: 'Christmas' };
  var current = 'all';

  function catOf(a) { return String(a.category || '').toLowerCase() || 'other'; }
  function setCollapsed(c) {
    box.classList.toggle('la-collapsed', c);
    if (toggle) {
      toggle.setAttribute('aria-expanded', c ? 'false' : 'true');
      toggle.textContent = c ? 'Show' : 'Hide';
      toggle.setAttribute('aria-label', c ? 'Show live eBay auctions' : 'Hide live eBay auctions');
    }
  }
  function fmtEnd(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    try { return d.toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric' }).replace(',', ''); }
    catch (e) { return d.toDateString().slice(0, 10); }
  }
  function money(n) { n = Number(n); return isNaN(n) ? '' : '$' + n.toFixed(2); }
  function safeUrl(a) {
    var id = String(a.itemId || '');
    if (/^\d{9,15}$/.test(id)) return 'https://www.ebay.com/itm/' + id;
    return /^https:\/\/www\.ebay\.com\/itm\/\d{9,15}$/.test(a.url || '') ? a.url : null;
  }
  function safeImg(a) {
    return /^(\/img\/[A-Za-z0-9_.\/-]+|https:\/\/i\.ebayimg\.com\/[A-Za-z0-9_.\/~-]+)$/.test(a.image || '') ? a.image : null;
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function fig(label, valueClass, value) {
    var f = el('span', 'la-fig');
    f.appendChild(el('span', 'la-lab', label));
    f.appendChild(el('span', valueClass, value));
    return f;
  }
  function lot(a, n) {
    var li = el('li');
    li.setAttribute('data-ends', a.endsAt);
    if (a.sku) li.setAttribute('data-sku', a.sku);
    li.setAttribute('data-cat', catOf(a));
    var link = el('a', 'la-lot');
    link.href = safeUrl(a);
    link.target = '_blank';
    link.rel = 'noopener';
    var mount = el('span', 'la-mount');
    mount.setAttribute('aria-hidden', 'true');
    var img = safeImg(a);
    if (img) {
      var im = document.createElement('img');
      im.src = img;
      im.alt = '';
      im.loading = 'lazy';
      im.decoding = 'async';
      im.referrerPolicy = 'no-referrer';
      mount.appendChild(im);
    } else {
      mount.appendChild(el('span', 'la-spec', (n < 10 ? '0' : '') + n));
    }
    var body = el('span', 'la-lotbody');
    var no = el('span', 'la-lotno');
    no.appendChild(document.createTextNode('Lot '));
    var num = el('span', null, (n < 10 ? '0' : '') + n);
    num.setAttribute('data-la-no', '');
    no.appendChild(num);
    no.appendChild(document.createTextNode(' \u00b7 ' + (TYPES[catOf(a)] || 'Lot')));
    body.appendChild(no);
    body.appendChild(el('span', 'la-title', String(a.title || '').replace(/\s*-IronRoots\s*$/i, '')));
    var figs = el('span', 'la-figs');
    if (a.startPrice != null && money(a.startPrice)) figs.appendChild(fig('Starts at', 'la-price', money(a.startPrice)));
    figs.appendChild(fig('Closes', 'la-close', fmtEnd(a.endsAt)));
    body.appendChild(figs);
    var bid = el('span', 'la-bid', 'Place Bid on eBay ');
    var ar = el('span', null, '\u2197');
    ar.setAttribute('aria-hidden', 'true');
    bid.appendChild(ar);
    bid.appendChild(el('span', 'sr', ' (opens in a new tab)'));
    link.appendChild(mount);
    link.appendChild(body);
    link.appendChild(bid);
    li.appendChild(link);
    return li;
  }
  function applyFilter(key) {
    current = key;
    Array.prototype.forEach.call(list.children, function (li) {
      li.hidden = !(key === 'all' || li.getAttribute('data-cat') === key);
    });
    if (tabsBox) Array.prototype.forEach.call(tabsBox.querySelectorAll('[data-la-filter]'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-la-filter') === key ? 'true' : 'false');
    });
  }
  function buildTabs() {
    if (!tabsBox) return;
    var counts = {}, order = [], total = 0;
    Array.prototype.forEach.call(list.children, function (li) {
      var c = li.getAttribute('data-cat') || 'other';
      if (!counts[c]) { counts[c] = 0; order.push(c); }
      counts[c]++;
      total++;
    });
    tabsBox.textContent = '';
    if (order.length < 2) { tabsBox.hidden = true; applyFilter('all'); return; }
    order.sort(function (x, y) { return counts[y] - counts[x]; });
    function tab(key, label, n) {
      var b = el('button', 'la-tab');
      b.type = 'button';
      b.setAttribute('data-la-filter', key);
      b.appendChild(document.createTextNode(label + ' '));
      b.appendChild(el('span', 'la-tabn', '(' + n + ')'));
      tabsBox.appendChild(b);
    }
    tab('all', 'All lots', total);
    order.forEach(function (c) { tab(c, TYPES[c] || (c.charAt(0).toUpperCase() + c.slice(1)), counts[c]); });
    tabsBox.hidden = false;
    applyFilter(counts[current] ? current : 'all');
  }
  if (tabsBox) tabsBox.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-la-filter]') : null;
    if (b) applyFilter(b.getAttribute('data-la-filter'));
  });
  function render(data) {
    var now = Date.now();
    var live = (data && Array.isArray(data.auctions) ? data.auctions : []).filter(function (a) {
      var t = Date.parse(a.endsAt);
      return !isNaN(t) && t > now && safeUrl(a) && a.title;
    }).slice(0, 6);
    if (data && data.allAuctionsUrl && /^https:\/\/www\.ebay\.com\//.test(data.allAuctionsUrl)) {
      var all = box.querySelector('[data-la-all]');
      if (all) all.href = data.allAuctionsUrl;
    }
    if (!live.length) { box.classList.add('la-empty'); box.hidden = false; return; }
    box.classList.remove('la-empty');
    list.textContent = '';
    live.forEach(function (a, i) { list.appendChild(lot(a, i + 1)); });
    if (count) count.textContent = String(live.length);
    buildTabs();
    box.hidden = false;
  }
  function pruneStatic() {
    var now = Date.now(), kept = 0;
    Array.prototype.forEach.call(list.querySelectorAll('li[data-ends]'), function (li) {
      var t = Date.parse(li.getAttribute('data-ends'));
      if (isNaN(t) || t <= now) li.parentNode.removeChild(li);
      else {
        kept++;
        var nn = (kept < 10 ? '0' : '') + kept;
        var n = li.querySelector('[data-la-no]');
        if (n) n.textContent = nn;
      }
    });
    if (count) count.textContent = String(kept);
    if (!kept) box.classList.add('la-empty');
    buildTabs();
    box.hidden = false;
  }

  var saved = null;
  try { saved = sessionStorage.getItem(KEY); } catch (e) {}
  setCollapsed(saved === '1');
  if (toggle) toggle.addEventListener('click', function () {
    var c = !box.classList.contains('la-collapsed');
    setCollapsed(c);
    try { sessionStorage.setItem(KEY, c ? '1' : '0'); } catch (e) {}
  });

  if (window.fetch) {
    fetch('/data/live-auctions.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(render).catch(pruneStatic);
  } else pruneStatic();
})();
