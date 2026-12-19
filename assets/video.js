/* Load a video player only when the visitor asks for it. */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('a.vid[data-embed]'), function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = a.getAttribute('data-embed');
      f.title = a.getAttribute('data-title') || 'Video';
      f.allow = 'autoplay; fullscreen; picture-in-picture';
      f.allowFullscreen = true;
      var d = document.createElement('div');
      d.className = 'vid';
      d.appendChild(f);
      a.parentNode.replaceChild(d, a);
    });
  });
})();
