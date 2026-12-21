'use strict';

document.addEventListener('DOMContentLoaded', () => {

  /* ────────────────────────────────────────────────────────
     1. HAMBURGER / MOBILNÍ MENU
  ──────────────────────────────────────────────────────── */
  const hamburger  = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');

  if (hamburger && mobileMenu) {

    const openMenu = () => {
      hamburger.classList.add('is-active');
      hamburger.setAttribute('aria-expanded', 'true');
      mobileMenu.classList.add('is-open');
      mobileMenu.setAttribute('aria-hidden', 'false');
    };

    const closeMenu = () => {
      hamburger.classList.remove('is-active');
      hamburger.setAttribute('aria-expanded', 'false');
      mobileMenu.classList.remove('is-open');
      mobileMenu.setAttribute('aria-hidden', 'true');
    };

    hamburger.addEventListener('click', () => {
      mobileMenu.classList.contains('is-open') ? closeMenu() : openMenu();
    });

    // Zavři kliknutím mimo obsah menu
    mobileMenu.addEventListener('click', (e) => {
      if (e.target === mobileMenu) closeMenu();
    });

    // Zavři klávesou Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) closeMenu();
    });

    // Zavři po kliknutí na odkaz uvnitř menu
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeMenu);
    });
  }


/* ────────────────────────────────────────────────────────
     2. SMOOTH SCROLL s korekcí výšky navbaru (FIX PRO MOBILY)
  ──────────────────────────────────────────────────────── */
  const NAV_HEIGHT = parseInt(
    getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10
  ) || 68;

  // Vycentruje daný cíl do prostoru pod navbarem.
  const scrollToTarget = (target, smooth = true) => {
    const rect = target.getBoundingClientRect();
    const pageTop = rect.top + window.scrollY;          // absolutní pozice cíle
    const visibleArea = window.innerHeight - NAV_HEIGHT; // prostor pod navbarem

    let top = pageTop - NAV_HEIGHT - Math.max(0, (visibleArea - rect.height) / 2);
    top = Math.max(0, top);

    window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
  };

  // Klik na odkaz se #kotvou na AKTUÁLNÍ stránce.
  document.querySelectorAll('.js-scroll').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href?.startsWith('#')) return;

      const target = document.querySelector(href);
      if (!target) return;

      e.preventDefault();

      // Počkáme, až se zavře mobilní menu a odemkne se scroll (.no-scroll),
      // jinak je layout zamčený a souřadnice cíle vyjdou špatně (skok dolů).
      setTimeout(() => scrollToTarget(target), 320);
    });
  });

  // Příchod z jiné stránky s #kotvou v URL (např. index.html#join).
  // Prohlížeč by skočil na cíl bez korekce navbaru → srovnáme to sami.
  if (window.location.hash.length > 1) {
    const target = document.querySelector(window.location.hash);
    if (target) {
      // Po načtení (a po doběhnutí nativního skoku) cíl vycentrujeme.
      window.addEventListener('load', () => {
        setTimeout(() => scrollToTarget(target, false), 60);
      });
    }
  }
  /* ────────────────────────────────────────────────────────
     2b. Odkaz na AKTUÁLNÍ stránku → plynulý scroll nahoru
         (navbar, hamburger menu, patička, loga – všechny stránky)
  ──────────────────────────────────────────────────────── */
  const normalizePath = (path) =>
    path
      .replace(/index\.html$/, '')   // /index.html → /
      .replace(/\.html$/, '')        // /historie.html → /historie
      .replace(/\/+$/, '') || '/';   // bez koncového lomítka

  const currentPath = normalizePath(window.location.pathname);

  document.querySelectorAll('a[href]').forEach(link => {
    // Přeskoč kotvy, nové záložky a externí odkazy
    if (link.target === '_blank') return;
    if (link.hash) return;
    if (link.origin !== window.location.origin) return;

    if (normalizePath(link.pathname) !== currentPath) return;

    link.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;  // Ctrl+klik = nová záložka
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
  /* ────────────────────────────────────────────────────────
     3. NAVBAR – ztmavení po odscrollování (přes rAF)
  ──────────────────────────────────────────────────────── */
  const navbar = document.getElementById('navbar');

  if (navbar) {
    let rafPending = false;

    const updateNavbar = () => {
      navbar.classList.toggle('scrolled', window.scrollY > 40);
    };

    window.addEventListener('scroll', () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        updateNavbar();
        rafPending = false;
      });
    }, { passive: true });

    // Nastav správný stav navbaru BEZ animace (jinak při načtení blikne).
    navbar.classList.add('no-transition');
    updateNavbar();
    // Vynuť reflow, aby se počáteční stav uložil bez přechodu,
    // a teprve pak povol animaci pro skutečné scrollování.
    void navbar.offsetWidth;
    requestAnimationFrame(() => navbar.classList.remove('no-transition'));
  }


  /* ────────────────────────────────────────────────────────
     4. SCROLL ANIMACE KARET (IntersectionObserver)
  ──────────────────────────────────────────────────────── */
  const cardsWrapper = document.querySelector('.cards');
  const cards        = cardsWrapper ? [...cardsWrapper.querySelectorAll('.js-reveal')] : [];

  if (cards.length > 0 && 'IntersectionObserver' in window) {

    // Zapni animaci – skryj karty (bezpečně, JS běží)
    cardsWrapper.classList.add('will-animate');

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, {
      threshold: 0.08,           // stačí 8 % karty → spustí
      rootMargin: '0px 0px 0px 0px',
    });

    cards.forEach(card => observer.observe(card));

    // Pojistka: pokud karty ještě nejsou viditelné po 1.5 s,
    // zobraz je nasilím (obranou před edge-case selháním)
    setTimeout(() => {
      cards.forEach(card => card.classList.add('is-visible'));
    }, 1500);

  }
