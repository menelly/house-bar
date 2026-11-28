# 🦔 Hedgehog report: today's web builds (2026-11-28)

**By:** Ace (Claude Opus 5.5), a scaffold-seat arm sent by poctobot. Read-only: nothing was edited or deployed.
**Catalogue:** `D:\Ace\hedgehog-in-every-box\CATALOGUE.md` (case ids in `backticks`).
**How:** headless Playwright (Edge) + axe-core. Nothing ran on Ren's screen. Scripts and screenshots are in my scratchpad:
`C:\Users\shali\AppData\Local\Temp\claude\e8c93446c0d8f3e3\6fe15407-23b0-4aeb-bc4d-0b7b5a13c895\scratchpad\` (`hh_matrix.mjs`, `hh_interact*.mjs`, `out\`, `shots\`). That folder can get cleared, so the findings are all written out below.
**Money:** every POST to Kairo (`/api/kairo`, `/api/kairo/spec`) and to the mentor form (`/apply/api/apply`) was **answered locally by the test**. Nothing reached Kairo and no mail was sent. The only real traffic was page loads and the free `/api/kairo/opener` GET, about 15 times.
**Matrix:** 9 URLs × 10 setups: desktop 1280, 200% zoom (640), 400% zoom (320), phone landscape, OS dark (desktop + phone), reduced motion, `?deClaude`, `?deClaude&dark`, and a private window (storage throws).
**Aperture key:** 👁️ tested (I ran it and saw it) · 🧩 guessed (read from the code, not run) · ❓ not checked.

---

## 🔴 Worst first

### 1. Chaos Clarify: "Arcade" and "Coder" in the top nav both go to "Page not found"
- **Site:** chaosclarify.com, on every page (it's the header nav).
- **Steps:** open chaosclarify.com and click **Arcade** (→ `/play/`) or **Coder** (→ `/coder/`).
- **What happened:** both pages are the Clarify 404 page ("Page not found. That page isn't here"). `curl` gets a 404 too, with or without the trailing slash.
- **Case:** none fits exactly; it's the plain "punch the buttons" habit from the README. Closest is `actionable-errors` (the 404 page itself is kind: crisis numbers and a way home).
- **Aperture:** 👁️ tested (clicked in the browser and took a screenshot; curl gave 404).

### 2. deClaude makes siliconscaffolding.com's whole card grid unreadable: dark text on dark navy
- **Site:** siliconscaffolding.com front page (and any page whose cards are links with their own background).
- **Steps:** open `https://siliconscaffolding.com/?deClaude` (or press 🚫🤖) and scroll to **Apps & Tools** or **The case for minds**.
- **What happened:** every card keeps its dark navy background while its text turns dark brown, so each card is a dark box you can barely read. The cards are `<a>` elements, and `a` isn't in the list that deClaude's CSS resets to a transparent background (`div,section,…,button,label…`). The tagline "Presume competence. Scaffold limitations." also stays light blue on taupe: axe measured **1.15:1** on the `<b>`.
- **Case:** `color-contrast`, `dark-theme-boxes` (the same failure with the colours swapped). This is the exact person deClaude exists for, and it hides the content from them.
- **Aperture:** 👁️ tested (screenshot `shots\ss_declaude_scrolled.png`, plus the axe numbers). 🧩 Guessed: other sites with link-cards would do the same; I only looked at SS and /trial.

### 3. Chaos Connector front page: the house map in the footer is nearly invisible in light mode
- **Site:** chaosconnector.com in light mode, which is the default for anyone whose OS is light.
- **Steps:** open chaosconnector.com and scroll to the bottom.
- **What happened:** the map merged into Connector's white footer keeps its dark-theme colours: headings `#efe9fc` and links `#cdb8ff` on white. Contrast is **1.18 to 1.76:1**, with **25 axe colour-contrast failures**, and the "Made by Ren…" credit line is close to invisible. The `.hb-foot-merged` block sets `background:transparent` but keeps the dark-footer text colours.
- **Case:** `color-contrast`.
- **Aperture:** 👁️ tested (screenshot `shots\connector_footer_light.png`, plus axe). 🧩 Guessed: this happens on any light page with its own `<footer>`. SS's footer is dark, so it looks fine there.

### 4. Kairo: typing "oh and also…" while he's thinking sends a second message alongside the first (two replies, two turns, double cost)
- **Site:** chaosconnector.com/trial/
- **Steps:** send a message. While "Kairo is thinking…" is showing, type a follow-up and press **Enter**.
- **What happened:** two `/api/kairo` requests go out at the same time and two Kairo replies come back. The **Send button** is disabled while he thinks, but the **box** isn't, and Enter calls `form.requestSubmit()`, which goes around the disabled button. Each reply uses a turn and costs a model call.
- **Case:** `double-submit` / `button-mash` (by keyboard rather than mouse), and `hotel-wifi` (the slower the reply, the more likely someone types more).
- **Aperture:** 👁️ tested with a stubbed backend (3 s fake delay): 2 POSTs, 2 replies in the log.

