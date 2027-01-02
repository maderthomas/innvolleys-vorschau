/* Gezeichnete Spielfiguren der Inn'Volleys-Seite (Version 7), im Vereinstrikot und angelehnt an Leute aus dem Verein.
   Arme, Beine und Rumpf sind keine starren Teile mehr: ihr Umriss wird aus Gelenkpunkten und Breiten berechnet (band()),
   deshalb biegen sich Knie, Ellbogen und Ruecken weich. Die Haltung haengt an einer Phase p von 0 bis 1:
     0 .. 0.75  Anlauf, Ausholen, Absprung (laeuft mit dem anfliegenden Ball mit, js/spiel.js setzt p)
     0.75       Ballkontakt
     0.75 .. 1  Ausschwingen und Landen, danach Grundstellung
   Markup:  <div class="figur" data-figur="annahme" data-spieler="7"><i class="ball-spot"></i></div>
   Blick nach rechts im Halbprofil, Licht von links oben. Arm/Bein 1 ist dem Betrachter nah, 2 ist fern (hinter dem Koerper).
   Die Figuren tragen keine Namen. */
(function () {
  'use strict';
  var GOLD = '#f3be46', NAVY = '#0f2748';
  /* haar: Frisur aus HAAR; breit: halbe Schulterbreite; lacht: offenes Lachen */
  var SPIELER = {
    1: { haut: '#eab892', farbe: '#1f1a1a', haar: 'fransen', breit: 16.4, lacht: true, stoppel: .16 },
    3: { haut: '#edbd9a', farbe: '#4d3527', haar: 'hoch', breit: 16 },
    9: { haut: '#efc2a0', farbe: '#b98f55', haar: 'seite', breit: 15.6 },
    11: { haut: '#e8b591', farbe: '#33271f', haar: 'kurz', breit: 16.6, lacht: true, stoppel: .3 },
    20: { haut: '#eebf9e', farbe: '#29211f', haar: 'locken', breit: 16.4, lacht: true, brille: true },
    7: { haut: '#f0c5a6', farbe: '#5d412c', haar: 'bob', breit: 13.8, frau: true, lacht: true },
    10: { haut: '#eebf9d', farbe: '#4a3021', haar: 'zopf', breit: 13.8, frau: true, lacht: true, ohrring: true },
    12: { haut: '#c68d62', farbe: '#2b1d18', haar: 'hochgesteckt', breit: 13.6, frau: true, lacht: true, weiss: true },
    18: { haut: '#eec09f', farbe: '#38261d', haar: 'knoten', breit: 13.8, frau: true, lacht: true },
    /* Gegner der Spielfeld-Szene: erfunden, keine echten Personen; 'nummer' steht auf dem Trikot */
    g1: { nummer: 6, haut: '#e9bb97', farbe: '#6a482e', haar: 'kurz', breit: 16.4, rot: true },
    g2: { nummer: 4, haut: '#a86f49', farbe: '#191310', haar: 'fransen', breit: 16.2, stoppel: .3, rot: true },
    g3: { nummer: 8, haut: '#f1c8a8', farbe: '#c99a52', haar: 'zopf', breit: 13.8, frau: true, rot: true }
  };
  /* Winkel in Grad: 0 = haengt nach unten, negativ = nach vorn (nach rechts), 180 = nach oben.
     n Rumpfneigung (+ vor), d Rumpfdrehung (-1..1), luft Sprunghoehe, x Versatz, ko Kopfneigung, z Haende zusammen (0..1);
     a/e/w = Schulter/Ellbogen/Handgelenk, h/k = Huefte/Knie. */
  var NULL = { x: 0, luft: 0, n: 2, d: 0, ko: 0, z: 0, a1: 10, e1: -18, w1: 0, a2: -10, e2: -20, w2: 0, h1: 7, k1: 4, h2: -9, k2: 8 };
  function P(o) { var r = {}, k; for (k in NULL) r[k] = NULL[k]; for (k in o) r[k] = o[k]; return r; }
  var AKTIONEN = {
    /* Sprungaufschlag: Anwurf, tief gehen, Absprung mit Bogenspannung, Schlag ueber Kopf, Landung */
    aufschlag: { box: [0, -52, 200, 290], richtung: [0.25, -1], hand: 2, schritte: [
      [0, P({ n: -3, ko: -14, a2: -168, e2: -4, w2: 10, a1: 28, e1: -44, h1: 8, k1: 6, h2: -12, k2: 12 })],
      [0.28, P({ n: 14, ko: -16, a2: -150, e2: -6, a1: 78, e1: -20, h1: 24, k1: 44, h2: -42, k2: 66 })],
      [0.5, P({ luft: 28, n: -16, ko: -8, d: 0.4, a2: -138, e2: -18, a1: 146, e1: -88, h1: 32, k1: 66, h2: 10, k2: 46 })],
      [0.64, P({ luft: 44, n: -16, ko: -8, d: 0.35, a2: -104, e2: -34, a1: 152, e1: -80, h1: 36, k1: 66, h2: 14, k2: 48 })],
      [0.75, P({ luft: 46, n: 10, ko: -16, a1: 180, e1: 6, w1: 16, a2: -14, e2: -84, h1: 22, k1: 40, h2: -4, k2: 22 })],
      [0.86, P({ luft: 16, n: 24, ko: -10, d: -0.4, a1: 290, e1: -14, w1: 30, a2: 20, e2: -60, h1: 14, k1: 30, h2: -24, k2: 36 })],
      [1, P({ n: 4, a1: 365, e1: -18, a2: -14, e2: -24, h1: 9, k1: 10, h2: -15, k2: 18 })]] },
    /* Annahme: tiefe Beine, gestreckte Arme als Spielbrett, aus den Beinen nachschieben */
    annahme: { box: [0, 20, 200, 216], richtung: [0.15, -1], hand: 0, faust: true, schritte: [
      [0, P({ n: 16, ko: -8, a1: -22, e1: -42, a2: -28, e2: -42, h1: 18, k1: 22, h2: -30, k2: 40 })],
      [0.35, P({ x: -6, n: 26, ko: -10, z: .6, a1: -38, e1: -10, a2: -42, e2: -10, h1: 30, k1: 34, h2: -50, k2: 72 })],
      [0.62, P({ n: 30, ko: -12, z: 1, a1: -48, e1: 0, a2: -50, e2: 0, h1: 34, k1: 34, h2: -60, k2: 84 })],
      [0.75, P({ n: 24, ko: -14, z: 1, a1: -60, e1: 0, a2: -62, e2: 0, h1: 30, k1: 26, h2: -50, k2: 68 })],
      [0.88, P({ n: 14, ko: -16, z: 1, a1: -80, e1: 0, a2: -82, e2: 0, h1: 18, k1: 14, h2: -28, k2: 36 })],
      [1, P({ n: 8, ko: -4, a1: -24, e1: -34, a2: -30, e2: -34, h1: 12, k1: 12, h2: -18, k2: 24 })]] },
    /* Zuspiel: Ellbogen aussen, Haende ueber der Stirn zum Dach geformt, durch Arme und Beine strecken */
    zuspiel: { box: [0, -20, 200, 256], richtung: [0.05, -1], hand: 0, offen: true, schritte: [
      [0, P({ n: 4, ko: -6, a1: 14, e1: -60, a2: -30, e2: -70, h1: 10, k1: 12, h2: -14, k2: 20 })],
      [0.4, P({ n: 0, ko: -20, a1: 122, e1: 76, w1: -30, a2: -122, e2: -76, w2: 30, h1: 20, k1: 36, h2: -30, k2: 50 })],
      [0.75, P({ n: -3, ko: -22, a1: 138, e1: 64, w1: -30, a2: -136, e2: -66, w2: 30, h1: 13, k1: 18, h2: -20, k2: 28 })],
      [0.87, P({ luft: 5, n: 0, ko: -22, a1: 166, e1: 18, w1: 2, a2: -164, e2: -18, w2: -2, h1: 4, k1: 2, h2: -6, k2: 4 })],
      [1, P({ a1: 12, e1: -34, a2: -44, e2: -50 })]] },
    /* Angriff: Anlauf, Stemmschritt mit Armen hinten, Absprung, volle Bogenspannung, Schlag, Abklappen, Landung */
    angriff: { box: [-70, -70, 290, 308], richtung: [0.7, -0.7], hand: 1, schritte: [
      [0, P({ x: -66, n: 12, a1: 34, e1: -50, a2: -38, e2: -60, h1: 26, k1: 26, h2: -34, k2: 28 })],
      [0.16, P({ x: -46, n: 16, a1: -34, e1: -60, a2: 34, e2: -44, h1: -40, k1: 50, h2: 30, k2: 34 })],
      [0.32, P({ x: -22, n: 30, ko: -14, a1: 70, e1: -8, a2: 66, e2: -8, h1: 18, k1: 54, h2: -56, k2: 78 })],
      [0.44, P({ x: -8, luft: 10, n: 4, ko: -14, a1: 130, e1: -30, a2: -150, e2: -10, h1: 14, k1: 22, h2: -8, k2: 20 })],
      [0.6, P({ x: 0, luft: 52, n: -24, ko: 2, d: 0.35, a1: 140, e1: -92, w1: 10, a2: -138, e2: -14, h1: 46, k1: 82, h2: 24, k2: 72 })],
      [0.75, P({ x: 7, luft: 58, n: 12, ko: -18, a1: 182, e1: 8, w1: 22, a2: -10, e2: -92, h1: 12, k1: 52, h2: -16, k2: 34 })],
      [0.84, P({ x: 9, luft: 32, n: 30, ko: -14, d: -0.4, a1: 290, e1: -10, w1: 34, a2: 18, e2: -70, h1: 4, k1: 34, h2: -26, k2: 34 })],
      [0.94, P({ x: 10, n: 22, ko: -10, a1: 338, e1: -24, a2: 16, e2: -40, h1: 16, k1: 40, h2: -40, k2: 62 })],
      [1, P({ x: 10, n: 4, a1: 370, e1: -20 })]] },
    /* Block: Haende vor der Brust, tief gehen, senkrecht hoch, Arme und Haende ueber das Netz schieben */
    block: { box: [0, -76, 200, 314], richtung: [0.3, -1], hand: 0, offen: true, schritte: [
      [0, P({ n: 4, ko: -8, a1: 20, e1: -164, a2: -36, e2: -128, h1: 10, k1: 14, h2: -14, k2: 22 })],
      [0.4, P({ n: 14, ko: -14, a1: 34, e1: -160, a2: -30, e2: -124, h1: 28, k1: 54, h2: -42, k2: 70 })],
      [0.6, P({ luft: 30, n: 0, ko: -12, a1: 164, e1: -2, a2: -166, e2: -6, h1: 8, k1: 10, h2: -4, k2: 8 })],
      [0.75, P({ luft: 52, n: 4, ko: -10, a1: 174, e1: 14, w1: 14, a2: -166, e2: 8, w2: 14, h1: 14, k1: 24, h2: -6, k2: 14 })],
      [0.9, P({ n: 10, ko: -8, a1: 120, e1: -20, a2: -120, e2: -50, h1: 24, k1: 44, h2: -34, k2: 56 })],
      [1, P({ n: 4, ko: -6, a1: 20, e1: -164, a2: -36, e2: -128, h1: 10, k1: 14, h2: -14, k2: 22 })]] },
    /* Abwehr: Ausfallschritt, tief unter den Ball, flach nach vorn strecken */
    abwehr: { box: [-30, 50, 270, 186], richtung: [0.2, -1], hand: 0, faust: true, schritte: [
      [0, P({ n: 22, ko: -12, a1: -20, e1: -44, a2: -30, e2: -44, h1: 22, k1: 30, h2: -38, k2: 54 })],
      [0.4, P({ x: 12, n: 40, ko: -16, z: .7, a1: -34, e1: -6, a2: -38, e2: -6, h1: 42, k1: 30, h2: -72, k2: 96 })],
      [0.75, P({ x: 32, n: 50, ko: -26, z: 1, a1: -60, e1: 0, a2: -64, e2: 0, h1: 62, k1: 12, h2: -88, k2: 114 })],
      [0.9, P({ x: 36, n: 50, ko: -30, z: 1, a1: -80, e1: 0, a2: -84, e2: 0, h1: 64, k1: 8, h2: -84, k2: 108 })],
      [1, P({ x: 20, n: 34, ko: -14, a1: -26, e1: -30, a2: -34, e2: -30, h1: 38, k1: 30, h2: -62, k2: 86 })]] }
  };
  var HX = 100, HY = 140, OBER = 30, UNTER = 27, SCHENKEL = 46, SCHIEN = 44, RUMPF = 57, SOHLE = 8, BODEN = HY + SCHENKEL + SCHIEN + SOHLE;
  var RAD = Math.PI / 180, zaehler = 0;

  function klemme(v, a, b) { return v < a ? a : v > b ? b : v; }
  function f1(v) { return v.toFixed(1); }
  function ton(hex, f) {          // f < 1 dunkler, f > 1 heller
    var n = parseInt(hex.slice(1), 16), c = function (v) { return Math.round(f <= 1 ? v * f : v + (255 - v) * (f - 1)); };
    return '#' + ((1 << 24) + (c((n >> 16) & 255) << 16) + (c((n >> 8) & 255) << 8) + c(n & 255)).toString(16).slice(1);
  }
  /* Schatten auf der Haut: waermer, nicht nur dunkler */
  function hautschatten(hex) {
    var n = parseInt(hex.slice(1), 16);
    return '#' + ((1 << 24) + (Math.round(((n >> 16) & 255) * .8) << 16) + (Math.round(((n >> 8) & 255) * .68) << 8) + Math.round((n & 255) * .64)).toString(16).slice(1);
  }

  /* ---------- Umriss aus Mittellinie und Breiten ---------- */
  function richt(w) { return [-Math.sin(w * RAD), Math.cos(w * RAD)]; }
  function plus(p, w, l) { var r = richt(w); return [p[0] + r[0] * l, p[1] + r[1] * l]; }
  function misch(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  /* Glied A-B-C: t 0..1 = A nach B, 1..2 = B nach C, um das Gelenk B herum abgerundet */
  function glied(A, B, C) {
    var R = .3, p = misch(A, B, 1 - R), q = misch(B, C, R);
    return function (t) {
      if (t <= 1 - R) return misch(A, B, t);
      if (t >= 1 + R) return misch(B, C, t - 1);
      var u = (t - 1 + R) / (2 * R); return misch(misch(p, B, u), misch(B, q, u), u);
    };
  }
  /* Breite bei t aus Stuetzstellen [t, links, rechts]; links = Rueckseite, wenn das Glied haengt */
  function breite(tab, t) {
    var i = 1; while (i < tab.length - 1 && t > tab[i][0]) i++;
    var a = tab[i - 1], b = tab[i], u = klemme((t - a[0]) / (b[0] - a[0]), 0, 1); u = u * u * (3 - 2 * u);
    return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }
  function weg(pts, weiter) {
    var s = (weiter ? 'L' : 'M') + f1(pts[0][0]) + ' ' + f1(pts[0][1]), i;
    for (i = 1; i < pts.length - 1; i++) s += 'Q' + f1(pts[i][0]) + ' ' + f1(pts[i][1]) + ' ' + f1((pts[i][0] + pts[i + 1][0]) / 2) + ' ' + f1((pts[i][1] + pts[i + 1][1]) / 2);
    return s + 'L' + f1(pts[i][0]) + ' ' + f1(pts[i][1]);
  }
  /* liefert { d: Umriss, s: Schattenform, l: Lichtkante, ende: Saumlinie }; plusB = Stoff liegt weiter als die Haut */
  function band(linie, tab, t0, t1, plusB, rundA, rundE, n) {
    var L = [], R = [], S = [], i, t, p, a, b, dx, dy, l, w, nx, ny, c, so; n = n || 14;
    for (i = 0; i <= n; i++) {
      t = t0 + (t1 - t0) * i / n; p = linie(t); a = linie(t - .02); b = linie(t + .02);
      dx = b[0] - a[0]; dy = b[1] - a[1]; l = Math.hypot(dx, dy) || 1; nx = -dy / l; ny = dx / l;     // zeigt nach links, wenn das Glied haengt
      w = breite(tab, t); w = [w[0] + plusB, w[1] + plusB];
      L.push([p[0] + nx * w[0], p[1] + ny * w[0]]); R.push([p[0] - nx * w[1], p[1] - ny * w[1]]);
      c = -(nx * .8 + ny * .6);                                                                     // > 0: die rechte Seite liegt im Schatten
      so = c >= 0 ? 1 - c * .62 : -(1 + c * .62);
      S.push(so >= 0 ? [p[0] - nx * w[1] * so, p[1] - ny * w[1] * so] : [p[0] - nx * w[0] * so, p[1] - ny * w[0] * so]);
      S[i].c = c;
    }
    var rw = breite(tab, t1), re = (rw[0] + rw[1]) / 2 + plusB, aw = breite(tab, t0), ra = (aw[0] + aw[1]) / 2 + plusB;
    var bogenE = rundE ? 'A' + f1(re) + ' ' + f1(re) + ' 0 0 0 ' + f1(R[n][0]) + ' ' + f1(R[n][1]) : '', bogenA = rundA ? 'A' + f1(ra) + ' ' + f1(ra) + ' 0 0 0 ' + f1(L[0][0]) + ' ' + f1(L[0][1]) : '';
    var mitte = S[n >> 1].c >= 0, aussen = mitte ? R : L, hell = mitte ? L : R;
    return { d: weg(L) + bogenE + weg(R.slice().reverse(), true) + bogenA + 'Z', s: weg(S) + weg(aussen.slice().reverse(), true) + 'Z', l: weg(hell), ende: 'M' + f1(L[n][0]) + ' ' + f1(L[n][1]) + 'L' + f1(R[n][0]) + ' ' + f1(R[n][1]) };
  }
  var ARM = [[0, 5, 5], [.35, 5, 4.7], [.8, 3.9, 3.7], [1, 3.9, 3.7], [1.3, 4.4, 4.1], [1.7, 3.2, 3], [2, 2.5, 2.4]];
  var BEIN = [[0, 8.2, 7.8], [.35, 8.2, 8], [.8, 5.8, 5.8], [1, 5.3, 5.5], [1.12, 5.2, 4.8], [1.36, 6.5, 4.3], [1.7, 4, 3.3], [2, 3, 3]];
  function schlank(tab, f) { return tab.map(function (z) { return [z[0], z[1] * f, z[2] * f]; }); }
  var ARM_F = schlank(ARM, .84), BEIN_F = schlank(BEIN, .95);

  /* ---------- Kopf: Halbprofil nach rechts, gezeichnet in einem Feld von rund 100 Einheiten ---------- */
  function kringel(liste, farbe) { return '<g fill="' + farbe + '">' + liste.map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '"/>'; }).join('') + '</g>'; }
  function pfad(d, farbe, mehr) { return '<path d="' + d + '" fill="' + farbe + '"' + (mehr || '') + '/>'; }
  function strich(d, farbe, breit, mehr) { return '<path d="' + d + '" fill="none" stroke="' + farbe + '" stroke-width="' + breit + '" stroke-linecap="round" stroke-linejoin="round"' + (mehr || '') + '/>'; }
  var SEITEN = 'M-37 6C-42 -14 -40 -34 -30 -44L-12 -44C-20 -34 -25 -18 -25 -2C-26 3 -29 1 -30 -6C-33 -8 -35 0 -37 6Z';
  var HAAR = {
    fransen: function (f, g) { return { vorn: pfad('M-37 6C-43 -18 -41 -44 -21 -56C2 -67 35 -60 41 -36C42 -28 40 -19 36 -12C35 -22 32 -29 26 -34C18 -26 0 -24 -13 -31C-20 -25 -24 -14 -25 -2C-26 3 -29 1 -30 -6C-33 -8 -35 0 -37 6Z', f) +
      strich('M-28 -40C-16 -54 8 -58 26 -48M-18 -40C-6 -48 12 -50 26 -42', g, 2.6, ' opacity=".8"') }; },
    kurz: function (f, g) { return { vorn: pfad('M-37 6C-42 -18 -39 -42 -21 -52C0 -61 30 -57 38 -37C39 -30 38 -24 36 -17C35 -26 32 -31 28 -35C22 -41 14 -37 8 -38C0 -41 -8 -39 -13 -36C-20 -28 -24 -16 -25 -3C-26 3 -29 1 -30 -6C-33 -8 -35 0 -37 6Z', f) +
      strich('M-28 -36C-18 -48 4 -53 24 -47', g, 2.6, ' opacity=".7"') }; },
    hoch: function (f, g, k) { return { vorn: pfad(SEITEN, k) + pfad('M-31 -30C-40 -44 -39 -56 -33 -64C-31 -60 -29 -58 -26 -57C-26 -66 -22 -72 -16 -76C-16 -70 -14 -66 -11 -64C-8 -72 -2 -80 6 -83C4 -76 6 -71 9 -68C13 -75 20 -80 28 -80C25 -75 25 -70 27 -67C32 -70 37 -70 42 -68C38 -64 39 -60 41 -55C43 -42 41 -28 36 -18C34 -28 26 -35 14 -36C0 -37 -16 -36 -31 -30Z', f) +
      strich('M-22 -42C-20 -52 -14 -58 -8 -60M-2 -42C0 -54 8 -62 14 -66M16 -42C18 -52 24 -58 32 -60', g, 2.6, ' opacity=".8"') }; },
    seite: function (f, g, k) { return { vorn: pfad(SEITEN, k) + pfad('M-34 -22C-43 -44 -28 -62 -4 -64C22 -68 43 -55 41 -32C41 -25 39 -18 36 -12C35 -22 31 -30 22 -37C12 -24 -12 -17 -34 -22Z', f) +
      strich('M-28 -30C-14 -28 8 -36 18 -46M-30 -40C-14 -42 4 -48 14 -56M26 -44C32 -40 36 -32 37 -24', g, 2.8, ' opacity=".85"') }; },
    locken: function (f, g, k) { return { vorn: pfad(SEITEN, k) + kringel([[-34, -22, 8], [-36, -8, 6], [-35, -34, 9], [-28, -46, 10], [-16, -54, 11], [-2, -58, 11], [12, -58, 11], [25, -53, 10], [34, -43, 9], [37, -32, 7], [-18, -42, 10], [-2, -45, 11], [14, -45, 10], [26, -41, 8]], f) +
      strich('M-32 -42q5 -8 11 -4M-16 -54q6 -8 12 -2M4 -56q6 -7 12 0M20 -50q6 -5 10 1M-12 -42q6 -7 11 -1M8 -42q6 -6 11 0', g, 2.6, ' opacity=".9"') }; },
    bob: function (f, g, k) { return { hinten: pfad('M-41 -10C-44 -44 -20 -60 4 -59C32 -59 43 -40 41 -12C42 12 43 34 39 54C32 57 26 56 22 54L-20 58C-30 64 -42 60 -48 54C-43 32 -41 10 -41 -10Z', k),
      vorn: pfad('M14 -54C-6 -44 -24 -26 -27 0C-28 22 -25 44 -19 59C-30 64 -42 61 -48 54C-43 32 -42 8 -42 -10C-44 -44 -20 -62 6 -61C33 -61 44 -42 41 -14C42 8 43 30 39 52C35 50 33 34 35 8C35 -14 30 -38 14 -54Z', f) +
        strich('M2 -54C-20 -44 -35 -24 -35 4C-35 24 -37 40 -40 52M22 -54C34 -42 38 -26 38 -8', g, 2.8, ' opacity=".75"') }; },
    zopf: function (f, g, k) { return { schweif: [-35, -28, pfad('M4 -8C-12 -12 -28 -4 -33 14C-38 34 -34 56 -24 72C-21 58 -18 44 -10 30C-2 18 8 8 10 0Z', k) + strich('M-4 0C-18 4 -25 18 -26 46', g, 2.8, ' opacity=".7"')],
      vorn: pfad('M-37 4C-45 -20 -37 -49 -12 -57C14 -64 39 -51 38 -22C33 -36 22 -43 9 -43C-6 -42 -18 -32 -23 -14C-24 -6 -27 2 -29 -5C-33 -8 -35 -2 -37 4Z', f) +
        strich('M-36 -24C-28 -42 -10 -51 12 -50M-34 -14C-28 -30 -16 -42 0 -46', g, 2.6, ' opacity=".75"') + strich('M-38 -34L-33 -20', GOLD, 5) }; },
    knoten: function (f, g, k) { return { schweif: [-38, 0, '<circle cx="-7" cy="4" r="14" fill="' + k + '"/>' + strich('M-15 0q8 -9 16 0M-14 9q8 4 14 -3', g, 2.6, ' opacity=".7"')],
      vorn: pfad('M-37 8C-46 -18 -38 -48 -12 -57C14 -64 39 -51 38 -20C35 -34 26 -44 14 -48C-4 -42 -18 -30 -22 -12C-24 -2 -26 4 -29 -4C-33 -7 -35 0 -37 8Z', f) +
        strich('M14 -50C-8 -48 -28 -34 -35 -10M14 -54C-4 -56 -20 -48 -30 -36', g, 2.6, ' opacity=".75"') }; },
    hochgesteckt: function (f, g, k) { return { schweif: [-16, -50, kringel([[-14, -8, 13], [0, -16, 14], [15, -14, 12], [-20, 5, 11], [4, -2, 14], [22, -3, 9]], k) + strich('M-18 -12q7 -9 14 -1M0 -22q8 -7 14 2M8 -8q7 -6 12 1', g, 2.6, ' opacity=".8"')],
      vorn: pfad('M-37 6C-45 -18 -38 -47 -12 -56C14 -63 39 -51 38 -22C34 -35 22 -42 9 -42C-6 -40 -18 -30 -23 -13C-24 -5 -27 2 -29 -5C-33 -8 -35 0 -37 6Z', f) + kringel([[-34, -24, 8], [-28, -38, 9], [-14, -48, 10], [4, -52, 10], [20, -48, 9], [32, -38, 7]], f) +
        strich('M-30 -34q5 -8 11 -4M-12 -46q6 -7 12 -1M10 -48q6 -6 12 1M-33 2q-6 10 -1 20M36 -20q5 8 1 17', g, 2.4, ' opacity=".8"') }; }
  };
  function kopf(s) {
    var haut = s.haut, hs = hautschatten(haut), dunkel = ton(s.farbe, .62), h = HAAR[s.haar](s.farbe, ton(s.farbe, 1.26), ton(s.farbe, .74)), o = '', braue = s.haar === 'seite' ? '#8a6638' : ton(s.farbe, .9);
    if (h.hinten) o += h.hinten;
    if (h.schweif) o += '<g transform="translate(' + h.schweif[0] + ' ' + h.schweif[1] + ')"><g class="f-zopf">' + h.schweif[2] + '</g></g>';
    o += '<ellipse cx="-30" cy="3" rx="7" ry="10" fill="' + haut + '"/>' + strich('M-32 -2q-3 5 1 9', hs, 2.4);
    if (s.ohrring) o += '<circle cx="-29" cy="15" r="2.6" fill="' + GOLD + '"/>';
    o += pfad('M-34 -8C-36 -34 -18 -51 4 -51C24 -51 37 -38 36 -18C35 -12 37 -6 36 3C35 18 29 33 20 42C14 48 4 49 -3 45C-14 39 -24 28 -27 14C-31 12 -33 2 -34 -8Z', haut);
    o += pfad('M-27 14C-24 28 -14 39 -3 45C4 49 14 48 20 42C29 33 35 18 36 3C32 16 25 30 13 36C0 40 -14 30 -27 14Z', hs, ' opacity=".55"');
    o += '<ellipse cx="-9" cy="14" rx="8" ry="5" fill="#e0705a" opacity=".2"/><ellipse cx="28" cy="13" rx="5" ry="5" fill="#e0705a" opacity=".16"/>';
    if (s.stoppel) o += pfad('M-28 8C-25 28 -14 40 -3 46C4 50 14 49 20 43C28 34 33 22 35 10C30 18 25 19 20 18C14 16 7 16 2 19C-8 22 -20 18 -28 8Z', dunkel, ' opacity="' + s.stoppel + '"');
    /* Augen: Weiss, Iris, Lid */
    o += pfad('M-11 -3Q-4 -11 6 -3Q-3 3 -11 -3Z', '#fff') + pfad('M18 -3Q25 -11 32 -3Q25 2 18 -3Z', '#fff') + '<circle cx="-.5" cy="-4" r="3.9" fill="#33211a"/><circle cx="26.5" cy="-4" r="3.5" fill="#33211a"/><circle cx=".8" cy="-5.4" r="1.2" fill="#fff"/><circle cx="27.6" cy="-5.4" r="1.1" fill="#fff"/>';
    o += strich('M-12 -3Q-4 -11.4 6.4 -3.4M17.6 -3.4Q25 -11.4 33 -3', '#2a1c17', s.frau ? 3 : 2.3) + (s.frau ? strich('M-12 -3l-4 -3', '#2a1c17', 2.2) : '');
    o += strich('M-14 -15Q-5 -21 6 -16M18 -16Q26 -20 34 -15', braue, s.frau ? 3 : 4.4);
    o += strich('M15 -6C18 1 22 7 20 11C18 14 13 14 11 12', hs, 2.8);
    if (s.lacht) o += pfad('M-3 22Q11 27 25 21Q22 36 11 36.5Q1 36 -3 22Z', '#7d2f2b') + pfad('M-1 23.2Q11 27.6 23.4 22.4Q21 30 11 30.4Q2 30 -1 23.2Z', '#fff') + strich('M-5 21q1 2 3 2.4M27 20q-1 2 -3 2.4', hs, 2.2);
    else o += strich('M1 26Q12 31 22 25', '#a9574a', 3.2) + strich('M7 33q5 1.6 9 0', hs, 2.2);
    o += h.vorn;
    if (s.brille) o += '<g stroke="#15161a" stroke-width="4.4" stroke-linejoin="round" fill="rgba(190,220,245,.28)"><path d="M-15 -13H9V5H-12Z"/><path d="M16 -13H37V5H18Z"/><path d="M9 -7h7M-15 -8L-31 -5" fill="none"/></g>' + strich('M-9 2L-1 -10M22 2L29 -10', '#fff', 2, ' opacity=".5"');
    return o;
  }

  /* ---------- Aufbau des SVG: leere Pfade, die setze() fuellt ---------- */
  function svg(nr, aktion) {
    var s = SPIELER[nr], a = AKTIONEN[aktion], id = 'f' + (++zaehler);
    var stoff = s.weiss ? '#f4f2ea' : s.rot ? '#c8323d' : '#20498f', stoffS = s.weiss ? '#c9c8c4' : s.rot ? '#8a1a26' : '#12305f', stoffL = s.weiss ? '#ffffff' : s.rot ? '#ef7d84' : '#5b8ad6';
    var hs = hautschatten(s.haut), saum = s.weiss ? NAVY : s.rot ? '#ffffff' : GOLD;
    function fern(f, i) { return i === 2 ? ton(f, .9) : f; }
    function form(name, farbe, schatten, licht) {
      return '<path data-t="' + name + '" fill="' + farbe + '"/><path data-t="' + name + 's" fill="' + schatten + '"/>' + (licht ? '<path data-t="' + name + 'l" fill="none" stroke="' + licht + '" stroke-width="1" stroke-linecap="round" opacity=".55"/>' : '');
    }
    function arm(i) {
      var h = fern(s.haut, i), hd = fern(hs, i);
      return form('a' + i, h, hd) +
        '<g data-t="w' + i + '"><path data-t="q' + i + '" fill="none" stroke="' + h + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path class="f-hand" data-hand="' + i + '" d="' + (a.faust ? 'M-2.4 -1C-4.6 2 -4.4 7 -2.6 9Q.6 10.8 3.6 9C5 6 4.6 2 2.4 -1Z' : 'M-2.4 -1C-3 2 -4.4 4 -4.2 7.6Q0 9.6 4.2 7.6C4.6 4 3 2 2.4 -1Z') + '" fill="' + h + '"/>' +
        (a.faust ? strich('M-3 5.4q3 -1.4 6.6 0M-3 7.6q3 -1 6 0', hd, .8) : strich('M-2.6 7.4q2.6 -1.2 5.2 0', hd, .7)) + '</g>' +
        form('m' + i, fern(stoff, i), fern(stoffS, i), stoffL) + '<path data-t="n' + i + '" fill="none" stroke="' + fern(saum, i) + '" stroke-width="1.3"/>';
    }
    function bein(i) {
      return form('b' + i, fern(s.haut, i), fern(hs, i)) + '<path data-t="o' + i + '" fill="' + fern('#f6f4ee', i) + '"/>' + form('k' + i, '#1b1e25', '#0c0e12', '#59606e') +
        '<g data-t="f' + i + '"><path d="M-5.6 5.4C-6.6 2 -6 -2 -4.6 -4.6Q-.4 -3 3.6 -5.2C5 -2.4 8.6 -.2 12.6 .8C16 1.6 17.6 3.4 17.4 5.6Z" fill="' + fern('#ffffff', i) + '"/>' +
        '<path d="M-5.9 3.2Q4 5 17.3 4.2L17.4 5.6H-5.6Z" fill="' + fern('#cfd3da', i) + '"/>' + strich('M4.2 -2.6l2.6 -1.4M6.6 -1l2.4 -1.4', '#9aa3b3', .9) +
        '<path d="M-2.6 4.2L2.2 -2.8L4.6 -1.4L1.2 4.4Z" fill="' + fern(s.rot ? '#c8323d' : GOLD, i) + '"/><path d="M-6 5.2H17.5Q18 8 16 8H-4.6Q-6.2 8 -6 5.2Z" fill="' + fern('#e8ebf0', i) + '"/>' + strich('M-4.8 8H16', s.rot ? '#5a1018' : '#2c5aa8', 1) + '</g>' +
        form('h' + i, fern('#2d323e', i), fern('#171a22', i));
    }
    var zahl = String(s.nummer || nr);
    var brust = '<g data-t="brust">' +
      strich('M-9.4 -11l2.2 2l2.2 -2', s.weiss ? NAVY : '#fff', 1.3) +
      (s.rot ? '' : '<image href="assets/img/club/logo-96.png" x="3.4" y="-15.6" width="8" height="8"/>') +
      '<text x="0" y="' + (s.rot ? 9 : 4.6) + '" text-anchor="middle" font-family="Red Hat Display, system-ui, sans-serif" font-size="' + (s.rot ? 17 : 14.5) + '" font-weight="700" fill="' + (s.weiss ? NAVY : '#fff') + '">' + zahl + '</text>' +
      (s.rot ? '' : '<image href="assets/img/partner/norz.png" x="-11" y="6.6" width="22" height="7.9" preserveAspectRatio="xMidYMid meet"' + (s.weiss ? '' : ' filter="url(#' + id + 'w)"') + '/>') + '</g>';
    return '<svg class="figur__bild" viewBox="' + a.box.join(' ') + '" aria-hidden="true" focusable="false"><defs>' +
      '<filter id="' + id + 'w"><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>' +
      '<radialGradient id="' + id + 'b"><stop offset="0" stop-color="#020812" stop-opacity=".6"/><stop offset="1" stop-color="#020812" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse data-t="schatten" cx="0" cy="0" rx="40" ry="5.4" fill="url(#' + id + 'b)"/>' +
      '<path data-t="wisch" fill="#fff" opacity=".2"/>' +
      '<g data-t="wurzel">' + arm(2) + bein(2) + bein(1) +
      form('p', '#2d323e', '#171a22') + '<path data-t="hals" fill="' + hs + '"/>' + form('r', stoff, stoffS, stoffL) +
      '<path data-t="falten" fill="none" stroke="' + stoffS + '" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><path data-t="kragen" fill="none" stroke="' + saum + '" stroke-width="1.6" stroke-linecap="round"/>' + brust +
      '<g data-t="kopf"><g transform="scale(.292)">' + kopf(s) + '</g></g>' + arm(1) + '</g></svg>';
  }

  /* ---------- Bewegung: weiche Kurve durch alle Haltungen (monoton, ohne Halt an jeder Zwischenstufe) ---------- */
  Object.keys(AKTIONEN).forEach(function (name) {
    var s = AKTIONEN[name].schritte, k, i; s.steig = s.map(function () { return {}; });
    for (k in NULL) for (i = 0; i < s.length; i++) {
      if (i === 0 || i === s.length - 1) { s.steig[i][k] = 0; continue; }
      var l = (s[i][1][k] - s[i - 1][1][k]) / (s[i][0] - s[i - 1][0]), r = (s[i + 1][1][k] - s[i][1][k]) / (s[i + 1][0] - s[i][0]);
      s.steig[i][k] = l * r <= 0 ? 0 : 2 * l * r / (l + r);
    }
  });
  function haltung(aktion, p) {
    var s = AKTIONEN[aktion].schritte, i = 1, k, r = {}; p = klemme(p, 0, 1);
    while (i < s.length - 1 && p > s[i][0]) i++;
    var a = s[i - 1], b = s[i], d = b[0] - a[0], t = klemme((p - a[0]) / d, 0, 1), t2 = t * t, t3 = t2 * t;
    for (k in NULL) r[k] = (2 * t3 - 3 * t2 + 1) * a[1][k] + (t3 - 2 * t2 + t) * d * s.steig[i - 1][k] + (3 * t2 - 2 * t3) * b[1][k] + (t3 - t2) * d * s.steig[i][k];
    return r;
  }
  /* wie tief die Huefte sinkt, damit der tiefere Fuss am Boden steht */
  function fusstiefe(h, i) { return SCHENKEL * Math.cos(h['h' + i] * RAD) + SCHIEN * Math.cos((h['h' + i] + h['k' + i]) * RAD); }
  function sinken(h) { return SCHENKEL + SCHIEN - Math.max(fusstiefe(h, 1), fusstiefe(h, 2)); }
  /* alle Gelenkpunkte einer Haltung, relativ zur Wurzel */
  function gelenke(h, sw) {
    var H = [HX, HY], sx = 1 - 0.2 * Math.abs(h.d), n = h.n, g = { H: H, sx: sx };
    function amRumpf(x, y) { var c = Math.cos(n * RAD), s = Math.sin(n * RAD); return [H[0] + x * c - y * s, H[1] + x * s + y * c]; }
    g.N = amRumpf(0, -RUMPF); g.amRumpf = amRumpf;
    [1, 2].forEach(function (i) {
      var hoch = Math.max(0, -Math.cos((h['a' + i] - n) * RAD)), v = i === 1 ? -1 : 1, w = h['a' + i];
      var S = amRumpf(v * (sw - 3.4) * sx + h.z * 3 * (i === 1 ? 1.6 : -.2), -48 - 4.5 * hoch), E = plus(S, w, OBER), W = plus(E, w + h['e' + i], UNTER);
      g['S' + i] = S; g['E' + i] = E; g['W' + i] = W; g['v' + i] = w + h['e' + i] + h['w' + i];
    });
    if (h.z > .01) {                                                        // Haende zusammen: beide Arme zielen auf denselben Punkt
      var M = misch(g.W1, g.W2, .55);
      [1, 2].forEach(function (i) {
        var Z = [M[0] + (i === 1 ? -.6 : .8), M[1] + (i === 1 ? 1 : -1)], W = misch(g['W' + i], Z, h.z), mitte = misch(g['S' + i], W, .53);
        g['E' + i] = misch(g['E' + i], [mitte[0], mitte[1] + 1.5], h.z); g['W' + i] = W;
        g['v' + i] += (Math.atan2(-(W[0] - g['E' + i][0]), W[1] - g['E' + i][1]) / RAD - g['v' + i]) * h.z;
      });
    }
    return g;
  }

  function Figur(el) {
    this.el = el; this.aktion = el.getAttribute('data-figur'); this.nr = el.getAttribute('data-spieler'); this.p = -1;
    this.s = SPIELER[this.nr];
    var bild = svg(this.nr, this.aktion), t = this.t = {};
    /* gespiegelte Figur: Nummer und Logos direkt im SVG zurueckdrehen (um x = 0), damit sie lesbar bleiben und sicher mit dem Koerper mitgehen */
    if (el.classList.contains('figur--gespiegelt')) bild = bild.replace(/<(text|image) /g, '<$1 transform="scale(-1 1)" ');
    el.insertAdjacentHTML('afterbegin', bild);
    this.sprung = parseFloat(el.getAttribute('data-sprung')) || 1;   // Sprunghoehe, z. B. fuer den Gegnerblock
    Array.prototype.forEach.call(el.querySelectorAll('[data-t]'), function (n) { t[n.getAttribute('data-t')] = n; });
    t.zopf = el.querySelector('.f-zopf');
    this.spot = el.querySelector('.ball-spot');
    this.fest = el.hasAttribute('data-phase') ? parseFloat(el.getAttribute('data-phase')) : null;   // feste Haltung, ohne Ball
    this.setze(this.fest !== null ? this.fest : 1);
  }
  Figur.prototype.setze = function (p) {
    p = klemme(p, 0, 1);
    if (Math.abs(p - this.p) < 0.002) return;
    this.p = p;
    var s = this.s, t = this.t, akt = AKTIONEN[this.aktion], sprung = this.sprung, sw = s.breit, h = haltung(this.aktion, p), v = haltung(this.aktion, p - 0.05), g = gelenke(h, sw);
    var sink = sinken(h), y = sink - h.luft * sprung, yv = sinken(v) - v.luft * sprung, luft = klemme(h.luft / 12, 0, 1), hoch = klemme(h.luft * sprung / 60, 0, 1);
    function set(n, w) { if (t[n]) t[n].setAttribute('transform', w); }
    function male(n, b) { t[n].setAttribute('d', b.d); t[n + 's'].setAttribute('d', b.s); if (t[n + 'l']) t[n + 'l'].setAttribute('d', b.l); }
    set('wurzel', 'translate(' + f1(h.x) + ' ' + f1(y) + ')');
    set('schatten', 'translate(' + f1(HX + h.x + 3) + ' ' + (BODEN + .5) + ') scale(' + (1 - hoch * .45).toFixed(2) + ')');
    t.schatten.setAttribute('opacity', (1 - hoch * .5).toFixed(2));

    var tabA = s.frau ? ARM_F : ARM, tabB = s.frau ? BEIN_F : BEIN, finger = akt.faust ? 0 : klemme(1 - Math.abs(p - .72) / .3, akt.offen ? .5 : .15, 1);
    if (this.aktion === 'aufschlag' && p < .2) finger = .8;
    [1, 2].forEach(function (i) {
      /* Arm, Aermel, Hand */
      var l = glied(g['S' + i], g['E' + i], g['W' + i]), b, q = '', k;
      male('a' + i, band(l, tabA, 0, 2, 0, true, true, 18));
      b = band(l, tabA, 0, .6, 1.7, true, false, 8); male('m' + i, b); t['n' + i].setAttribute('d', b.ende);
      set('w' + i, 'translate(' + f1(g['W' + i][0]) + ' ' + f1(g['W' + i][1]) + ') rotate(' + f1(g['v' + i]) + ')' + (s.frau ? ' scale(.92)' : ''));
      if (!akt.faust) for (k = 0; k < 4; k++) {
        var fx = -3 + k * 2, fw = (k - 1.5) * (2 + 10 * finger) * RAD, fl = (4.4 + 2.6 * finger) * (k === 0 || k === 3 ? .84 : 1);
        q += 'M' + f1(fx) + ' 6.4L' + f1(fx + Math.sin(fw) * fl) + ' ' + f1(6.8 + Math.cos(fw) * fl);
      }
      /* Daumen zeigt zur Koerpermitte */
      var da = i === 1 && !akt.faust && Math.cos(g['v1'] * RAD) < 0 ? -1 : 1;
      q += akt.faust ? 'M1.8 2.4L3.6 8.2' : 'M' + (2.4 * da) + ' 2.2L' + f1((4.6 + 2.2 * finger) * da) + ' ' + f1(7 - finger);
      t['q' + i].setAttribute('d', q);
      /* Bein, Hose, Knieschoner, Socke, Schuh */
      var B = [HX + (i === 1 ? -4.8 : 4.8), HY + 1], K = plus(B, h['h' + i], SCHENKEL), F = plus(K, h['h' + i] + h['k' + i], SCHIEN - 1), m = glied(B, K, F);
      male('b' + i, band(m, tabB, 0, 2, 0, true, false, 20));
      male('h' + i, band(m, tabB, 0, .46, 1.6, true, false, 7));
      male('k' + i, band(m, tabB, .84, 1.16, 1.1, false, false, 8));
      t['o' + i].setAttribute('d', band(m, tabB, 1.74, 2.04, .9, false, false, 4).d);
      /* am Boden rollt der hoehere Fuss auf die Spitze, in der Luft strecken sich die Fuesse */
      var rest = SCHENKEL + SCHIEN - sink - fusstiefe(h, i), rollen = Math.asin(klemme(rest / 15, 0, .85)) / RAD, flug = (h['h' + i] + h['k' + i]) * .75 + 34;
      set('f' + i, 'translate(' + f1(F[0]) + ' ' + f1(F[1] + 1) + ') rotate(' + f1(rollen * (1 - luft) + flug * luft) + ')');
    });

    /* Rumpf: von der Huefte zum Hals gebogen */
    var wurzelW = h.n * .35, H = [HX, HY + 3], N = g.N, zw = plus(H, wurzelW + 180, RUMPF * .5), linie = function (u) {
      if (u < 0) return plus(H, wurzelW, -u * RUMPF);
      if (u > 1) return plus(N, h.n * 1.3 + 180, (u - 1) * RUMPF);
      return misch(misch(H, zw, u), misch(zw, N, u), u);
    };
    var f = g.sx, hu = (s.frau ? 12.6 : 12.4), ta = s.frau ? 10 : 11.4, br = sw - (s.frau ? 1.6 : 1.2);
    /* die Linie laeuft nach oben, deshalb vertauschen sich die Seiten: [t, rechts, links] */
    var tabR = [[-.2, hu + .8, hu + .8], [0, hu, hu], [.28, ta, ta], [.62, br * .97, br * .97], [.8, br * 1.02, br * 1.02], [.9, br * .86, br * .86], [.97, 6.4, 6.4], [1, 4.6, 4.6]].map(function (z) { return [z[0], z[1] * f, z[2] * f]; });
    male('p', band(linie, tabR, -.2, .12, .5, false, false, 5));
    var R = band(linie, tabR, -.08, 1, 0, false, false, 20); male('r', R);
    var A = linie(.2), M1 = linie(.42), M2 = linie(.12);
    t.falten.setAttribute('d', 'M' + f1(A[0] - 7) + ' ' + f1(A[1] + 3) + 'Q' + f1(A[0]) + ' ' + f1(A[1] + 6) + ' ' + f1(A[0] + 8) + ' ' + f1(A[1] + 1) + 'M' + f1(M1[0] + 9 * f) + ' ' + f1(M1[1] - 2) + 'q-3 5 -7 6M' + f1(M2[0] - 9) + ' ' + f1(M2[1] + 1) + 'q4 3 8 2.6');
    var bw = h.n * .9, B0 = linie(.6);
    set('brust', 'translate(' + f1(B0[0]) + ' ' + f1(B0[1]) + ') rotate(' + f1(bw) + ') translate(' + (1.4 * f).toFixed(1) + ' 0) scale(' + (f * (s.frau ? .9 : 1)).toFixed(3) + ' ' + (s.frau ? .93 : 1) + ')');
    var hb = s.frau ? 3.5 : 4.4, kw = h.n * .45 + h.ko, KB = plus(N, kw * .6 + 180, 8), l1 = plus(N, h.n + 90, -hb - .6), l2 = plus(N, h.n + 90, hb + .6), u1 = plus(KB, kw + 90, -hb), u2 = plus(KB, kw + 90, hb), tief = plus(N, h.n, 4.6);
    t.hals.setAttribute('d', 'M' + [l1, tief, l2, u2, u1].map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join('L') + 'Z');
    t.kragen.setAttribute('d', 'M' + f1(l1[0]) + ' ' + f1(l1[1]) + 'Q' + f1(tief[0]) + ' ' + f1(tief[1]) + ' ' + f1(l2[0]) + ' ' + f1(l2[1]));
    var KM = plus(plus(N, kw * .7 + 180, 15.5), kw - 90, 1.2);
    set('kopf', 'translate(' + f1(KM[0]) + ' ' + f1(KM[1]) + ') rotate(' + f1(kw) + ')');

    /* Nachschwingen: was lose haengt, folgt der Bewegung mit Verzug */
    var schwung = klemme(((h.n - v.n) * 1.4 + (h.x - v.x) * 2 + (y - yv) * 1.2) / 30, -1, 1);
    if (t.zopf) t.zopf.setAttribute('transform', 'rotate(' + f1(s.haar === 'zopf' ? klemme(-kw * .8 + schwung * 48, -40, 75) : schwung * 12) + ')');

    /* Wischer: Bahn der Schlaghand, wird nach hinten duenner */
    if (this.aktion === 'angriff' || this.aktion === 'aufschlag') {
      var o = [], u = [], stark = 0, k, vor = null;
      if (p > .62 && p < .9) for (k = 0; k <= 8; k++) {
        var hk = haltung(this.aktion, p - k * .011), gk = gelenke(hk, sw), dy = sinken(hk) - hk.luft * sprung, X = plus(gk.W1, gk.v1, 8), Y = plus(gk.W1, gk.v1, 8 - 9 * (1 - k / 8));
        o.push([X[0] + hk.x, X[1] + dy]); u.push([Y[0] + hk.x, Y[1] + dy]);
        if (vor) stark += Math.hypot(X[0] - vor[0], X[1] - vor[1]); vor = X;
      }
      t.wisch.setAttribute('d', o.length ? weg(o) + weg(u.reverse(), true) + 'Z' : '');
      t.wisch.setAttribute('opacity', (klemme((stark - 22) / 160, 0, .3)).toFixed(2));
    }
  };
  /* Der Treffpunkt: dort, wo die Haende im Moment des Kontakts sind; dorthin legt sich das Ziel des Balls. */
  Figur.prototype.treffpunkt = function (ballRadius) {
    if (!this.spot) return;
    var alt = this.p; this.p = -1; this.setze(this.aktion === 'aufschlag' ? 0 : 0.75);
    var a = AKTIONEN[this.aktion], box = this.el.getBoundingClientRect(), hs = this.el.querySelectorAll('.f-hand'), x = 0, y = 0, n = 0;
    Array.prototype.forEach.call(hs, function (h) {
      if (a.hand && h.getAttribute('data-hand') !== String(a.hand)) return;
      var r = h.getBoundingClientRect(); x += r.left + r.width / 2; y += r.top + r.height / 2; n++;
    });
    /* Abstand Handflaeche - Ballmitte: Ballradius plus Fingerlaenge im Massstab der Figur */
    var k = box.height / a.box[3], d = ballRadius + k * (a.faust ? 4 : 8);
    var sx = this.el.classList.contains('figur--gespiegelt') ? -1 : 1;   // gespiegelte Figur greift nach links
    this.spot.style.left = (x / n - box.left + sx * a.richtung[0] * d).toFixed(1) + 'px';
    this.spot.style.top = (y / n - box.top + a.richtung[1] * d).toFixed(1) + 'px';
    this.p = -1; this.setze(alt < 0 ? 1 : alt);
  };
  /* Spielfeld-Szene: der Massstab --kf richtet sich nach dem Platz (Hoehe und Breite), die Gruppe steht mittig ueber der Bodenlinie.
     Netz, Figuren und Ballziel haengen an --kf und --start. Unter 1024 px gelten die festen Werte aus dem CSS. */
  var feldEl = document.querySelector('.spielfeld'), feldKf = -1, feldStart = 0;
  function feld() {
    var w = feldEl.clientWidth, h = feldEl.clientHeight, kf = 0, start = 0;
    if (window.innerWidth >= 1024 && w && h) kf = Math.round(klemme(Math.min((h - 12) / 340, (w + 36) / 770), 1.2, 3.4) * 100) / 100;   // 340 = Sprunghoehe mit Ball, 770 = Breite der Gruppe
    if (kf) start = (w - (754 * kf - 36)) / 2 + 158 * kf;
    if (kf === feldKf && Math.abs(start - feldStart) < 1) return false;
    feldKf = kf; feldStart = start;
    if (kf) { feldEl.style.setProperty('--kf', kf); feldEl.style.setProperty('--start', start.toFixed(1) + 'px'); }
    else { feldEl.style.removeProperty('--kf'); feldEl.style.removeProperty('--start'); }
    return true;
  }
  if (feldEl) feld();
  var alle = Array.prototype.map.call(document.querySelectorAll('.figur[data-figur]'), function (el) { return new Figur(el); });
  if (feldEl) {
    var neuFeld = function () { if (feld()) document.dispatchEvent(new CustomEvent('figuren:neu')); };
    if ('ResizeObserver' in window) new ResizeObserver(neuFeld).observe(feldEl);
    window.addEventListener('resize', neuFeld);
  }
  /* ohne Ballspiel (Bewegung reduziert): die Figuren stehen in ihrer Kontakthaltung */
  if (!document.documentElement.classList.contains('spiel')) alle.forEach(function (f) { if (f.fest === null) f.setze(0.75); });
  window.IVIFiguren = alle;
})();
