/* Vánoční obálka SplashSMP. Zobrazuje se od 1. 12. do 6. 1. */
(function () {
  'use strict';
  var d = new Date();
  if (!(d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6))) return;

  // Pixel art: každý znak = jedna kostička
  function art(rows, colors, cls) {
    var out = '';
    rows.forEach(function (row, y) {
      row.split('').forEach(function (c, x) {
        if (colors[c]) out += '<rect x="' + x + '" y="' + y + '" width="1.03" height="1.03" fill="' + colors[c] + '"/>';
      });
    });
    return '<svg class="' + cls + '" viewBox="0 0 ' + rows[0].length + ' ' + rows.length +
      '" shape-rendering="crispEdges" preserveAspectRatio="none" aria-hidden="true">' + out + '</svg>';
  }
  function grid(w, h, fn) {
    var rows = [];
    for (var y = 0; y < h; y++) {
      var r = '';
      for (var x = 0; x < w; x++) r += fn(x, y);
      rows.push(r);
    }
    return rows;
  }
  var paper = { o: '#0b1020', a: '#2b3150', b: '#1f2440', c: '#3a4270' };
  // bílý okraj klopy = sníh
  // přední kapsa (s výřezem do V) a horní klopa
  var front = grid(32, 22, function (x, y) {
    var edge = Math.floor(Math.min(x, 31 - x) * 0.75);
    if (y < edge) return '.';
    if (x === 0 || x === 31 || y === 21 || y === edge) return 'o';
    if (y > 20 - Math.min(x, 31 - x) * 0.6 && y < 22 - Math.min(x, 31 - x) * 0.6) return 'b';
    return (x * 7 + y * 13) % 11 === 0 ? 'b' : 'a';
  });
  var flap = grid(32, 13, function (x, y) {
    var m = Math.min(x, 31 - x), end = Math.floor(m * 0.75) + 1;
    if (y > end) return '.';
    if (y === end || y === end - 1) return 's';
    if (y === 0 || m === 0) return 'o';
    return (x * 5 + y * 3) % 13 === 0 ? 'a' : 'c';
  });
  var seal = art(['..kkkk..', '.krrrrk.', 'krrwwrrk', 'krwrrwrk', 'krwrrwrk', 'krrwwrrk', '.krrrrk.', '..kkkk..'],
    { k: '#4d0b10', r: '#c62b35', w: '#ffd9a0' }, 'xm-seal');
  var mini = art(['ooooooooo', 'ocaaaaaco', 'oacaaacao', 'oaacrcaao', 'oaaaaaaao', 'ooooooooo'],
    { o: '#0b1020', a: '#eef4ff', c: '#8fa3d9', r: '#e53935' }, 'xm-mini');
  var tree = art(['....y....', '...ggg...', '..grggg..', '...ggg...', '..gggyg..', '.gbggggg.', '..ggggg..', '.ggggrgg.', 'ggygggggg', '....t....', '....t....'],
    { y: '#f2b705', g: '#2f7d32', r: '#c62b35', b: '#2a6fd6', t: '#6b4526' }, 'xm-tree');

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'xm-fab';
  btn.innerHTML = mini + '<span>Máš tu přání</span>';

  var box = document.createElement('div');
  box.className = 'xm';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Vánoční přání od SplashSMP');
  box.innerHTML =
    '<button type="button" class="xm-close" aria-label="Zavřít přání">X</button>' +
    '<div class="xm-stage">' +
      '<button type="button" class="xm-env" aria-label="Otevřít obálku">' +
        '<span class="xm-back"></span><span class="xm-paper"></span>' +
        art(front, paper, 'xm-front') + art(flap, { o: '#0b1020', a: '#3a4270', c: '#465087', s: '#eef4ff' }, 'xm-flap') + seal +
      '</button>' +
      '<p class="xm-hint">Klikni na pečeť</p>' +
    '</div>' +
    '<article class="xm-letter" tabindex="-1">' + tree +
      '<h2>Veselé Vánoce!</h2>' +
      '<p>Milí hráči a všichni, kteří jste k nám právě zavítali!</p>' +
      '<p>Za celý server Vám přejeme šťastné a veselé Vánoce,</p>' +
      '<p>které nezapoměňte trávit na serveru a s rodinou (hlavně na serveru).</p>' +
      '<p>Děkujeme všem, kteří kdy u nás hráli ať už na AdasSMP nebo se připojili teď, na SplashSMP season 7. Velké díky patří také adminům, moderátorům a našim podporovatelům, kteří přiložili ruku k dílu a pomohli Splash dostat tam, kde je teď.</p>' +
      '<p>Vidíme se na SplashSMP starý mazáci</p>' +
  
      '<p class="xm-sign">- SplashSMP</p>' +
    '</article>';

  document.body.append(btn, box);
  // stejné sněžení jako v úvodu, drží se na obálce a na listu
  if (window.splashSnow) window.splashSnow(box, '.xm-back, .xm-letter');

  var env = box.querySelector('.xm-env');
  var letter = box.querySelector('.xm-letter');
  var fades = [], timer, pauseTimer, resetTimer, open = false;

  function show() {
    open = true;
    clearTimeout(resetTimer);
    box.classList.remove('is-opening', 'is-read');
    box.classList.add('is-on');
    // pozadí se zastaví, až když je úplně schované
    pauseTimer = setTimeout(function () { document.documentElement.classList.add('xm-paused'); }, 650);
    document.querySelectorAll('video').forEach(function (v) { v.pause(); });
    document.documentElement.classList.add('no-scroll');
    // texty a tlačítka webu plynule zmizí, pozadí sekcí zůstane
    fades.forEach(function (a) { a.cancel(); });
    fades = Array.from(document.querySelectorAll('body > header, body > .mobile-menu, body > section > *, body > footer > *, .xm-fab'))
      .map(function (el) { return el.animate([{ opacity: 0 }], { duration: 600, fill: 'forwards' }); });
    document.querySelectorAll('body > header, body > section, body > footer').forEach(function (el) { el.inert = true; });
    setTimeout(function () { env.focus({ preventScroll: true }); }, 100);
  }
  function hide() {
    if (!open) return;
    open = false;
    clearTimeout(timer);
    clearTimeout(pauseTimer);
    document.documentElement.classList.remove('xm-paused');
    box.classList.remove('is-on');
    // zavření je rychlejší než otevření
    fades.forEach(function (a) { a.playbackRate = -3; a.play(); });
    document.querySelectorAll('body > header, body > section, body > footer').forEach(function (el) { el.inert = false; });
    document.documentElement.classList.remove('no-scroll');
    // po zmizení vrátit obálku do výchozího stavu, jinak by neviditelný list blokoval klikání
    resetTimer = setTimeout(function () { box.classList.remove('is-opening', 'is-read'); }, 200);
    btn.focus({ preventScroll: true });
  }

  btn.addEventListener('click', show);
  box.querySelector('.xm-close').addEventListener('click', hide);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
  env.addEventListener('click', function () {
    if (box.classList.contains('is-opening')) return;
    box.classList.add('is-opening');
    timer = setTimeout(function () {
      box.classList.add('is-read');
      letter.scrollTop = 0;
      letter.focus({ preventScroll: true });
    }, 1600);
  });
})();
