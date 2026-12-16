/* ATR catalog — quote list, WhatsApp, search, navigation */
(function () {
  'use strict';
  var ROOT = document.body.getAttribute('data-root') || '';
  var CFG = window.ATR || {};
  var EXT = CFG.ext == null ? '.html' : CFG.ext;
  /* address of the site root as the visitor sees it (used in links sent by WhatsApp) */
  var SITEURL = (function () {
    try { if (/^https?:$/.test(location.protocol)) return new URL(ROOT || './', location.href).href; } catch (e) { }
    return (CFG.base || '') + '/';
  })();
  var KEY = 'atr_quote_v1', KEY_WHO = 'atr_who_v1';
  var MEM = [], DATA = null, DATA_WAIT = null;
  var IC_CHAT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.2A8 8 0 1 1 20 11.5z"/><path d="M9 10.2h6M9 13.2h3.6"/></svg>';
  var IC_PLUS = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function waUrl(text) { return 'https://wa.me/' + CFG.wa + '?text=' + encodeURIComponent(text); }
  function openWa(text) { var u = waUrl(text); var w = window.open(u, '_blank'); if (!w) location.href = u; }

  /* ---------- quote list storage ---------- */
  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(v)) { MEM = v; } } catch (e) { }
    return MEM;
  }
  function save(items) {
    MEM = items;
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { }
    badge();
  }
  function badge() {
    var n = load().length;
    $$('[data-qcount]').forEach(function (b) { b.textContent = n; b.hidden = !n; });
  }
  function addItem(id, name, sku, qty) {
    var items = load().slice(), hit = null;
    items.forEach(function (x) { if (x.id === id) hit = x; });
    if (hit) hit.q = Math.min(9999, hit.q + qty); else items.push({ id: id, n: name, s: sku || '', q: qty });
    save(items);
  }

  /* ---------- toast ---------- */
  var toastTimer;
  function toast(msg, href, label) {
    var t = $('#toast'); if (!t) return;
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (href ? '<a href="' + href + '">' + esc(label) + '</a>' : '');
    t.hidden = false; clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
  }

  /* ---------- product data (lazy) ---------- */
  function getData(cb) {
    if (DATA) return cb(DATA);
    if (DATA_WAIT) { DATA_WAIT.push(cb); return; }
    DATA_WAIT = [cb];
    var s = document.createElement('script');
    s.src = ROOT + 'data/products.js?v=' + (CFG.ver || '');
    s.onload = function () {
      var w = DATA_WAIT; DATA_WAIT = null; DATA = window.ATR_DATA || null;
      if (!DATA) { toast('تعذر تحميل البيانات، حاول مرة ثانية'); return; }
      w.forEach(function (f) { f(DATA); });
    };
    s.onerror = function () { DATA_WAIT = null; toast('تعذر تحميل البيانات، حاول مرة ثانية'); };
    document.head.appendChild(s);
  }
  function cardHTML(p, d) {
    var id = p[0], name = p[1], sku = p[2], brand = d.b[p[3]] || '';
    var href = ROOT + 'p/' + id + EXT;
    return '<article class="card" data-id="' + id + '" data-sku="' + esc(sku) + '">' +
      '<a class="card-img" href="' + href + '" tabindex="-1"><img loading="lazy" decoding="async" src="' + ROOT + 'img/t/' + id + '.webp" alt="' + esc(name) + '" width="360" height="360"></a>' +
      '<div class="card-body"><span class="card-brand">' + (brand ? esc(brand) : '&nbsp;') + '</span>' +
      '<a class="card-title" href="' + href + '">' + esc(name) + '</a>' +
      '<span class="card-code">' + (sku ? 'كود: <bdi dir="ltr">' + esc(sku) + '</bdi>' : '&nbsp;') + '</span>' +
      '<div class="card-actions"><button class="btn-add" type="button" data-add>' + IC_PLUS + '<span>أضف للطلب</span></button>' +
      '<a class="btn-wa-sm" href="https://wa.me/' + CFG.wa + '" target="_blank" rel="noopener" data-wa aria-label="اطلب السعر واتساب">' + IC_CHAT + '</a></div></div></article>';
  }

  /* ---------- drawer (all categories) ---------- */
  var navLoaded = false;
  function renderNav() {
    var body = $('#drawer-body'), NAV = window.ATR_NAV || [], h = '';
    NAV.forEach(function (c) {
      var href = ROOT + 'c/' + c.id + EXT;
      if (!c.ch || !c.ch.length) { h += '<a class="dm-link" href="' + href + '"><span>' + esc(c.t) + '</span><small>' + fmt(c.n) + '</small></a>'; return; }
      h += '<details class="dm"><summary><span>' + esc(c.t) + '</span><small>' + fmt(c.n) + '</small></summary><div class="dm-sub"><a class="dm-all" href="' + href + '">كل أصناف ' + esc(c.t) + '</a>';
      c.ch.forEach(function (s) {
        h += '<a href="' + ROOT + 'c/' + s.id + EXT + '">' + esc(s.t) + '</a>';
        if (s.ch && s.ch.length) h += '<div class="dm-sub2">' + s.ch.map(function (g) { return '<a href="' + ROOT + 'c/' + g.id + EXT + '">' + esc(g.t) + '</a>'; }).join('') + '</div>';
      });
      h += '</div></details>';
    });
    body.innerHTML = h;
  }
  function openDrawer() {
    var d = $('#drawer'); if (!d) return;
    d.hidden = false; document.documentElement.style.overflow = 'hidden';
    if (navLoaded) return; navLoaded = true;
    if (window.ATR_NAV) return renderNav();
    var s = document.createElement('script'); s.src = ROOT + 'assets/nav.js?v=' + (CFG.ver || ''); s.onload = renderNav; document.head.appendChild(s);
  }
  function closeDrawer() { var d = $('#drawer'); if (d) { d.hidden = true; document.documentElement.style.overflow = ''; } }

  /* ---------- global clicks ---------- */
  function hostInfo(el) {
    var host = el.closest('[data-id]'); if (!host) return null;
    var t = host.querySelector('.card-title,.pd-title');
    return { el: host, id: host.getAttribute('data-id'), sku: host.getAttribute('data-sku') || '', name: t ? t.textContent.trim() : '' };
  }
  document.addEventListener('click', function (e) {
    var t, info;
    if ((t = e.target.closest('[data-add]'))) {
      info = hostInfo(t); if (!info) return;
      var q = info.el.querySelector('[data-qty] input'), qty = q ? Math.max(1, parseInt(q.value, 10) || 1) : 1;
      addItem(info.id, info.name, info.sku, qty);
      t.classList.add('added');
      toast('تمت الإضافة لقائمة الطلب', ROOT + 'quote' + EXT, 'عرض القائمة');
      return;
    }
    if ((t = e.target.closest('[data-wa]'))) {
      info = hostInfo(t);
      if (info) t.href = waUrl('السلام عليكم، أرغب بعرض سعر للصنف:\n' + info.name + (info.sku ? ' (كود ' + info.sku + ')' : '') + '\n' + SITEURL + 'p/' + info.id + EXT);
      return;
    }
    if (e.target.closest('[data-menu]')) { openDrawer(); return; }
    if (e.target.closest('[data-close]')) { closeDrawer(); return; }
    if ((t = e.target.closest('[data-inc],[data-dec]'))) {
      var inp = t.parentNode.querySelector('input');
      var v = Math.max(1, (parseInt(inp.value, 10) || 1) + (t.hasAttribute('data-inc') ? 1 : -1));
      inp.value = v; inp.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
  document.addEventListener('error', function (e) {
    var el = e.target;
    if (el && el.tagName === 'IMG' && !el.getAttribute('data-f')) { el.setAttribute('data-f', '1'); el.src = ROOT + 'assets/noimg.svg'; }
  }, true);

  /* ---------- text search helpers ---------- */
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 0x660); })
      .replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^ء-يa-z0-9]+/g, ' ').trim();
  }

  /* ---------- paged grid controller (category + search) ---------- */
  function Pager(grid, moreBox, per) {
    var list = [], shown = 0;
    function label() {
      if (!moreBox) return;
      moreBox.hidden = shown >= list.length;
      var s = $('[data-shown]', moreBox); if (s) s.textContent = fmt(shown) + ' من ' + fmt(list.length);
    }
    return {
      set: function (l, alreadyShown) { list = l; shown = alreadyShown || 0; if (!alreadyShown) { grid.innerHTML = ''; this.more(); } else label(); },
      more: function () {
        var d = DATA, next = list.slice(shown, shown + per);
        grid.insertAdjacentHTML('beforeend', next.map(function (i) { return cardHTML(d.p[i], d); }).join(''));
        shown += next.length; label();
      }
    };
  }

  /* ---------- category page ---------- */
  if (window.CAT) (function () {
    var grid = $('#grid'), moreBox = $('.more'), per = window.CAT.per, ids = window.CAT.ids;
    var pager = Pager(grid, moreBox, per * 2), sortSel = $('[data-sort]'), brandSel = $('[data-brand]'), started = false;
    function current(d) {
      var l = ids, b = brandSel ? brandSel.value : '';
      if (b !== '') l = l.filter(function (i) { return String(d.p[i][3]) === b; });
      if (sortSel && sortSel.value === 'az') l = l.slice().sort(function (x, y) { return d.p[x][1].localeCompare(d.p[y][1], 'ar'); });
      return l;
    }
    function refresh() { getData(function (d) { started = true; if (!moreBox) { moreBox = document.createElement('div'); moreBox.className = 'more'; moreBox.innerHTML = '<button class="btn btn-ghost" type="button" data-more>عرض المزيد</button><span class="muted" data-shown></span>'; grid.parentNode.insertBefore(moreBox, grid.nextSibling); pager = Pager(grid, moreBox, per * 2); } pager.set(current(d)); }); }
    if (sortSel) sortSel.addEventListener('change', refresh);
    if (brandSel) brandSel.addEventListener('change', refresh);
    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-more]')) return;
      getData(function (d) { if (!started) { started = true; pager.set(ids, Math.min(per, ids.length)); } pager.more(); });
    });
  })();

  /* ---------- search page ---------- */
  if (window.SEARCH) (function () {
    var qs = new URLSearchParams(location.search), q = (qs.get('q') || '').trim(), b = qs.get('b');
    $$('.search input').forEach(function (i) { i.value = q; });
    var grid = $('#grid'), moreBox = $('#s-more'), count = $('#s-count'), empty = $('#s-empty');
    if (!q && b == null) { empty.hidden = false; empty.textContent = 'اكتب اسم الصنف أو الكود أو الماركة في خانة البحث.'; return; }
    getData(function (d) {
      var terms = norm(q).split(' ').filter(Boolean), res = [];
      for (var i = 0; i < d.p.length; i++) {
        var p = d.p[i];
        if (b != null && b !== '' && String(p[3]) !== b) continue;
        var hay = norm(p[1] + ' ' + p[2] + ' ' + (d.b[p[3]] || '') + ' ' + (d.c[p[4]] ? d.c[p[4]][1] : ''));
        var ok = true;
        for (var k = 0; k < terms.length; k++) if (hay.indexOf(terms[k]) < 0) { ok = false; break; }
        if (ok) res.push(i);
      }
      count.textContent = fmt(res.length) + ' نتيجة' + (q ? ' لـ «' + q + '»' : '');
      if (!res.length) { empty.hidden = false; return; }
      var pager = Pager(grid, moreBox, 30); pager.set(res);
      moreBox.addEventListener('click', function (e) { if (e.target.closest('[data-more]')) pager.more(); });
    });
  })();

  /* ---------- quote page ---------- */
  if (window.QUOTE) (function () {
    var listEl = $('#q-list'), side = $('#q-side'), empty = $('#q-empty'), count = $('#q-count'), sharedBox = $('#q-shared');
    var shared = null;
    function items() { return shared || load(); }
    function render() {
      var it = items();
      listEl.innerHTML = it.map(function (x) {
        var href = 'p/' + x.id + EXT;
        return '<div class="q-item" data-qid="' + x.id + '"><a href="' + href + '"><img loading="lazy" src="img/t/' + x.id + '.webp" alt="" width="76" height="76"></a>' +
          '<div><a class="t" href="' + href + '">' + esc(x.n) + '</a>' + (x.s ? '<span class="c">كود: <bdi dir="ltr">' + esc(x.s) + '</bdi></span>' : '') + '</div>' +
          '<div class="q-ctl"><div class="qty"><button type="button" data-dec aria-label="أقل">−</button><input type="number" inputmode="numeric" min="1" value="' + x.q + '" aria-label="الكمية"><button type="button" data-inc aria-label="أكثر">+</button></div>' +
          (shared ? '' : '<button class="q-rm" type="button" data-rm>حذف</button>') + '</div></div>';
      }).join('');
      var has = it.length > 0;
      empty.hidden = has; side.hidden = !has; sharedBox.hidden = !shared;
      count.textContent = has ? fmt(it.length) + ' صنف' : '';
    }
    listEl.addEventListener('change', function (e) {
      var row = e.target.closest('[data-qid]'); if (!row || e.target.tagName !== 'INPUT') return;
      var v = Math.max(1, Math.min(9999, parseInt(e.target.value, 10) || 1)); e.target.value = v;
      var it = items(); it.forEach(function (x) { if (x.id === row.getAttribute('data-qid')) x.q = v; });
      if (!shared) save(it);
    });
    listEl.addEventListener('click', function (e) {
      if (!e.target.closest('[data-rm]')) return;
      var id = e.target.closest('[data-qid]').getAttribute('data-qid');
      save(load().filter(function (x) { return x.id !== id; })); render();
    });
    $('#q-clear').addEventListener('click', function () {
      if (shared) { shared = null; history.replaceState(null, '', location.pathname); } else save([]);
      render();
    });
    $('#q-adopt').addEventListener('click', function () {
      var mine = load().slice();
      shared.forEach(function (s) { var hit = null; mine.forEach(function (m) { if (m.id === s.id) hit = m; }); if (hit) hit.q = s.q; else mine.push(s); });
      save(mine); shared = null; history.replaceState(null, '', location.pathname); render(); toast('تم نسخ الأصناف إلى قائمتك');
    });
    var who = {}; try { who = JSON.parse(localStorage.getItem(KEY_WHO) || '{}') || {}; } catch (e) { }
    $('#q-name').value = who.name || ''; $('#q-city').value = who.city || '';
    $('#q-send').addEventListener('click', function () {
      var it = items(); if (!it.length) return;
      var name = $('#q-name').value.trim(), city = $('#q-city').value.trim(), note = $('#q-note').value.trim();
      try { localStorage.setItem(KEY_WHO, JSON.stringify({ name: name, city: city })); } catch (e) { }
      var max = 40, lines = it.slice(0, max).map(function (x, k) {
        var n = x.n.length > 64 ? x.n.slice(0, 62) + '…' : x.n;
        return (k + 1) + ') ' + n + (x.s ? ' — كود ' + x.s : '') + ' — الكمية: ' + x.q;
      });
      var msg = 'السلام عليكم، أرغب بعرض سعر للأصناف التالية:\n' + lines.join('\n');
      if (it.length > max) msg += '\n… و' + (it.length - max) + ' صنف آخر في رابط القائمة';
      msg += '\n';
      if (name) msg += '\nالاسم: ' + name;
      if (city) msg += '\nالمدينة: ' + city;
      if (note) msg += '\nملاحظات: ' + note;
      msg += '\n\nرابط القائمة بالصور:\n' + SITEURL + 'quote' + EXT + '#i=' + it.map(function (x) { return x.id + 'x' + x.q; }).join(',');
      openWa(msg);
    });
    function parseShared() {
      var m = /^#i=([0-9x,]+)$/.exec(location.hash); if (!m) return render();
      var pairs = m[1].split(',').map(function (s) { var a = s.split('x'); return { id: a[0], q: Math.max(1, parseInt(a[1], 10) || 1) }; }).filter(function (x) { return x.id; });
      getData(function (d) {
        var byId = {}; d.p.forEach(function (p) { byId[p[0]] = p; });
        shared = pairs.filter(function (x) { return byId[x.id]; }).map(function (x) { var p = byId[x.id]; return { id: x.id, n: p[1], s: p[2], q: x.q }; });
        if (!shared.length) shared = null;
        render();
      });
    }
    parseShared();
  })();

  /* ---------- contact form ---------- */
  if (window.CONTACT) (function () {
    var f = $('#ct-form'); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#ct-name').value.trim(), city = $('#ct-city').value.trim(), msg = $('#ct-msg').value.trim();
      if (!msg) return;
      var t = 'السلام عليكم،\n' + msg + '\n'; if (name) t += '\nالاسم: ' + name; if (city) t += '\nالمدينة: ' + city;
      openWa(t);
    });
  })();

  badge();
})();
