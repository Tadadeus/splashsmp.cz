(function () {
  var ID = "zz7rdypgs0";
  var KLIC = "splash-souhlas-clarity";

  function cti() {
    try { return localStorage.getItem(KLIC); } catch (e) { return null; }
  }
  function uloz(v) {
    try { localStorage.setItem(KLIC, v); } catch (e) {}
  }

  function spustClarity() {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", ID);
  }

  function tlacitko(text, akce) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.style.cssText = "flex:1;min-width:120px;padding:10px;border:1px solid #fff;border-radius:6px;background:transparent;color:#fff;font:inherit;cursor:pointer";
    b.onclick = akce;
    return b;
  }

  function lista() {
    if (document.getElementById("souhlas-lista")) return;
    var box = document.createElement("div");
    box.id = "souhlas-lista";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Souhlas se sledováním");
    box.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;max-width:460px;margin:auto;z-index:99999;padding:16px;border-radius:10px;background:#1b1b22;color:#fff;font:14px/1.5 sans-serif;box-shadow:0 4px 24px #0008";

    var text = document.createElement("p");
    text.style.margin = "0 0 12px";
    text.innerHTML = 'Můžeme sledovat, jak web používáš (kliknutí, pohyb myši, posouvání), pomocí Microsoft Clarity? Pomůže nám to web zlepšit. <a href="gdpr.html" style="color:#fff">Více informací</a>';

    var radek = document.createElement("div");
    radek.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
    radek.appendChild(tlacitko("Souhlasím", function () {
      uloz("ano"); box.remove(); spustClarity();
    }));
    radek.appendChild(tlacitko("Nesouhlasím", function () {
      var drive = cti();
      uloz("ne"); box.remove();
      if (drive === "ano") location.reload();
    }));

    box.appendChild(text);
    box.appendChild(radek);
    document.body.appendChild(box);
  }

  function start() {
    var volba = cti();
    if (volba === "ano") spustClarity();
    else if (volba !== "ne") lista();

    var odkaz = document.createElement("button");
    odkaz.type = "button";
    odkaz.textContent = "Nastavení analýzy";
    odkaz.style.cssText = "display:block;margin:12px auto;background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer;font:inherit";
    odkaz.onclick = lista;
    (document.querySelector("footer") || document.body).appendChild(odkaz);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();