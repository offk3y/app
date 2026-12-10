(function () {
  "use strict";
  const cv = document.getElementById("ok2-grund");
  if (!cv || !cv.getContext) return;
  const c = cv.getContext("2d");
  const RM = { get matches() { return document.documentElement.classList.contains("ruhig"); } };
  const HEX = "0123456789ABCDEF", B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
  const SCHRIFT = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const zeichen = (hex) => hex ? HEX[Math.random() * 16 | 0] + HEX[Math.random() * 16 | 0] : B64[Math.random() * B64.length | 0];
  let W = 0, H = 0, DPR = 1, raf = 0, last = 0, now = 0, k = 0, kZiel = 0, strahlY = -999;
  let teile = [];

  const P = { unten: false, x: 0, t: 0, vx: 0, bewegt: false };
  document.addEventListener("touchstart", (e) => { const t = e.touches[0]; if (!t) return; P.unten = true; P.bewegt = false; P.x = t.clientX; P.t = e.timeStamp; P.vx = 0; }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    const t = e.touches[0]; if (!t || !P.unten) return;
    const dt = Math.max(4, e.timeStamp - P.t);
    P.vx = P.vx * .6 + ((t.clientX - P.x) / dt) * .4; P.x = t.clientX; P.t = e.timeStamp; P.bewegt = true;
    wecken();
  }, { passive: true });
  const los = () => { P.unten = false; };
  document.addEventListener("touchend", los, { passive: true });
  document.addEventListener("touchcancel", los, { passive: true });

  function bruchstueck() {
    const n = Math.random() < .5 ? 3 : 4, m = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (Math.random() < .5) m.push([x - (n - 1) / 2, y - (n - 1) / 2]);
    while (m.length < 3) m.push([Math.floor(Math.random() * n) - (n - 1) / 2, Math.floor(Math.random() * n) - (n - 1) / 2]);
    return m;
  }
  function finder() {
    const m = [];
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
      const ring = x === 0 || y === 0 || x === 6 || y === 6, kern = x >= 2 && x <= 4 && y >= 2 && y <= 4;
      if (ring || kern) m.push([x - 3, y - 3]);
    }
    return m;
  }
  function neuesTeil(t, erst) {
    const r = Math.random();
    t.art = r < .62 ? 0 : r < .9 ? 1 : 2;
    t.m = t.art === 1 ? bruchstueck() : t.art === 2 ? finder() : [[0, 0]];
    t.s = t.art === 0 ? rnd(5, 11) : t.art === 1 ? rnd(4, 7) : rnd(2.6, 3.8);
    t.tiefe = rnd(.45, 1);
    t.s *= .7 + .3 * t.tiefe;
    t.v = rnd(9, 22) * t.tiefe;
    t.drift = rnd(-3, 3);
    t.r = rnd(0, Math.PI * 2); t.vr = rnd(-.25, .25) * (t.art === 2 ? .5 : 1);
    t.ph = rnd(0, Math.PI * 2); t.hell = Math.random() < .14;
    t.x = rnd(-10, W + 10);
    t.gr = t.s * (t.art === 2 ? 4 : t.art === 1 ? 2.2 : 0.9);
    t.hex = Math.random() < .55;
    t.fs = Math.round(8 + 4 * t.tiefe);
    t.lh = Math.round(t.fs * 1.18);
    t.len = Math.round(rnd(5, 9) + 5 * t.tiefe) + (t.art === 2 ? 3 : 0);
    t.ch = Array.from({ length: t.len }, () => zeichen(t.hex));
    t.wechsel = rnd(.4, 1.6);
    const lang = t.gr + t.len * t.lh;
    t.y = erst ? rnd(-H * .1, H + lang * .5) : -t.gr - rnd(0, H * .35);
    return t;
  }
  function aufbauen() {
    const n = Math.round(Math.min(30, Math.max(12, W * H / 16000)));
    teile = []; for (let i = 0; i < n; i++) teile.push(neuesTeil({}, true));
  }

  const CW = 11, CHH = 14;
  const MODI = { start: { leer: .2, f: 1, anteil: .025, takt: 160 }, app: { leer: .55, f: .55, anteil: .008, takt: 450 } };
  let cols = 0, rows = 0, wand = [], st = [], basis = null, bc = null, modus = "app", takt = 0;
  const modusJetzt = () => { const w = document.documentElement.classList; return w.contains("ks-laeuft") || w.contains("kc-zu") ? "start" : "app"; };
  const staerke = () => (Math.random() < MODI[modus].leer ? 0 : .3 + Math.random() * 1.5);
  function zelleMalen(i) {
    const x = (i % cols) * CW, y = Math.floor(i / cols) * CHH, al = Math.min(.3, .11 * st[i] * MODI[modus].f);
    bc.fillStyle = "#000"; bc.fillRect(x, y, CW, CHH);
    if (al >= .012) { bc.fillStyle = "rgba(60,196,245," + al.toFixed(3) + ")"; bc.fillText(wand[i], x, y); }
  }
  function wandBauen() {
    cols = Math.ceil(W / CW) + 1; rows = Math.ceil(H / CHH) + 1; modus = modusJetzt(); wand = []; st = [];
    for (let i = 0; i < cols * rows; i++) { wand.push(HEX[Math.random() * 16 | 0]); st.push(staerke()); }
    basis = document.createElement("canvas"); basis.width = Math.round(W * DPR); basis.height = Math.round(H * DPR);
    bc = basis.getContext("2d"); bc.setTransform(DPR, 0, 0, DPR, 0, 0);
    bc.fillStyle = "#000"; bc.fillRect(0, 0, W, H);
    bc.font = "10px " + SCHRIFT; bc.textAlign = "left"; bc.textBaseline = "top";
    for (let i = 0; i < wand.length; i++) zelleMalen(i);
  }
  function wandWeiter(dt) {
    if (!bc) return;
    const m = modusJetzt();
    if (m !== modus) { modus = m; for (let i = 0; i < wand.length; i++) { st[i] = staerke(); zelleMalen(i); } return true; }
    if (RM.matches) return false;
    takt += dt * 1000; if (takt < MODI[modus].takt) return false; takt = 0;
    const n = Math.max(1, Math.round(wand.length * MODI[modus].anteil));
    for (let j = 0; j < n; j++) { const i = Math.random() * wand.length | 0; wand[i] = HEX[Math.random() * 16 | 0]; st[i] = staerke(); zelleMalen(i); }
    return true;
  }
  function wandMalen() {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over";
    if (basis) c.drawImage(basis, 0, 0); else { c.fillStyle = "#000"; c.fillRect(0, 0, cv.width, cv.height); }
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const v = c.createLinearGradient(0, 0, 0, H);
    const imChat = !!document.querySelector("#s-haupt.im-chat");
    const ob = imChat ? .2 : .8, un = imChat ? .25 : .85;
    v.addColorStop(0, "rgba(0,0,0," + ob + ")"); v.addColorStop(.15, "rgba(0,0,0,.25)"); v.addColorStop(.85, "rgba(0,0,0,.3)"); v.addColorStop(1, "rgba(0,0,0," + un + ")");
    c.fillStyle = v; c.fillRect(0, 0, W, H);
  }
  function groesse() {
    W = Math.ceil(Math.max(window.innerWidth || 0, document.documentElement.clientWidth || 0, (window.visualViewport && window.visualViewport.width) || 0) || 390) + 2;
    H = Math.max(window.innerHeight || 844, document.documentElement.clientHeight || 0);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + "px"; cv.style.height = H + "px";
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    aufbauen(); wandBauen(); wandMalen(); bild.gemalt = false;
  }

  const X = (x, y) => x + (y - H / 2) * k;
  function weiter(dt) {
    kZiel = P.unten && P.bewegt ? Math.max(-.42, Math.min(.42, P.vx * .5)) : 0;
    k += (kZiel - k) * Math.min(1, dt * (P.unten ? 3.2 : 1.1));
    for (const t of teile) {
      t.y += t.v * dt; t.x += (t.drift + k * 26 * t.tiefe) * dt; t.r += t.vr * dt;
      t.wechsel -= dt;
      if (t.wechsel <= 0) {
        t.ch[1 + (Math.random() * (t.len - 1) | 0)] = zeichen(t.hex);
        if (Math.random() < .35) t.ch[0] = zeichen(t.hex);
        t.wechsel = rnd(.35, 1.5);
      }
      if (t.y - t.gr - t.len * t.lh > H + 20 || t.x < -120 || t.x > W + 120) neuesTeil(t, false);
    }
  }
  function schweifMalen(t) {
    const vx = t.drift + k * 26 * t.tiefe, vy = t.v, l = Math.hypot(vx, vy) || 1, ux = vx / l, uy = vy / l;
    c.font = t.fs + "px " + SCHRIFT;
    const a0 = .18 + .24 * t.tiefe;
    for (let i = 0; i < t.len; i++) {
      const d = t.gr + t.lh * (i + .7);
      const y = t.y - uy * d; if (y < -20 || y > H + 20) continue;
      const x = X(t.x - ux * d, y); if (x < -30 || x > W + 30) continue;
      const f = 1 - i / t.len; let a = i === 0 ? a0 : a0 * .78 * Math.pow(f, 1.6);
      const ds = Math.abs(y - strahlY);
      if (ds < 30) { a = Math.max(a, .5 * (1 - ds / 30)); if (Math.random() < .12) t.ch[i] = zeichen(t.hex); }
      if (a < .012) continue;
      c.fillStyle = i < 2 ? "rgba(159,230,255," + a.toFixed(3) + ")" : "rgba(60,196,245," + a.toFixed(3) + ")";
      c.fillText(t.ch[i], x, y);
    }
  }

  function malen() {
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
    c.textAlign = "center"; c.textBaseline = "middle";
    strahlY = ((now / 9000) % 1) * (H + 120) - 60;
    for (const t of teile) schweifMalen(t);
    if (!RM.matches) {
      const g = c.createLinearGradient(0, strahlY - 26, 0, strahlY + 26);
      g.addColorStop(0, "rgba(60,196,245,0)"); g.addColorStop(.5, "rgba(60,196,245,.07)"); g.addColorStop(1, "rgba(60,196,245,0)");
      c.fillStyle = g; c.fillRect(0, strahlY - 26, W, 52);
      c.fillStyle = "rgba(159,230,255,.16)"; c.fillRect(0, strahlY, W, 1);
    }
    c.globalCompositeOperation = "lighter";
    for (const t of teile) {
      const glut = .5 + .5 * Math.sin(now * .0009 + t.ph * 3);
      const a = (.16 + .2 * t.tiefe) * (.75 + .35 * glut);
      const y = t.y;
      c.save(); c.translate(X(t.x, y), y); c.rotate(t.r);
      const s = t.s, h = s * .42;
      if (t.hell) {
        c.fillStyle = "rgba(159,230,255," + (.05 + .07 * glut) + ")";
        const g = s * (t.art === 2 ? 4.4 : 1.6); c.fillRect(-g, -g, g * 2, g * 2);
      }
      c.fillStyle = t.hell ? "rgba(159,230,255," + Math.min(.75, a + .2) + ")" : "rgba(60,196,245," + a + ")";
      for (const p of t.m) c.fillRect(p[0] * s - h, p[1] * s - h, s * .84, s * .84);
      c.restore();
    }
    c.globalCompositeOperation = "source-over";
    const v = c.createLinearGradient(0, 0, 0, H);
    v.addColorStop(0, "rgba(0,0,0,.78)"); v.addColorStop(.2, "rgba(0,0,0,.42)"); v.addColorStop(.55, "rgba(0,0,0,.36)");
    v.addColorStop(.86, "rgba(0,0,0,.6)"); v.addColorStop(1, "rgba(0,0,0,.86)");
    c.fillStyle = v; c.fillRect(0, 0, W, H);
  }

  function sichtbar(sel) { const e = document.querySelector(sel); return !!e && !e.classList.contains("weg"); }
  function kameraLaeuft() {
    if (sichtbar("#kamera-box")) return true;
    const v = document.getElementById("video");
    return !!(v && v.srcObject && !v.paused);
  }
  function verdeckt() { return sichtbar("#mein-voll") || sichtbar("#voll") || sichtbar("#update-voll"); }
  function bild(t) {
    raf = 0;
    if (document.hidden || RM.matches) return;
    if (kameraLaeuft() || verdeckt()) { pause(); return; }
    raf = requestAnimationFrame(bild);
    if (t - last < 32) return;
    const dt = Math.min(.1, (t - last) / 1000); last = t; now = t;
    const neu = wandWeiter(dt), chat = !!document.querySelector("#s-haupt.im-chat");
    if (neu || chat !== bild.chat || !bild.gemalt) { bild.chat = chat; bild.gemalt = true; wandMalen(); }
  }
  let pauseUhr = 0;
  function pause() {
    clearTimeout(pauseUhr);
    pauseUhr = setTimeout(() => { if (!kameraLaeuft() && !verdeckt()) wecken(); else pause(); }, 700);
  }
  function wecken() {
    if (raf || document.hidden || RM.matches) return;
    if (kameraLaeuft() || verdeckt()) { pause(); return; }
    last = performance.now(); raf = requestAnimationFrame(bild);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wecken(); });
  let groesseUhr = 0;
  window.addEventListener("resize", () => { clearTimeout(groesseUhr); groesseUhr = setTimeout(groesse, 120); });
  { let war = RM.matches; new MutationObserver(() => { if (RM.matches !== war) { war = RM.matches; wandMalen(); wecken(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); }
  if (window.MutationObserver) new MutationObserver(() => wecken()).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("click", wecken, true);
  window.ok2Hintergrund = { wecken, neigen(r) { k = Math.max(-.42, Math.min(.42, r)); wecken(); } };
  groesse(); wecken();
})();

(function () {
  "use strict";
  const REIHE = ["chats", "oeff", "kon"];
  const DOCK = { chats: "#d-chats", oeff: "#d-oeff", kon: "#d-kon" };
  const RAND = 30;
  const $ = (s) => document.querySelector(s);
  const sichtbar = (s) => { const e = $(s); return !!e && !e.classList.contains("weg"); };
  function jetzt() {
    let b;
    try { b = bereich; } catch (x) { return null; }
    if (REIHE.indexOf(b) < 0) return null;
    if (!sichtbar("#s-haupt") || sichtbar("#s-menue")) return null;
    if (sichtbar("#kamera-box") || sichtbar("#frage-schleier") || sichtbar("#druck-menue") || sichtbar("#druck-schleier") ||
        sichtbar("#mein-voll") || sichtbar("#voll") || sichtbar("#update-voll")) return null;
    if (b === "kon" && (sichtbar("#neu-kontakt-box") || sichtbar("#kon-auswahl-leiste"))) return null;
    try { if (typeof konAuswahl !== "undefined" && konAuswahl) return null; } catch (x) {   }
    try { if (typeof chatAuswahl !== "undefined" && chatAuswahl) return null; } catch (x) {   }
    if (sichtbar("#oeff-blatt") || sichtbar("#chat-blatt") || sichtbar("#gruppe-blatt") || sichtbar("#kf-schleier") || sichtbar("#neu-kontakt-box")) return null;
    return b;
  }
  const NICHT = "input, textarea, select, [contenteditable], .neu-knopf, .gruppe-knopf, .alle-weg-knopf, #dock, canvas";
  let s = null;
  document.addEventListener("touchstart", (e) => {
    s = null;
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX <= RAND) return;
    if (e.target && e.target.closest && e.target.closest(NICHT)) return;
    if (!jetzt()) return;
    s = { x: t.clientX, y: t.clientY, t: Date.now(), aus: false };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!s || s.aus) return;
    const t = e.touches[0]; if (!t) return;
    const dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) s.aus = true;
    if (e.touches.length > 1) s.aus = true;
  }, { passive: true });
  document.addEventListener("touchcancel", () => { s = null; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    const a = s; s = null;
    if (!a || a.aus) return;
    const t = e.changedTouches && e.changedTouches[0]; if (!t) return;
    const dx = t.clientX - a.x, dy = t.clientY - a.y, dauer = Date.now() - a.t, breit = window.innerWidth || 390;
    if (dauer > 900 || Math.abs(dx) < Math.max(70, breit * .2) || Math.abs(dx) < Math.abs(dy) * 1.8) return;
    try { if (typeof druckGeschluckt !== "undefined" && druckGeschluckt) return; } catch (x) {   }
    const b = jetzt(); if (!b) return;
    const i = REIHE.indexOf(b) + (dx < 0 ? 1 : -1);
    if (i < 0) return;
    if (i >= REIHE.length) return;
    const knopf = $(DOCK[REIHE[i]]);
    if (!knopf || knopf.classList.contains("weg")) return;
    if (window.ok2Hintergrund) window.ok2Hintergrund.neigen(dx < 0 ? -.3 : .3);
    knopf.click();
  }, { passive: true });
})();

