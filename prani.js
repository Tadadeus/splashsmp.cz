/* Vlastní vánoční přání ke sdílení. Načíst až za vanoce.js */
(function () {
  'use strict';
  var WEB = 'https://www.splashsmp.cz'; // sem vyplňte adresu webu, např. 'https://vasedomena.cz'
  var box = document.querySelector('.xm'), letter = box && box.querySelector('.xm-letter');
  if (!letter) return;
  var url = WEB || location.origin + location.pathname.replace(/[^/]*$/, '');

  var open = document.createElement('button');
  open.type = 'button'; open.className = 'xp-btn xp-open'; open.textContent = 'Vytvořit vlastní přání';
  letter.appendChild(open);

  var panel = document.createElement('div');
  panel.className = 'xp'; panel.hidden = true;
  panel.innerHTML =
    '<canvas width="2160" height="3840" aria-label="Náhled přání"></canvas>' +
    '<label>Tvoje jméno<input type="text" maxlength="18" placeholder="Např. Steve" autocomplete="off"></label>' +
    '<div class="xp-row"><button type="button" class="xp-btn" data-a="share">Sdílet</button>' +
    '<button type="button" class="xp-btn" data-a="save">Uložit obrázek</button>' +
    '<button type="button" class="xp-btn xp-ghost" data-a="back">Zpět</button></div>';
  box.appendChild(panel);

  // místo dopisu se ukáže sdílecí přání, pozadí i sníh zůstávají
  function setShare(on) {
    panel.hidden = !on;
    box.classList.toggle('is-share', on);
  }

  var cv = panel.querySelector('canvas'), g = cv.getContext('2d');
  var input = panel.querySelector('input'), share = panel.querySelector('[data-a="share"]');
  // závěj na horní hraně náhledu; je jen na obrazovce, do obrázku se neukládá
  if (box.snowAdd) box.snowAdd(cv);
  var file = null, version = 0, logo = null;

  function rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function text(t, y, size, color, weight, max) {
    g.font = (weight || 800) + ' ' + size + 'px Rubik, sans-serif';
    g.textAlign = 'center'; g.fillStyle = color;
    g.fillText(t, 540, y, max || 960);
  }
  // stejný styl jako .hero__title na webu
  function heroTitle(lines, ys, size) {
    g.save();
    g.font = '800 ' + size + 'px Rubik, sans-serif';
    g.textAlign = 'center';
    if ('letterSpacing' in g) g.letterSpacing = (-0.01 * size) + 'px';
    var w = Math.max.apply(null, lines.map(function (t) { return g.measureText(t).width; }));
    var top = ys[0] - size * 0.9, h = ys[ys.length - 1] + size * 0.25 - top;
    var cx = 540, cy = top + h / 2, dx = 0.866, dy = 0.5; // úhel 120deg
    var half = (w * dx + h * dy) / 2;
    var gr = g.createLinearGradient(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half);
    gr.addColorStop(0.3, '#fff'); gr.addColorStop(1, '#1a6fff');
    g.fillStyle = gr;
    lines.forEach(function (t, i) { g.fillText(t, cx, ys[i], 960); });
    g.restore();
  }
  // zem jako v Minecraftu: blok 16 × 16 pixelů se sněhem nahoře
  function ground(top) {
    var P = 8, seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var dirt = ['#866043', '#866043', '#866043', '#79553a', '#79553a', '#593d29', '#593d29', '#b9855c', '#966c4a', '#6b6b6b'];
    var tile = [], snow = [];
    for (var i = 0; i < 256; i++) tile.push(dirt[Math.floor(rnd() * dirt.length)]);
    for (var k = 0; k < 16; k++) snow.push(3 + Math.floor(rnd() * 3));
    for (var y = 0; top + y * P < 1920; y++) for (var x = 0; x * P < 1080; x++) {
      var c = tile[(y % 16) * 16 + x % 16];
      if (y < snow[x % 16]) c = rnd() > 0.8 ? '#dfe8fa' : '#f6f9ff';
      else if (y === snow[x % 16]) c = '#4a3222'; // stín pod sněhem
      rect(x * P, top + y * P, P, P, c);
    }
    // lehké noční ztmavení, ať zem ladí s oblohou
    var shade = g.createLinearGradient(0, top + 60, 0, 1920);
    shade.addColorStop(0, 'rgba(10,20,60,0.08)'); shade.addColorStop(1, 'rgba(7,11,28,0.55)');
    rect(0, top + 48, 1080, 1920 - top - 48, shade);
  }
  // kostičkový obrázek: znak = barva, s = velikost kostky
  function pixels(rows, x, y, s, colors) {
    rows.forEach(function (row, j) {
      for (var i = 0; i < row.length; i++) if (colors[row[i]]) rect(x + i * s, y + j * s, s + 1, s + 1, colors[row[i]]);
    });
  }
  var TREE = ['......w......', '.....www.....', '....ddgdd....', '.....ggg.....', '...wwgggww...', '..ddggrggdd..',
    '....ggggg....', '..wwgggbgww..', '.ddgyggggggd.', '...ggggggg...', '.wwggggrggww.', 'ddggbggggyggd',
    '.....ttt.....', '.....ttt.....'];
  function tree(x, ground, s) {
    pixels(TREE, x, ground - TREE.length * s, s,
      { w: '#eef4ff', g: '#2f7d42', d: '#1f5c31', r: '#e53935', b: '#3b8bff', y: '#f5c542', t: '#6b4526' });
  }
  function bauble(x, len, color) {
    rect(x + 37, 0, 6, len, '#c9d4ee');
    pixels(['..kk..', '.cccc.', 'cwcccc', 'cccccc', 'cccccc', '.cccc.'], x, len, 14, { k: '#f5c542', c: color, w: '#fff' });
  }

  function draw() {
    var v = ++version;
    g.setTransform(2, 0, 0, 2, 0, 0); // kreslí se v 1080 × 1920, ukládá ve dvojnásobku
    g.imageSmoothingQuality = 'high';
    var sky = g.createLinearGradient(0, 0, 0, 1920);
    sky.addColorStop(0, '#070b1c'); sky.addColorStop(1, '#14336e');
    rect(0, 0, 1080, 1920, sky);
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 230; i++) {
      var s = 5 + Math.floor(rnd() * 3) * 4;
      g.globalAlpha = 0.3 + rnd() * 0.6;
      rect(rnd() * 1080, rnd() * 1700, s, s, '#fff');
    }
    g.globalAlpha = 1;
    bauble(45, 150, '#e53935'); bauble(150, 60, '#005eff'); bauble(850, 70, '#f5a623'); bauble(955, 170, '#e53935');

    if (logo && logo.complete && logo.naturalWidth) g.drawImage(logo, 480, 80, 120, 120);
    text('SplashSMP přání', 290, 66, '#8db4ff', 700, 620);
    heroTitle(['Šťastné', 'a veselé!'], [540, 730], 190);
    var name = input.value.trim();
    if (name) text('Přeje ti ' + name, 855, 60, '#f5c542', 800);
    text('Připoj se k nám na SplashSMP', name ? 965 : 900, 52, '#eef4ff', 600);

    rect(330, 1040, 420, 420, '#fff');
    if (window.qrcode) {
      var q = window.qrcode(0, 'M'); q.addData(url); q.make();
      var n = q.getModuleCount(), m = Math.floor(360 / n), o = (420 - n * m) / 2;
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++)
        if (q.isDark(r, c)) rect(330 + o + c * m, 1040 + o + r * m, m, m, '#0b1020');
    }
    text(url.replace(/^https?:\/\//, '').replace(/\/$/, ''), 1530, 40, '#fff', 600, 500);

    ground(1700);
    tree(20, 1700, 22); tree(800, 1700, 20); tree(225, 1700, 9); tree(740, 1700, 10);

    file = null; share.disabled = true;
    cv.toBlob(function (b) {
      if (!b || v !== version) return;
      file = new File([b], 'splashsmp-prani.png', { type: 'image/png' });
      share.disabled = false;
    });
  }

  function save() {
    if (!file) return;
    var a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  // knihovna na QR a fonty se načtou až po kliknutí
  function prepare() {
    var qr = window.qrcode ? Promise.resolve() : new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
      s.onload = ok; s.onerror = function () { s.remove(); fail(); };
      document.head.appendChild(s);
    });
    var fonts = Promise.all([600, 700, 800].map(function (w) { return document.fonts.load(w + ' 50px Rubik', 'Šťě'); }));
    if (!logo && location.protocol !== 'file:') { logo = new Image(); logo.onload = draw; logo.src = 'S7_logo_profil.png'; }
    Promise.all([qr, fonts]).then(draw).catch(function () { alert('QR kód se nepodařilo načíst. Zkus to prosím znovu.'); });
  }

  open.addEventListener('click', function () { setShare(true); prepare(); });
  input.addEventListener('input', function () { if (window.qrcode) draw(); });
  panel.addEventListener('click', function (e) {
    var a = e.target.getAttribute('data-a');
    if (a === 'back') setShare(false);
    if (a === 'save') save();
    if (a === 'share' && file) {
      if (navigator.canShare && navigator.canShare({ files: [file] }))
        navigator.share({ files: [file] }).catch(function () {});
      else save();
    }
  });
  new MutationObserver(function () {
    // po zavření počkat, až obrazovka zmizí
    if (!box.classList.contains('is-on') && !panel.hidden)
      setTimeout(function () { if (!box.classList.contains('is-on')) setShare(false); }, 220);
  })
    .observe(box, { attributes: true, attributeFilter: ['class'] });
})();
