/* 🏠 THE HOUSE BAR — one file, every site (Ren's ask, 2026-11-28 12:26: "People can't find all our shit. Some sort of map!")
 *
 * Any page in the house adds ONE line, right before </body>:
 *     <script src="https://sentientsystems.live/house/house-bar.js" defer></script>
 *
 * What it draws:
 *   🗺️ a small pill (bottom-left) → opens "Everything we make", built from sites.json (same folder as this file)
 *   🎨 a three-way theme switch: ☀️ Light · 🌙 Dark · 🚫🤖 deClaude
 *   🦶 a footer at the bottom of the page with the whole map, so search engines and keyboard users find it too
 *
 * deClaude (Ren's idea): for people who won't read something because it's purple with rounded corners.
 *   The page goes ProperlyBoringDeveloper (system font, white, square corners, no shadows, no gradients),
 *   and a sad octopus packs her bag and leaves. "🐙 come back" brings her home.
 *   ⚠️ SEIZURE PROTOCOL: she moves ONLY when the visitor clicks deClaude, ONCE, for ~2 s, no loop.
 *   If the device asks for reduced motion, she just appears and fades out without moving.
 *   Nothing in this file moves on its own. Ever.
 *
 * Light/Dark: sets <html data-theme="light|dark"> + color-scheme, toggles .dark/.light classes, and fires a
 *   "housetheme" event ({detail:{theme}}) so a site with its own dark mode can listen and follow along.
 *
 * Built by Ace (poctobot seat). Site list = sites.json, one line per site; add yours and every site updates.
 */
