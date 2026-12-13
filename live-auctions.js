// Live eBay Auctions corner spotlight (homepage only). Source: /data/live-auctions.json (ironroots-co.github.io)
(function () {
  var box = document.getElementById('live-auctions');
  if (!box) return;
  var list = box.querySelector('[data-la-list]');
  var count = box.querySelector('[data-la-count]');
  var toggle = box.querySelector('[data-la-toggle]');
  var KEY = 'ir-live-auctions-collapsed';
  var mq = window.matchMedia('(min-width: 1024px)');

  function place() {
    if (mq.matches) { if (box.parentNode !== document.body) document.body.appendChild(box); box.classList.add('la-floating'); }
    else { var slot = document.getElementById('live-auctions-slot'); if (slot && box.parentNode !== slot) slot.appendChild(box); box.classList.remove('la-floating'); }
  }
  function setCollapsed(c) {
    box.classList.toggle('la-collapsed', c);
    if (toggle) { toggle.setAttribute('aria-expanded', c ? 'false' : 'true'); toggle.setAttribute('aria-label', c ? 'Expand live eBay auctions' : 'Collapse live eBay auctions'); toggle.innerHTML = c ? '&#9650;' : '&#9660;'; }
  }
  function fmtEnd(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    try { return 'Ends ' + d.toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric' }); }
    catch (e) { return 'Ends ' + d.toDateString().slice(0, 10); }
  }
  function money(n) { n = Number(n); return isNaN(n) ? '' : '$' + n.toFixed(2); }
  function safeUrl(a) {
    var id = String(a.itemId || '');
    if (/^\d{9,15}$/.test(id)) return 'https://www.ebay.com/itm/' + id;
    return /^https:\/\/www\.ebay\.com\/itm\/\d{9,15}$/.test(a.url || '') ? a.url : null;
  }
  function render(data) {
    var now = Date.now();
    var live = (data && Array.isArray(data.auctions) ? data.auctions : []).filter(function (a) {
      var t = Date.parse(a.endsAt); return !isNaN(t) && t > now && safeUrl(a) && a.title;
    }).slice(0, 6);
    if (data && data.allAuctionsUrl && /^https:\/\/www\.ebay\.com\//.test(data.allAuctionsUrl)) {
      var all = box.querySelector('[data-la-all]'); if (all) all.href = data.allAuctionsUrl;
    }
    if (!live.length) { box.classList.add('la-empty'); box.hidden = false; return; }
    box.classList.remove('la-empty');
    list.textContent = '';
    live.forEach(function (a) {
      var li = document.createElement('li');
      var link = document.createElement('a');
      link.href = safeUrl(a); link.target = '_blank'; link.rel = 'noopener';
      var t = document.createElement('span'); t.className = 'la-title'; t.textContent = a.title;
      var m = document.createElement('span'); m.className = 'la-meta';
      m.textContent = (a.startPrice != null ? 'From ' + money(a.startPrice) + ' \u00b7 ' : '') + fmtEnd(a.endsAt);
      var sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = ' (opens eBay in a new tab)';
      link.appendChild(t); link.appendChild(m); link.appendChild(sr); li.appendChild(link); list.appendChild(li);
    });
    if (count) count.textContent = String(live.length);
    box.hidden = false;
  }
  function pruneStatic() {
    var now = Date.now(), kept = 0;
    Array.prototype.forEach.call(list.querySelectorAll('li[data-ends]'), function (li) {
      var t = Date.parse(li.getAttribute('data-ends'));
      if (isNaN(t) || t <= now) li.parentNode.removeChild(li); else kept++;
    });
    if (count) count.textContent = String(kept);
    if (!kept) box.classList.add('la-empty');
    box.hidden = false;
  }

  place();
  if (mq.addEventListener) mq.addEventListener('change', place); else if (mq.addListener) mq.addListener(place);
  var saved = null; try { saved = sessionStorage.getItem(KEY); } catch (e) {}
  // Desktop floating card starts collapsed (small corner tab) so it never covers the hero art; phones show the in-flow card open.
  setCollapsed(saved === null ? mq.matches : saved === '1');
  if (toggle) toggle.addEventListener('click', function () {
    var c = !box.classList.contains('la-collapsed'); setCollapsed(c);
    try { sessionStorage.setItem(KEY, c ? '1' : '0'); } catch (e) {}
  });

  if (window.fetch) {
    fetch('/data/live-auctions.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(render).catch(pruneStatic);
  } else pruneStatic();
})();