(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const sichtbar = (s) => { const e = $(s); return !!e && !e.classList.contains("weg"); };
  const offen = () => sichtbar("#s-menue") && !sichtbar("#frage-schleier") && !sichtbar("#update-voll") && !sichtbar("#mein-voll") && !sichtbar("#voll") && !sichtbar("#kamera-box");
  let s = null;
  document.addEventListener("touchstart", (e) => {
    s = null;
    if (e.touches.length !== 1 || !offen()) return;
    if (e.target && e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
    const t = e.touches[0]; s = { x: t.clientX, y: t.clientY, t: Date.now(), aus: false };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!s || s.aus) return; const t = e.touches[0]; if (!t) return;
    const dx = t.clientX - s.x, dy = t.clientY - s.y;
    if ((Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) || e.touches.length > 1) s.aus = true;
  }, { passive: true });
  document.addEventListener("touchcancel", () => { s = null; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    const a = s; s = null; if (!a || a.aus || !offen()) return;
    if (true) return;
    const t = e.changedTouches && e.changedTouches[0]; if (!t) return;
    const dx = t.clientX - a.x, dy = t.clientY - a.y, breit = window.innerWidth || 390;
    if (Date.now() - a.t > 900 || dx > -Math.max(70, breit * .2) || Math.abs(dx) < Math.abs(dy) * 1.8) return;
    const zu = $("#b-menue-zu"); if (!zu) return;
    if (window.ok2Hintergrund) window.ok2Hintergrund.neigen(-.3);
    zu.click();
  }, { passive: true });
})();