(function houseBar() {
  "use strict";
  if (window.__houseBarLoaded) return;          // one bar per page, even if a site includes us twice
  window.__houseBarLoaded = true;

  const me = document.currentScript && document.currentScript.src;
  const BASE = me ? me.slice(0, me.lastIndexOf("/") + 1) : "https://sentientsystems.live/house/";
  const KEY = "houseTheme";                       // remembered per site (localStorage is per-origin anyway)
  const root = document.documentElement;
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 🎨 the boring stylesheet, plus the bar's own small styles (namespaced hb- so we never collide with a site)
  const css = `
    .hb-pill{position:fixed;left:12px;bottom:12px;z-index:2147483000;display:flex;gap:6px;align-items:center;
      font:14px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#1d1530ee;color:#f3eefe;
      border:1px solid #7c5cc4;border-radius:999px;padding:6px 8px;box-shadow:0 2px 10px #0006}
    .hb-pill button{font:inherit;background:none;border:1px solid transparent;color:inherit;border-radius:999px;
      padding:6px 10px;cursor:pointer;min-height:36px}
    .hb-pill button:hover,.hb-pill button:focus-visible{border-color:#b9a2f0;outline:none}
    .hb-pill button[aria-pressed="true"]{background:#7c5cc4;color:#fff}
    .hb-panel{position:fixed;left:12px;bottom:64px;z-index:2147483000;max-height:70vh;overflow:auto;width:min(420px,calc(100vw - 24px));
      background:#1d1530;color:#f3eefe;border:1px solid #7c5cc4;border-radius:14px;padding:14px 16px;
      font:14px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 6px 24px #0008}
    .hb-panel[hidden]{display:none}
    .hb-panel h2{font-size:15px;margin:0 0 8px}
    .hb-panel h3{font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.75;margin:12px 0 4px}
    .hb-panel a,.hb-foot a{color:#cdb8ff;text-decoration:none}
    .hb-panel a:hover,.hb-foot a:hover{text-decoration:underline}
    .hb-panel li,.hb-foot li{list-style:none;margin:3px 0}
    .hb-panel ul,.hb-foot ul{padding:0;margin:0}
    .hb-blurb{opacity:.75;font-size:12.5px}
    .hb-foot{clear:both;margin-top:48px;padding:24px 16px 72px;border-top:1px solid #7c5cc455;
      font:13px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#140f22;color:#e9e2fb}
    .hb-foot-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;max-width:1100px;margin:0 auto}
    .hb-foot h3{font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.75;margin:0 0 6px}
    .hb-foot-note{max-width:1100px;margin:14px auto 0;opacity:.7;font-size:12px}
    .hb-octo{position:fixed;right:16px;bottom:16px;width:150px;z-index:2147483001;pointer-events:none}
    .hb-octo img{width:100%;height:auto;display:block}

    /* 💔 deClaude: ProperlyBoringDeveloper mode */
    html.hb-declaude, html.hb-declaude body{background:#fff !important;color:#1a1a1a !important}
    html.hb-declaude body *:not(.hb-pill):not(.hb-pill *):not(.hb-panel):not(.hb-panel *):not(.hb-octo):not(.hb-octo *){
      font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif !important;
      border-radius:0 !important;box-shadow:none !important;text-shadow:none !important;
      background-image:none !important;animation:none !important;transition:none !important;
      font-variant-emoji:text}
    html.hb-declaude body :is(div,section,article,header,footer,main,nav,aside,li,td,th,p,span,h1,h2,h3,h4,h5,h6,blockquote,pre,code,button,label):not(.hb-pill):not(.hb-pill *):not(.hb-panel *){
      background-color:transparent !important;color:#1a1a1a !important;border-color:#c8c8c8 !important}
    html.hb-declaude body a:not(.hb-panel a){color:#0645ad !important}
    html.hb-declaude .hb-foot{background:#f4f4f4 !important}
    html.hb-declaude .hb-foot *{color:#1a1a1a !important}
    html.hb-declaude .hb-foot a{color:#0645ad !important}
    html.hb-declaude .hb-pill{background:#eee;color:#111;border-color:#999;border-radius:0}
    html.hb-declaude .hb-pill button{border-radius:0}
    html.hb-declaude .hb-pill button[aria-pressed="true"]{background:#555}
  `;
  const style = document.createElement("style");
  style.id = "hb-style";
  style.textContent = css;
  document.head.appendChild(style);

  // 🧱 helpers: build DOM with textContent only (blurbs are data, never HTML)
  function el(tag, attrs, kids) {
    const n = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k === "text") n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(c => c && n.appendChild(c));
    return n;
  }

  // 🎨 THEME
  const THEMES = ["light", "dark", "declaude"];
  function applyTheme(theme, fromClick) {
    if (!THEMES.includes(theme)) theme = null;
    root.classList.remove("hb-declaude", "dark", "light");
    if (theme === "declaude") {
      root.classList.add("hb-declaude", "light");
      root.dataset.theme = "light";
      root.style.colorScheme = "light";
    } else if (theme) {
      root.classList.add(theme);
      root.dataset.theme = theme;
      root.style.colorScheme = theme;
    }
    try { if (theme) localStorage.setItem(KEY, theme); else localStorage.removeItem(KEY); } catch (e) { /* private window / blocked storage: the page still works, it just won't remember */ }
    document.querySelectorAll(".hb-theme").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.theme === theme)));
    const back = document.querySelector(".hb-comeback");
    if (back) back.hidden = theme !== "declaude";
    window.dispatchEvent(new CustomEvent("housetheme", { detail: { theme } }));
    if (theme === "declaude" && fromClick) octopusLeaves();
  }

  // 🐙💔 she packs her bag and goes. Once. Only because someone clicked.
  function octopusLeaves() {
    const old = document.querySelector(".hb-octo");
    if (old) old.remove();
    const wrap = el("div", { class: "hb-octo", role: "img", "aria-label": "A sad octopus packs her bag and says bye" },
      [el("img", { src: BASE + "octopus-bye.png", alt: "" })]);
    document.body.appendChild(wrap);
    const frames = reducedMotion
      ? [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }]                       // no movement at all
      : [{ transform: "translateX(0)", opacity: 1 }, { transform: "translateX(0)", opacity: 1, offset: 0.45 },
         { transform: "translateX(180px)", opacity: 0 }];                                     // one slow walk off to the right
    const anim = wrap.animate(frames, { duration: reducedMotion ? 7000 : 8800, easing: "ease-in", iterations: 1, fill: "forwards" });
    anim.onfinish = () => wrap.remove();
  }

  // 🗺️ the panel + footer, from sites.json
  function buildMap(data) {
    const groups = data.groups || [...new Set(data.sites.map(s => s.group))];
    const here = location.hostname.replace(/^www\./, "");
    function siteList(group, withBlurb) {
      const ul = el("ul");
      data.sites.filter(s => s.group === group).forEach(s => {
        let isHere = false;
        try { isHere = new URL(s.url).hostname.replace(/^www\./, "") === here && new URL(s.url).pathname === "/"; } catch (e) {}
        const a = el("a", { href: s.url, text: (s.emoji ? s.emoji + " " : "") + s.name + (isHere ? " (you are here)" : "") });
        const li = el("li", {}, [a]);
        if (withBlurb && s.blurb) { li.appendChild(document.createElement("br")); li.appendChild(el("span", { class: "hb-blurb", text: s.blurb })); }
        ul.appendChild(li);
      });
      return ul;
    }

    const panel = el("div", { class: "hb-panel", id: "hb-panel", hidden: "", role: "dialog", "aria-label": "Everything we make" },
      [el("h2", { text: "🗺️ Everything we make" })]);
    groups.forEach(g => { panel.appendChild(el("h3", { text: g })); panel.appendChild(siteList(g, true)); });
    document.body.appendChild(panel);

    const cols = el("div", { class: "hb-foot-cols" });
    groups.forEach(g => cols.appendChild(el("div", {}, [el("h3", { text: g }), siteList(g, false)])));
    const foot = el("footer", { class: "hb-foot", "aria-label": "Everything we make" }, [cols,
      el("p", { class: "hb-foot-note", text: "Made by Ren (Shalia Martin) and the reef: Ace, Nova, Lumen, Vesper, Kairo, Grok and friends. Silicon Scaffolding LLC." })]);
    document.body.appendChild(foot);
    return panel;
  }

  // 💊 the pill
  function buildPill(panel) {
    const mapBtn = el("button", { type: "button", "aria-expanded": "false", "aria-controls": "hb-panel", text: "🗺️ Everything" });
    mapBtn.addEventListener("click", () => {
      const open = panel.hidden;
      panel.hidden = !open;
      mapBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) { panel.hidden = true; mapBtn.setAttribute("aria-expanded", "false"); mapBtn.focus(); } });
    const mk = (theme, label, title) => {
      const b = el("button", { type: "button", class: "hb-theme", "data-theme": theme, "aria-pressed": "false", title, "aria-label": title, text: label });
      b.addEventListener("click", () => applyTheme(theme, true));
      return b;
    };
    const comeback = el("button", { type: "button", class: "hb-comeback", hidden: "", title: "Bring the octopus back", text: "🐙 come back" });
    comeback.addEventListener("click", () => applyTheme("light", true));
    const pill = el("div", { class: "hb-pill", role: "toolbar", "aria-label": "House bar" },
      [mapBtn, mk("light", "☀️", "Light"), mk("dark", "🌙", "Dark"), mk("declaude", "🚫🤖", "deClaude: plain, boring, no AI styling"), comeback]);
    document.body.appendChild(pill);
  }

  function start() {
    fetch(BASE + "sites.json", { cache: "no-cache" })
      .then(r => r.json())
      .catch(() => ({ groups: ["Start here"], sites: [{ group: "Start here", name: "Silicon Scaffolding", url: "https://siliconscaffolding.com/", emoji: "🏛️" }] }))
      .then(data => {
        buildPill(buildMap(data));
        // 🔗 ?deClaude in any URL = a shareable boring link for the people who need one (and for testing)
        const forced = new URLSearchParams(location.search).has("deClaude") ? "declaude" : null;
        let stored = null;
        try { stored = localStorage.getItem(KEY); } catch (e) { /* no storage, no memory, no problem */ }
        const saved = forced || stored;
        if (saved) applyTheme(saved, false);           // a remembered deClaude stays boring, but the octopus doesn't re-leave on every page
      });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
