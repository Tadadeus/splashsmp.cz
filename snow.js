/* Zimní sníh pro SplashSMP: padá v úvodní (hero) sekci a ve vánočním přání. */
function splashSnow(hero, targets) {
  const CFG = {
    targets, // kde se sníh drží
    flakes: 190,      // počet vloček na 1920×960 okně
    maxPile: 13,      // max výška závěje v px
    startPile: [4, 12],      // výška sněhu po otevření na PC [min, max] v px
    startPileMobile: [2, 6], // totéž na mobilu (do 760 px)
    shed: [10, 18],   // interval (s) sesypání kraje na jednom prvku
    below: 40,        // o kolik px pod šipkou sníh končí
    months: [11, 0],  // prosinec a leden; [] = celý rok
  };
  if (!hero) return;
  if (CFG.months.length && !CFG.months.includes(new Date().getMonth())) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const CW = 3; // šířka jednoho dílku závěje
  const MAX_EXTRA = matchMedia('(pointer: coarse)').matches ? 260 : 600;
  const arrow = hero.querySelector('.hero__scroll');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;pointer-events:none;z-index:5';
  hero.appendChild(canvas);

  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, m) => Math.max(-m, Math.min(m, v));
  const ALPHAS = [0.5, 0.72, 0.94];
  const buckets = [[], [], []];
  const flakes = []; // stálé padající vločky
  const extras = []; // hrudky a odhozený sníh
  const spawn = [];  // nové částice vzniklé uvnitř smyčky (nerozhodí indexy)
  let W = 0, H = 0, DPR = 0, mouse = null;

  const make = (x, y) => {
    const ai = Math.floor(Math.random() * 3);
    return {
      x, y, r: rnd(0.8, 2.3), v: rnd(22, 50), vx: 0, vy: 30,
      ai, a: ALPHAS[ai], phase: rnd(0, 6.28),
    };
  };
  const targetCount = (w, h) =>
    Math.round(CFG.flakes * Math.min(2, Math.max(0.3, w * h / 1850000)));

  function addExtra(p, force) {
    if (!force && extras.length >= MAX_EXTRA * 0.7) return;
    if (extras.length >= MAX_EXTRA) {
      const old = extras.find(q => !q.fade && !q.clump) || extras.find(q => !q.fade);
      if (old) old.fade = true;
      if (extras.length >= MAX_EXTRA + 80) return;
    }
    extras.push(p);
  }
  const makeDust = (x, y, vx, vy, trail = false) =>
    ({ ...make(x, y), r: rnd(0.9, 2), vx, vy, extra: true, trail, noLand: 0.25 });

  // Větší hrudka sněhu: padá rychleji a postupně se rozpadá na menší části a vločky.
  const makeClump = (x, y, vx, vy, r, splits = 1, noLand = 0.4) => ({
    x, y, vx, vy, r, clump: true, extra: true, noLand, splits,
    v: 130 + r * 20, a: rnd(0.85, 0.98), rot: rnd(0, 6.28), vrot: rnd(-4, 4),
    splitIn: rnd(0.35, 0.75),
    blobs: Array.from({ length: r > 4 ? 4 : 3 }, (_, k) =>
      k ? [rnd(-r * 0.55, r * 0.55), rnd(-r * 0.4, r * 0.4), r * rnd(0.45, 0.72)] : [0, 0, r * 0.75]
    ),
  });

  function breakClump(c) {
    if (extras.length + spawn.length >= MAX_EXTRA * 0.85) return false;
    const parts = c.splits > 0 ? 2 : Math.round(rnd(2, 3));
    for (let n = 0; n < parts; n++) {
      if (c.splits > 0 && c.r > 3.6) {
        spawn.push(makeClump(c.x + rnd(-2, 2), c.y + rnd(-2, 2),
          c.vx + rnd(-30, 30), c.vy * 0.8 + rnd(-16, 10), c.r * rnd(0.55, 0.7), c.splits - 1, 0.15));
      } else {
        const d = makeDust(c.x + rnd(-c.r, c.r), c.y + rnd(-c.r * 0.6, c.r * 0.6),
          c.vx * 0.5 + rnd(-35, 35), c.vy * 0.65 + rnd(-18, 12));
        d.r = rnd(1.2, 2.2);
        d.ai = Math.max(1, d.ai);
        d.a = ALPHAS[d.ai];
        spawn.push(d);
      }
    }
    return true;
  }

  function resize(base) {
    const w = base.width;
    const h = arrow
      ? Math.min(base.height, arrow.getBoundingClientRect().bottom - base.top + CFG.below)
      : base.height;
    const d = Math.min(devicePixelRatio || 1, 2); // strop na 2× šetří GPU na telefonech
    if (w < 1 || h < 1) return false;
    if (Math.abs(w - W) <= 0.5 && Math.abs(h - H) <= 0.5 && d === DPR) return false;

    const hadSize = W > 0 && H > 0;
    if (hadSize) {
      const sx = w / W, sy = h / H;
      for (const f of flakes) { f.x *= sx; f.y *= sy; }
      for (const e of extras) { e.x *= sx; e.y *= sy; }
    }
    W = w; H = h; DPR = d;
    const cap = Math.min(1, 4096 / Math.max(w * d, h * d)); // pojistka proti limitu canvasu v Safari
    const cw = Math.max(1, Math.round(w * d * cap));
    const ch = Math.max(1, Math.round(h * d * cap));
    canvas.width = cw;
    canvas.height = ch;
    canvas.style.height = h + 'px';
    ctx.setTransform(cw / w, 0, 0, ch / h, 0, 0);

    const want = targetCount(w, h);
    while (flakes.length < want) flakes.push(make(rnd(0, w), hadSize ? rnd(-h * 0.1, h) : rnd(0, h)));
    if (flakes.length > want) flakes.length = want;
    mouse = null;
    return hadSize;
  }

  // Horní obrys prvku: u loga podle průhlednosti, u boxu podle zaoblených rohů.
  function topProfile(el, w, h, cols) {
    const cs = getComputedStyle(el);
    const rad = parseFloat(cs.borderTopRightRadius) || 0;
    const rounded = Array.from({ length: cols }, (_, i) => {
      const d = Math.min(i * CW + CW / 2, w - i * CW - CW / 2);
      return d < rad ? rad - Math.sqrt(rad * rad - (rad - d) ** 2) : 0;
    });
    if (w < 4 || h < 4 || el.tagName !== 'IMG' || !el.complete || !el.naturalWidth) return rounded;
    try {
      const c = document.createElement('canvas');
      c.width = Math.round(w); c.height = Math.round(h);
      const g = c.getContext('2d', { willReadFrequently: true });
      const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
      const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
      g.drawImage(el, pl, pt, c.width - pl - pr, c.height - pt - pb);
      const px = g.getImageData(0, 0, c.width, c.height).data;
      return rounded.map((_, i) => {
        const x = Math.min(c.width - 1, i * CW + 1);
        for (let y = 0; y < c.height; y++) if (px[(y * c.width + x) * 4 + 3] > 128) return y;
        return null;
      });
    } catch { return rounded; }
  }

  const joined = (s, i, j) =>
    j >= 0 && j < s.top.length && s.top[i] !== null && s.top[j] !== null &&
    Math.abs(s.top[i] - s.top[j]) <= 6;

  const surfaces = [...hero.querySelectorAll(CFG.targets)].map(el => ({ el, key: '' }));
  // prvky vytvořené později (sdílecí přání) se dají přidat takto
  hero.snowAdd = el => surfaces.push({ el, key: '' });

  function measure(s, base, resized) {
    // při otevírání obálky z ní sníh hned zmizí, aby neprosvítal přes papír
    const opening = s.el.classList.contains('xm-back') && hero.classList.contains('is-opening');
    if (opening || getComputedStyle(s.el).visibility === 'hidden') { s.pile = []; s.top = []; s.runs = []; s.key = ''; return; }
    const r = s.el.getBoundingClientRect();
    const w = Math.round(r.width), h = Math.round(r.height);
    const imgReady = s.el.tagName !== 'IMG' || (s.el.complete && s.el.naturalWidth > 0);
    const key = `${w}x${h}${imgReady}`;
    if (key !== s.key) {
      const old = s.pile, keep = old && old.length && s.wasReady === imgReady;
      s.key = key;
      s.wasReady = imgReady;
      const cols = Math.floor(w / CW);
      s.top = cols ? topProfile(s.el, r.width, r.height, cols) : [];
      s.pile = new Array(cols).fill(0);
      s.cd = new Float64Array(cols);
      s.runs = [];
      let start = 0;
      for (let i = 0; i < cols; i++) {
        if (s.top[i] === null) { start = i + 1; continue; }
        if (joined(s, i, i + 1)) continue;
        if (i - start >= 1) {
          s.runs.push([start, i]);
          // list s přáním začíná bez sněhu
          const [minP, maxP] = s.el.classList.contains('xm-letter') ? [0, 0]
            : W <= 760 ? CFG.startPileMobile : CFG.startPile;
          const mid = minP + (maxP - minP) * rnd(0.35, 0.65);
          const amp = Math.min(mid - minP, maxP - mid) * rnd(0.75, 1);
          const p1 = rnd(0, 6.28), p2 = rnd(0, 6.28);
          const f1 = rnd(0.09, 0.18), f2 = rnd(0.28, 0.42);
          for (let k = start; k <= i; k++) {
            if (keep) {
              // Při zoomu/změně šířky zachováme už odhrnutý sníh.
              s.pile[k] = old[Math.min(old.length - 1, Math.floor(k * old.length / cols))] || 0;
            } else {
              const edge = Math.min(k - start, i - k) * CW + 2;
              const wave = Math.sin(k * f1 + p1) * 0.72 + Math.sin(k * f2 + p2) * 0.28;
              const h = mid + wave * amp + rnd(-0.6, 0.6);
              s.pile[k] = Math.min(1, Math.sqrt(edge / 22)) * Math.max(minP * 0.5, Math.min(maxP, h));
            }
          }
        }
        start = i + 1;
      }
      if (!keep) s.shedT = rnd(CFG.shed[0] * 0.4, CFG.shed[1]);
      s.y = null;
    }
    const x = r.left - base.left, y = r.top - base.top;
    s.dy = resized || s.y === null ? 0 : s.y - y;
    s.x = x; s.y = y;
  }

  function shedEdge(s) {
    const cands = [];
    for (const [a, b] of s.runs) {
      if (b - a < 2) continue;
      if (s.pile[a] > 3 || s.pile[a + 1] > 3.5) cands.push([a, b, -1]);
      if (s.pile[b] > 3 || s.pile[b - 1] > 3.5) cands.push([a, b, 1]);
    }
    if (!cands.length) return 2;
    const [a, b, dir] = cands[Math.floor(Math.random() * cands.length)];
    const len = b - a + 1;
    const span = Math.max(2, Math.min(Math.floor(len * 0.35), Math.round(rnd(3, len > 40 ? 8 : 5))));
    let sum = 0;
    for (let k = 0; k < span; k++) {
      const i = dir < 0 ? a + k : b - k;
      const cut = 0.22 + (k / span) * 0.62;
      sum += s.pile[i] * (1 - cut);
      s.pile[i] *= cut;
    }
    const edgeI = dir < 0 ? a : b;
    const rad = Math.min(7.2, Math.max(3.8, 3 + sum / span * 0.45));
    const x = s.x + edgeI * CW + (dir < 0 ? -1 : CW + 1);
    const y = s.y + s.top[edgeI] - 2;
    addExtra(makeClump(x, y, dir * rnd(8, 24), rnd(-6, 10), rad, rad > 4.6 ? 1 : 0, 0.45), true);
    for (let k = 0; k < 3; k++)
      addExtra(makeDust(x + dir * rnd(0, 4), y + rnd(-3, 2), dir * rnd(5, 25), rnd(-10, 15)), true);
    return rnd(CFG.shed[0], CFG.shed[1]);
  }

  function settle(s, dt) {
    const p = s.pile, k = Math.min(0.45, 10 * dt);
    for (const [a, b] of s.runs) {
      for (let i = a; i < b; i++) {
        const diff = p[i] - p[i + 1];
        if (Math.abs(diff) > 1.5) {
          const move = (diff - Math.sign(diff) * 1.5) * k;
          p[i] -= move;
          p[i + 1] += move;
        }
      }
    }
    s.shedT -= dt;
    if (s.shedT <= 0) s.shedT = shedEdge(s);
  }

  function land(f, oldY) {
    for (const s of surfaces) {
      const i = Math.floor((f.x - s.x) / CW);
      if (i < 0 || i >= s.pile.length || s.top[i] === null) continue;
      const y = s.y + s.top[i] + 1 - s.pile[i];
      if (oldY <= y + s.dy && f.y >= y) {
        const m = f.clump ? 1.1 : f.extra ? 0.65 : 1.25;
        for (const [j, addH] of [[i, m], [i - 1, m * 0.55], [i + 1, m * 0.55]])
          if (j === i || joined(s, i, j)) s.pile[j] = Math.min(CFG.maxPile, s.pile[j] + addH);
        return true;
      }
    }
    return false;
  }

  let last = performance.now(), inView = true;
  const visible = () => inView && !document.hidden &&
    (hero.classList.contains('xm') ? hero.classList.contains('is-on')
      : !document.documentElement.classList.contains('xm-paused'));
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; }).observe(hero);
  document.addEventListener('visibilitychange', () => { last = performance.now(); });

  // Myš a vodorovný swipe na mobilu sníh postupně shrnuje a odhazuje hrudky.
  const resetMouse = () => { mouse = null; };
  addEventListener('pointerdown', resetMouse, { passive: true });
  addEventListener('pointercancel', resetMouse, { passive: true });
  document.addEventListener('pointerleave', resetMouse);
  addEventListener('pointermove', e => {
    if (!visible() || !W || !H) return;
    const t = performance.now();
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return;
    const now = { x: (e.clientX - b.left) * W / b.width, y: (e.clientY - b.top) * H / b.height, t };
    if (now.y < -40 || now.y > H + 40 || !mouse || t - mouse.t > 120 ||
        Math.hypot(now.x - mouse.x, now.y - mouse.y) > 220) {
      mouse = now; return;
    }
    if (t - mouse.t < 12) return;
    const dx = now.x - mouse.x, dy = now.y - mouse.y;
    const dist = Math.hypot(dx, dy);
    if (!dist) return;
    if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx) * 1.1) { mouse = now; return; }

    const dtS = (t - mouse.t) / 1000;
    const horiz = Math.abs(dx) / dist;
    const power = Math.min(1, dist / dtS / 650);
    const swipe = dy > 0 ? 0.2 + 0.8 * horiz : 1; // pohyb shora dolů jen jemně stlačuje
    const eff = power * swipe;
    const maxSpawn = Math.min(6, Math.round(Math.max(0, eff - 0.08) * 8));
    const dir = Math.sign(dx) || (Math.random() < 0.5 ? -1 : 1);
    const vxBase = clamp(dx / dtS * 0.35, 190);
    const vyBase = Math.min(0, clamp(dy / dtS * 0.25, 140));
    const len2 = dist * dist;

    for (const s of surfaces) {
      if (!s.pile) continue;
      let spawned = 0;
      for (let n = 0; n < s.pile.length; n++) {
        const i = dir > 0 ? s.pile.length - 1 - n : n;
        const h = s.pile[i];
        if (h < 0.3 || s.top[i] === null || t < s.cd[i]) continue;
        const x = s.x + i * CW + CW / 2, topY = s.y + s.top[i] + 1, y = topY - h / 2;
        const u = Math.max(0, Math.min(1, ((x - mouse.x) * dx + (y - mouse.y) * dy) / len2));
        const cx = mouse.x + u * dx, cy = mouse.y + u * dy;
        const d = Math.abs(cx - x);
        if (d > 8 || cy < topY - h || cy > topY + 4) continue;

        const fall = 1 - d / 8;
        let take = Math.min(h, h * 0.48 * eff * fall);
        if (h < 1 && eff > 0.2) take = h;
        if (take < 0.08) continue;

        s.pile[i] -= take;
        s.cd[i] = t + 90;
        const j = i + dir;
        const lift = (dy > 0 ? horiz : 1) * power * rnd(15, 62);
        if (joined(s, i, j)) {
          if (swipe < 0.5 && joined(s, i, i - dir)) {
            s.pile[i - 1] = Math.min(CFG.maxPile + 2, s.pile[i - 1] + take * 0.3);
            s.pile[i + 1] = Math.min(CFG.maxPile + 2, s.pile[i + 1] + take * 0.3);
          } else {
            s.pile[j] = Math.min(CFG.maxPile + 2, s.pile[j] + take * 0.4);
          }
        } else if (spawned < maxSpawn && take > 0.6 && swipe > 0.45) {
          addExtra(makeClump(x + dir * 2, topY - h, vxBase * 0.7 + rnd(-20, 20), vyBase - lift * 0.85, rnd(2.8, 4.4), 0, 0.35), true);
          spawned++;
          continue;
        }
        if (spawned < maxSpawn && (!spawned || Math.random() < 0.7)) {
          const vx = vxBase || (Math.random() < 0.5 ? -1 : 1) * rnd(8, 28) * power;
          if (take > 1.2 && eff > 0.3 && Math.random() < 0.55)
            addExtra(makeClump(x, topY - h, vx + rnd(-25, 25), vyBase - lift, rnd(2.4, 3.8), 0, 0.3), true);
          else
            addExtra(makeDust(x, topY - h - 2, vx + rnd(-30, 30), vyBase - lift), true);
          spawned++;
        }
      }
    }
    mouse = now;
  }, { passive: true });

  function drawPile(s) {
    for (const [a, b] of s.runs) {
      let empty = true;
      for (let i = a; i <= b; i++) if (s.pile[i] > 0.2) { empty = false; break; }
      if (empty) continue;
      ctx.beginPath();
      ctx.moveTo(s.x + a * CW, s.y + s.top[a] + 1);
      for (let i = a; i <= b; i++) {
        const x = s.x + i * CW + CW / 2;
        const y = s.y + s.top[i] + 1 - s.pile[i];
        const next = i < b ? i + 1 : i;
        ctx.quadraticCurveTo(x, y,
          (x + s.x + next * CW + CW / 2) / 2,
          (y + s.y + s.top[next] + 1 - s.pile[next]) / 2);
      }
      ctx.lineTo(s.x + (b + 1) * CW, s.y + s.top[b] + 1);
      for (let i = b; i >= a; i--) ctx.lineTo(s.x + i * CW + CW / 2, s.y + s.top[i] + 1);
      ctx.fill();
    }
  }

  function step(f, dt, now, resized) {
    const oldY = f.y;
    if (f.noLand > 0) f.noLand -= dt;
    if (f.fade) {
      f.fadeA = (f.fadeA ?? 1) - 2.5 * dt;
      if (f.fadeA <= 0) return false;
    }
    f.vx *= Math.exp(-(f.clump ? 1.5 : 2.2) * dt);
    f.vy += (f.v - f.vy) * Math.min(1, (f.clump ? 2.2 : 3.5) * dt);
    f.x += (f.vx + (f.clump ? 0 : Math.sin(now / 1100 + f.phase) * 11)) * dt;
    f.y += f.vy * dt;
    if (f.clump) f.rot += f.vrot * dt;

    if (f.extra && (f.y > H || f.x < -30 || f.x > W + 30)) return false;
    if (!f.extra) {
      if (f.x < -5) f.x = W + 5;
      else if (f.x > W + 5) f.x = -5;
    }
    if (f.clump) {
      if (!f.fade && extras.length < MAX_EXTRA * 0.7 && Math.random() < 3 * dt)
        spawn.push(makeDust(f.x + rnd(-f.r, f.r), f.y, f.vx * 0.4 + rnd(-20, 20), f.vy * 0.4, true));
      f.splitIn -= dt;
      if (f.splitIn <= 0 && !f.fade && f.y < H - 20) {
        if (breakClump(f)) return false;
        f.splitIn = 99; // není místo na štěpení → doletí vcelku až dolů
      }
    }
    if (!resized && f.vy > 0 && !(f.noLand > 0) && land(f, oldY)) {
      if (f.clump) {
        for (let n = 0; n < 3; n++)
          spawn.push(makeDust(f.x + rnd(-2, 2), f.y - 2, rnd(-45, 45), rnd(-45, -10), true));
      }
      if (f.extra) return false;
      Object.assign(f, make(rnd(0, W), -5));
    } else if (!f.extra && f.y > H) {
      Object.assign(f, make(rnd(0, W), -5));
    }
    return true;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
    last = now;
    if (!visible()) return;
    const base = hero.getBoundingClientRect();
    const resized = resize(base);
    surfaces.forEach(s => { measure(s, base, resized); settle(s, dt); });

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    buckets[0].length = buckets[1].length = buckets[2].length = 0;

    const fadeOf = f => Math.max(0, Math.min(1, (H - f.y) / 70)) * (f.fadeA ?? 1);
    const drawClump = f => {
      ctx.globalAlpha = f.a * fadeOf(f);
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.beginPath();
      for (const [ox, oy, sr] of f.blobs) {
        ctx.moveTo(ox + sr, oy);
        ctx.arc(ox, oy, sr, 0, 6.283);
      }
      ctx.fill();
      ctx.restore();
    };
    const queueDot = f => {
      if (f.y > H - 70 || f.fade) {
        ctx.globalAlpha = f.a * fadeOf(f);
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, 6.283);
        ctx.fill();
      } else {
        buckets[f.ai].push(f);
      }
    };

    for (const f of flakes) if (step(f, dt, now, resized)) queueDot(f);

    for (let k = extras.length - 1; k >= 0; k--) {
      const f = extras[k];
      if (!step(f, dt, now, resized)) { extras.splice(k, 1); continue; }
      if (f.clump) drawClump(f);
      else queueDot(f);
    }

    for (const p of spawn) {
      const before = extras.length;
      addExtra(p, !p.trail);
      if (extras.length > before) {
        if (p.clump) drawClump(p);
        else queueDot(p);
      }
    }
    spawn.length = 0;

    // Dávkové vykreslení vloček = jen 3 fill() místo stovek (plynulé i na mobilu).
    for (let i = 0; i < 3; i++) {
      const list = buckets[i];
      if (!list.length) continue;
      ctx.globalAlpha = ALPHAS[i];
      ctx.beginPath();
      for (const f of list) {
        ctx.moveTo(f.x + f.r, f.y);
        ctx.arc(f.x, f.y, f.r, 0, 6.283);
      }
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = '#eef3ff';
    surfaces.forEach(drawPile);
  }
  requestAnimationFrame(frame);
}

splashSnow(document.querySelector('.hero'), '.hero__logo-img, .hero__desc p:first-child');
