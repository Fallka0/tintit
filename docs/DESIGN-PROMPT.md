# Design prompt · Tintit brand, landing page and themes (v1)

Paste this into the design canvas. It describes what to design, what is already decided,
and what is still open. Everything in section 2 is verified against the code in
`Fallka0/tintit` (`packages/themes/src/schema.ts` is the canonical theme format,
`apps/extension/lib/faceit-adapter.ts` decides where each color lands on FACEIT).

---

## 1. What this is

Tintit is a free, open-source browser extension (Chrome and Firefox) that re-skins FACEIT,
the competitive CS2 platform. You pick a theme, FACEIT changes color. Later there is a
community gallery where people share themes.

Who it is for: CS2 players who spend hours a week on FACEIT and want it to feel like theirs.
They are young, online, allergic to corporate tone, and suspicious of browser extensions
(most FACEIT extensions show ads or partner banners). Tintit's promise is the opposite:
open source, no ads, no tracking, themes that are only colors and can never run code.

Tintit is **not affiliated with FACEIT** and must never look like it is.

We are designing four things:

1. **Brand directions**: three distinct visual worlds for Tintit, side by side, so one can be
   chosen.
2. **The logo**: three routes, each a wordmark plus a mark, with the mark working as the
   browser toolbar icon down to 16 px.
3. **The landing page**, in the chosen direction (or one page per direction if cheap enough).
4. **The themes**: the five existing presets redesigned, plus three new signature themes.

Language: **English**. No em dashes, no exclamation marks, no emoji in visible copy.

## 2. What exists today (verified in the code)

### The theme format

A theme is data only, never CSS. Ten colors as `#rrggbb` hex, a radius and an optional font:

```json
{
  "schema": 1,
  "id": "midnight",
  "name": "Midnight",
  "author": "Tintit",
  "radius": 6,
  "font": null,
  "colors": {
    "bg": "#0b0e14", "surface": "#131823", "surfaceRaised": "#1b2230", "border": "#262f40",
    "text": "#e6e9ef", "textMuted": "#8a93a6", "accent": "#3f6fe0", "accentText": "#ffffff",
    "win": "#3ecf8e", "loss": "#ff5c6c"
  }
}
```

- `id`: 2 to 48 chars, `a-z`, `0-9`, dashes. `name`: up to 40 chars.
- `radius`: integer 0 to 24. Stored, **not applied on FACEIT yet** (FACEIT has no radius token).
  Design with it anyway, it is coming.
- `font`: keep `null` for presets. A font only works if it is installed on the user's machine.

### Where each color lands on FACEIT

FACEIT has its own design tokens; Tintit redefines them. This is the real mapping, so design
each theme by how it will look on these surfaces, not as an abstract palette.

| Tintit token | What it paints on FACEIT |
|---|---|
| `bg` | Page background. FACEIT's darkest layer is derived from it automatically (70% `bg`, 30% black). |
| `surface` | Cards and panels: profile blocks, match history table, stats cards. A mid layer is derived as a 50/50 mix of `bg` and `surface`. |
| `surfaceRaised` | The highest layer: raised panels, inputs, hovered blocks. |
| `border` | Secondary buttons, chips, dividers, and disabled text. |
| `text` | Primary text. **Also the label color on primary buttons.** |
| `textMuted` | Secondary text: labels, dates, table headers. A third level is mixed from `text` and `textMuted` (60/40). |
| `accent` | Primary buttons (Log in, Play), the active tab, focus rings, highlights, "playing" status. Hover is `accent` mixed 15% toward white. |
| `accentText` | Only the text-selection color for now. |
| `win` | Win badges, positive Elo, online dots, success states. |
| `loss` | Loss badges, negative Elo, errors, destructive actions. |

Left untouched on purpose: rank badges, skill-level colors, FACEIT's logo, images and avatars.
A theme must look good next to those (they include bright red, orange, yellow and green).

### Hard rules, enforced by tests