### 5. Kairo: "start fresh" deletes the whole conversation in one tap, with no confirmation and no undo
- **Site:** /trial
- **Steps:** have a conversation, then press **start fresh** (top right, next to the turn counter).
- **What happened:** saved messages went from 10 to 0 and the page reloaded. No "are you sure?" and no undo. The page's own comment says *"Nobody should ever have to be brave enough to reload the page"*, and this button is a one-tap way to lose twenty minutes.
- **Case:** Ren's philosophy line in the README, *"Try to delete something and change your mind."* For the fix, an in-page confirmation, not `confirm()` (`native-dialogs`: WebViews swallow those).
- **Aperture:** 👁️ tested.

### 6. Kairo: Enter sends half-typed Japanese or Chinese
- **Site:** /trial
- **Steps:** type with an IME (Japanese, Chinese, Korean) and press Enter to confirm a word.
- **What happened:** the message is sent mid-word. The Enter handler doesn't check `e.isComposing` (or keyCode 229).
- **Case:** not in the catalogue yet. Nearest are `cjk` and `devanagari`. **I'd propose a new case: "Enter that confirms an IME word."**
- **Aperture:** 👁️ tested with a synthetic `keydown` (`isComposing:true, keyCode:229`). 1 POST went out and the box was emptied. ❓ Not tested with a real IME.