(function () {
  "use strict";
  const KOEPFE = ["#t-chats > h2.seiten-titel", "#t-oeff > h2.seiten-titel", "#kon-titel"];
  let basisPb = null;
  function setzen() {
    const sh = document.getElementById("s-haupt");
    if (document.hidden || !sh || sh.classList.contains("weg") || sh.classList.contains("im-chat")) return;
    const ok = document.querySelector("#s-haupt .kopf-titel");
    if (!ok) return;
    const r = ok.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const els = KOEPFE.map((s) => document.querySelector(s)).filter(Boolean);
    const h = els.find((e) => e.offsetParent !== null && e.getBoundingClientRect().height > 0);
    if (!h) return;
    if (basisPb === null) basisPb = parseFloat(getComputedStyle(h).paddingBottom) || 18;
    const hr = h.getBoundingClientRect(), pr = h.parentElement.getBoundingClientRect();
    const pbJetzt = parseFloat(getComputedStyle(h).paddingBottom) || 0;
    const inhaltUnten = hr.bottom - pbJetzt;
    const LUECKE = 8;
    const linieY = r.bottom + LUECKE;
    const mr = Math.max(0, Math.round(pr.right - r.left + LUECKE));
    const bild = h.querySelector(".sx-bild");
    const sx = bild ? (bild.closest(".sx-an") || h) : null;
    if (sx) {
      const hpx = parseFloat(getComputedStyle(sx).getPropertyValue("--sx-h")) || 25;
      const oben = hr.top + (parseFloat(getComputedStyle(h).paddingTop) || 0);
      const y = Math.max(1, Math.min(1.9, (linieY - 12 - oben) / (hpx * 1.35)));
      for (const e of els) { const z = e.matches(".sx-an") ? e : e.querySelector(".sx-an") || e; z.style.setProperty("--sx-y", y.toFixed(3)); }
    }
    const hr2 = h.getBoundingClientRect(), pb2 = parseFloat(getComputedStyle(h).paddingBottom) || 0;
    const pb = Math.max(8, Math.round(linieY - (hr2.bottom - pb2) - 1));
    for (const e of els) { const p = pb + "px", m = mr + "px"; if (e.style.paddingBottom !== p) e.style.paddingBottom = p; if (e.style.marginRight !== m) e.style.marginRight = m; }
  }
  setInterval(() => { if (!document.hidden) setzen(); }, 300);
  window.addEventListener("resize", setzen);
  document.addEventListener("click", () => setTimeout(setzen, 30), true);
})();