- Contrast `text` on `bg` at least **7:1**.
- Contrast `textMuted` on `surface` at least **4.5:1**.
- Contrast `text` on `accent` at least **3:1** (because FACEIT puts `text` on primary buttons).
  This is why a pale accent does not work: button labels vanish.

### The current five presets (to be redesigned)

Midnight (navy, blue accent), Arctic (cool slate, steel blue), Ember (warm brown, burnt orange),
Forest (deep green, green accent), Mono (greyscale). They are correct but generic. Keep the
names if they still fit, rename if the redesign earns it.

### The landing page today

Static HTML and CSS, no framework, served from Cloudflare. Sections: hero ("Make FACEIT look
like yours."), install buttons (not live yet, "Coming soon"), three reasons (open source, no
ads or tracking, themes are colors only), footer with privacy link and the non-affiliation
line. There is a privacy page and a 404 page.

## 3. The brand: three directions

Show three directions that are **clearly different from each other**, each with: a mood line,
type pairing, color palette, texture or graphic device, a hero sketch, and the logo route that
belongs to it. Possible territories, as a starting point, not a limit:

- **Paint shop.** A tint is paint. Swatch cards, paint chips, mixing formulas, a print-shop
  feel. Themes presented as chips you pull off a rack.
- **Zine / street poster.** Community energy. Photocopy grain, stickers, tape, misregistered
  two-color print, hand-cut layouts.
- **Instrument / lab.** Spectrums, readouts, specimen labels, calibration marks. Themes as
  samples under measurement.

What every direction must share: it feels made by a person with taste, for players, not by a
startup for investors.

## 4. The logo: three routes

For each route: wordmark (lowercase or not is your call), mark, and the two together.

- The mark must read at **16 px, 32 px, 48 px and 128 px** (the extension icon sizes) on both a
  light and a dark browser toolbar. Show it at all four.
- One color version and a single-color (black, white) version.
- It may reference color, tint, a drop, a swatch, a lens, a filter. It must **not** reference
  FACEIT's logo, its orange, its shapes, or anything that suggests an official FACEIT product.
- No gradients that only work at 512 px.

## 5. The themes

Redesign the five presets and add **three new signature themes**. Each theme is a tiny world
with a point of view, not a hue rotation. Ideas for the new three, take or replace:
a light theme (FACEIT is dark only, a good light theme is rare and hard; check the rules), a
high-contrast theme for long sessions and low vision, and one with real personality (an
analog/CRT feel, a risograph pink and teal, a tournament-poster palette).

For each theme deliver:

1. A **theme card**: name, one-line mood, the ten swatches labeled with token names.
2. A **mock of a FACEIT-like profile** in that theme: header bar with a primary button, a tab
   row with one active tab, a stats card, and five rows of match history with wins and losses.
   Draw it as a generic gaming-profile mock, not a pixel copy of FACEIT.
3. The **JSON** in the format of section 2, ready to paste.
4. The three contrast ratios from section 2, stated next to the card.

Also: `win` and `loss` must stay distinguishable for red-green colorblind players (check
lightness, not only hue).

## 6. Screens to design

Desktop is the reference. Add phone for the ones marked •.

- `TT-Directions` the three brand directions on one board.
- `TT-Logo` the three logo routes, each at 16, 32, 48, 128 px, on light and dark toolbars.
- `TT-Landing` • the landing page in the chosen direction:
  - **Hero**: what it is in one line, install buttons for Chrome and Firefox (with a
    "Coming soon" state), and the product shown: a theme switcher where clicking a theme
    recolors a profile mock live.
  - **How it works**: install, pick a theme, done. Three steps, no more.
  - **Themes**: all eight themes, browseable.
  - **Gallery teaser**: community themes are coming, how to submit one.
  - **Why Tintit**: open source (link to GitHub), no ads, no tracking, themes can never run
    code. Say it plainly, prove it with the link.
  - **FAQ**: Is it safe? Does FACEIT allow it? Does it work on Firefox? How do I make a theme?
    Is it affiliated with FACEIT?
  - **Footer**: GitHub, privacy, the non-affiliation line.