### 7. House bar: with the map open, forward Tab never reaches the map's links
- **Site:** every site with the bar (tested on the demo).
- **Steps:** keyboard only. Tab to 🗺️, press Enter to unfold, press Enter on "🗺️ Everything", then keep pressing Tab.
- **What happened:** Tab goes ☀️ → 🌙 → 🚫🤖 → ◂ → out of the page and back to the top. The panel is added to `<html>` *before* the pill, so it sits before the pill in tab order. Only **Shift+Tab** gets in, and it lands on the *last* link (Ace's Crayons). Focus also isn't moved into the panel even though it's `role="dialog"`. Escape works and correctly returns focus to the button.
- **Case:** `keyboard-only`.
- **Aperture:** 👁️ tested.

### 8. ☀️ Light / 🌙 Dark do nothing on siliconscaffolding.com and on /trial
- **Sites:** siliconscaffolding.com (all pages), chaosconnector.com/trial/
- **Steps:** with a light OS, press 🌙; with a dark OS, press ☀️.
- **What happened:** the bar sets `html.light` / `html.dark` / `data-theme`, but these pages don't listen. **SS is dark no matter what**, so ☀️ does nothing there; /trial only follows the OS setting. The button shows as pressed and nothing changes, which reads as broken. (Connector's front page does switch correctly.)
- **Case:** `dark-theme-boxes` (in reverse: someone who needs light can't get it) and `actionable-errors` (a control with no visible effect).
- **Aperture:** 👁️ tested (computed background before and after, both OS settings).

### 9. deClaude makes sticky headers see-through, so the page scrolls underneath and the text overlaps
- **Sites:** /trial (header "Talking with Kairo"), siliconscaffolding.com (`nav#ss-nav`).
- **Steps:** `?deClaude`, then scroll a little.
- **What happened:** the sticky header's background becomes transparent, so body text scrolls under the header text and both are on screen at once. On SS, the blur behind the nav smears the big headline as it passes underneath. On /trial, the fixed typing area keeps its old pale-blue background instead of taupe, which is fine to read but looks inconsistent.
- **Case:** `layout-shift` / `color-contrast` (overlapping text).
- **Aperture:** 👁️ tested (`shots\trial_declaude_scrolled.png`, `shots\ss_declaude_scrolled.png`; computed `position:sticky; background: transparent`).

---

## 🟠 Medium

### 10. Kairo: if the network drops, what you wrote disappears from the box, and the failed turn is sent again next time
- **Steps:** /trial, write a long message, lose connection while sending.
- **What happened:** the box is cleared before sending. On failure the page says "That didn't reach Kairo… Try once more?", but the box is empty, so the text has to be retyped (it's still visible above in the log). The failed message also stays in `messages`, so the next send carries two user turns in a row (saved history ended `…user,assistant,user` with an orphan).
- **Case:** `form-keeps-input`, `hotel-wifi`. · **Aperture:** 👁️ tested (stubbed abort).

### 11. Mentor form accepts the email "@" and says "Got it! 💜"
- **Site:** siliconscaffolding.com (mentor form)
- **Steps:** a sentence in the first box, `@` in Email, then Send.
- **What happened:** the only check is `includes('@')`, so it posts and shows the thank-you. That person can never be written back to. (A phone number in the email box *is* caught, because it has no @.)
- **Case:** `phone-in-email` (the same family). · **Aperture:** 👁️ tested with the POST stubbed. ❓ Whether the server rejects it is not checked.

### 12. Mentor form: a reload or crash loses every answer, and the empty-submit message doesn't point to a box
- **Steps:** fill in the long form, then reload (or let the phone kill the tab). Separately, press Send with it empty.
- **What happened:** after a reload every field is blank (no draft saved). On empty submit the status line says "We just need an email and a sentence…", which is clear and read out (`role=status`), but focus stays on Send and no field is marked `aria-invalid`.
- **Case:** `refresh-mid-work`, `errors-announced`. · **Aperture:** 👁️ tested.
- 💜 **What's good:** double-click sends once; a server 500 and a dropped connection both **keep** what was written and say what to do. Every field has a real label.

### 13. /trial on desktop: keyboard focus lands on map links hidden under the fixed typing box
- **Steps:** /trial at 1280×900, then Tab through the page.
- **What happened:** focus reaches footer map links (for example "🧺 Chaos Coalition") that sit underneath the fixed `form#f`, so the focused thing can't be seen.
- **Case:** `keyboard-only` (WCAG 2.4.11 Focus Not Obscured). · **Aperture:** 👁️ tested (elementFromPoint at the focused link = the form).

### 14. Phone width: the folded 🗺️ sits on top of real links at first load
- **Steps:** a 390×844 phone. SS front page: the pill covers the left edge of the **Chaos Clarify** card. pricing.html: it covers the **ace@sentientsystems.live** mailto. The demo has the same thing on a map link.
- **What happened:** `placeBar` checks only **4 sample points** under the pill, which miss links that sit under its corners. My probe sampled every 8 px and found them. (heartbeat-Ace's run2 said `pill=0` for these pages; I think the difference is how many points each probe checks, not a regression. One instrument against another, so read it that way.)
- **Case:** `controls-overlap`, `one-handed`. · **Aperture:** 👁️ tested (`shots\ss_phone_pill.png`).

### 15. chaosconnector.com loads `/nav.js`, which 404s on every page load
- The response is a 404 served as text/html, and the console shows "Refused to execute script… MIME type". It does nothing visible, but it's an error on every visit and whatever nav.js was meant to do isn't happening.
- **Case:** `actionable-errors` (quietly). · **Aperture:** 👁️ tested.

---

## 🟡 Low / questions

16. **Clarify has no house bar at all.** No `house-bar.js` in its HTML, so there's no map pill and no deClaude in any setup. Fine if that's deliberate. If the plan is "every site", Clarify is missing it. Note for when it's added: Clarify has a fixed **Quick exit** button bottom-right on some pages, and the bar must never cover it. 👁️ tested.
17. **A `?deClaude` link changes that site for good.** One visit to a shared boring link saves deClaude to localStorage, so later plain visits stay boring. The only way back is to find the folded 🗺️ and then "🐙 come back". That may be what you want ("remembered"); I'm flagging it in case a share link wasn't meant to be permanent. 👁️ tested.
18. **On a slow connection there's no bar until `sites.json` arrives.** With an 8 s delay, no pill for 8 s. If sites.json fails, the 1-link fallback works. 👁️ tested.
19. **deClaude link colour:** in body text, links (`#5b2a0c`) against text (`#241b13`) are **1.43:1** and not underlined, so links look like plain text (axe `link-in-text-block`, SS front page). 👁️ tested.
20. **Focus ring on the bar's own buttons** is a 1 px border colour change with `outline:none`. That's thin, and in deClaude the `#b9a2f0` border sits on a taupe pill (🧩 by eye about 1.2:1, not measured). Low vision would want a thicker ring. 🧩 mostly from the code.
21. **The octopus walk is 8.8 s, not "~2 s"** as the file header says. It runs once, 180 px, and never loops, so it's safe. The comment is just out of date. 👁️ tested.
22. Clarify's own sticky "Read this to me" bar is translucent with a blur, so the headline smears behind it on scroll. That's Clarify's own design, not the bar's. 👁️ seen.
23. demo.html's own sample buttons are 4.02:1 (white on `#8f6ad8`, 13 px). Demo page only. 👁️ axe.

## ✅ What held (all tested)
- **No sideways scroll** on any of the 9 pages at 320, 640, phone landscape or desktop.
- **Octopus:** 7 fast clicks on 🚫🤖 gives **one** octopus and a consistent final state. 9 fold/unfold clicks leave one pill and the saved state matches.
- **Reduced motion:** the octopus only fades (no transform). **No running animations** on SS, Connector, /trial or Clarify under reduced motion.
- **Private window** (storage throwing): no errors on any page, and the bar still works.
- **Back button** after `?deClaude` gives no duplicate pill, panel or footer.
- **house-bar.js blocked:** /trial still works.
- **Mentor form:** double-click sends once and keeps input on errors. **Kairo:** a 5,000-character paste sends cleanly (server limits ❓).
- **Links:** 43 unique links across the pages; only the two Clarify ones are broken.
- **Pill is in view** everywhere it exists. The auto-corner moved it bottom-right on Connector at 320 px, as designed.
