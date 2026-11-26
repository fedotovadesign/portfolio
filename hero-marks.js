/* Hero tool marks: every few seconds a mark blinks out, jumps to another
   free grid cell while dark, and blinks back. Cells are counted from the
   right edge (the background grid is anchored there). */
(function () {
  var hero = document.querySelector('.home-hero');
  if (!hero) return;
  var marks = Array.prototype.slice.call(hero.querySelectorAll('.home-hero__mark'));
  if (!marks.length) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PAD = 10; // keep this far from any text line
  var cell = 96;
  var cols = 0;
  var maxK = 0; // marks stay in the right half of the block
  var rows = 0;
  var blocked = [];
  var hopping = false;

  function textRects(el) {
    if (!el) return [];
    var r = document.createRange();
    r.selectNodeContents(el);
    return Array.prototype.slice.call(r.getClientRects());
  }

  function measure() {
    var hr = hero.getBoundingClientRect();
    cell = parseFloat(getComputedStyle(hero).getPropertyValue('--cell')) || 96;
    cols = Math.floor(hero.clientWidth / cell);
    maxK = Math.ceil(cols / 2);
    rows = Math.floor((hr.height - 16) / cell);
    blocked = [];
    ['.home-hero__tag', '.home-hero__title'].forEach(function (sel) {
      textRects(hero.querySelector(sel)).forEach(function (q) {
        if (q.width < 2 || q.height < 2) return;
        blocked.push({
          l: q.left - hr.left - PAD,
          r: q.right - hr.left + PAD,
          t: q.top - hr.top - PAD,
          b: q.bottom - hr.top + PAD
        });
      });
    });
  }

  function cellFree(k, row) {
    if (k < 0 || k >= maxK || row < 0 || row >= rows) return false;
    var W = hero.clientWidth;
    var l = W - (k + 1) * cell;
    var r = l + cell;
    var t = row * cell;
    var b = t + cell;
    // the mark itself sits centred; test only its central area
    var m = cell * 0.22;
    l += m; r -= m; t += m; b -= m;
    for (var i = 0; i < blocked.length; i++) {
      var q = blocked[i];
      if (l < q.r && r > q.l && t < q.b && b > q.t) return false;
    }
    return true;
  }

  function pos(el) {
    return {
      k: parseInt(el.style.getPropertyValue('--k'), 10),
      row: parseInt(el.style.getPropertyValue('--row'), 10)
    };
  }

  function set(el, c) {
    el.style.setProperty('--k', c.k);
    el.style.setProperty('--row', c.row);
  }

  function occupied(except) {
    var o = {};
    marks.forEach(function (m) {
      if (m === except) return;
      var p = pos(m);
      if (!m.classList.contains('is-hidden')) o[p.k + ':' + p.row] = true;
    });
    return o;
  }

  function pickCell(el) {
    var cur = pos(el);
    var occ = occupied(el);
    var list = [];
    for (var row = 0; row < rows; row++) {
      for (var k = 0; k < maxK; k++) {
        if (k === cur.k && row === cur.row) continue;
        if (occ[k + ':' + row]) continue;
        if (cellFree(k, row)) list.push({ k: k, row: row });
      }
    }
    if (!list.length) return null;
    return list[Math.floor(Math.random() * list.length)];
  }

  function validate() {
    measure();
    marks.forEach(function (el) {
      var p = pos(el);
      var hidden = el.classList.contains('is-hidden');
      if (hidden || !cellFree(p.k, p.row)) {
        var c = pickCell(el);
        if (c) {
          set(el, c);
          el.classList.remove('is-hidden');
        } else {
          // no free cell in the right half (e.g. small phone): hide rather than cover text
          el.classList.add('is-hidden');
        }
      }
    });
  }

  function hop(el) {
    if (document.hidden || hopping) return schedule(el, 1500);
    var target = pickCell(el);
    if (!target) return schedule(el, 4000);
    if (el.classList.contains('is-hidden')) {
      set(el, target);
      el.classList.remove('is-hidden');
      return schedule(el);
    }
    hopping = true;
    el.classList.add('is-hopping');
    setTimeout(function () {
      set(el, target);
    }, 450);
    setTimeout(function () {
      el.classList.remove('is-hopping');
      hopping = false;
      schedule(el);
    }, 1150);
  }

  function schedule(el, ms) {
    setTimeout(function () { hop(el); }, ms || 3500 + Math.random() * 5500);
  }

  function start() {
    validate();
    if (reduce) return;
    marks.forEach(function (el, i) { schedule(el, 1500 + i * 1100 + Math.random() * 2500); });
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(validate, 150);
  });

  var started = false;
  function init() {
    if (started) return;
    started = true;
    start();
  }

  // Text reflows when web fonts arrive, so re-check cells whenever layout changes
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(validate, 100);
    });
    ro.observe(hero);
    ro.observe(hero.querySelector('.home-hero__title'));
  }
  window.addEventListener('load', function () { validate(); init(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { validate(); init(); });
  }
})();
