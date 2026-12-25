/* Home page: cast or change the hexagram. Needs lib/iching.js (window.Yi). */
(function () {
  var Y = window.Yi, root = document.getElementById('hex');
  if (!Y || !root) return;
  var data = JSON.parse(document.getElementById('works-data').textContent);
  var buttons = Array.prototype.slice.call(root.querySelectorAll('button')).reverse(); // bottom line first
  var v = buttons.map(function (b) { var c = b.getAttribute('data-c') === '1'; return b.classList.contains('y') ? (c ? 9 : 7) : (c ? 6 : 8); });
  var $ = function (id) { return document.getElementById(id); };
  // Each tap steps a line through four states: yin, yang, old yang (○, changing), old yin (×, changing), then yin again.
  var cap = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
  var NEXT = { 8: 7, 7: 9, 9: 6, 6: 8 };
  var NAME = { 8: 'yin', 7: 'yang', 9: 'changing yang', 6: 'changing yin' };
  function draw() {
    var bits = v.map(function (x) { return x === 7 || x === 9 ? 1 : 0; });
    var h = Y.hexagramOf(bits);
    var yang = bits.reduce(function (a, b) { return a + b; }, 0);
    var light = yang > 3 || (yang === 3 && bits[0] === 1);
    var weight = String(Math.round((100 + 800 * yang / 6) / 10) * 10);
    document.body.classList.toggle('dark', !light);
    try { sessionStorage.setItem('yi-tone', light ? 'light' : 'dark'); } catch (e) {}
    buttons.forEach(function (b, i) {
      b.classList.toggle('y', bits[i] === 1);
      var tip = v[i] === 9 ? 'Old yang. A changing line: it turns to yin in the hexagram it leads to.' : v[i] === 6 ? 'Old yin. A changing line: it turns to yang in the hexagram it leads to.' : '';
      var em = b.querySelector('em');
      em.textContent = v[i] === 9 ? '○' : v[i] === 6 ? '×' : '';
      em.setAttribute('data-tip', tip);
      b.setAttribute('aria-label', 'Line ' + (i + 1) + '. ' + (tip || cap(NAME[v[i]]) + '.') + ' Opens the field of works.');
    });
    $('h-num').textContent = h.number; $('h-zh').textContent = h.zh; $('h-name').textContent = h.name;
    ['h-zh', 'h-name'].forEach(function (id) { $(id).style.fontWeight = weight; });
    $('h-count').textContent = yang;
    $('h-read').textContent = h.pinyin + ', ' + h.reading + '. ' + Y.TRIGRAMS[h.upper].image + ' above, ' + Y.TRIGRAMS[h.lower].image + ' below.';
    var changing = v.map(function (x, i) { return x === 6 || x === 9 ? i : -1; }).filter(function (i) { return i >= 0; });
    if (changing.length) {
      var r = Y.hexagramOf(bits.map(function (b, i) { return changing.indexOf(i) >= 0 ? 1 - b : b; }));
      $('h-change').textContent = 'Changing lines lead to hexagram ' + r.number + ', ' + r.name + '.';
    } else $('h-change').textContent = '';
    var foot = $('yi-foot'), reading = Y.footReading(bits, changing);
    if (foot) foot.textContent = reading;
    try { sessionStorage.setItem('yi-foot', reading); } catch (e) {}
    var best = 0, bestD = 99;
    // Closest work: a different line counts 2, a changing line that differs (○ or × here but not there, or the other way) counts 1.
    // So a work with the same hexagram and the same changing lines wins, then the same hexagram with other changing lines.
    data.forEach(function (w, i) {
      var wc = w.ch || [];
      var d = w.bits.reduce(function (a, b, k) { return a + (b !== bits[k] ? 2 : 0) + ((wc.indexOf(k) >= 0) !== (changing.indexOf(k) >= 0) ? 1 : 0); }, 0);
      if (d < bestD) { bestD = d; best = i; }
    });
    var near = $('h-near');
    if (data.length) {
      near.href = data[best].url; near.textContent = 'Closest work: ' + data[best].title;
    }
    Array.prototype.forEach.call(document.querySelectorAll('.row'), function (r, i) { r.classList.toggle('near', i === best); });
    if (field) field.update(bits, best);
  }
  var field = null;
  // ---------- Field view: a black overlay with the hexagram in the centre, the six questions as six spokes,
  // and every work plotted by its answers. Opens when the home hexagram is clicked. ----------
  field = (function () {
    var NS = 'http://www.w3.org/2000/svg';
    var Q = Y.QUESTIONS || [];
    // Spokes: the inner field (lines 1 to 3) across the lower half, the outer field (lines 4 to 6) across the upper half.
    var ANG = [150, 90, 30, -30, -90, -150].map(function (d) { return d * Math.PI / 180; });
    var el, svg, hexEl, fbtns = [], tip, nameEl, pts = [], open = false, lastFocus = null, cur = null;
    function mk(tag, attrs, parent) {
      var n = document.createElementNS(NS, tag);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(n);
      return n;
    }
    // A work's place: the pull of each line it answers yang (a changing line pulls half), averaged, as in a radial plot.
    function place(w) {
      var x = 0, y = 0, s = 0, ch = w.ch || [];
      for (var i = 0; i < 6; i++) {
        var wt = (w.bits[i] ? 1 : 0); if (ch.indexOf(i) >= 0) wt = 0.5;
        x += wt * Math.cos(ANG[i]); y += wt * Math.sin(ANG[i]); s += wt;
      }
      return s ? { x: x / s, y: y / s } : { x: 0, y: 0 };
    }
    function build() {
      el = document.createElement('div');
      el.className = 'field'; el.id = 'field'; el.hidden = true;
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Field of works');
      el.innerHTML = '<button type="button" class="fclose" aria-label="Close">×</button>' +
        '<button type="button" class="fcast" aria-label="Cast with three coins" lang="zh-Hant">卜</button>' +
        '<p class="fnote">Each work sits nearer the questions it answers yang. A line in transition pulls half way. Tap a line of the hexagram to change it.</p>' +
        '<div class="fhex"><div class="lines flines"></div><p class="fname"></p></div><div class="ftip" hidden><img alt=""><p></p></div>';
      svg = mk('svg', { 'class': 'fsvg', 'aria-hidden': 'true' });
      el.insertBefore(svg, el.firstChild);
      hexEl = el.querySelector('.fhex'); tip = el.querySelector('.ftip'); nameEl = el.querySelector('.fname');
      var lines = el.querySelector('.flines');
      for (var i = 5; i >= 0; i--) {
        var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<span></span><em></em>';
        (function (k) { b.addEventListener('click', function () { v[k] = NEXT[v[k]]; draw(); }); })(i);
        lines.appendChild(b); fbtns[i] = b;
      }
      el.querySelector('.fclose').addEventListener('click', close);
      el.querySelector('.fcast').addEventListener('click', cast);
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); close(); }
        if (e.key === 'Tab') { // keep focus inside the view
          var f = Array.prototype.slice.call(el.querySelectorAll('button, a[href]'));
          var first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
      document.body.appendChild(el);
      window.addEventListener('resize', function () { if (open) layout(); });
    }
    // Width of a text element, measured once it is on the page (falls back to an estimate).
    function tw(t, size) {
      try { var w = t.getComputedTextLength(); if (w > 0) return w; } catch (e) {}
      return String(t.textContent).length * size * 0.56;
    }
    function hit(a, b) { return a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1; }
    function layout() {
      var W = window.innerWidth, H = window.innerHeight, small = W < 761;
      var cx = W / 2, cy = H / 2 + (small ? 10 : 0), R = Math.min(W * (small ? 0.4 : 0.34), H * 0.34);
      var TS = small ? 13 : 15, AS = small ? 15 : 18, SS = small ? 12 : 13.2; // title, axis title and axis description sizes
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', W); svg.setAttribute('height', H);
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var g = mk('g', { 'class': 'fgrid' }, svg);
      var blocks = []; // boxes that titles must keep clear of
      ANG.forEach(function (a, i) {
        mk('line', { x1: cx, y1: cy, x2: cx + R * Math.cos(a), y2: cy + R * Math.sin(a), 'class': 'spoke' }, g);
        var q = Q[i] || { label: 'Line ' + (i + 1), theme: '', yang: '' };
        var gap = small ? 12 : 20, lx = cx + (R + gap) * Math.cos(a), ly = cy + (R + gap) * Math.sin(a);
        var t = mk('text', { 'class': 'qlbl' }, g); t.textContent = (i + 1) + ' ' + q.label.toUpperCase();
        var t2 = mk('text', { 'class': 'qsub' }, g); t2.textContent = q.theme + (q.yang ? ' · ' + q.yang.split(':')[0] : '');
        var bw = Math.max(tw(t, AS), small ? 0 : tw(t2, SS)), bh = AS + (small ? 0 : SS + 6);
        // The two lines are always left-aligned to each other; the block sits beside, above or below the spoke's end.
        var left = Math.abs(Math.cos(a)) < 0.2 ? lx - bw / 2 : Math.cos(a) > 0 ? lx : lx - bw;
        var top = Math.sin(a) < -0.5 ? ly - bh : Math.sin(a) > 0.5 ? ly : ly - bh / 2;
        left = Math.max(12, Math.min(left, W - 12 - bw)); // keep it on screen
        t.setAttribute('x', left); t.setAttribute('y', top + AS * 0.8);
        t2.setAttribute('x', left); t2.setAttribute('y', top + AS + SS * 0.8 + 6);
        blocks.push({ x1: left - 6, x2: left + bw + 6, y1: top - 4, y2: top + bh + 4 });
      });
      var hexR = Math.max(46, R * 0.2), size = Math.max(70, R * 0.3);
      blocks.push({ x1: cx - size / 2 - 10, x2: cx + size / 2 + 10, y1: cy - size / 2 - 10, y2: cy + size / 2 + 34 }); // the hexagram and its name
      blocks.push({ x1: W - 88, x2: W, y1: 0, y2: 148 }); // close and cast buttons
      var lg = mk('g', { 'class': 'fnear' }, svg);
      var wg = mk('g', { 'class': 'fworks' }, svg);
      function spot(p, i) {
        var m = Math.sqrt(p.x * p.x + p.y * p.y), ang = m > 0.001 ? Math.atan2(p.y, p.x) : (i * 2.399963) % (2 * Math.PI);
        var r = hexR + 22 + (R * 0.95 - hexR - 22) * Math.pow(Math.min(1, m), 0.6);
        return { x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r };
      }
      pts = data.map(function (w, i) {
        // Distance from the centre grows with how strongly the answers lean one way; balanced works stay close to the hexagram.
        var q = spot(place(w), i), x = q.x, y = q.y;
        // A work on the hexagram as it stands now gets the line, and its title is set larger and in italic.
        var on = !!el._bits && w.bits.join('') === el._bits.join(''), ts = on ? TS * 1.2 : TS;
        var a = mk('a', { href: w.url, 'class': 'fw' + (on ? ' on' : '') }, wg);
        var c = mk('circle', { r: 3.5 }, a), t = mk('text', {}, a);
        t.textContent = w.title;
        return { x: x, y: y, w: w, i: i, a: a, c: c, t: t, left: x < cx - 4, on: on, ts: ts, tw: tw(t, ts) };
      });
      // Keep titles from overlapping each other, the axis labels, the hexagram and the screen edge.
      function box(p) {
        var w = p.tw * 1.08; // room for the heavier weight on rollover
        var x1 = p.left ? p.x - 10 - w : p.x - 6, x2 = p.left ? p.x + 6 : p.x + 10 + w;
        var ts = p.ts || TS;
        return { x1: x1 - 3, x2: x2 + 3, y1: p.y - ts * 0.75 - 3, y2: p.y + ts * 0.45 + 3 };
      }
      for (var it = 0; it < 400; it++) {
        var moved = false;
        for (var i1 = 0; i1 < pts.length; i1++) {
          var A = box(pts[i1]);
          for (var j1 = i1 + 1; j1 < pts.length; j1++) {
            var B = box(pts[j1]);
            if (!hit(A, B)) continue;
            var oy = Math.min(A.y2 - B.y1, B.y2 - A.y1), ox = Math.min(A.x2 - B.x1, B.x2 - A.x1);
            var up = pts[i1].y < pts[j1].y || (pts[i1].y === pts[j1].y && i1 < j1);
            if (oy <= ox) { var s = oy / 2 + 0.5; pts[i1].y += up ? -s : s; pts[j1].y += up ? s : -s; }
            else { var lft = pts[i1].x < pts[j1].x, s2 = ox / 2 + 0.5; pts[i1].x += lft ? -s2 : s2; pts[j1].x += lft ? s2 : -s2; }
            moved = true; A = box(pts[i1]);
          }
          for (var k = 0; k < blocks.length; k++) {
            var K = blocks[k];
            if (!hit(A, K)) continue;
            var dyUp = A.y2 - K.y1, dyDown = K.y2 - A.y1, dxL = A.x2 - K.x1, dxR = K.x2 - A.x1;
            var mn = Math.min(dyUp, dyDown, dxL, dxR);
            if (mn === dyUp) pts[i1].y -= dyUp + 0.5; else if (mn === dyDown) pts[i1].y += dyDown + 0.5;
            else if (mn === dxL) pts[i1].x -= dxL + 0.5; else pts[i1].x += dxR + 0.5;
            moved = true; A = box(pts[i1]);
          }
          // stay on screen
          if (A.x1 < 12) pts[i1].x += 12 - A.x1; if (A.x2 > W - 12) pts[i1].x -= A.x2 - (W - 12);
          if (A.y1 < 12) pts[i1].y += 12 - A.y1; if (A.y2 > H - 12) pts[i1].y -= A.y2 - (H - 12);
        }
        if (!moved) break;
      }
      pts.forEach(function (p) {
        p.c.setAttribute('cx', p.x); p.c.setAttribute('cy', p.y);
        p.t.setAttribute('x', p.x + (p.left ? -10 : 10)); p.t.setAttribute('y', p.y + (p.ts || TS) * 0.35);
        p.t.setAttribute('text-anchor', p.left ? 'end' : 'start');
        p.a.addEventListener('mouseenter', function () { showTip(p); });
        p.a.addEventListener('focus', function () { showTip(p); });
        p.a.addEventListener('mouseleave', hideTip); p.a.addEventListener('blur', hideTip);
      });
      hexEl.style.left = (cx - size / 2) + 'px'; hexEl.style.top = (cy - size / 2) + 'px'; hexEl.style.width = size + 'px';
      // A line from the centre to each work placed on the hexagram as it stands now. No such work, no line.
      pts.forEach(function (q) { if (q.on) mk('line', { x1: cx, y1: cy, x2: q.x, y2: q.y }, lg); });
    }
    function showTip(p) {
      var w = p.w; if (!w.th && !w.sum) return;
      var img = tip.querySelector('img'), txt = tip.querySelector('p');
      if (w.th) { img.src = w.th; img.hidden = false; } else img.hidden = true;
      txt.textContent = w.sum || '';
      tip.hidden = false;
      var W = window.innerWidth, H = window.innerHeight, tw = tip.offsetWidth, th = tip.offsetHeight;
      var x = p.x + 16, y = p.y + 40; // set well clear of the title, below it, or above when there is no room
      if (x + tw > W - 16) x = p.x - tw - 16;
      if (y + th > H - 16) y = p.y - th - 40;
      tip.style.left = Math.max(16, x) + 'px'; tip.style.top = Math.max(16, y) + 'px';
    }
    function hideTip() { tip.hidden = true; }
    function update(bits, best) {
      if (!el) return;
      if (bits) { el._bits = bits; el._best = best; }
      bits = el._bits; best = el._best;
      if (!bits) return;
      fbtns.forEach(function (b, i) {
        b.classList.toggle('y', bits[i] === 1);
        b.querySelector('em').textContent = v[i] === 9 ? '○' : v[i] === 6 ? '×' : '';
        b.setAttribute('aria-label', 'Line ' + (i + 1) + ', ' + (Q[i] ? Q[i].label : '') + '. ' + cap(NAME[v[i]]) + '. Tap for ' + NAME[NEXT[v[i]]] + '.');
      });
      var h = Y.hexagramOf(bits);
      nameEl.textContent = h.number + ' ' + h.zh + ' ' + h.name;
      if (open) layout();
    }
    function show() {
      if (!el) build();
      lastFocus = document.activeElement;
      el.hidden = false; open = true; document.documentElement.classList.add('fopen');
      draw();
      el.querySelector('.fclose').focus();
    }
    function close() {
      if (!el) return;
      el.hidden = true; open = false; hideTip(); document.documentElement.classList.remove('fopen');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    return { show: show, update: update };
  })();
  // On home, clicking the hexagram opens the field view; its lines are changed there.
  buttons.forEach(function (b) {
    b.addEventListener('click', function () { field.show(); });
  });
  function cast() {
    v = v.map(function () { var s = 0; for (var j = 0; j < 3; j++) s += Math.random() < 0.5 ? 2 : 3; return s; });
    draw();
  }
  $('h-cast').addEventListener('click', cast);
  draw();
})();
