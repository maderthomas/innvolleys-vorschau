/* Teams, Kader und Spiele.
   data/players.json:  { "name", "position", "number": null | 7, "photo": null | "IMG_6937", "teams": ["herren", "mixed"] }
   data/spiele.json:   wird von scripts/tvv-update.mjs aus tvv.at erzeugt (Tabelle, kommende Spiele, Ergebnisse); darf fehlen.
   Die Umschalter (Herren | Mixed) zeigen je Team: Liga, Tabellenplatz, Links zum TVV, naechste Spiele, letzte Ergebnisse, Kader. */
(function () {
  var liste = document.querySelector('[data-kader]');
  if (!liste) return;
  var PHOTO_DIR = 'assets/img/players/web/';
  // Versionsnummer der Vorschau (kader.js?v=...) auch an die Fotos haengen, damit ein neues Foto sofort erscheint
  var VER = (function () { var s = document.currentScript, m = s && /[?&]v=([\w]+)/.exec(s.src); return m ? '?v=' + m[1] : ''; })();
  var TVV = 'https://www.tvv.at/bewerbe/halle/meisterschaft';
  var TEAMS = {                                         // Rueckfall, falls data/spiele.json fehlt
    herren: { kurz: 'Herren', name: 'Inn’Volleys Innsbruck HB', liga: 'Herren Landesliga Serie B Grunddurchgang Ost', tableUrl: TVV + '/liga/?idliga=1549', teamUrl: TVV + '/mannschaften/mannschaft/?idmannschaft=5379' },
    mixed: { kurz: 'Mixed', name: 'Inn’Volleys Innsbruck MIX', liga: 'Mixed Grunddurchgang West', tableUrl: TVV + '/liga/?idliga=1531', teamUrl: TVV + '/mannschaften/mannschaft/?idmannschaft=5266' }
  };
  var spieler = [], spiele = null, aktiv = 'herren';
  var info = document.querySelector('[data-teaminfo]'), tabs = document.querySelectorAll('[data-team]');
  var PFEIL = '<svg class="m-arrow" viewBox="0 0 12 12" aria-hidden="true"><path class="m-arrow__stem" d="M1 6h8"/><path class="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5"/></svg>';

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function initials(name) {
    var p = name.replace(/\./g, '').trim().split(/\s+/);
    return (p[0].charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase();
  }
  function tag(iso) {
    if (!iso) return 'Termin offen';
    var d = new Date(iso + 'T12:00:00');
    return ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()] + ', ' + d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear();
  }

  function card(p) {
    var li = el('li', 'player'), media = el('div', 'player__media');
    if (p.photo) {
      var pic = document.createElement('picture'), src = document.createElement('source'), img = document.createElement('img');
      src.type = 'image/webp'; src.srcset = PHOTO_DIR + p.photo + '.webp' + VER;
      img.src = PHOTO_DIR + p.photo + '.jpg' + VER; img.alt = 'Porträt von ' + p.name;
      img.width = 600; img.height = 800; img.loading = 'lazy'; img.decoding = 'async';
      img.setAttribute('data-source', 'client'); img.setAttribute('data-subject', 'Spielerporträt');
      pic.appendChild(src); pic.appendChild(img); media.appendChild(pic);
    } else {
      media.classList.add('player__media--leer'); media.setAttribute('aria-hidden', 'true');
      media.appendChild(el('span', 'player__initialen', initials(p.name)));
    }
    if (p.number != null && p.number !== '') media.appendChild(el('span', 'player__nummer', String(p.number)));
    li.appendChild(media); li.appendChild(el('p', 'player__name', p.name)); li.appendChild(el('p', 'player__position', p.position));
    return li;
  }
  function joinCard() {
    var li = el('li', 'player player--frei'), a = el('a', 'player__link'), media = el('div', 'player__media player__media--frei');
    a.href = 'mailto:innvolleys.ibk@gmail.com?subject=Probetraining';
    media.setAttribute('aria-hidden', 'true'); media.appendChild(el('span', 'player__initialen', '+'));
    a.appendChild(media); a.appendChild(el('span', 'player__name', 'Dein Platz')); a.appendChild(el('span', 'player__position', 'Schreib uns für ein Probetraining'));
    li.appendChild(a); return li;
  }

  function teamInfo(key) {
    if (!info) return;
    var t = TEAMS[key], s = spiele && spiele.teams && spiele.teams[key] || null;
    var liga = s && s.liga || t.liga, tabelle = s && s.tableUrl || t.tableUrl, team = s && s.teamUrl || t.teamUrl, h = '';
    h += '<div class="teaminfo__kopf"><p class="teaminfo__name">' + esc(t.name) + '</p><p>' + esc(liga) + '</p>';
    if (s && s.rank) h += '<p class="teaminfo__platz"><span>' + s.rank + '.</span> Platz von ' + s.table.length + ', ' + s.points + (s.points === 1 ? ' Punkt' : ' Punkte') + ' aus ' + s.games + (s.games === 1 ? ' Spiel' : ' Spielen') + '</p>';
    h += '<p class="teaminfo__links"><a class="link" href="' + esc(tabelle) + '" target="_blank" rel="noopener">Alle Spiele und Tabelle beim TVV' + PFEIL + '</a></p></div>';
    var heute = new Date(), iso = heute.getFullYear() + '-' + ('0' + (heute.getMonth() + 1)).slice(-2) + '-' + ('0' + heute.getDate()).slice(-2);
    var kommend = s ? s.upcoming.filter(function (x) { return x.date && x.date >= iso; }) : [];
    var offen = s ? s.upcoming.filter(function (x) { return !x.date || x.date < iso; }) : [];
    h += '<div class="teaminfo__block"><p class="t-label">Nächste Spiele</p>';
    if (kommend.length || offen.length) {
      h += '<ul class="spielliste">';
      kommend.slice(0, 4).forEach(function (x) {
        h += '<li><span class="spielliste__wann">' + tag(x.date) + (x.time ? ', ' + esc(x.time) : '') + '</span><span class="spielliste__wer">' + (x.isHome ? 'Heim' : 'Auswärts') + ' gegen ' + esc(x.opponent) + '</span>' + (x.venue ? '<span class="spielliste__wo">' + esc(x.venue) + '</span>' : '') + '</li>';
      });
      offen.slice(0, Math.max(0, 4 - kommend.length)).forEach(function (x) {
        h += '<li><span class="spielliste__wann">Termin offen</span><span class="spielliste__wer">' + (x.isHome ? 'Heim' : 'Auswärts') + ' gegen ' + esc(x.opponent) + '</span></li>';
      });
      h += '</ul>';
    } else h += '<p class="teaminfo__leer">' + (s ? 'Derzeit sind keine Spiele angesetzt.' : 'Den Spielplan findest du beim TVV.') + '</p>';
    h += '</div><div class="teaminfo__block"><p class="t-label">Letzte Ergebnisse</p>';
    if (s && s.results.length) {
      h += '<ul class="spielliste">';
      s.results.slice(0, 3).forEach(function (x) {
        h += '<li><span class="spielliste__wann">' + tag(x.date) + '</span><span class="spielliste__wer">' + (x.isHome ? 'Heim' : 'Auswärts') + ' gegen ' + esc(x.opponent) + '</span><span class="spielliste__satz' + (x.won ? ' ist-sieg' : '') + '">' + esc(x.sets) + (x.won ? ' Sieg' : ' Niederlage') + '</span></li>';
      });
      h += '</ul>';
    } else h += '<p class="teaminfo__leer">' + (s ? 'Noch keine Ergebnisse in dieser Saison.' : 'Ergebnisse stehen beim TVV.') + '</p>';
    h += '</div>';
    if (spiele && spiele.updated) { var u = new Date(spiele.updated); h += '<p class="teaminfo__stand">Stand: ' + u.getDate() + '.' + (u.getMonth() + 1) + '.' + u.getFullYear() + ', Quelle: tvv.at. <a class="link" href="' + esc(team) + '" target="_blank" rel="noopener">Teamseite beim TVV</a></p>'; }
    info.innerHTML = h;
  }

  function zeigen(key) {
    aktiv = key;
    Array.prototype.forEach.call(tabs, function (b) { var an = b.getAttribute('data-team') === key; b.setAttribute('aria-pressed', an ? 'true' : 'false'); });
    var kader = spieler.filter(function (p) { return !p.teams || p.teams.indexOf(key) >= 0; });
    liste.textContent = '';
    kader.forEach(function (p) { liste.appendChild(card(p)); });
    liste.appendChild(joinCard());
    Array.prototype.forEach.call(document.querySelectorAll('[data-team-anzahl]'), function (n) { n.textContent = String(kader.length); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-team-name]'), function (n) { n.textContent = TEAMS[key].kurz; });
    teamInfo(key);
    document.dispatchEvent(new CustomEvent('kader:bereit'));
  }
  Array.prototype.forEach.call(tabs, function (b) {
    b.addEventListener('click', function () { zeigen(b.getAttribute('data-team')); });
  });

  var json = function (u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
  json('data/players.json').then(function (d) {
    spieler = d.players || [];
    Array.prototype.forEach.call(document.querySelectorAll('[data-kader-anzahl]'), function (n) { n.textContent = String(spieler.length); });
    document.documentElement.setAttribute('data-kader-bereit', '');
    zeigen(aktiv);
    return json('data/spiele.json').then(function (s) { spiele = s; teamInfo(aktiv); document.dispatchEvent(new CustomEvent('kader:bereit')); }).catch(function () {});
  }).catch(function () {
    liste.insertAdjacentHTML('beforebegin', '<p class="kader__fehler">Der Kader konnte nicht geladen werden. Bitte die Seite über einen Webserver öffnen (siehe README).</p>');
  });
})();
