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
      b.setAttribute('aria-label', 'Line ' + (i + 1) + '. ' + (tip || cap(NAME[v[i]]) + '.') + ' Tap for ' + NAME[NEXT[v[i]]] + '.');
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
  }
  buttons.forEach(function (b, i) {
    b.addEventListener('click', function () { v[i] = NEXT[v[i]]; draw(); });
  });
  $('h-cast').addEventListener('click', function () {
    v = v.map(function () { var s = 0; for (var j = 0; j < 3; j++) s += Math.random() < 0.5 ? 2 : 3; return s; });
    draw();
  });
  draw();
})();
