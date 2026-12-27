/* عارض صور بسيط: فتح بالدوس، زووم بإصبعين، دبل تاب، سحب، تقليب، قفل.
   بدون أي مكتبة خارجية. */
(function () {
  'use strict';

  var MAX_SCALE = 4;
  var MIN_SCALE = 1;
  var DBL_SCALE = 2.6;
  var SWIPE_PX = 55;
  var DBL_MS = 320;

  var root = null, track = null, counter = null, stage = null;
  var slides = [];      // [{src, alt}]
  var index = 0;
  var scale = 1, tx = 0, ty = 0;
  var pointers = new Map();
  var start = null;     // gesture start snapshot
  var lastTap = 0;
  var lastTapX = 0, lastTapY = 0;
  var dragX = 0, dragging = false;
  var isOpen = false;
  var prevOverflow = '';

  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }

  function build() {
    if (root) return;
    root = el('div', 'lb');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'عارض الصور');
    root.hidden = true;

    var bar = el('div', 'lb-bar');
    var close = el('button', 'lb-close');
    close.type = 'button';
    close.setAttribute('aria-label', 'إغلاق');
    close.innerHTML = '&times;';
    counter = el('span', 'lb-count');
    counter.setAttribute('aria-live', 'polite');
    var hint = el('span', 'lb-hint');
    hint.textContent = 'دوس مرتين أو استخدم صباعين للزووم';
    bar.appendChild(close);
    bar.appendChild(counter);
    bar.appendChild(hint);

    stage = el('div', 'lb-stage');
    track = el('div', 'lb-track');
    stage.appendChild(track);

    var prev = el('button', 'lb-nav lb-prev');
    prev.type = 'button';
    prev.setAttribute('aria-label', 'الصورة السابقة');
    prev.innerHTML = '&#8250;';
    var next = el('button', 'lb-nav lb-next');
    next.type = 'button';
    next.setAttribute('aria-label', 'الصورة التالية');
    next.innerHTML = '&#8249;';

    root.appendChild(bar);
    root.appendChild(stage);
    root.appendChild(prev);
    root.appendChild(next);
    document.body.appendChild(root);

    close.addEventListener('click', function (e) { e.preventDefault(); api.close(); });
    prev.addEventListener('click', function (e) { e.preventDefault(); api.go(-1); });
    next.addEventListener('click', function (e) { e.preventDefault(); api.go(1); });

    stage.addEventListener('pointerdown', onDown, { passive: false });
    stage.addEventListener('pointermove', onMove, { passive: false });
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    stage.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('click', function (e) {
      if (e.target === root || e.target === stage) api.close();
    });
    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); api.close(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); api.go(1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); api.go(-1); }
    });
    window.addEventListener('resize', function () { if (isOpen) { reset(); layout(); } });
  }

  function layout() {
    if (!track) return;
    track.style.transform = 'translate3d(' + (-index * 100) + '%,0,0)';
    if (counter) counter.textContent = slides.length > 1 ? (index + 1) + ' / ' + slides.length : '';
    var navs = root.querySelectorAll('.lb-nav');
    for (var i = 0; i < navs.length; i++) navs[i].style.display = slides.length > 1 ? '' : 'none';
    root.classList.toggle('lb-zoomed', scale > 1.01);
  }

  function reset() {
    scale = 1; tx = 0; ty = 0; dragX = 0;
    apply();
  }

  function apply() {
    var imgs = track ? track.querySelectorAll('img') : [];
    for (var i = 0; i < imgs.length; i++) {
      var active = i === index;
      imgs[i].style.transform = active
        ? 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + scale + ')'
        : 'none';
    }
    root.classList.toggle('lb-zoomed', scale > 1.01);
  }

  function clampPan() {
    var imgs = track.querySelectorAll('img');
    var img = imgs[index];
    if (!img) return;
    var r = img.getBoundingClientRect();
    var w = r.width / scale, h = r.height / scale;
    var maxX = Math.max(0, (w * scale - stage.clientWidth) / 2);
    var maxY = Math.max(0, (h * scale - stage.clientHeight) / 2);
    if (tx > maxX) tx = maxX;
    if (tx < -maxX) tx = -maxX;
    if (ty > maxY) ty = maxY;
    if (ty < -maxY) ty = -maxY;
  }

  function dist(a, b) {
    var dx = a.x - b.x, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function mid(a, b) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  function onDown(e) {
    if (!isOpen) return;
    if (e.target.closest && e.target.closest('.lb-nav, .lb-close')) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      start = { scale: scale, tx: tx, ty: ty, x: e.clientX, y: e.clientY, t: Date.now(), moved: 0 };
      dragging = true;
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
    } else if (pointers.size === 2) {
      var p = Array.from(pointers.values());
      start = {
        scale: scale, tx: tx, ty: ty, pinch: dist(p[0], p[1]),
        mid: mid(p[0], p[1]), moved: 99
      };
    }
    if (e.cancelable) e.preventDefault();
  }

  function onMove(e) {
    if (!isOpen || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    var p = Array.from(pointers.values());

    if (pointers.size >= 2 && start && start.pinch) {
      var d = dist(p[0], p[1]);
      var ratio = d / (start.pinch || 1);
      scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, start.scale * ratio));
      var m = mid(p[0], p[1]);
      tx = start.tx + (m.x - start.mid.x);
      ty = start.ty + (m.y - start.mid.y);
      if (scale <= 1.01) { tx = 0; ty = 0; }
      clampPan();
      apply();
      if (e.cancelable) e.preventDefault();
      return;
    }

    if (!start || !dragging) return;
    var dx = e.clientX - start.x;
    var dy = e.clientY - start.y;
    start.moved = Math.max(start.moved, Math.abs(dx) + Math.abs(dy));

    if (scale > 1.01) {
      tx = start.tx + dx;
      ty = start.ty + dy;
      clampPan();
      apply();
    } else if (slides.length > 1) {
      dragX = dx;
      track.style.transform = 'translate3d(calc(' + (-index * 100) + '% + ' + dx + 'px),0,0)';
    }
    if (e.cancelable) e.preventDefault();
  }

  function onUp(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    var p = Array.from(pointers.values());

    if (pointers.size === 1) {
      // رجع من زووم بإصبعين لإصبع واحد — ابدأ سحب جديد
      start = { scale: scale, tx: tx, ty: ty, x: p[0].x, y: p[0].y, t: Date.now(), moved: 99 };
      return;
    }
    if (pointers.size > 0) return;

    var dx = dragX;
    dragging = false;

    if (scale <= 1.01 && slides.length > 1 && Math.abs(dx) > SWIPE_PX) {
      dragX = 0;
      api.go(dx < 0 ? 1 : -1);
      return;
    }
    if (scale <= 1.01) { dragX = 0; layout(); }

    var now = Date.now();
    var isTap = start && start.moved < 12 && (now - start.t) < 400;
    if (isTap) {
      if (now - lastTap < DBL_MS && Math.abs(e.clientX - lastTapX) < 40 && Math.abs(e.clientY - lastTapY) < 40) {
        lastTap = 0;
        if (scale > 1.01) { reset(); } else { zoomAt(e.clientX, e.clientY, DBL_SCALE); }
      } else {
        lastTap = now; lastTapX = e.clientX; lastTapY = e.clientY;
      }
    }
    start = null;
  }

  function zoomAt(cx, cy, target) {
    var rect = stage.getBoundingClientRect();
    var ox = cx - (rect.left + rect.width / 2);
    var oy = cy - (rect.top + rect.height / 2);
    var k = target / scale;
    tx = (tx - ox) * k + ox;
    ty = (ty - oy) * k + oy;
    scale = target;
    clampPan();
    apply();
  }

  function onWheel(e) {
    if (!isOpen) return;
    if (e.cancelable) e.preventDefault();
    var next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * (e.deltaY < 0 ? 1.12 : 0.89)));
    if (next === scale) return;
    if (next <= 1.01) { reset(); return; }
    zoomAt(e.clientX, e.clientY, next);
  }

  function render() {
    track.innerHTML = '';
    slides.forEach(function (s, i) {
      var fig = el('div', 'lb-slide');
      var img = el('img');
      img.src = s.src;
      img.alt = s.alt || '';
      img.decoding = 'async';
      img.draggable = false;
      fig.appendChild(img);
      track.appendChild(fig);
    });
    reset();
    layout();
  }

  var api = {
    open: function (list, i) {
      build();
      slides = list.slice();
      index = Math.max(0, Math.min(i || 0, slides.length - 1));
      render();
      prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      document.body.classList.add('lb-open');
      root.hidden = false;
      isOpen = true;
      // المتصفح بيحسب الأبعاد بعد الظهور
      requestAnimationFrame(function () { apply(); });
    },
    close: function () {
      if (!isOpen) return;
      isOpen = false;
      root.hidden = true;
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove('lb-open');
      reset();
      pointers.clear();
    },
    go: function (d) {
      if (slides.length < 2) return;
      index = (index + d + slides.length) % slides.length;
      reset();
      layout();
    },
    zoom: function (s) { zoomAt(innerWidth / 2, innerHeight / 2, s || DBL_SCALE); },
    state: function () { return { open: isOpen, index: index, count: slides.length, scale: scale, tx: tx, ty: ty }; }
  };
  window.hekayaLB = api;

  /* ---------- ربط الصور في الصفحة ---------- */
  function srcOf(n) {
    if (!n) return null;
    var img = n.tagName === 'IMG' ? n : n.querySelector('img');
    if (img) {
      var u = img.currentSrc || img.src || '';
      if (u && u.indexOf('data:') !== 0) return { src: u, alt: img.alt || n.getAttribute('aria-label') || '' };
    }
    var bg = '';
    try { bg = getComputedStyle(n).backgroundImage || ''; } catch (e) { bg = ''; }
    var m = bg.match(/url\("?([^")]+)"?\)/);
    if (m && m[1].indexOf('data:') !== 0) return { src: m[1], alt: n.getAttribute('aria-label') || '' };
    return null;
  }

  function collect(nodes) {
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var s = srcOf(nodes[i]);
      if (s) out.push({ src: s.src, alt: s.alt, node: nodes[i] });
    }
    return out;
  }

  function openFromNode(node) {
    var grid = node.closest('.book-grid');
    var inside = node.closest('.inside-grid');
    var detail = node.closest('#detail, .detail-cover');
    var list = null, target = node;

    if (grid) list = collect(grid.querySelectorAll('.cover-img'));
    else if (inside) list = collect(inside.querySelectorAll('img'));
    else if (detail) list = collect(detail.querySelectorAll('img, .cover-img'));

    if (!list || !list.length) {
      var one = srcOf(node);
      if (one) api.open([{ src: one.src, alt: one.alt }], 0);
      return;
    }
    var idx = 0, found = false;
    for (var k = 0; k < list.length; k++) {
      if (list[k].node === target || list[k].node.contains(target) || target.contains(list[k].node)) { idx = k; found = true; break; }
    }
    if (!found) {
      var mine = srcOf(target);
      if (mine) for (var j = 0; j < list.length; j++) if (list[j].src === mine.src) { idx = j; break; }
    }
    api.open(list, idx);
  }

  function svgSlide(card) {
    var svg = card.querySelector('svg');
    if (!svg) return null;
    var clone = svg.cloneNode(true);
    clone.setAttribute('width', '220');
    clone.setAttribute('height', '220');
    clone.setAttribute('stroke-width', '1.4');
    clone.style.color = '#18244F';
    var data = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(clone.outerHTML);
    return { src: data, alt: (card.textContent || '').trim().slice(0, 80) };
  }

  document.addEventListener('click', function (e) {
    if (isOpen) return;
    var t = e.target;
    if (!t || !t.closest) return;

    var pay = t.closest('.pay-step');
    if (pay) {
      var cards = Array.prototype.slice.call(document.querySelectorAll('.pay-step'));
      var list = [];
      var idx = 0;
      cards.forEach(function (c) {
        var s = svgSlide(c);
        if (!s) return;
        if (c === pay) idx = list.length;
        list.push(s);
      });
      if (list.length) {
        e.preventDefault();
        api.open(list, idx);
      }
      return;
    }

    var node = t.closest('.cover-img') || t.closest('img');
    if (!node) return;
    if (t.closest('.lb, .cart-bar, .site-footer, .site-header')) return;
    var r = node.getBoundingClientRect();
    if (r.width < 90 || r.height < 90) return;              // أيقونات صغيرة تتساب
    var s = srcOf(node);
    if (!s) return;
    if (t.closest('.book-cover')) {
      // الغلاف بيفتح الصورة بدل التفاصيل — التفاصيل ليها زرارها
      e.preventDefault();
      e.stopPropagation();
    }
    openFromNode(node);
  }, true);
})();