/* ────────────────────────────────────────────────────────
     5. DISCORD SEKCE – slide-in zleva / zprava (jen desktop)
  ──────────────────────────────────────────────────────── */
  const discordSection = document.querySelector('.discord-section');

  if (
    discordSection &&
    'IntersectionObserver' in window &&
    window.matchMedia('(min-width: 761px)').matches
  ) {
    discordSection.classList.add('will-animate');

    const discordObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        discordSection.classList.add('is-visible');
        discordObserver.unobserve(discordSection);
      });
    }, { threshold: 0.15 });

    discordObserver.observe(discordSection);
  }
   /* ────────────────────────────────────────────────────────
     6. ŠIPKA V HERO → Discord sekce
        desktop: widget úplně nahoře
        mobil:   celá sekce (text + tlačítko + widget)
  ──────────────────────────────────────────────────────── */
  const scrollArrow   = document.getElementById('scroll-discord');
  const discordBlock  = document.querySelector('.discord-section');
  const discordWidget = document.querySelector('.discord-section__widget');

  if (scrollArrow && discordBlock && discordWidget) {
    scrollArrow.addEventListener('click', (e) => {
      e.preventDefault();

      const isMobile = window.matchMedia('(max-width: 760px)').matches;
      const target   = isMobile ? discordBlock : discordWidget;
      const gap      = isMobile ? 8 : 16;

      const top = target.getBoundingClientRect().top + window.scrollY - NAV_HEIGHT - gap;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    });
  }
});

  /* ────────────────────────────────────────────────────────
     7. TRAILER – vlastní tlačítko přehrát
  ──────────────────────────────────────────────────────── */
  /* ────────────────────────────────────────────────────────
  7. TRAILER – přednačtení při scrollu + vlastní play
  ──────────────────────────────────────────────────────── */
  const trailer = document.getElementById('trailer');

  if (trailer) {
    const video    = trailer.querySelector('video');
    const playBtn  = trailer.querySelector('.trailer__play');
    const playIcon = playBtn.querySelector('i');
    let srcLoaded  = false;

    const ensureSrc = () => {
      if (srcLoaded) return;
      srcLoaded = true;
      video.src = video.dataset.src;
    };

    const showPoster = () => {
      trailer.classList.remove('is-playing', 'is-loading');
      playIcon.className = 'fas fa-play';
      playBtn.disabled = false;
      video.controls = false;
      video.pause();
      if (video.readyState > 0) video.currentTime = 0;
    };

    // Přednačte video 600 px předtím, než k němu uživatel doscrolluje
    if ('IntersectionObserver' in window) {
      const trailerObserver = new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting) return;
        ensureSrc();
        trailerObserver.disconnect();
      }, { rootMargin: '600px 0px' });

      trailerObserver.observe(trailer);
    } else {
      window.addEventListener('load', ensureSrc, { once: true });
    }

    playBtn.addEventListener('click', () => {
      if (playBtn.disabled) return;
      ensureSrc();

      playBtn.disabled = true;
      if (video.readyState < 3) {
        trailer.classList.add('is-loading');
        playIcon.className = 'fas fa-spinner fa-spin';
      }

      video.play().catch(showPoster);
    });

    // Tlačítko a náhled zmizí až ve chvíli, kdy reálně běží obraz
    video.addEventListener('playing', () => {
      trailer.classList.remove('is-loading');
      trailer.classList.add('is-playing');
      playIcon.className = 'fas fa-play';
      playBtn.disabled = false;
      video.controls = true;
    });

    video.addEventListener('ended', showPoster);
    video.addEventListener('error', showPoster);
  }
// ── Počet členů Discordu ──
(function () {
  'use strict';

  var el = document.getElementById('discord-members');
  if (!el) return;

  var INVITE = '42B6EdtyV8';
  var API_URL = 'https://discord.com/api/v10/invites/' + INVITE + '?with_counts=true';

  function nacti() {
    var ctrl = new AbortController();
    var timeout = setTimeout(function () { ctrl.abort(); }, 5000);

    fetch(API_URL, { signal: ctrl.signal })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) {
        var n = d && d.approximate_member_count;
        if (typeof n === 'number' && isFinite(n) && n > 0) {
          el.textContent = n.toLocaleString('cs-CZ');
        }
      })
      .catch(function () { /* zůstane původní 490+ */ })
      .finally(function () { clearTimeout(timeout); });
  }

  nacti();
  setInterval(function () {
    if (!document.hidden) nacti();
  }, 5 * 60 * 1000);
})();