(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const KOEPFE = "#t-chats > h2.seiten-titel, #t-oeff > h2.seiten-titel, #kon-titel";
  const offline = () => { const t = $("#s-haupt .kopf-titel"); return !!(t && t.classList.contains("tagescode-tipp")); };
  document.addEventListener("click", (e) => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (t.closest("#s-haupt .kopf-titel")) {
      e.stopPropagation(); e.preventDefault();
      menueOeffnen();
      return;
    }
    if (t.closest(KOEPFE) && offline()) {
      const f = $("#m-freischalten"); if (f && f.onclick) f.onclick();
    }
  }, true);
  setInterval(() => { const an = offline(); for (const k of document.querySelectorAll(KOEPFE)) k.classList.toggle("tagescode-kopf", an); }, 500);
})();

(function () {
  "use strict";
  function pruefen() {
    const n = document.querySelector("#t-chat .menue-kopf #chat-name");
    if (!n || n.offsetParent === null) return;
    const b = n.querySelector(".sx-bild"); if (!b) return;
    const zuviel = Math.ceil(b.scrollWidth - (n.clientWidth - (parseFloat(getComputedStyle(n).paddingLeft) || 0)) + 22);
    const an = zuviel > 24;
    n.classList.toggle("laeuft", an);
    if (an) { n.style.setProperty("--lauf", -zuviel + "px"); n.style.setProperty("--lauf-zeit", (5 + zuviel / 28).toFixed(1) + "s"); }
  }
  setInterval(() => { if (!document.hidden) pruefen(); }, 600);
  window.addEventListener("resize", pruefen);
})();

