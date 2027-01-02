/* Das Ballspiel der Inn'Volleys-Seite (ohne Bibliothek, nur transform und opacity):
   1. Schichten:  jede Sektion bleibt stehen (position: sticky), die naechste schiebt sich darueber; die verdeckte dunkelt ab.
   2. Der Ball:   fliegt beim Scrollen in Boegen von Ziel zu Ziel (<i class="ball-spot" data-ball="...">) und loest dort einen Treffer aus.
   3. Treffer:    Worte huepfen, die Anzeigetafel zaehlt, das Netz schwingt, der Kader springt zum Block, das Feld zeichnet sich, ...
   4. Klick:      ein Klick auf eine freie Stelle wirft einen kleinen Ball, der am unteren Rand aufspringt.
   5. Einblenden: Elemente mit data-zeigen oeffnen sich, sobald sie ins Bild kommen.
   Laeuft nur mit der Klasse "spiel" auf <html> (im <head> gesetzt, nicht bei "Bewegung reduzieren"). */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('spiel')) return;

  /* Hallenball in Gelb und Blau: drei geschwungene blaue Bahnen auf gelbem Grund, dunkle Naehte. Ohne Schrift und ohne Marke. */
  var BAHN = 'M50 50C37 37 33 15 50-4L96 14C74 15 60 29 50 50Z';
  var BALL_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#f6cf1b"/>' +
    '<g fill="#1c4da1" stroke="#0e2a5c" stroke-width="1.4" stroke-linejoin="round">' +
    '<path d="' + BAHN + '"/><path d="' + BAHN + '" transform="rotate(120 50 50)"/><path d="' + BAHN + '" transform="rotate(240 50 50)"/></g>' +
    '<g fill="none" stroke="#0e2a5c" stroke-width="1.2" stroke-linecap="round"><path d="M50 50C60 62 62 80 52 96"/><path d="M50 50C60 62 62 80 52 96" transform="rotate(120 50 50)"/><path d="M50 50C60 62 62 80 52 96" transform="rotate(240 50 50)"/></g>' +
    '<circle cx="50" cy="50" r="48" fill="none" stroke="#0e2a5c" stroke-width="2"/></svg>';
  function ballHTML() { return '<span class="ball__dreh" style="clip-path:circle(49% at 50% 50%)">' + BALL_SVG + '</span><span class="ball__licht"></span>'; }

  var seitenende = 0, vh = window.innerHeight, vw = window.innerWidth, ORT = document.querySelector('footer.closing .closing__cta') || document.body;
  var sections = Array.prototype.slice.call(document.querySelectorAll('main > section, footer.closing'));
  var spots = Array.prototype.slice.call(document.querySelectorAll('.ball-spot'));
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var ease = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };

  /* ---------- 1. Schichten ---------- */
  sections.forEach(function (s) {
    var d = document.createElement('div');
    d.className = 'schatten'; d.setAttribute('aria-hidden', 'true');
    s.appendChild(d);
    s._schatten = d; s._wrap = s.querySelector(':scope > .wrap'); s._c = -1;
  });
  function messen() {
    vh = window.innerHeight; vw = window.innerWidth; seitenende = root.scrollHeight - vh;
    var br = ball ? ball.offsetWidth / 2 : 17;
    (window.IVIFiguren || []).forEach(function (f) { f.treffpunkt(br); });
    sections.forEach(function (s) {
      s._h = s.offsetHeight;
      s._halt = Math.min(0, vh - s._h);
      if (s.classList.contains('haelt')) s.style.setProperty('--halt', s._halt + 'px');
    });
  }
  var unruhig = false;
  var heroText = document.querySelector('.hero__text'), scheibe = document.querySelector('.buehne__scheibe'), ringEl = document.querySelector('.buehne__ring'), teamEl = document.querySelector('.buehne__team');
  function schichten() {
    unruhig = false;
    if (vw < 1024) return;
    for (var i = 0; i < sections.length - 1; i++) {
      var s = sections[i], next = sections[i + 1], ziel = 0;
      if (!s.classList.contains('haelt')) continue;
      ziel = clamp(1 - next.getBoundingClientRect().top / vh, 0, 1);
      var c = s._c < 0 ? ziel : s._c + (ziel - s._c) * 0.16;          // weich nachziehen
      if (Math.abs(ziel - c) < 0.0015) c = ziel; else unruhig = true;
      if (c === s._c) continue;
      s._c = c;
      s._schatten.style.opacity = (c * 0.62).toFixed(3);
      if (i === 0 && heroText) {                                       // Hero: die Ebenen gehen auseinander
        heroText.style.transform = 'translate3d(0,' + (-90 * c).toFixed(1) + 'px,0)';
        heroText.style.opacity = (1 - c * 1.15).toFixed(3);
        if (scheibe) scheibe.style.transform = 'scale(' + (1 + 0.55 * c).toFixed(4) + ')';
        if (ringEl) ringEl.style.transform = 'scale(' + (1 + 0.9 * c).toFixed(4) + ')';
        if (teamEl) teamEl.style.translate = '0 ' + (-30 * c).toFixed(1) + 'px';
      } else if (s._wrap) s._wrap.style.transform = c ? 'translate3d(0,' + (-40 * c).toFixed(1) + 'px,0) scale(' + (1 - 0.05 * c).toFixed(4) + ')' : '';
    }
  }

  /* ---------- Szene Geschichte: am Scrollen haengende Absaetze und Foto ---------- */
  var szene = document.querySelector('#geschichte.szene'), szP = szene ? szene.querySelectorAll('.geschichte__text > p') : [], szBild = szene ? szene.querySelector('.develop') : null, szStand = -1;
  function szeneBild() {
    if (!szene) return;
    var h = szene.offsetHeight, aktiv = vw >= 1280 && h > vh * 1.5;
    if (!aktiv) { if (szStand !== -2) { szStand = -2; Array.prototype.forEach.call(szP, function (p) { p.style.opacity = ''; p.style.transform = ''; }); } return; }
    var r = szene.getBoundingClientRect(), ziel = clamp(-r.top / (h - vh), 0, 1), vor = clamp(1 - r.top / vh, 0, 1);
    var p = szStand < 0 ? ziel : szStand + (ziel - szStand) * 0.16;
    if (Math.abs(ziel - p) < 0.0015) p = ziel; else unruhig = true;
    szStand = p;
    Array.prototype.forEach.call(szP, function (el, i) {
      var a = clamp(p * (szP.length + 0.6) - i * 0.9 + (i === 0 ? 1 : 0), 0, 1);
      el.style.opacity = (0.74 + 0.26 * a).toFixed(3);          // nie unter 7:1 Kontrast
      el.style.transform = 'translate3d(0,' + ((1 - a) * 14).toFixed(1) + 'px,0)';
    });
  }

  /* ---------- Worte der Ueberschriften in Spans legen ---------- */
  function worte(el) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var parts = ch.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var sp = document.createElement('span'); sp.className = 'wort'; sp.textContent = p; sp.style.setProperty('--n', n++);
            frag.appendChild(sp);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1 && !ch.classList.contains('ball-spot') && !ch.hasAttribute('data-kader-anzahl')) {
          if (ch.classList.contains('muted')) { ch.classList.add('wort'); ch.style.setProperty('--n', n++); } else walk(ch);
        }
      });
    })(el);
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-treffer="worte"]'), worte);
  Array.prototype.forEach.call(document.querySelectorAll('.partner-wand > .partner, .blockreihe > img'), function (el) {
    el.style.setProperty('--i', Array.prototype.indexOf.call(el.parentNode.children, el));
  });

  function nochmal(el, cls) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  }

  /* ---------- 3. Treffer ---------- */
  function zaehlen(box) {
    Array.prototype.forEach.call(box.querySelectorAll('[data-zaehler]'), function (dd) {
      var ziel = parseInt(dd.getAttribute('data-zaehler') || dd.textContent, 10);
      if (!isFinite(ziel)) return;
      if (!dd.getAttribute('data-zaehler')) dd.setAttribute('data-ziel', ziel);
      var von = Math.max(0, ziel - 12), t0 = performance.now();
      (function tick(now) {
        var t = clamp((now - t0) / 700, 0, 1);
        dd.textContent = String(Math.round(von + (ziel - von) * (1 - Math.pow(1 - t, 3))));
        if (t < 1) requestAnimationFrame(tick);
      })(t0);
    });
  }
  function blockwelle() {
    var karten = document.querySelectorAll('.kader .player');
    Array.prototype.forEach.call(karten, function (li, i) {
      if (i > 20) return;
      li.style.setProperty('--verzug', (i % 7) * 55 + Math.floor(i / 7) * 90 + 'ms');
      nochmal(li, 'springt');
    });
  }
  var TREFFER = {
    ueberschrift: function () { var a = document.querySelector('.anzeige'); if (a) zaehlen(a); },
    punkt: function () {
      var s = document.querySelector('#gemeinschaft strong');
      if (s && s.animate) s.animate([{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,.7,.2,1)' });
    },
    netz: function () { nochmal(document.querySelector('.netz'), 'ist-getroffen'); },
    block: function () { blockwelle(); },
    feld: function () { nochmal(document.querySelector('#geschichte-h'), 'ist-getroffen'); var f = document.querySelector('.feld'); if (f) f.classList.add('ist-getroffen'); },
    partner: function () { nochmal(document.querySelector('.partner-wand'), 'ist-getroffen'); },
    ziel: function (spot) { var b = spot.closest('.btn'); nochmal(b, 'ist-getroffen'); b.classList.add('hat-ball'); nochmal(document.querySelector('.blockreihe'), 'ist-getroffen'); }
  };
  function zuruck(spot) {
    var art = spot.getAttribute('data-ball');
    if (art === 'ziel') spot.closest('.btn').classList.remove('hat-ball');
    if (art === 'feld') { var f = document.querySelector('.feld'); if (f) f.classList.remove('ist-getroffen'); }
  }
  function stand(n) {
    var z = document.querySelector('.tafel__zahl'); if (z) z.textContent = String(n);
  }
  function ring(x, y, dunkel, gross) {
    var r = document.createElement('span');
    r.className = 'ring' + (dunkel ? ' ring--dunkel' : '');
    r.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    ORT.appendChild(r);
    if (!r.animate) { r.remove(); return; }
    r.animate([{ transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(.6)', opacity: 0.9 }, { transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + (gross ? 4.6 : 3.2) + ')', opacity: 0 }],
      { duration: 620, easing: 'cubic-bezier(.2,.7,.2,1)' }).onfinish = function () { r.remove(); };
  }

  /* ---------- 2. Der Ball ---------- */
  var zeiten = [], figuren = window.IVIFiguren || [];
  figuren.forEach(function (f) {
    /* data-folgt="angriff": die Figur (z. B. der gegnerische Block) springt im Takt der genannten Figur mit */
    var leit = f.el.getAttribute('data-folgt'), ziel = leit ? document.querySelector('.figur[data-figur="' + leit + '"] > .ball-spot') : f.spot;
    f.index = f.fest !== null ? -1 : spots.indexOf(ziel);
  });
  var ball = null, kern = null, spuren = [], verlauf = [], k = 0, drehung = 0, letztes = null, warInFlug = false, bx = null, by = null;
  if (spots.length > 1) {
    ball = document.createElement('div'); ball.className = 'ball ruht'; ball.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 3; i++) { var sp = document.createElement('span'); sp.className = 'ball__spur'; ball.appendChild(sp); spuren.push(sp); }
    kern = document.createElement('span'); kern.className = 'ball__kern'; kern.innerHTML = ballHTML();
    var dreh = kern.firstChild.firstChild; ball.appendChild(kern);
    var schatten = document.createElement('span'); schatten.className = 'ballschatten'; schatten.setAttribute('aria-hidden', 'true');
    var tafel = document.createElement('div'); tafel.className = 'tafel'; tafel.setAttribute('aria-hidden', 'true');
    tafel.innerHTML = '<span>Ballwechsel</span><span class="tafel__zahl">0</span>';
    ORT.appendChild(schatten); ORT.appendChild(ball);
    var leiste = document.querySelector('.nav__actions'); if (leiste) leiste.insertBefore(tafel, leiste.firstChild);
  }
  function ort(spot) {
    var r = spot.getBoundingClientRect(), g = ball ? ball.offsetWidth : 0, art = spot.getAttribute('data-ball');
    var x = r.left + (art === 'ziel' ? g / 2 : 0), y = r.top;
    return { x: x, y: y, top: r.top };
  }
  function fortschritt(spot, p) {
    var sec = spot.closest('main > section, footer.closing');
    var innen = sec ? p.top - sec.getBoundingClientRect().top : 0;
    /* Treffer, wenn die Sektion oben ankommt; liegt das Ziel tiefer als ein Bildschirm, dann auf 60 % der Hoehe */
    /* und nie hoeher, als die Seite am unteren Ende ueberhaupt scrollen kann (kurze letzte Sektionen) */
    var unten = p.top - (seitenende - window.scrollY) + 24;
    /* Treffer, solange die Sektion frei steht: eine kurze, sobald sie ganz im Bild ist; eine stehende (haelt), bevor die naechste sie verdeckt */
    var frei = sec && sec._h < vh ? innen + (vh - sec._h) * 0.6 : 0;
    if (sec && vw >= 1024 && sec.classList.contains('haelt')) frei = Math.max(frei, sec._halt + innen + vh * 0.08);
    var hitY = Math.max(innen <= vh - 60 ? innen : vh * 0.6, 96, unten, frei), span = Math.min(vh * 0.85, Math.max(vh * 0.4, vh * 1.25 - hitY));
    return clamp(1 - (p.top - hitY) / span, 0, 1);
  }
  function streifen(x, y, winkel) {
    var s = document.createElement('span'); s.className = 'streifen';
    ORT.appendChild(s);
    if (!s.animate) { s.remove(); return; }
    var basis = 'translate3d(' + (x - 120) + 'px,' + y + 'px,0) rotate(' + winkel + 'deg) ';
    s.animate([{ transform: basis + 'scaleX(.2)', opacity: 0.9 }, { transform: basis + 'scaleX(1.3)', opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = function () { s.remove(); };
  }
  function ballbild() {
    if (!ball) return;
    var P = spots.map(ort), T = spots.map(function (s, i) { return i === 0 ? 1 : fortschritt(s, P[i]); });
    var neu = 0;
    for (var i = 1; i < spots.length; i++) if (T[i] >= 0.995) neu = i;
    if (neu > k) {
      var sp = spots[neu], art = sp.getAttribute('data-ball');
      if (TREFFER[art]) TREFFER[art](sp);
      var q = ort(sp);
      var dunkel = !!sp.closest('.ground-inverse, .btn--primary'), wucht = sp.getAttribute('data-flug') === 'schmetter';
      ring(q.x, q.y, dunkel, wucht);
      if (wucht) setTimeout(function () { ring(q.x, q.y, dunkel, false); }, 110);
      stand(neu);
      if (kern.animate) kern.animate([{ transform: 'scale(1.32,.7)' }, { transform: 'scale(.9,1.1)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)' });
    } else if (neu < k) { for (var j = k; j > neu; j--) zuruck(spots[j]); stand(neu); }
    k = neu;
    /* die Figuren: Anlauf und Ausholen laufen mit dem anfliegenden Ball, der Kontakt faellt auf den Treffer, danach schwingen sie aus */
    figuren.forEach(function (f) {
      var i = f.index, p;
      if (i < 0) return;
      if (i === 0) p = k > 0 ? 1 : 0.75 * clamp(T[1] / 0.16, 0, 1) + (T[1] > 0.16 ? 0.25 * clamp((T[1] - 0.16) / 0.2, 0, 1) : 0);
      else if (k > i) p = 1;
      else if (k === i) p = 0.75 + (i + 1 < spots.length ? 0.25 * clamp(T[i + 1] / 0.3, 0, 1) : 0);   // am Ball: Kontakthaltung, bis er weiterfliegt
      else p = k === i - 1 ? 0.75 * clamp((T[i] - 0.25) / 0.75, 0, 1) : 0;
      f.setze(p);
    });
    var a = P[k], x = a.x, y = a.y, t = 0, hoehe = 0, boden = 0;
    if (k < spots.length - 1) {
      t = T[k + 1];
      var b = P[k + 1], flug = spots[k + 1].getAttribute('data-flug'), e = ease(t);
      var hub = Math.min(vh * 0.3, 240) * clamp((Math.min(Math.max(a.y, 84), b.y) - 84) / 220, 0.12, 1);
      if (flug === 'hoch') hub *= 1.7;
      if (flug === 'schmetter') { hub *= 0.12; e = Math.pow(t, 2.4); }           // der Angriff: flach und immer schneller
      var bogen = hub * Math.sin(Math.PI * t);
      if (t > 0) { y = Math.max(y, 84); x = x + (b.x - x) * e; var gerade = y + (b.y - y) * e; y = clamp(gerade - bogen, 84, vh + 80); hoehe = bogen; boden = gerade; }
    }
    var inFlug = t > 0.002 && t < 1;
    if (inFlug && !warInFlug && k === 0 && window.scrollY < vh) {       // der Aufschlag
      streifen(a.x, a.y, 28);
    }
    var g2 = ball.offsetWidth / 2 + 6; x = clamp(x, g2, vw - g2);
    warInFlug = inFlug;
    ball.classList.toggle('ruht', !inFlug && k === 0);
    if (letztes) drehung += (x - letztes.x) * 1.1 + (y - letztes.y) * 0.7;
    var v = letztes ? Math.hypot(x - letztes.x, y - letztes.y) : 0;
    letztes = { x: x, y: y };
    if (bx === null || !inFlug) { bx = x; by = y; } else { bx += (x - bx) * 0.3; by += (y - by) * 0.3; if (Math.abs(x - bx) + Math.abs(y - by) > 0.6) unruhig = true; x = bx; y = by; }
    ball.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    var g = ball.offsetWidth, so = inFlug && hoehe > 6 ? clamp(1 - hoehe / 320, 0.15, 0.7) : 0;
    schatten.style.opacity = so.toFixed(2);
    if (so) schatten.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (boden + g * 0.62).toFixed(1) + 'px,0) scale(' + (1.25 - so * 0.5).toFixed(2) + ')';
    dreh.style.transform = 'rotate(' + drehung.toFixed(1) + 'deg)';
    verlauf.unshift({ x: x, y: y }); if (verlauf.length > 10) verlauf.pop();
    spuren.forEach(function (s, i) {
      var h = verlauf[(i + 1) * 2] || { x: x, y: y };
      s.style.transform = 'translate3d(' + (h.x - x).toFixed(1) + 'px,' + (h.y - y).toFixed(1) + 'px,0) scale(' + (0.8 - i * 0.16) + ')';
      s.style.opacity = inFlug ? clamp(v / 50, 0, 1) * (0.3 - i * 0.08) : 0;
    });
  }

  /* ---------- Bild fuer Bild ---------- */
  var offen = false, nach = 0;
  function bild() {
    offen = false;
    schichten(); szeneBild(); ballbild(); einblenden();
    if (unruhig) nach = Math.max(nach, 2);
    if (nach-- > 0) anfordern();
  }
  function anfordern() { if (!offen) { offen = true; requestAnimationFrame(bild); } }
  function bewegt() { nach = 8; anfordern(); }
  var breite = vw, hoehe = vh;
  function neu() {
    if (window.innerWidth === breite && Math.abs(window.innerHeight - hoehe) < 140 && window.innerWidth < 1024) { bewegt(); return; }   // Adressleiste am Phone
    breite = window.innerWidth; hoehe = window.innerHeight; messen(); bewegt();
  }
  window.addEventListener('scroll', bewegt, { passive: true });
  window.addEventListener('resize', neu);
  window.addEventListener('load', function () { messen(); bewegt(); if (ball) ball.classList.add('ist-da'); });
  document.addEventListener('figuren:neu', function () { messen(); bewegt(); });
  document.addEventListener('kader:bereit', function () { messen(); bewegt(); });
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(function () { messen(); bewegt(); }); sections.forEach(function (s) { ro.observe(s); }); }
  messen(); bewegt();
  setTimeout(function () { if (ball) ball.classList.add('ist-da'); }, 1200);

  /* ---------- 5. Einblenden (ueber die Lage im Bild, weil eine Maske fuer den IntersectionObserver unsichtbar ist) ---------- */
  var zeigen = Array.prototype.slice.call(document.querySelectorAll('[data-zeigen]'));
  function einblenden() {
    if (!zeigen.length) return;
    zeigen = zeigen.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.86 && r.bottom > 0) { el.classList.add('ist-da'); return false; }
      return true;
    });
  }

  /* ---------- 4. Klick-Baelle ---------- */
  var baelle = [], laeuft = false, zuletzt = 0;
  function physik(now) {
    var dt = Math.min(0.032, (now - zuletzt) / 1000); zuletzt = now;
    var boden = window.innerHeight - 12;
    baelle = baelle.filter(function (b) {
      b.vy += 2200 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vx * dt * 1.6; b.alter += dt;
      if (b.y > boden) { b.y = boden; b.vy *= -0.58; b.vx *= 0.8; b.mal++; }
      if (b.x < 12 || b.x > window.innerWidth - 12) { b.vx *= -0.7; b.x = clamp(b.x, 12, window.innerWidth - 12); }
      var weg = b.mal > 3 || b.alter > 3 ? Math.min(1, (b.weg = (b.weg || 0) + dt * 3)) : 0;
      b.el.style.transform = 'translate3d(' + b.x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px,0) rotate(' + b.r.toFixed(0) + 'deg)';
      b.el.style.opacity = String(1 - weg);
      if (weg >= 1) { b.el.remove(); return false; }
      return true;
    });
    if (baelle.length) requestAnimationFrame(physik); else laeuft = false;
  }
  document.addEventListener('pointerdown', function (e) {
    if (e.button || e.target.closest('a, button, input, textarea, select, label, summary, .nav')) return;
    if (baelle.length >= 6) { var alt = baelle.shift(); alt.el.remove(); }
    var el = document.createElement('span'); el.className = 'klickball'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = BALL_SVG;
    ORT.appendChild(el);
    baelle.push({ el: el, x: e.clientX, y: e.clientY, vx: (Math.random() - 0.5) * 520, vy: -620 - Math.random() * 240, r: 0, mal: 0, alter: 0 });
    if (!laeuft) { laeuft = true; zuletzt = performance.now(); requestAnimationFrame(physik); }
  });
})();
