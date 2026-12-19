/* Photo carousel: a native scroller with Previous and Next buttons and arrow keys. */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.car .track'), function (track) {
    var car = track.parentNode, slides = track.children, count = car.querySelector('.count');
    var prev = car.querySelector('[data-dir="-1"]'), next = car.querySelector('[data-dir="1"]');
    function index() { return Math.round(track.scrollLeft / track.clientWidth); }
    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollTo({ left: i * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
    }
    function update() {
      var i = index();
      count.textContent = (i + 1) + ' / ' + slides.length;
      prev.disabled = i === 0; next.disabled = i === slides.length - 1;
      var s = car.getAttribute('data-side'); if (s) mark(s);
    }
    prev.addEventListener('click', function () { go(index() - 1); });
    next.addEventListener('click', function () { go(index() + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index() - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(index() + 1); }
    });
    // click the left or right half of a photo to go back or on; hovering shows < or >
    var media = function (el) { return el && el.closest && el.closest('a, button, iframe, video, .vid'); };
    function side(e) {
      var r = track.getBoundingClientRect(), img = slides[index()] && slides[index()].querySelector('img');
      if (!img || slides[index()].querySelector('.vid')) return '';
      var ir = img.getBoundingClientRect();
      if (e.clientY < ir.top || e.clientY > ir.bottom) return '';
      return e.clientX < r.left + r.width / 2 ? 'l' : 'r';
    }
    function mark(s) {
      var i = index();
      if ((s === 'l' && i === 0) || (s === 'r' && i === slides.length - 1)) s = '';
      if (s) car.setAttribute('data-side', s); else car.removeAttribute('data-side');
      return s;
    }
    track.addEventListener('mousemove', function (e) { mark(media(e.target) ? '' : side(e)); });
    track.addEventListener('mouseleave', function () { mark(''); });
    track.addEventListener('click', function (e) {
      if (media(e.target)) return;
      var s = side(e);
      if (s === 'l') go(index() - 1); else if (s === 'r') go(index() + 1);
    });
    var t; track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(update, 60); }, { passive: true });
    update();
  });
})();
