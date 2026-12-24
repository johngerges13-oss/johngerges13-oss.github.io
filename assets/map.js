/* Draws Egypt and the account dots. The dot count and place labels come from profile.json. */
window.accountMap = (function () {
  'use strict';
  // Simplified outlines as [longitude, latitude].
  var LAND = [[25.15,31.65],[25.9,31.6],[27.2,31.37],[28.2,31.08],[28.9,30.85],[29.9,31.2],[30.4,31.47],[31.1,31.6],[31.85,31.5],[32.3,31.27],[33.1,31.1],[33.7,31.15],[34.22,31.32],[34.9,29.5],[34.65,29.0],[34.5,28.5],[34.4,27.95],[34.25,27.73],[33.6,28.25],[33.2,28.9],[32.7,29.6],[32.55,29.95],[32.35,29.6],[32.7,29.0],[33.1,28.35],[33.55,27.8],[33.83,27.25],[33.95,26.75],[34.28,26.1],[34.9,25.07],[35.5,24.1],[35.8,23.9],[35.5,23.5],[35.6,23.1],[36.2,22.6],[36.87,22.0],[25.0,22.0],[25.0,29.2],[24.7,30.1],[25.0,30.8]];
  var NILE = [[31.6,22.3],[32.3,22.8],[32.9,23.5],[32.9,24.09],[32.95,24.47],[32.87,24.98],[32.55,25.3],[32.64,25.69],[32.72,26.16],[32.24,26.05],[31.7,26.56],[31.18,27.18],[30.75,28.1],[31.1,29.07],[31.24,30.04],[31.1,30.2]];
  var ROSETTA = [[31.1,30.2],[30.8,30.7],[30.4,31.45]];
  var DAMIETTA = [[31.1,30.2],[31.25,30.5],[31.4,31.0],[31.82,31.45]];
  var NORTH_COAST = [[27.2,31.3],[28.2,31.0],[28.9,30.78],[29.9,31.1]];
  var RED_SEA = [[33.5,27.75],[33.75,27.25],[33.88,26.75],[34.2,26.1],[34.8,25.07]];
  var SINAI = [[34.2,27.85],[34.42,28.5],[34.55,29.0]];
  // Share of dots, where they gather, and how far they spread. Shares add up to 1.
  var CLUSTERS = [
    [0.29, [[31.24, 30.04]], 0.3],
    [0.12, [[31.0, 30.85]], 0.36],
    [0.15, NORTH_COAST, 0.1],
    [0.11, NILE.slice(3), 0.09],
    [0.09, [[32.64, 25.69]], 0.15],
    [0.07, [[32.9, 24.09]], 0.14],
    [0.12, RED_SEA, 0.09],
    [0.05, SINAI, 0.09]
  ];
  var LON0 = 24.4, LON1 = 37.1, LAT0 = 21.8, LAT1 = 32.3, SQUEEZE = Math.cos(27 * Math.PI / 180);

  var canvas, ctx, places = [], dots = [], done = false;

  // Seeded generator, so the map looks the same on every visit.
  var seed = 1997;
  function rnd() {
    seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function gauss() { return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()); }
  function inside(p) {
    var hit = false;
    for (var i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
      var a = LAND[i], b = LAND[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
    }
    return hit;
  }
  function pick(line) {
    if (line.length === 1) return line[0];
    var i = Math.floor(rnd() * (line.length - 1)), t = rnd();
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t];
  }
  function scatter(total) {
    dots = [];
    var share = 0;
    CLUSTERS.forEach(function (c) {
      share += c[0];
      var target = Math.round(total * share), tries = 0;
      while (dots.length < target && tries++ < 50000) {
        var at = pick(c[1]), p = [at[0] + gauss() * c[2], at[1] + gauss() * c[2]];
        if (inside(p)) dots.push(p);
      }
    });
  }

  function draw(progress) {
    var css = getComputedStyle(document.documentElement);
    var color = function (name) { return css.getPropertyValue(name).trim(); };
    var w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var scale = Math.min(w / ((LON1 - LON0) * SQUEEZE), h / (LAT1 - LAT0));
    var ox = (w - (LON1 - LON0) * SQUEEZE * scale) / 2, oy = (h - (LAT1 - LAT0) * scale) / 2;
    function xy(p) { return [ox + (p[0] - LON0) * SQUEEZE * scale, oy + (LAT1 - p[1]) * scale]; }
    function path(points) {
      ctx.beginPath();
      points.forEach(function (p, i) { var q = xy(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
    }

    ctx.lineJoin = ctx.lineCap = 'round';
    // The land is hatched with fine lines, like an engraved plate.
    ctx.save();
    path(LAND); ctx.closePath(); ctx.clip();
    ctx.strokeStyle = color('--muted'); ctx.globalAlpha = 0.38; ctx.lineWidth = 0.75;
    var pitch = Math.max(3.5, w / 130);
    ctx.beginPath();
    for (var y = oy; y < h; y += pitch) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = color('--muted'); ctx.globalAlpha = 0.6; ctx.lineWidth = 1;
    path(LAND); ctx.closePath(); ctx.stroke();
    // The Nile is left blank, with a thin line down the middle.
    ctx.strokeStyle = color('--bg'); ctx.globalAlpha = 1; ctx.lineWidth = Math.max(5, w / 80);
    [NILE, ROSETTA, DAMIETTA].forEach(function (line) { path(line); ctx.stroke(); });
    ctx.strokeStyle = color('--muted'); ctx.globalAlpha = 0.8; ctx.lineWidth = 1;
    [NILE, ROSETTA, DAMIETTA].forEach(function (line) { path(line); ctx.stroke(); });

    // Dots fill in from the south to the north.
    var front = LAT0 + (LAT1 - LAT0 + 1) * progress, r = Math.max(1.05, w / 430);
    ctx.fillStyle = color('--accent');
    dots.forEach(function (p) {
      var a = Math.min(1, Math.max(0, front - p[1]));
      if (!a) return;
      var q = xy(p);
      ctx.globalAlpha = a * 0.88;
      ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, 6.2832); ctx.fill();
    });

    ctx.globalAlpha = 1;
    ctx.font = 'italic 500 ' + Math.max(16, Math.min(22, w / 27)) + 'px "Bodoni Moda", Didot, Georgia, serif';
    ctx.fillStyle = color('--ink');
    ctx.strokeStyle = color('--bg'); ctx.lineWidth = 7;
    places.forEach(function (place) {
      var q = xy([place.longitude, place.latitude]), gap = Math.max(22, w / 13), x = q[0], y = q[1] + 5;
      if (place.label === 'above') { ctx.textAlign = 'center'; y = q[1] - Math.max(16, w / 24); }
      else if (place.label === 'right') { ctx.textAlign = 'left'; x += gap; }
      else { ctx.textAlign = 'right'; x -= gap; }
      ctx.strokeText(place.name, x, y);
      ctx.fillText(place.name, x, y);
    });
  }

  function redraw() { if (canvas) draw(done ? 1 : 0); }

  function start(target, options) {
    canvas = target;
    ctx = canvas.getContext('2d');
    places = options.places || [];
    scatter(Math.min(5000, Number(options.dots) || 0));

    function finish() { done = true; draw(1); }
    function animate() {
      var began = null;
      requestAnimationFrame(function step(now) {
        if (done) return;
        if (began === null) began = now;
        var t = Math.min(1, (now - began) / 1800);
        draw(1 - Math.pow(1 - t, 2));
        if (t < 1) requestAnimationFrame(step); else done = true;
      });
      // If the browser pauses animation, still show the finished map.
      setTimeout(function () { if (!done) finish(); }, 3000);
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      finish();
    } else {
      // Show the empty map, then fill it in once it scrolls into view.
      draw(0);
      var watcher = new IntersectionObserver(function (entries) {
        if (!entries.some(function (e) { return e.isIntersecting; })) return;
        watcher.disconnect();
        animate();
      }, { threshold: 0.35 });
      watcher.observe(canvas);
    }
    window.addEventListener('resize', redraw);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
  }

  return { start: start, redraw: redraw };
})();
