/* Markiert im Menü die Sektion, die gerade auf dem Bildschirm ist. */
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav__links .nav__link[href^="#"]'));
  if (!links.length || !('IntersectionObserver' in window)) return;
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
  var seen = {};
  function mark() {
    var best = null, bestTop = -Infinity, mid = window.innerHeight * 0.4;
    Object.keys(seen).forEach(function (id) {
      var r = seen[id].getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid && r.top >= bestTop) { best = id; bestTop = r.top; }
    });
    links.forEach(function (a) {
      if (best && byId[best] === a) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  }
  Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) seen[id] = s; });
  var tick = false;
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; mark(); }); } }, { passive: true });
  window.addEventListener('resize', mark);
  mark();
})();

/* Instagram, Zwei-Klick-Lösung: Erst nach dem Klick wird das Snippet des Feed-Dienstes aus dem <template> in die Seite gesetzt.
   Ist das <template> leer, bleibt der Knopf ein normaler Link zum Profil. */
(function () {
  var box = document.querySelector('[data-insta]'); if (!box) return;
  var vorlage = box.querySelector('template[data-insta-snippet]'), knopf = box.querySelector('[data-insta-laden]');
  var hinweis = box.querySelector('[data-insta-hinweis]'), feed = box.querySelector('[data-insta-feed]');
  if (!vorlage || !knopf || !feed || !vorlage.content || !vorlage.content.children.length) return;
  knopf.textContent = 'Instagram-Beiträge laden';
  knopf.removeAttribute('target');
  if (hinweis) hinweis.textContent = 'Mit dem Klick werden Inhalte von Instagram über einen Feed-Dienst geladen. Dabei werden Daten (z. B. deine IP-Adresse) an diese Anbieter übertragen.';
  knopf.addEventListener('click', function (e) {
    e.preventDefault();
    Array.prototype.forEach.call(vorlage.content.cloneNode(true).childNodes, function (n) {
      if (n.nodeType !== 1) return;
      if (n.tagName === 'SCRIPT') {                      // Skripte aus einem <template> laufen nur, wenn sie neu angelegt werden
        var s = document.createElement('script');
        Array.prototype.forEach.call(n.attributes, function (a) { s.setAttribute(a.name, a.value); });
        s.text = n.text; feed.appendChild(s);
      } else feed.appendChild(n.cloneNode(true));
    });
    feed.hidden = false;
    box.querySelector('.insta__vorschau').hidden = true;
    feed.setAttribute('tabindex', '-1'); feed.focus();
  });
})();
