/* حكاية وشطارة — «ساعدني أختار»: ٣ أسئلة وترشيح جاهز في السلة */
(function () {
  'use strict';

  var root = document.getElementById('fdCard');
  if (!root) return;

  var BOOKS = {
    'letters-ar-60': { name: 'كتاب الحروف العربي', cover: 'covers/c5679fcf98.webp' },
    'letters-en': { name: 'كتاب الحروف الإنجليزي', cover: 'covers/34e85db60e.webp' },
    'numbers-ar': { name: 'كتاب الأرقام والتتبع', cover: 'covers/b556646419.webp' },
    'numbers-en': { name: 'كتاب الأرقام الإنجليزي', cover: 'covers/cfd456afe2.webp' },
    'colors-ar': { name: 'كتاب الألوان', cover: 'covers/38d5825728.webp' },
    'shapes-ar': { name: 'كتاب الأشكال', cover: 'covers/74bea7926e.webp' },
    'animals-ar': { name: 'كتاب الحيوانات العربي', cover: 'covers/d63931fead.webp' },
    'animals-en': { name: 'كتاب الحيوانات الإنجليزي', cover: 'covers/4a85042fc8.webp' },
    'activities-ar': { name: 'كتاب الأنشطة', cover: 'covers/65763d04e4.webp' },
    'math-ar': { name: 'كتاب الحساب', cover: 'covers/2529e1cc9d.webp' }
  };

  var GOALS = {
    letters: {
      ar: ['letters-ar-60'], en: ['letters-en'],
      why: 'كتاب الحروف بيمشي على الـ28 حرف: لكل حرف صفحة يلوّنها الطفل وصفحة تتبّع بخط منقّط، وكلمة عربي وكلمة إنجليزي.'
    },
    numbers: {
      ar: ['numbers-ar'], en: ['numbers-en'],
      why: 'كتاب الأرقام بيمشي من 0 لـ20، ولكل رقم صفحة تلوين وصفحة تتبّع.'
    },
    world: {
      ar: ['colors-ar', 'shapes-ar', 'animals-ar'], en: ['animals-en'],
      why: 'الألوان والأشكال والحيوانات بتوسّع كلام الطفل: 12 لون، 12 شكل، و60 حيوان.'
    },
    activities: {
      ar: ['activities-ar'], en: [],
      why: 'كتاب الأنشطة 150 صفحة متاهات وتلوين — بيشغل الطفل وقت أطول من صفحة تلوين عادية.'
    },
    math: {
      ar: ['math-ar'], en: [],
      why: 'كتاب الحساب بيبدأ بشرح خطوة خطوة، وبعده تمارين على خط الأعداد، وجداول الضرب من 1 لـ10.'
    },
    unsure: {
      ar: ['letters-ar-60', 'numbers-ar', 'colors-ar'], en: ['letters-en'],
      why: 'لو مش متأكد: الحروف والأرقام والألوان بيكمّلوا بعض — الطفل بيتعرّف على شكل الحرف، ويعدّ، ويعرف الألوان.'
    }
  };

  var TIERS = { 2: 0.18, 3: 0.23, 4: 0.27 };

  function priceOf(key) {
    var card = document.querySelector('.book[data-book="' + key + '"] .js-price');
    var v = card ? parseInt(card.textContent, 10) : 0;
    if (v > 0) return v;
    var pr = window.hekayaPricing;
    if (!pr) return 60;
    var card2 = document.querySelector('.book[data-book="' + key + '"] .js-price');
    var pk = card2 ? card2.getAttribute('data-price') : 'single';
    return pr[pk] || pr.single || 60;
  }

  function discountFor(n) {
    if (n <= 1) return 0;
    var pr = window.hekayaPricing;
    if (pr && pr.discount) return pr.discount[n] || pr.discount[4] || 0;
    return TIERS[n] || TIERS[4];
  }

  function totalOf(keys) {
    var list = keys.reduce(function (s, k) { return s + priceOf(k); }, 0);
    var n = keys.length;
    var total = n === 0 ? 0 : Math.ceil(Math.round(list * (1 - discountFor(n)) * 1e6) / 1e6);
    return { list: list, total: total, saving: list - total };
  }

  var state = { goal: '', lang: '', kids: '' };
  var qGoal = root.querySelector('[data-q="goal"]');
  var qLang = root.querySelector('[data-q="lang"]');
  var qKids = root.querySelector('[data-q="kids"]');
  var result = document.getElementById('fdResult');

  function setPressed(container, value) {
    var opts = container.querySelectorAll('.fd-opt');
    for (var i = 0; i < opts.length; i++) {
      opts[i].setAttribute('aria-pressed', opts[i].getAttribute('data-v') === value ? 'true' : 'false');
    }
  }

  function langNeeded(goal) {
    return goal && goal !== 'activities' && goal !== 'math';
  }

  function pickList() {
    var g = GOALS[state.goal];
    if (!g) return { keys: [], note: '' };
    var keys = [];
    var note = '';
    var lang = state.lang || 'ar';

    if (state.goal === 'unsure') {
      keys = (lang === 'en') ? g.en.slice() : g.ar.slice();
      if (lang === 'both') keys = ['letters-ar-60', 'letters-en', 'numbers-ar'];
    } else if (lang === 'ar') {
      keys = g.ar.slice(0, 1);
    } else if (lang === 'en') {
      if (g.en.length) keys = g.en.slice(0, 1);
      else {
        keys = g.ar.slice(0, 1);
        note = 'الكتاب ده عربي — مفيش منه نسخة إنجليزية.';
      }
    } else {
      keys = g.ar.slice(0, 1).concat(g.en.length ? g.en.slice(0, 1) : g.ar.slice(1, 2));
      if (!g.en.length) note = 'الكتاب ده عربي — مفيش منه نسخة إنجليزية، فاخترنالك نسخة تانية معاه.';
    }

    var kids = parseInt(state.kids || '1', 10);
    var padPool = (lang === 'en') ? ['animals-en', 'letters-en', 'numbers-en']
      : g.ar.concat(['colors-ar', 'numbers-ar', 'shapes-ar']);
    function pad() {
      var extra = padPool.filter(function (k) { return keys.indexOf(k) === -1; })[0];
      if (extra) keys.push(extra);
    }
    var before = keys.length;
    if (kids >= 2 && keys.length < 2) pad();
    if (kids >= 3 && keys.length < 3) pad();
    if (keys.length > before) note += (note ? ' ' : '') + 'وزوّدنا كتاب تاني عشان عندك أكتر من طفل.';
    return { keys: keys, note: note };
  }

  function render() {
    if (!state.goal) { result.hidden = true; return; }
    if (langNeeded(state.goal)) {
      qLang.hidden = false;
      if (!state.lang) { qKids.hidden = true; result.hidden = true; return; }
    } else {
      qLang.hidden = true;
    }
    qKids.hidden = false;
    if (!state.kids) { result.hidden = true; return; }

    var picked = pickList();
    var keys = picked.keys;
    if (!keys.length) { result.hidden = true; return; }

    var money = totalOf(keys);
    var g = GOALS[state.goal];

    var html = '';
    html += '<div class="fd-res-head"><p class="fd-res-title">الأنسب ليك: ' +
      (keys.length === 1 ? 'كتاب واحد' : keys.length + ' كتب') + '</p>' +
      (money.saving > 0 ? '<span class="fd-save">وفّرت ' + money.saving + ' جنيه</span>' : '') + '</div>';
    html += '<p class="fd-res-why">' + g.why + (picked.note ? ' ' + picked.note : '') + '</p>';
    html += '<div class="fd-books">';
    keys.forEach(function (k) {
      var b = BOOKS[k];
      if (!b) return;
      html += '<button class="fd-book" type="button" data-open="' + k + '">' +
        '<img src="' + b.cover + '" alt="غلاف ' + b.name + '" width="140" height="197" loading="lazy" decoding="async">' +
        '<b>' + b.name + '</b><small>شوف جوّاه</small></button>';
    });
    html += '</div>';
    html += '<div class="fd-total"><span>الإجمالي</span><b>' + money.total + '</b><span>جنيه</span>' +
      (money.saving > 0 ? '<s>' + money.list + '</s>' : '') + '</div>';
    html += '<div class="fd-actions">' +
      '<button class="btn btn-primary" type="button" id="fdAdd">ضيفهم للسلة وكمّل الطلب ←</button>' +
      '<a class="btn btn-secondary" href="#books">شوف الكتب كلها</a>' +
      '<button class="btn btn-quiet" type="button" id="fdReset">ابدأ من الأول</button>' +
      '</div>';
    html += '<p class="fd-note">الملفات بتوصلك على إيميلك خلال ساعة من تأكيد التحويل، ولو الملف مش فتح معاك بنبعتهولك تاني أو نرجّعلك فلوسك.</p>';
    result.innerHTML = html;
    result.hidden = false;

    var addBtn = document.getElementById('fdAdd');
    if (addBtn) addBtn.addEventListener('click', function () { addAll(keys); });
    var resetBtn = document.getElementById('fdReset');
    if (resetBtn) resetBtn.addEventListener('click', function () { reset(); });
    var openers = result.querySelectorAll('[data-open]');
    for (var i = 0; i < openers.length; i++) {
      openers[i].addEventListener('click', function () {
        var key = this.getAttribute('data-open');
        var btn = document.querySelector('.book[data-book="' + key + '"] .js-details');
        if (btn) btn.click();
      });
    }
  }

  function addAll(keys) {
    var added = 0;
    keys.forEach(function (k) {
      if (window.hekayaPick && window.hekayaPick.add) {
        if (window.hekayaPick.add(k)) added++;
        else if (window.hekayaPick.has && window.hekayaPick.has(k)) added++;
      } else {
        var box = document.querySelector('.pick-box[value="' + k + '"]');
        if (box && !box.checked) { box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); added++; }
      }
    });
    var target = document.getElementById('order');
    if (window.hekayaSetTab) window.hekayaSetTab('order');
    if (target && target.scrollIntoView) {
      setTimeout(function () { target.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60);
    }
  }

  function reset() {
    state = { goal: '', lang: '', kids: '' };
    setPressed(qGoal, '');
    setPressed(qLang, '');
    setPressed(qKids, '');
    qLang.hidden = true;
    qKids.hidden = true;
    result.hidden = true;
    result.innerHTML = '';
    root.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  qGoal.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.fd-opt') : null;
    if (!btn) return;
    state.goal = btn.getAttribute('data-v');
    state.lang = '';
    state.kids = '';
    setPressed(qGoal, state.goal);
    setPressed(qLang, '');
    setPressed(qKids, '');
    if (!langNeeded(state.goal)) {
      state.lang = 'ar';
      setPressed(qLang, 'ar');
    }
    render();
  });

  qLang.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.fd-opt') : null;
    if (!btn) return;
    state.lang = btn.getAttribute('data-v');
    setPressed(qLang, state.lang);
    render();
  });

  qKids.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.fd-opt') : null;
    if (!btn) return;
    state.kids = btn.getAttribute('data-v');
    setPressed(qKids, state.kids);
    render();
  });
})();
