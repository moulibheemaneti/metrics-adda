# Tool search, stars and recent tools

**Shipped.** A search in the header, a star on every tool, and a "Your tools"
row on the home page. What the building turned up is under [What changed in
the building](#what-changed-in-the-building).

## Context

The roadmap filed both of these under *Out of scope — Platform UX*: search was
being considered as a fix for an overflowing nav, which was the wrong job for
it, and the grouped nav took the urgency away. It also said when to come back:
*"when the tool count makes scanning a dropdown slow"*. At 22 tools across
seven nav entries, a visitor who wants "lbs to kg" has to know it lives under
Converters, open that, and read eight names. Typing `lbs` is quicker.

Favourites answer a different visitor: the one who comes back for the same two
or three tools every week and wants them without the hunt.

Shape agreed up front:

- **Search** opens from a **header button** and from **Ctrl/⌘K** (and `/`).
- **Stars** sit on **tool pages and on the cards**.
- **Keywords** are added to every tool so the search finds `lbs`, `sha256`,
  `wpm` and the like, not only names.
- Starred and recent tools appear on the **home page only** — not in the
  search dialog, not in the header menu.

---

## Decisions

### Search is an accelerator, not navigation

The results are ARIA combobox options that navigate from script, not links.
A listbox option cannot hold a link, and the list is never what a crawler or a
new tab needs: every tool is already a real link in the header nav, which
stays what a crawler follows and what a newcomer browses. The dialog's panel
is only mounted while open, so it adds nothing to each page's HTML.

### Matching is ranked, local and small

`app/utils/toolSearch.ts` scores each tool on three fields — name, keywords,
and everything else (tagline, nav group, category heading) — with whole-word
matches above prefixes and the name above the rest. Every term has to match
somewhere. There is no fuzzy matching: with 22 tools a typo that matches
nothing shows the empty state and a link to ask for the tool, which is more
useful than a confident wrong guess.

Two cases needed rules of their own. *"base 64"* matches Base64 Encoder through
a fallback that compares the query with spaces removed against the name with
spaces removed. And matching *inside* a word is limited to the name, because
inside other text it found nonsense: *"time"* matched Height Converter through
"centimetres".

### Keywords are copy, not code

`keywords: string[]` lives on each tool's block in `app/utils/copy.ts`, beside
the name and tagline it supplements. They are never displayed. The rule for
adding one: a word someone would type for *this* tool, that the tool actually
handles. `"in"` was tried for the height converter and removed — it matches
half the site. `test/unit/tools.test.ts` checks every tool has some, lowercase,
trimmed and without duplicates.

### Stored as comma-separated slugs

`ma-starred` and `ma-recent`, the same `ma-` prefix and scalar style as the
theme and the typing bests. Nothing to `JSON.parse` means nothing that can
throw; a stale or hand-edited value reads back as whichever slugs are still
tools. An empty list removes the key rather than storing `""`, so "nothing
starred" is the state a first-time visitor is in.

Recent keeps eight and shows four, so starring one of the four shown lets the
fifth move up instead of shortening the row. A starred tool is never repeated
among the recent ones.

### The star is a toggle, and indigo

`aria-pressed` with a fixed name ("Star Weight Converter"), which is how a
screen reader expects a toggle to work. Changing the name to "Unstar" on press
would announce it as a different control each time. Indigo when on, not gold:
amber already means something on the password and decibel meters.

### Nothing may move when the lists load

localStorage is client-only, so the lists start empty on the server and on the
client alike, and `plugins/your-tools.client.ts` loads them in `onNuxtReady`.
Reading them earlier would render a starred card filled on the client and
empty in the server's HTML — a hydration mismatch. Stars stay invisible
(`visibility`, so they keep their space) until loaded.

The home page's row is the harder half: a section that appears above the
categories after first paint pushes everything down, and CLS is an error-level
Lighthouse gate. So:

- A head script in `nuxt.config.ts` marks `<html data-your-tools>` before first
  paint when either key exists. Only then is the section displayed early, so a
  first-time visitor never sees a box appear and vanish.
- The chips are one row that scrolls sideways, so the space needed is one
  chip's height whatever the count or the screen width, and the empty list
  reserves exactly that.

---

## What changed in the building

- **The reservation was 8px short.** The list's `min-block-size` was the chip's
  38px, but boxes are border-box and the list carries 4px of padding each side
  for focus rings. Measured before and after hydration with the app's scripts
  blocked; now `calc(38px + 2 × 4px)`, and the section is the same height both
  ways at 1440px and 390px. "Clear recent" also added half a pixel to the head
  row; a negative block margin takes its padding back out.
- **`$single-row` was already wrong, before search.** The comment measured the
  nav at 455px, from when it held only the four categories. The single-tool
  rule since put Password Generator, BMI Calculator and Decibel Meter in the
  nav too, and it measures 807px — so on `main`, between 960px and 1296px, the
  nav ran under the theme control. With the search button the honest figure is
  1360px; `$single-row` is now 85.5rem, and below it the nav takes its own row.
  This also corrects the roadmap's "the nav already scrolls horizontally at
  960px" — it overlapped rather than scrolled.
- **The nav hid 40px of its own width.** Its chevrons were flex items free to
  shrink, so when the row ran short all four squeezed to nothing and the nav
  looked as if it fitted. The first measurements here were taken against that
  squeezed 767px. The chevrons now never shrink, and both breakpoints are
  measured against the real 807px.
- **`$compact` was wrong as well.** At 40rem the nav moved to a second row from
  640px, but that row only fits the nav from 871px. Up to 798px the page
  scrolled sideways; above that the nav ran into the gutter. `$compact` is now
  55rem: below 880px the hamburger sheet holds the nav and the theme control,
  as it already did on phones.
- **Widening past `$compact` with the sheet open froze the page.** The layout
  hides the menu with `display: none` from `$compact` up, but a modal dialog
  inside a hidden element stays open: the page behind stayed inert and its
  scroll locked, with nothing on screen to close. On `main` that was a phone
  turned to landscape; at 55rem it would have been a tablet. `SiteMenu.vue`
  now closes the sheet when a `(width >= 55rem)` media query starts matching.
- **A 40px search button made the header 8px taller** from `$compact` up, where
  the 32px theme control set the row height. That would have broken the
  measured `scroll-margin` in `ToolGroupSection.vue`. The button is 32px tall
  from `$compact`, so the header is 57px on one row and 88px on two, as on
  `main`; the scroll offsets follow the new breakpoints.
- **At 320px the brand wrapped.** Brand 163px, two 40px buttons and two 24px
  gaps are 291px, against 288px inside the gutters. The phone row's column gap
  is now 12px; the search and menu buttons read as a pair.

---

## Files touched

| File | Change |
| --- | --- |
| `app/utils/copy.ts` | `keywords` on `ToolCopy` and every tool; `COPY.search`, `COPY.yourTools`; privacy policy names the two new keys |
| `app/utils/toolSearch.ts` | New. Normalising and ranked matching |
| `app/utils/yourTools.ts` | New. Parsing, toggling, recording a visit, the home row |
| `app/composables/useYourTools.ts` | New. The lists in `useState`, read from and written to storage |
| `app/plugins/your-tools.client.ts` | New. Loads the lists after hydration; follows other tabs |
| `app/components/ToolSearch.vue`, `SearchIcon.vue` | New. The header button and dialog |
| `app/components/ToolStar.vue` | New. Card and page variants |
| `app/components/YourTools.vue` | New. The home page row |
| `app/components/ToolCard.vue`, `assets/scss/components/_card.scss` | Card wrapped in a frame that holds the star beside the link |
| `app/components/ToolShell.vue` | Star beside the heading; records the visit |
| `app/pages/index.vue` | "Your tools" between the hero and the category chips |
| `app/layouts/default.vue` | Search in the header grid; `$single-row` and `$compact` re-measured; phone gap |
| `app/components/ToolNav.vue` | Chevrons never shrink |
| `app/components/ToolGroupSection.vue`, `ThemeToggle.vue`, `InstallButton.vue`, `SiteMenu.vue` | Breakpoints and notes follow the new figures |
| `nuxt.config.ts` | Pre-paint `data-your-tools` script |
| `test/unit/tool-search.test.ts`, `test/unit/your-tools.test.ts` | New |
| `test/nuxt/tool-search.nuxt.test.ts`, `test/nuxt/your-tools.nuxt.test.ts` | New |
| `test/unit/tools.test.ts` | Every tool has keywords |

---

## Verification

- `bun eslint .`, `bun stylelint "**/*.scss"`, `bun typecheck` — clean.
- `bun run test` — all three projects pass, including 18 unit tests for the
  lists, the search's ranking for every tool's own name, and 23 component tests
  for the dialog's keyboard handling, the star's storage and the home row.
- `bun run build`, `bun run pwa:verify`, `bun run seo:verify` — pass.
- In Chromium against the built site: CLS 0 on a first visit and on a returning
  one (also with the CPU throttled 6×); no console errors, so no hydration
  mismatch; Ctrl+K, `/`, the arrows, Enter and Escape behave; light and dark;
  iPhone 13 emulation.
- Header, swept a pixel at a time from 320px to 1440px: no sideways scroll and
  no nav overflowing its box at any width, chevrons full size throughout, and
  three bands — hamburger to 879px, two rows to 1367px, one row from 1368px —
  each with the scroll offset that matches its height. The sheet at 768px
  holds every tool link and the theme control; a dropdown on the second-row
  nav opens in full.

---

## Open questions

- **Recent is recorded on mount of a tool page**, including a visit that lasts
  a second. If the row fills with tools people bounced off, a dwell threshold is
  the obvious refinement.

---

## Since

- **The search button shows its shortcut.** On a screen with a mouse, from
  `$compact` up, a badge beside the magnifier reads ⌘K on a Mac and Ctrl K
  elsewhere. Both labels are in the server's HTML; a head script sets
  `data-platform="mac"` before first paint and CSS picks one, so nothing is
  swapped after hydration. Its test has to be case-blind: Chromium reports
  "macOS", Safari and Firefox "MacIntel", and a first `/Mac/` missed Chrome on
  a Mac. Windows+K was considered and dropped — Windows keeps Windows-key
  shortcuts for itself, so a page never receives it. The badge makes the
  button 82px wide, so `$single-row` is re-measured at 1402px: 88rem.
- **The install button moved above the copyright line.** Its row is held open
  at the button's 44px from first paint where an install can be offered
  (`data-can-install`: Chromium, in a tab), so its late arrival moves nothing.
