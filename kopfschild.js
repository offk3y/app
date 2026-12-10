(function () {
  "use strict";
  const haupt = document.getElementById("s-haupt");
  if (!haupt) return;
  const TITEL = { chats: "Chats", oeff: "Public", kon: "Kontakte" };

  const k = document.createElement("div"); k.id = "ks2-kopf";
  k.innerHTML = "<div class='ks2-schild' aria-hidden='true'></div><div class='ks2-oben kopf-zeile'></div>";
  const schildE = k.querySelector(".ks2-schild"), oben = k.querySelector(".ks2-oben");
  const ecke = document.createElement("div"); ecke.className = "ks2-ecke"; ecke.setAttribute("aria-hidden", "true");
  const gross = document.createElement("div"); gross.className = "ks2-gross"; gross.setAttribute("aria-hidden", "true");
  k.insertBefore(ecke, oben); k.insertBefore(gross, oben);
  const leucht = [schildE, ecke, gross].map((el) => { const l = document.createElement("i"); l.className = "ks2-leucht"; l.setAttribute("aria-hidden", "true"); el.appendChild(l); return l; });
  haupt.insertBefore(k, haupt.querySelector("#t-chats") || haupt.firstChild);

  const cv = document.createElement("canvas"); cv.className = "ks2-salat"; cv.setAttribute("aria-hidden", "true");
  k.insertBefore(cv, ecke);
  let hell = null;
  function hellLaden(url) {
    hell = null; const i = new Image();
    i.onload = () => { try { const c = document.createElement("canvas"); c.width = 780; c.height = 300; const x = c.getContext("2d"); x.drawImage(i, 0, 0, 780, 300); hell = x.getImageData(0, 0, 780, 300).data; } catch (e) { hell = null; } };
    i.src = url;
  }
  const HEX = "0123456789ABCDEF", CW = 11, CHH = 14, SCHRIFT = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  let g = null, w = 0, h = 0, oben0 = 0, cols = 0, rows = 0, z = [], st = [];
  const staerke = () => (Math.random() < .2 ? 0 : .3 + Math.random() * 1.5);
  function salatGroesse() {
    const r = k.getBoundingClientRect(); if (!r.width || !r.height) return false;
    const dpr = Math.min(2, window.devicePixelRatio || 1); w = r.width; h = r.height;
    oben0 = Math.max(0, Math.round(r.top + (window.scrollY || 0)));
    cv.style.top = -oben0 + "px"; cv.style.height = (h + oben0) + "px";
    cv.width = Math.round(w * dpr); cv.height = Math.round((h + oben0) * dpr); g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(w / CW) + 2; rows = Math.ceil((h + oben0) / CHH) + 2;
    z = Array.from({ length: cols * rows }, () => HEX[Math.random() * 16 | 0]); st = z.map(staerke); return true;
  }
  function salatMalen() {
    const r = k.getBoundingClientRect(), top = r.top - oben0, ox = -(((r.left % CW) + CW) % CW), oy = -(((top % CHH) + CHH) % CHH);
    g.clearRect(0, 0, w, h + oben0);
    if (oben0) { g.fillStyle = "#000"; g.fillRect(0, 0, w, oben0); }
    g.font = "10px " + SCHRIFT; g.textAlign = "left"; g.textBaseline = "top";
    const s = Math.max(w / 780, h / 300), dy = (h - 300 * s) / 2;
    for (let y = 0; y < rows; y++) {
      const py = oy + y * CHH, mitteY = py + 7 - oben0, aus = Math.max(0, Math.min(1, (h - mitteY) / (h * .38)));
      if (aus <= 0) continue;
      for (let x = 0; x < cols; x++) {
        const px = ox + x * CW + 5;
        let l = .05;
        if (hell && mitteY >= 0) { const ix = Math.min(779, Math.max(0, Math.round(px / s))), iy = Math.min(299, Math.max(0, Math.round((mitteY - dy) / s))), i = (iy * 780 + ix) * 4; l = (hell[i] * .3 + hell[i + 1] * .59 + hell[i + 2] * .11) / 255; }
        const a = Math.min(.3, (1 - l) * .12 * st[y * cols + x] * aus * (l > .45 ? 0 : 1));
        if (a < .02) continue;
        g.fillStyle = "rgba(60,196,245," + a.toFixed(3) + ")"; g.fillText(z[y * cols + x], ox + x * CW, py);
      }
    }
  }
  function randAusrichten() {
    const p = k.parentElement && k.parentElement.getBoundingClientRect(); if (!p || !p.width) return;
    const breit = document.documentElement.clientWidth || window.innerWidth;
    const l = -Math.round(p.left) + "px", r = -Math.round(breit - p.right) + "px";
    if (k.style.marginLeft !== l) k.style.marginLeft = l;
    if (k.style.marginRight !== r) k.style.marginRight = r;
  }
  window.addEventListener("resize", randAusrichten);
  const maskeStil = document.createElement("style"); maskeStil.id = "ks2-maske"; document.head.appendChild(maskeStil);
  function grossMaske() {
    const z = ["#chat-suche-feld", "#kon-suche-feld", "#oeff-zeile"].map((id) => document.querySelector(id)).find((e) => e && e.offsetParent && e.getBoundingClientRect().height > 0);
    if (!z) return;
    const gr = gross.getBoundingClientRect(), r = z.getBoundingClientRect();
    const o = Math.round(r.top - gr.top), u = Math.max(o + 1, Math.round(r.bottom - gr.top)), m = "linear-gradient(180deg, #000 0, #000 " + o + "px, transparent " + u + "px)";
    if (maskeStil.textContent.indexOf(m) < 0) maskeStil.textContent = "html #ks2-kopf .ks2-gross { -webkit-mask-image: " + m + " !important; mask-image: " + m + " !important; -webkit-mask-composite: source-over !important; mask-composite: add !important; }";
  }
  setInterval(() => {
    if (k.classList.contains("weg") || document.hidden || !k.offsetParent) return;
    randAusrichten(); grossMaske();
    if (!g || Math.abs(k.getBoundingClientRect().width - w) > 1) { if (!salatGroesse()) return; }
    if (!document.documentElement.classList.contains("ruhig")) { const n = Math.max(1, Math.round(z.length * .025)); for (let i = 0; i < n; i++) { const j = Math.random() * z.length | 0; z[j] = HEX[Math.random() * 16 | 0]; st[j] = staerke(); } }
    salatMalen();
  }, 160);

  let seite = "";
  function titelSetzen(name) {
    if (!TITEL[name]) { k.classList.add("weg"); return; }
    k.classList.remove("weg");
    if (name === seite) return;
    seite = name;
    k.setAttribute("aria-label", TITEL[name]);
    try { if (window.kopfSchildBild) { const u = window.kopfSchildBild(TITEL[name]); const uN = TITEL[name] === "Kontakte" ? window.kopfSchildBild(TITEL[name], true) : u; schildE.style.backgroundImage = "url(" + uN + ")"; hellLaden(uN);     lagenSetzen(u, TITEL[name]); } } catch (x) {   }
  }
  zeigeBereich = ((alt) => function (name) { const w = alt.apply(this, arguments); try { titelSetzen(name); } catch (x) {   } return w; })(zeigeBereich);
  try { titelSetzen(typeof bereich !== "undefined" ? bereich : "chats"); } catch (x) { titelSetzen("chats"); }

  function lagenSetzen(u, text) {
    const m = (window.kopfSchildMass || {})[text]; if (!m) return;
    const C = 64, breit = m.breite * C / 10;
    const setz = (el, L, T) => { const s = C / (10 * m.k); el.style.backgroundImage = "url(" + u + ")"; el.style.backgroundSize = (780 * s).toFixed(1) + "px " + (300 * s).toFixed(1) + "px";
      el.style.backgroundPosition = (L - m.x0 * s).toFixed(1) + "px " + (T - m.y0 * s).toFixed(1) + "px"; };
    setz(ecke, 205 - breit, -19);
    setz(gross, 80, 6);
    try { const lu = window.kopfLeuchtBild ? window.kopfLeuchtBild(text) : ""; if (lu) for (const l of leucht) l.style.backgroundImage = "url(" + lu + ")"; if (text === "Kontakte") { const lo = window.kopfLeuchtBild(text, true); if (lo) leucht[0].style.backgroundImage = "url(" + lo + ")"; } } catch (x) {   }
  }
  const EBENEN = { normal: schildE, ecke, gross };
  let zustand = "aus", lauf = 0;
  const ruhig = () => document.documentElement.classList.contains("ruhig");
  function setze(z) { for (const n in EBENEN) EBENEN[n].style.opacity = n === z ? "1" : "0"; zustand = z; }
  function warte(ms) { const m = lauf; return new Promise((ok, nein) => setTimeout(() => (m === lauf ? ok() : nein(0)), Math.max(0, ms))); }
  async function flimmern(ziel) {
    const alt = EBENEN[zustand] || null, neu = EBENEN[ziel];
    if (ruhig() || alt === neu) { setze(ziel); return; }
    const schritte = [[.35, 0], [1, 0], [.1, .25], [.8, 0], [0, .6], [.5, .15], [0, .9], [.25, 0], [0, 1]];
    for (const [a, b] of schritte) { if (alt) alt.style.opacity = String(a); neu.style.opacity = String(b); await warte(35 + Math.random() * 75); }
    setze(ziel);
  }
  async function zucken(stark) {
    if (ruhig()) return;
    const e = EBENEN[zustand]; if (!e) return;
    for (const o of stark ? [.25, 1, .5, .9, .12, 1] : [.45, 1, .7, 1]) { e.style.opacity = String(o); await warte(30 + Math.random() * 60); }
    e.style.opacity = "1";
  }
  {
    const atmen = () => {
      const t = ruhig() ? .16 : .11 + Math.random() * .09;
      for (const l of leucht) l.style.opacity = t.toFixed(3);
      setTimeout(atmen, 2000 + Math.random() * 1500);
    };
    atmen();
  }
  async function ausflug() {
    const ziel = Math.random() < .55 ? "gross" : "ecke";
    await flimmern(ziel);
    await warte(ziel === "gross" ? 900 + Math.random() * 1500 : 350 + Math.random() * 900);
    if (Math.random() < .25) await zucken(false);
    await flimmern("normal");
  }
  async function ruhe() {
    const w = Math.random(), ms = w < .2 ? 3000 + Math.random() * 4000 : w < .65 ? 7000 + Math.random() * 7000 : 15000 + Math.random() * 6000;
    const zucker = ms > 14000 ? 1 + (Math.random() < .4 ? 1 : 0) : Math.random() < .55 ? 0 : 1;
    const zeiten = Array.from({ length: zucker }, () => ms * (.15 + Math.random() * .7)).sort((a, b) => a - b);
    let t = 0;
    for (const z of zeiten) { await warte(z - t); await zucken(false); t = z + 250; }
    await warte(ms - t);
  }
  async function ablauf() {
    try {
      if (ruhig()) { setze("normal"); return; }
      setze("aus"); await flimmern("normal");
      for (;;) {
        await ruhe();
        const w = Math.random();
        if (w < .5) await ausflug();
        else if (w < .8) await zucken(Math.random() < .25);
        if (Math.random() < .15) { await warte(200 + Math.random() * 500); await ausflug(); }
      }
    } catch (x) {   }
  }
  {
    const bereit = () => !document.documentElement.classList.contains("ks-laeuft") && !haupt.classList.contains("weg") && !document.hidden;
    const start = () => { lauf++; const m = lauf; setze("aus"); const w = () => { if (m !== lauf) return; if (bereit()) ablauf(); else setTimeout(w, 200); }; w(); };
    start();
    let weg = 0;
    document.addEventListener("visibilitychange", () => { if (document.hidden) { weg = Date.now(); return; } if (weg && Date.now() - weg > 30000) start(); });
  }

  k.addEventListener("click", (e) => {
    if (e.target.closest && e.target.closest(".kopf-titel, button")) return;
    const t = haupt.querySelector(".kopf-titel");
    if (t && t.classList.contains("tagescode-tipp")) { const f = document.getElementById("m-freischalten"); if (f && f.onclick) f.onclick(); }
  });
})();
