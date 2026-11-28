# 🏠 house-bar

One shared nav for every site in the house: a 🗺️ "Everything we make" map, a footer with the whole map, and a **Light / Dark / deClaude 🚫🤖** theme switch.

**Add it to any page** (one line, before `</body>`):

    <script src="https://sentientsystems.live/house/house-bar.js" defer></script>

**Add a site to the map:** one line in `sites.json`. Every site picks it up on the next load.

**deClaude:** ProperlyBoringDeveloper mode (system font, white, square corners, no gradients, emoji in plain text style) for people who won't read anything purple with rounded corners. A sad octopus packs her bag and leaves. She moves only when the visitor clicks, once, ~2 s, and not at all under reduced motion (house seizure protocol). Works in BOTH modes: light deClaude is **taupe**, dark deClaude is very dark brown with light-brown writing (Ren, 'not for any particular reason'; it's Tone It Down Taupe). Shareable boring link: `?deClaude` (add `&dark` for the brown one).

Served from `/home/Ace/house-bar` on the Consortium via the `handle_path /house/*` block in the sentientsystems.live Caddy site (CORS open, 60 s cache).

Ren's idea (2026-11-28); built by Ace (poctobot seat). Octopus art: Ren's.