- `TT-Theme-Card` the theme card component, as it will appear on the site and later in the
  gallery: name, author, swatches, install button, install count.
- `TT-Themes` the eight themes, each per section 5.
- `TT-404` the 404 page in the chosen direction.

## 7. Rules

### Type: no regular fonts

The type is where "looks like AI" starts, so it is decided here.

- **Banned**: Inter, Roboto, Open Sans, Poppins, Montserrat, Lato, Nunito, DM Sans, Space
  Grotesk, Plus Jakarta Sans, Satoshi, General Sans, Geist, Clash Display, Cabinet Grotesk,
  Syne, Instrument Serif, Fraunces, Playfair Display, and system-ui as the visible face.
  Also **Unbounded and Manrope** (they belong to another of our products, see below).
- Use typefaces with character from independent or libre foundries, for example Velvetyne,
  Collletttivo, Use & Modify, Open Foundry, or lesser-used families on Google Fonts. A display
  face with a strong voice plus a text face that stays readable at 15 px.
- **License**: it is an open-source project. The fonts must be free to self-host on a public
  website (SIL Open Font License or equivalent). Name the font, the foundry and the license.
- Self-hosted woff2, at most two families, at most four files on the landing page.

### Not like AI, and not like Planary

Do not use:

- Purple-to-blue gradients, glowing blobs, glassmorphism, grain over a gradient.
- A centered hero with a gradient headline, two buttons and a fake product shot in a tilted
  browser frame.
- A three-column grid of feature cards, each with a line icon in a rounded square.
- Sparkle icons, "magic", "supercharge", "elevate", "seamless", "unlock", "level up".
- Fake social proof: invented user counts, invented testimonials, logo walls.
- Generic 3D renders or stock gaming art.
- Planary's look: ink-black neutral console surfaces, violet accent, Unbounded with Manrope,
  the dashboard feel. Tintit is a different family.

Do use: asymmetry, real typographic hierarchy, one strong graphic idea per direction,
honest copy, and the product itself as the hero.

### Legal and honesty

- No FACEIT logo, no FACEIT orange (`#ff5500`, `#ff4b00`) as a Tintit brand color, no copy of
  FACEIT's UI pixel for pixel. Mocks are generic.
- The line "Tintit is not affiliated with, endorsed by, or sponsored by FACEIT." appears in the
  footer of every page.
- The FAQ does not promise "no ban risk". It says what is true: Tintit only changes colors in
  your browser, it does not touch the game, the client or the anti-cheat.

### Copy

- English, short, direct, a little dry. Talk like a player, not a brand.
- No em dashes, no exclamation marks, no emoji.

### Technical

- The site is plain HTML and CSS. Hand off tokens as CSS custom properties and components as
  HTML and CSS, no framework assumptions.
- Respect `prefers-reduced-motion`. Every interactive element has a visible focus state.
- Text contrast on the site meets WCAG AA.
- The landing page stays under 300 KB before images.

## 8. Questions, with what to build

| # | Question | Default |
|---|---|---|
| 1 | Light or dark landing page. | Your call per direction. FACEIT is dark, so a light page stands out from every other FACEIT extension. |
| 2 | Real FACEIT screenshots in the hero. | No. A generic profile mock, recolored live by the theme switcher. Real screenshots may come later for the store listings. |
| 3 | Store links are not live. | Design the "Coming soon" state as the primary state, and the live state beside it. |
| 4 | Domain. | None yet. Do not put a domain in the design; the footer links to GitHub. |
| 5 | Does the logo mark change color with the active theme on the site. | Nice if the route allows it. Not required. |
| 6 | Theme names. | Keep existing names unless a better one fits the redesigned theme. Names are one or two words, no puns on FACEIT. |