(function () {
  "use strict";
  const d = "M10 1.5L2 10l8 8.5";
  for (const id of ["b-chat-zu", "b-menue-zu"]) {
    const b = document.getElementById(id);
    if (!b || b.querySelector("svg.lichtlauf")) continue;
    b.insertAdjacentHTML("beforeend", '<svg class="lichtlauf" viewBox="0 0 12 20" aria-hidden="true"><defs><radialGradient id="hof-' + id + '"><stop offset="0" stop-color="#000" stop-opacity=".96"/><stop offset=".55" stop-color="#000" stop-opacity=".88"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><circle class="hof" cx="' + (id === "b-chat-zu" ? 9 : 6) + '" cy="10" r="' + (id === "b-chat-zu" ? 31 : 27) + '" fill="url(#hof-' + id + ')"/><path class="grund" d="' + d + '"/><path class="licht" d="' + d + '"/></svg>');
  }
})();

(function () {
  "use strict";
  const k = document.getElementById("b-chat-leeren");
  if (!k) return;
  function licht() {
    const svg = k.querySelector("svg"); if (!svg || svg.dataset.licht) return;
    svg.dataset.licht = "1"; svg.classList.add("lichtlauf-rad");
    for (const p of Array.from(svg.querySelectorAll("path, circle"))) {
      p.classList.add("grund");
      const q = p.cloneNode(false); q.setAttribute("class", "licht"); q.setAttribute("pathLength", "40"); q.setAttribute("aria-hidden", "true");
      svg.appendChild(q);
    }
  }
  licht();
  if (window.MutationObserver) new MutationObserver(licht).observe(k, { childList: true });
})();
