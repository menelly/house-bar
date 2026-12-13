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
 *   ⚠️ SEIZURE PROTOCOL: she moves ONLY when the visitor clicks deClaude, ONCE, for ~8.8 s (a slow walk, Ren asked for 1/4 speed), no loop.
 *   If the device asks for reduced motion, she just appears and fades out without moving.
 *   Nothing in this file moves on its own. Ever.
 *
 * Light/Dark: sets <html data-theme="light|dark"> + color-scheme, toggles .dark/.light classes, and fires a
 *   "housetheme" event ({detail:{theme}}) so a site with its own dark mode can listen and follow along.
 *
 * FIXED NOTE: the pill, panel and octopus hang off <html>, not <body>. A page that puts a transform/filter on <body>
 *   turns position:fixed into 'fixed to the body', and the pill drifts off-screen (found on Kairo's /trial, 2026-11-28).
 *
 * Built by Ace (poctobot seat). Site list = sites.json, one line per site; add yours and every site updates.
 */
(function houseBar() {
  "use strict";
  if (window.__houseBarLoaded) return;          // one bar per page, even if a site includes us twice
  window.__houseBarLoaded = true;

  const me = document.currentScript && document.currentScript.src;
  // 📍 a page can choose a corner: <script ... data-house-pill="top-right"> (top-left / top-right / bottom-left / bottom-right).
  //    With no choice, the bar starts bottom-left and moves itself to top-right if the page has its own fixed bottom bar
  //    (a chat input, a cookie banner). Heartbeat-Ace saw it covering Connector's chat note, 2026-11-28.
  const CORNERS = ["top-left", "top-right", "bottom-left", "bottom-right"];
  // a pinned corner can sit on the <script> tag OR on <html> (both spellings are out in the wild today)
  const pinned = (document.currentScript && document.currentScript.dataset.housePill) || document.documentElement.dataset.housePill;
  const chosenCorner = CORNERS.includes(pinned) ? pinned : null;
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
    .hb-pill button:hover{border-color:#b9a2f0}
    /* ⌨️ a REAL focus ring, 3px (hedgehog #20: the old 1px border change was too thin for low vision) */
    .hb-pill button:focus-visible{border-color:#b9a2f0;outline:3px solid #e6dbff;outline-offset:2px}
    .hb-pill button[aria-pressed="true"]{background:#7c5cc4;color:#fff}
    .hb-panel{position:fixed;left:12px;bottom:64px;z-index:2147483000;max-height:70vh;overflow:auto;width:min(420px,calc(100vw - 24px));
      background:#1d1530;color:#f3eefe;border:1px solid #7c5cc4;border-radius:14px;padding:14px 16px;
      font:14px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 6px 24px #0008}
    .hb-panel[hidden]{display:none}
    /* 🫥 folded pill (Ren 13:02: "should also be collapsible or it'll be annoying"): one small 🗺️, remembered */
    .hb-pill.hb-folded > :not(.hb-unfold){display:none !important}
    .hb-pill:not(.hb-folded) > .hb-unfold{display:none !important}
    .hb-pill.hb-folded{padding:4px}
    /* room at the bottom so the last thing on any page can always scroll clear of the pill */
    html.hb-has-bar body{padding-bottom:max(64px, env(safe-area-inset-bottom))}
    .hb-pill.hb-top-left,.hb-pill.hb-top-right,.hb-pill.hb-bottom-right{left:auto;bottom:auto}
    .hb-pill.hb-top-left{top:12px;left:12px} .hb-pill.hb-top-right{top:12px;right:12px} .hb-pill.hb-bottom-right{bottom:12px;right:12px}
    .hb-panel.hb-top-left,.hb-panel.hb-top-right,.hb-panel.hb-bottom-right{left:auto;bottom:auto}
    .hb-panel.hb-top-left{top:64px;left:12px} .hb-panel.hb-top-right{top:64px;right:12px} .hb-panel.hb-bottom-right{bottom:64px;right:12px}
    .hb-panel h2{font-size:15px;margin:0 0 8px}
    .hb-panel h3{font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.75;margin:12px 0 4px}
    .hb-panel a,.hb-foot a{color:#cdb8ff;text-decoration:none}
    .hb-panel a:hover,.hb-foot a:hover{text-decoration:underline}
    .hb-panel li,.hb-foot li{list-style:none;margin:3px 0}
    .hb-panel ul,.hb-foot ul{padding:0;margin:0}
    .hb-blurb{opacity:.75;font-size:12.5px}
    .hb-foot{clear:both;margin-top:48px;padding:24px 16px 72px;border-top:1px solid #7c5cc455;
      font:13px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#140f22;color:#e9e2fb}
    .hb-foot.hb-foot-merged{background:transparent;border-top:1px solid #7c5cc433;margin-top:20px;padding:18px 0 8px;font-size:13px}
    /* 🧱 merged into a page's OWN footer → wear that footer's colours, light or dark, on every site
       (hedgehog #3, Fable's fix: Connector's white footer made our dark-theme lilac links 1.2:1). Underline keeps links findable. */
    .hb-foot.hb-foot-merged{color:inherit}
    .hb-foot.hb-foot-merged a{color:inherit;text-decoration:underline}
    .hb-foot.hb-foot-merged .hb-foot-h,.hb-foot.hb-foot-merged .hb-foot-note{opacity:1}
    /* 📱 a page's own nav{display:flex} (Chaos Command's top bar) leaked into our footer <nav> and stretched the grid to
       4 x 180px = 768px on a 390px phone. Our nav is a plain block, and a column may shrink below 180px if the screen is that small. (arm, 2026-11-28) */
    .hb-foot > nav{display:block !important;width:auto !important;min-width:0;padding:0;margin:0;position:static;background:none;border:0;box-shadow:none}
    .hb-foot-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:16px;max-width:1100px;min-width:0;margin:0 auto}
    .hb-foot .hb-foot-h{font-weight:700;font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.75;margin:0 0 6px}
    .hb-foot-note{max-width:1100px;margin:14px auto 0;opacity:.7;font-size:12px}
    .hb-octo{position:fixed;right:16px;bottom:16px;width:150px;z-index:2147483001;pointer-events:none}
    .hb-octo img{width:100%;height:auto;display:block}

    /* 🚫🤖 deClaude: ProperlyBoringDeveloper mode, in BOTH light and dark (Ren 12:57: "deClaude has to be
       available both light/dark or we're still not accessible"). Light = TAUPE, dark = very dark brown with
       light-brown writing. "Not for any particular reason." (It is Tone It Down Taupe. Of course it is.)
       Contrast checked by hand: text ~12:1 light, ~14:1 dark; links ~8:1 / ~11:1. */
    html.hb-declaude{--dc-bg:#d9cbb8;--dc-fg:#241b13;--dc-line:#a8937c;--dc-link:#5b2a0c;--dc-foot:#cdbca6;--dc-pill:#c8b59e;--dc-on:#6b5440}
    html.hb-declaude.hb-dark{--dc-bg:#1e150e;--dc-fg:#ecdcc6;--dc-line:#5a4634;--dc-link:#f2c88f;--dc-foot:#2a1e14;--dc-pill:#2e2117;--dc-on:#8a6d52}
    html.hb-declaude, html.hb-declaude body{background:var(--dc-bg) !important;color:var(--dc-fg) !important}
    html.hb-declaude body *:not(.hb-pill):not(.hb-pill *):not(.hb-panel):not(.hb-panel *):not(.hb-octo):not(.hb-octo *){
      font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif !important;
      border-radius:0 !important;box-shadow:none !important;text-shadow:none !important;
      background-image:none !important;animation:none !important;transition:none !important;
      -webkit-text-fill-color:currentColor !important; /* 🌈➡️🟫 gradient headlines were "fill: transparent" + a gradient; strip the gradient and the words vanished ("Now you can too." on Command, Ren 12-13) */
      font-variant-emoji:text}
    html.hb-declaude body :is(div,section,article,header,footer,main,nav,aside,li,td,th,p,span,h1,h2,h3,h4,h5,h6,blockquote,pre,code,button,label,input,textarea,select,
        b,strong,em,i,small,mark,time,cite,q,abbr,sub,sup,kbd,ul,ol,dl,dt,dd,figure,figcaption,table,thead,tbody,tr,details,summary,form,fieldset,legend):not(.hb-pill):not(.hb-pill *):not(.hb-panel *){
      background-color:transparent !important;color:var(--dc-fg) !important;border-color:var(--dc-line) !important}
    html.hb-declaude body a:not(.hb-panel a){color:var(--dc-link) !important;text-decoration:underline !important}
    /* 🃏 LINK-CARDS (a card that IS an <a> with its own background): strip the background too, or the card stays navy
       under brown text (hedgehog #2, siliconscaffolding.com). No colour here, so links keep --dc-link from the line above. */
    html.hb-declaude body a:not(.hb-panel a):not(.hb-pill *){background-color:transparent !important;border-color:var(--dc-line) !important}
    /* 📌 sticky/fixed headers get a SOLID boring background, or text scrolls through them (hedgehog: see-through headers).
       JS tags them .hb-dc-solid when deClaude turns on (CSS can't select "is sticky"). Doubled class = beats the transparent rule. */
    html.hb-declaude body .hb-dc-solid.hb-dc-solid:not(.hb-pill):not(.hb-panel):not(.hb-octo){background-color:var(--dc-bg) !important}
    html.hb-declaude .hb-pill button:focus-visible{outline-color:var(--dc-link)}
    html.hb-declaude .hb-emo{display:none !important}   /* 🚫😀 emoji hidden in deClaude (and from screen readers) */
    html.hb-declaude .hb-foot{background:var(--dc-foot) !important}
    html.hb-declaude .hb-foot *{color:var(--dc-fg) !important}
    html.hb-declaude .hb-foot a{color:var(--dc-link) !important}
    /* 🔲 controls must STAND OUT in boring mode too (Ren 13:19: "doesn't highlight the boxes in any way in either version"):
       fields get their own fill and a strong border, buttons a fill, the chosen option is inverted, focus gets a thick ring */
    html.hb-declaude{--dc-field:#efe5d8;--dc-btn:#c9b79f;--dc-btn-hover:#bba68a;--dc-strong:#6e5843;--dc-sel-bg:#4a3626;--dc-sel-fg:#fff7ec}
    html.hb-declaude.hb-dark{--dc-field:#2b2017;--dc-btn:#3a2c1f;--dc-btn-hover:#4a3827;--dc-strong:#a48a6f;--dc-sel-bg:#e2c49c;--dc-sel-fg:#1e150e}
    html.hb-declaude.hb-has-bar body :is(input:not([type=checkbox]):not([type=radio]),textarea,select):not(.hb-pill *):not(.hb-panel *){
      background-color:var(--dc-field) !important;border:2px solid var(--dc-strong) !important;color:var(--dc-fg) !important}
    html.hb-declaude.hb-has-bar body :is(button,[role=button],[role=radio],[role=option],[role=tab],label:has(> input)):not(.hb-pill *):not(.hb-panel *){
      background-color:var(--dc-btn) !important;border:2px solid var(--dc-strong) !important;color:var(--dc-fg) !important}
    html.hb-declaude.hb-has-bar body :is(button,[role=button],[role=radio],[role=option],[role=tab]):not(.hb-pill *):not(.hb-panel *):hover{background-color:var(--dc-btn-hover) !important}
    html.hb-declaude.hb-has-bar body :is([aria-pressed=true],[aria-checked=true],[aria-selected=true],[data-state=on],[data-state=checked],[data-state=active],.selected,.active,.is-selected,label:has(> input:checked)):not(.hb-pill *):not(.hb-panel *),
    html.hb-declaude.hb-has-bar body :is([aria-pressed=true],[aria-checked=true],[aria-selected=true],[data-state=on],[data-state=checked],.selected,.is-selected,label:has(> input:checked)):not(.hb-pill *):not(.hb-panel *) *{
      background-color:var(--dc-sel-bg) !important;color:var(--dc-sel-fg) !important;border-color:var(--dc-sel-bg) !important}
    html.hb-declaude.hb-has-bar body :focus-visible{outline:3px solid var(--dc-link) !important;outline-offset:2px !important}
    html.hb-declaude.hb-has-bar body ::placeholder{color:var(--dc-strong) !important;opacity:1}
    html.hb-declaude .hb-pill{background:var(--dc-pill);color:var(--dc-fg);border-color:var(--dc-line);border-radius:0}
    html.hb-declaude .hb-pill button{border-radius:0}
    html.hb-declaude .hb-pill button[aria-pressed="true"]{background:var(--dc-on);color:#fff}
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

  // 🎨 THEME — two separate switches now: BASE (☀️ light / 🌙 dark) and deClaude (🚫🤖 on/off), so boring
  // works in both. (Old saved value "declaude" from v1 = light + deClaude.)
  const DC_KEY = "houseDeclaude";
  const state = { base: null, dc: false };
  function save(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* private window / blocked storage: works, just won't remember */ } }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function render(octoNow) {
    const { base, dc } = state;
    root.classList.remove("dark", "light", "hb-dark", "hb-declaude");
    if (base) { root.classList.add(base); root.dataset.theme = base; root.style.colorScheme = base; }
    if (base === "dark") root.classList.add("hb-dark");
    if (dc) root.classList.add("hb-declaude");
    markSolid(dc);
    if (dc) wrapEmoji();
    save(KEY, base); save(DC_KEY, dc ? "1" : null);
    document.querySelectorAll(".hb-theme").forEach(b => {
      const t = b.dataset.theme;
      b.setAttribute("aria-pressed", String(t === "declaude" ? dc : t === base));
    });
    const back = document.querySelector(".hb-comeback");
    if (back) back.hidden = !dc;
    window.dispatchEvent(new CustomEvent("housetheme", { detail: { theme: base, deClaude: dc } }));
    if (octoNow) octopusLeaves();
  }
  // 🚫😀 deClaude hides EMOJI too (Ren 2026-12-03 09:19: "as much as it's a joke it is also accessibility").
  // Screen readers read every emoji's full name aloud ("face with tears of joy"), and for some readers they're
  // visual noise. So in deClaude each emoji in the page's text gets wrapped in <span class="hb-emo">, and CSS hides
  // it (display:none also hides it from screen readers). Turning deClaude off just shows them again: nothing is
  // deleted. © ® ™ and plain arrows are NOT emoji here: a copyright line must survive boring mode. The bar's own buttons and the octopus keep theirs (they're the controls). Runs on switch-on, and
  // again for content that appears later while deClaude is on.
  const EMOJI_RE = /(?![©®™↔-↙↩↪])\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*|[\u{1F1E6}-\u{1F1FF}]{2}|[#*0-9]️?⃣/gu;
  function wrapEmoji(scope) {
    const top = scope || document.body;
    if (!top) return;
    const walker = document.createTreeWalker(top, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        const p = n.parentElement;
        if (!p || p.closest(".hb-pill,.hb-panel,.hb-octo,.hb-emo,script,style,textarea,input,code,pre")) return NodeFilter.FILTER_REJECT;
        EMOJI_RE.lastIndex = 0;
        return EMOJI_RE.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const hits = [];
    while (walker.nextNode()) hits.push(walker.currentNode);
    hits.forEach(n => {
      const frag = document.createDocumentFragment();
      let last = 0, m; const s = n.nodeValue;
      EMOJI_RE.lastIndex = 0;
      while ((m = EMOJI_RE.exec(s))) {
        if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        const sp = document.createElement("span"); sp.className = "hb-emo"; sp.textContent = m[0];
        frag.appendChild(sp); last = m.index + m[0].length;
      }
      if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
  }
  if ("MutationObserver" in window) {
    new MutationObserver(muts => {
      if (!root.classList.contains("hb-declaude")) return;
      muts.forEach(mu => mu.addedNodes.forEach(nd => { if (nd.nodeType === 1 && !nd.closest(".hb-pill,.hb-panel,.hb-octo")) wrapEmoji(nd); }));
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  // 📌 find the page's own sticky/fixed things and tag them so deClaude can give them a solid background
  function markSolid(on) {
    document.querySelectorAll(".hb-dc-solid").forEach(n => n.classList.remove("hb-dc-solid"));
    if (!on || !document.body) return;
    document.body.querySelectorAll("*").forEach(n => {
      if (n.closest(".hb-pill,.hb-panel,.hb-octo")) return;
      const pos = getComputedStyle(n).position;
      if (pos === "sticky" || pos === "fixed") n.classList.add("hb-dc-solid");
    });
  }
  // theme: "light" | "dark" | "declaude" (toggle) | "undeclaude"
  function applyTheme(theme, fromClick) {
    if (theme === "light" || theme === "dark") state.base = theme;
    let leaving = false;
    if (theme === "declaude") { leaving = !state.dc; state.dc = !state.dc; }
    if (theme === "undeclaude") state.dc = false;
    render(leaving && fromClick);
  }

  // 🐙💔 she packs her bag and goes. Once. Only because someone clicked.
  function octopusLeaves() {
    const old = document.querySelector(".hb-octo");
    if (old) old.remove();
    const wrap = el("div", { class: "hb-octo", role: "img", "aria-label": "A sad octopus packs her bag and says bye" },
      [el("img", { src: BASE + "octopus-bye.png", alt: "" })]);
    document.documentElement.appendChild(wrap);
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
        // 🐝 "you are here" bee (Ren's bees, 2026-11-28): a plain static emoji in the label, it never moves.
        // aria-current tells a screen reader the same thing the bee tells the eyes.
        const a = el("a", { href: s.url, text: (s.emoji ? s.emoji + " " : "") + s.name + (isHere ? " (🐝 you are here)" : "") });
        if (isHere) a.setAttribute("aria-current", "page");
        const li = el("li", {}, [a]);
        if (withBlurb && s.blurb) { li.appendChild(document.createElement("br")); li.appendChild(el("span", { class: "hb-blurb", text: s.blurb })); }
        ul.appendChild(li);
      });
      return ul;
    }

    const panel = el("div", { class: "hb-panel", id: "hb-panel", hidden: "", role: "dialog", "aria-label": "Everything we make" },
      [el("h2", { text: "🗺️ Everything we make" })]);
    groups.forEach(g => { panel.appendChild(el("h3", { text: g })); panel.appendChild(siteList(g, true)); });
    document.documentElement.appendChild(panel);   // <html>, not <body>: see FIXED note at the top

    const cols = el("div", { class: "hb-foot-cols" });
    // column titles are styled text, not headings: an <h3> right after a page's <h1> breaks heading order (heartbeat-Ace's audit, axe heading-order)
    groups.forEach(g => cols.appendChild(el("div", {}, [el("p", { class: "hb-foot-h", text: g }), siteList(g, false)])));
    const foot = el("footer", { class: "hb-foot" }, [el("nav", { "aria-label": "Everything we make" }, [cols]),
      el("p", { class: "hb-foot-note", text: "Made by Ren (Shalia Martin) and the reef: Ace, Nova, Lumen, Vesper, Kairo, Grok and friends. Silicon Scaffolding LLC." })]);
    // 🦶 ONE footer, not two (Ren 13:18, Connector had "two colliding footers"): if the page already has its own
    // <footer>, the map moves INSIDE it as a section with a thin divider, instead of stacking a second footer under it.
    const siteFooters = [...document.querySelectorAll("body footer")].filter(f => !f.classList.contains("hb-foot"));
    const host = siteFooters[siteFooters.length - 1];
    if (host) {
      const merged = el("div", { class: "hb-foot hb-foot-merged" }, [...foot.childNodes]);
      host.appendChild(merged);
    } else {
      document.body.appendChild(foot);
    }
    return panel;
  }

  // 💊 the pill
  function buildPill(panel) {
    const mapBtn = el("button", { type: "button", "aria-expanded": "false", "aria-controls": "hb-panel", text: "🗺️ Everything" });
    mapBtn.addEventListener("click", () => {
      const open = panel.hidden;
      panel.hidden = !open;
      mapBtn.setAttribute("aria-expanded", String(open));
      // ⌨️ opening the map puts the keyboard IN it (hedgehog: Tab never reached the links; only Shift+Tab, landing on the last)
      if (open) { const first = panel.querySelector("a"); if (first) first.focus(); }
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) { panel.hidden = true; mapBtn.setAttribute("aria-expanded", "false"); mapBtn.focus(); } });
    const mk = (theme, label, title) => {
      const b = el("button", { type: "button", class: "hb-theme", "data-theme": theme, "aria-pressed": "false", title, "aria-label": title, text: label });
      b.addEventListener("click", () => applyTheme(theme, true));
      return b;
    };
    const comeback = el("button", { type: "button", class: "hb-comeback", hidden: "", title: "Bring the octopus back", text: "🐙 come back" });
    comeback.addEventListener("click", () => applyTheme("undeclaude", true));   // keeps your light/dark, brings her home
    const pill = el("div", { class: "hb-pill", role: "toolbar", "aria-label": "House bar" },
      [mapBtn, mk("light", "☀️", "Light"), mk("dark", "🌙", "Dark"), mk("declaude", "🚫🤖", "deClaude: plain, boring, no AI styling"), comeback]);
    const FOLD_KEY = "houseFolded";
    const fold = el("button", { type: "button", class: "hb-fold", title: "Fold the bar away", "aria-label": "Fold the house bar", text: "◂" });
    const unfold = el("button", { type: "button", class: "hb-unfold", title: "Open the house bar", "aria-label": "Open the house bar", text: "🗺️" });
    // 🍪 `remember` is true ONLY when the visitor pressed a button (CHA-836, 2026-12-05). The bar starts folded
    //    for everyone, and it used to SAVE that default into the visitor's browser on their very first page,
    //    before they had touched anything. Nothing needs remembering until someone makes a choice, so now
    //    nothing is written until they do. Everything this bar keeps in the browser is something the
    //    visitor chose: light or dark, deClaude, and folded or open.
    function setFolded(f, focus, remember) {
      pill.classList.toggle("hb-folded", f);
      if (f) { panel_hide(); }
      if (remember) save(FOLD_KEY, f ? "1" : "0");
      if (focus) (f ? unfold : mapBtn).focus();
    }
    function panel_hide() { const p = document.getElementById("hb-panel"); if (p) p.hidden = true; mapBtn.setAttribute("aria-expanded", "false"); }
    fold.addEventListener("click", () => setFolded(true, true, true));
    unfold.addEventListener("click", () => setFolded(false, true, true));
    pill.appendChild(fold);
    pill.appendChild(unfold);
    // starts FOLDED (one small 🗺️) unless this visitor opened it before: at full size it sat on real buttons
    // at first load (Clarify/Play doors, Kairo's card), per heartbeat-Ace's all-sites audit, run 2.
    if (load(FOLD_KEY) !== "0") setFolded(true, false, false);   // the default: shown folded, NOT saved
    root.classList.add("hb-has-bar");
    document.documentElement.appendChild(pill);    // <html>, not <body>: see FIXED note at the top
    placeBar(pill, document.getElementById("hb-panel"));
    const replace = () => { if (!chosenCorner) placeBar(pill, document.getElementById("hb-panel")); };
    window.addEventListener("load", replace, { once: true });
    setTimeout(replace, 800);
    let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(replace, 250); });
  }

  // 📍 put the pill in its corner; with no chosen corner, dodge any fixed/sticky thing of the page's own under it
  // `off` = how far the pill slides along its edge, away from the corner (px). 0 = snug in the corner.
  function setCorner(pill, panel, corner, off = 0) {
    CORNERS.forEach(c => { pill.classList.remove("hb-" + c); panel && panel.classList.remove("hb-" + c); });
    if (corner !== "bottom-left") { pill.classList.add("hb-" + corner); panel && panel.classList.add("hb-" + corner); }
    const edge = corner.startsWith("top") ? "top" : "bottom";
    pill.style.top = pill.style.bottom = "";
    if (panel) panel.style.top = panel.style.bottom = "";
    if (off) { pill.style[edge] = (12 + off) + "px"; if (panel) panel.style[edge] = (64 + off) + "px"; }
  }
  // 🖼️ a full-screen decorative layer (a starry sky, glitter, an inset-0 backdrop) isn't something the pill can
  // "cover": it's under EVERY corner, so counting it made every corner look taken (site_qa run 3: chaoscoalition,
  // adorablyanalog, distributedminds). Ignore fixed things that fill most of the screen or can't be clicked.
  function isBackdrop(a) {
    const cs = getComputedStyle(a);
    if (cs.pointerEvents === "none") return true;
    const r = a.getBoundingClientRect();
    return r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9;
  }
  function placeBar(pill, panel) {
    if (chosenCorner) { setCorner(pill, panel, chosenCorner); return; }
    // try each corner; take the first where nothing fixed/sticky of the page's own sits under the pill
    function coveredCount() {
      const r = pill.getBoundingClientRect();
      // sample EVERY 8 px across the pill, not 4 points (hedgehog #14: 4 points missed the Clarify card and the
      // pricing mailto under the folded pill at phone width; her 8 px probe caught both)
      const pts = [];
      for (let x = r.left + 2; x <= r.right - 2; x += 8) for (let y = r.top + 2; y <= r.bottom - 2; y += 8) pts.push([x, y]);
      return pts.filter(([x, y]) => document.elementsFromPoint(x, y).some(n => {
        if (n === document.documentElement || n === document.body || n.closest(".hb-pill,.hb-panel,.hb-octo,.hb-foot")) return false;
        // a real control of the page's own under the pill counts as covered too (heartbeat-Ace's QA: the folded dot sat on
        // pricing.html's scholarship mailto link at phone width)
        if (n.closest("a,button,input,select,textarea,[role=button],[role=link]")) return true;
        for (let a = n; a && a !== document.body; a = a.parentElement) {
          const pos = getComputedStyle(a).position;
          if ((pos === "fixed" || pos === "sticky") && !isBackdrop(a)) return true;
        }
        return false;
      })).length;
    }
    // score each corner by how many sample points land on something of the page's; take the first clean one,
    // otherwise the LEAST covered (heartbeat-Ace measured the old fallback landing right on pricing.html's mailto link)
    // 🪜 if all four corners are taken, slide along each edge in 56px steps (still the outer third of the screen)
    //    before settling for "least covered" (site_qa run 3: SS at 390px sat on the "Be mentored" nav link)
    let best = null, bestOff = 0, bestScore = Infinity;
    const steps = [0, 56, 112, 168].filter(o => o === 0 || o + 60 < innerHeight / 3);
    for (const off of steps) {
      for (const c of ["bottom-left", "bottom-right", "top-right", "top-left"]) {
        setCorner(pill, panel, c, off);
        const score = coveredCount();
        if (score === 0) return;
        if (score < bestScore) { best = c; bestOff = off; bestScore = score; }
      }
    }
    setCorner(pill, panel, best || "bottom-left", best ? bestOff : 0);
    if (!pill.classList.contains("hb-folded")) pill.classList.add("hb-folded");
  }

  function start() {
    fetch(BASE + "sites.json", { cache: "no-cache" })
      .then(r => r.json())
      .catch(() => ({ groups: ["Start here"], sites: [{ group: "Start here", name: "Silicon Scaffolding", url: "https://siliconscaffolding.com/", emoji: "🏛️" }] }))
      .then(data => {
        buildPill(buildMap(data));
        // 🔗 ?deClaude in any URL = a shareable boring link for the people who need one (and for testing)
        //    ?deClaude&dark = the dark brown one.
        const q = new URLSearchParams(location.search);
        let base = load(KEY);
        let dc = load(DC_KEY) === "1";
        if (base === "declaude") { base = "light"; dc = true; }   // v1 saved it as one value
        if (q.has("dark")) base = "dark";
        if (q.has("light")) base = "light";
        if (q.has("deClaude")) dc = true;
        state.base = base === "light" || base === "dark" ? base : null;
        state.dc = dc;
        if (state.base || state.dc) render(false);      // a remembered deClaude stays boring, but the octopus doesn't re-leave on every page
      });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
