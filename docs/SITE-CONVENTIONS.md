# Site Conventions — quipsapp.com

Single source of truth for the shared pieces of every page. When adding or
editing a page, copy the snippets below verbatim. If you change a shared
snippet, update it here first, then apply it to **every** page listed in the
inventory. This file exists because pages drifted (privacy/terms were missing
the Email Course nav item, press.html had a different footer encoding, etc.).

## Page inventory

| Page | Purpose | Notes |
|------|---------|-------|
| `index.html` | Marketing homepage | Primary CTA = App Store badge (`/go/appstore.html?p=hero`, `?p=cta`) |
| `collections.html` | Public collections index | Links to pre-rendered `/collections/<id>.html` pages; weekly featured card + search over collections/quotes/authors (`?q=` seeds the search box) |
| `collection.html` | Legacy client-rendered collection view (`?id=`) | Kept as fallback; canonical points to static page |
| `collections/<id>.html` | Pre-rendered collection pages | **Generated** by `scripts/build-collections.mjs` — never hand-edit; edit the script's template |
| `course.html` | 7-day email course landing | |
| `quote-unquote.html` | Quote Unquote newsletter landing page | Subscribe form + archive list; linked from the homepage newsletter section |
| `links/index.html` | The one link in the Instagram bio (`quipsapp.com/links/`) | **Generated** by `scripts/build-links.mjs` from `links/links.json` — never hand-edit. Shows the newest Quote Unquote issue (from this page's archive `data-publish-at`), the current week's post links (each gated by its post time), then the standing links. The weekly social plan task adds each week to `links.json`. `noindex`; root-absolute paths |
| `quote-unquote/<n>-<slug>.html` | Individual newsletter editions | Hand-authored (not generated); root-absolute paths like `collections/<id>.html`. See **Quote Unquote editions** below for the per-issue mailto subject and the no-pull-quote rule |
| `support.html` | Support + FAQ (renders `faqs.json`) | |
| `releases.html` | What's New / changelog | |
| `press.html` | Press kit | |
| `privacy.html` | Privacy policy | **Generated** by `scripts/build-legal.mjs` from `legal/privacy.md` — never hand-edit; edit the Markdown |
| `terms.html` | Terms & conditions | **Generated** by `scripts/build-legal.mjs` from `legal/terms.md` — never hand-edit; edit the Markdown |
| `spec/quote-markup.html` | Quote Markup spec | **Generated** by `scripts/build-spec.mjs` from `spec/quote-markup.md`, which is a verbatim copy of `SPEC.md` in the private `quote-markup` repo — do not edit it here; run `node scripts/sync-spec.mjs --update` (PR builds check it against `.spec-version`). Reuses the legal pages' shell |
| `spec/import-format.html` | Quips import file format, written first for AI assistants | **Generated** by `scripts/build-spec.mjs` from `spec/import-format.md`, which is the source of truth (owned here, unlike Quote Markup). `spec/import-schema.json` (JSON Schema) and `spec/import-example.json` sit beside it and are served as they are. Describes what `ImportExportManager` in quotebook-ios reads, so change the three together when the app's export format changes. The app's Import & Export screen links here |
| `llms.txt` | Plain-text pointer for AI assistants | Hand-written. Names the import format, schema and example. Listed in the deploy allowlist |
| `404.html` | GitHub Pages not-found page | `noindex`; all paths root-absolute (it renders at any missing URL depth) |

## Canonical `<head>` requirements (every page)

In this order, after charset/viewport:

1. `<meta name="description">` — unique per page.
2. Canonical: `<link rel="canonical" href="https://quipsapp.com/<page>.html">`
   (homepage uses `https://quipsapp.com/`).
3. Open Graph — **absolute URLs only**:
   ```html
   <meta property="og:title" content="…">
   <meta property="og:description" content="…">
   <meta property="og:type" content="website">
   <meta property="og:url" content="https://quipsapp.com/<page>.html">
   <meta property="og:image" content="https://quipsapp.com/images/og-image.png">
   <meta property="og:image:width" content="1200">
   <meta property="og:image:height" content="630">
   ```
4. Twitter card (mirrors OG):
   ```html
   <meta name="twitter:card" content="summary_large_image">
   <meta name="twitter:title" content="…">
   <meta name="twitter:description" content="…">
   <meta name="twitter:image" content="https://quipsapp.com/images/og-image.png">
   ```
5. `<title>` — pattern: `<Page Name> — Quips` (homepage keeps its full marketing title).
6. Favicons, `css/fonts.css`, `css/styles.css` — unchanged from existing pages,
   in that order (use the same path prefix as `styles.css`: `css/` on root pages,
   `/css/` on pages that render at other depths). Fonts are self-hosted:
   `css/fonts.css` holds the `@font-face` rules and `fonts/` the woff2 files and
   their OFL license texts, from Fontsource (`@fontsource-variable/inter@5.3.0`,
   `@fontsource/libre-baskerville@5.3.0`, `@fontsource/merriweather@5.3.0`;
   latin and latin-ext subsets only). The site makes **no** requests to Google
   hosts, so there are no `preconnect` tags, and the CSP names no font host. The
   stylesheet loads three families (identical on every page): **Inter** (UI/body,
   one variable file per subset covering weights 400-700), **Libre Baskerville**
   (display/headings, 400/700/400 italic — system `Baskerville` is preferred on
   Apple, Libre Baskerville is the cross-platform webfont, Georgia the last-resort
   fallback), and **Merriweather** (quote text, 400/700, roman and italic). The
   `url()`s in `fonts.css` are relative to the stylesheet (`../fonts/...`) on
   purpose: the Quote Unquote email links `https://quipsapp.com/css/fonts.css`
   from mail clients, and a root-relative URL would resolve against the mail
   client instead. Adding a weight or family means downloading its woff2 files
   from a pinned Fontsource version, adding the license text, and adding the
   `@font-face` rules. Update the `<link>` on every page and in the
   `build-collections.mjs` / `build-legal.mjs` templates together if it changes.
7. Smart App Banner (`app-argument` is the page's own canonical URL):
   ```html
   <meta name="apple-itunes-app" content="app-id=6752503448, app-argument=https://quipsapp.com/">
   ```
8. Cloudflare Web Analytics placeholder (uncomment + set token only if the
   beacon is NOT auto-injected by the Cloudflare proxy — adding both
   double-counts):
   ```html
   <!-- Cloudflare Web Analytics (manual beacon; skip if auto-injected)
   <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "TODO"}'></script>
   -->
   ```
9. Organization JSON-LD (identical on every page):
   ```html
   <script type="application/ld+json">
   {
     "@context": "https://schema.org",
     "@type": "Organization",
     "name": "Tweeting Birds",
     "url": "https://quipsapp.com/",
     "logo": "https://quipsapp.com/images/app-icon.png",
     "email": "nate@quipsapp.com"
   }
   </script>
   ```
   Page-specific JSON-LD (SoftwareApplication on index, FAQPage where FAQs
   render) goes after it.

## Content Security Policy (every page)

Every page carries a CSP `<meta http-equiv>` tag. Two variants — the only
difference is Cloudflare Turnstile (`challenges.cloudflare.com` in `script-src`
and `frame-src`) on pages with signup forms. Never add MailerLite hosts to any
directive (the browser never talks to MailerLite; `/api/subscribe` does), and keep the
Cloudflare Insights hosts so the analytics beacon works when enabled. Fonts are
self-hosted, so `style-src` and `font-src` name no external host; do not add one
back (the privacy policy promises there is no third-party font service).

Pages **with** signup forms (`index.html`, `course.html`, `quote-unquote.html`,
and every `quote-unquote/<n>-<slug>.html` edition — each ends with a subscribe
form):

```
default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; frame-src https://challenges.cloudflare.com; form-action 'self'; base-uri 'self'; object-src 'none';
```

All other pages (and the generated collection template in
`scripts/build-collections.mjs`): same policy minus
`https://challenges.cloudflare.com` in `script-src` and the whole `frame-src`. `form-action` is `'self'` on
every page: the signup forms are submitted by `js/main.js` with `fetch`, never
by the browser (see Forms below).

## Headers set at the Cloudflare edge

GitHub Pages can't set response headers, so the `quipsapp.com` zone in
Cloudflare sets them. None of this is in the repo, and a deploy doesn't change
it. If you change one, change it in the Cloudflare dashboard and update this
list.

- **Always Use HTTPS** is on, so every `http://` request gets a 301 to `https://`.
- **HSTS** (zone setting *Security header*): `max-age=15552000` (180 days), with
  no `includeSubDomains` and no `preload`. The same setting adds
  `X-Content-Type-Options: nosniff`. Leave preload off unless every subdomain
  will serve HTTPS for good, because a preloaded domain can't be taken back
  quickly.
- **Response-header Transform Rule** (`http_response_headers_transform`, rule
  `quipsapp_security_headers`, applies to `quipsapp.com` and `www.quipsapp.com`
  only, not to `data.quipsapp.com`):
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Content-Security-Policy: frame-ancestors 'self'`. A meta CSP can't carry
    `frame-ancestors`, so it lives here. The browser enforces this header
    alongside each page's meta policy, so don't repeat the meta policy's
    directives in the header.
- **SSL mode is Full, not Full (strict).** The origin answers with GitHub's
  `*.github.io` certificate, not one for `quipsapp.com`, so strict mode would
  fail every request with a 526. Switch to strict only once the origin serves a
  certificate for `quipsapp.com`.

## Theme pre-paint script (every page)

The theme class lives on `<body>` (`light-theme` / `dark-theme`, stored in
`localStorage['quips-theme']`, falling back to `prefers-color-scheme`).
`js/main.js` applies it too late to avoid a light-mode flash, so every page
must have this **inline script as the very first child of `<body>`** (body tag
keeps its hardcoded `class="light-theme"`):

```html
<body class="light-theme">
    <script>
    (function () {
        try {
            var theme = localStorage.getItem('quips-theme') ||
                (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
            if (theme === 'dark') document.body.classList.replace('light-theme', 'dark-theme');
        } catch (e) { /* leave default light theme */ }
    })();
    </script>
```

## Canonical nav (every page)

Logo links to `index.html` (never `#`). Dropdown items, in this order:

```html
<a href="collections.html" class="nav-dropdown-item">Collections</a>
<a href="releases.html" class="nav-dropdown-item">What's New</a>
<a href="quote-unquote.html" class="nav-dropdown-item">Quote Unquote</a>
<a href="course.html" class="nav-dropdown-item">Email Course</a>
<a href="support.html" class="nav-dropdown-item">Support</a>
<a href="press.html" class="nav-dropdown-item">Press Kit</a>
<div class="nav-dropdown-divider"></div>
<button class="nav-dropdown-item theme-toggle-item" id="themeToggle">…</button>
```

The nav action button is `<a href="index.html#download" class="btn btn-primary">Get Quips</a>`
(`href="#download"` on index itself, `/index.html#download` on pages in
subdirectories). Pre-rendered collection pages and 404.html use root-absolute
paths (`/index.html`, `/css/styles.css`) since they render at non-root URLs.

## Canonical footer (every page)

Brand block, then links **in this order** (raw `&` — not `&amp;amp;`):

```html
<a href="privacy.html">Privacy Policy</a>
<a href="terms.html">Terms & Conditions</a>
<a href="press.html">Press Kit</a>
```

Then a `.footer-social` block, immediately after `.footer-links`, listing only
the accounts that are actually operated (the dormant Tier 2 placeholders and the
defensive `quipsapp` handles are deliberately **not** linked — a dead account
reads worse than no link):

```html
<div class="footer-social">
    <a href="https://www.instagram.com/thequipsapp" target="_blank" rel="me noopener" aria-label="Instagram" title="Instagram"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="…"/></svg></a>
    <a href="https://www.threads.com/@thequipsapp" target="_blank" rel="me noopener" aria-label="Threads" title="Threads"><svg …></svg></a>
    <a href="https://www.pinterest.com/thequipsapp" target="_blank" rel="me noopener" aria-label="Pinterest" title="Pinterest"><svg …></svg></a>
    <a href="https://bsky.app/profile/quipsapp.com" target="_blank" rel="me noopener" aria-label="Bluesky" title="Bluesky"><svg …></svg></a>
<a href="https://mastodon.social/@thequipsapp" target="_blank" rel="me noopener" aria-label="Mastodon" title="Mastodon"><svg …></svg></a>
</div>
```

Each link is a monochrome inline SVG brand glyph (the Simple Icons path for
that network, `viewBox="0 0 24 24"`, filled with `currentColor` by
`.footer-social svg` in `css/styles.css`) rather than a text label. The
`aria-label` and `title` carry the network name for assistive tech and
tooltips. Copy the full `<path d="…">` from any existing page when adding one.

X is deliberately **not** linked, and should not be re-added: the account is
still claimed defensively, but the site takes a principled stand against
supporting it. That decision has since been carried through the rest of the
site — the `twitter:site` meta tag is gone from every page, and the press-kit
Social row no longer names the account. The rest of the `twitter:*` card tags
stay: other platforms read them as Open Graph fallbacks, and only
`twitter:site` exists purely to credit an X account.

These are absolute external URLs, so they are byte-identical in both the
relative-path and root-absolute footer variants and in both build templates.
`rel="me"` is deliberate: it is the identity-verification relation. The Mastodon
link is what makes it load-bearing — Mastodon marks the `quipsapp.com` field on
`@thequipsapp@mastodon.social` as verified only while this page links back to
the profile with `rel="me"`. Removing the Mastodon link, or dropping `rel="me"`
from it, silently un-verifies that profile field.

Copyright line: `&copy; <span id="copyright-year">2025</span> Tweeting Birds. All rights reserved.`
(year is updated by `js/main.js`).

## App Store links & click tracking

- Every download CTA is the App Store badge (`images/app-store-badge.svg`),
  and every badge points to the local redirect page
  `/go/appstore.html?p=<placement>` (placements: `hero`, `cta`, `nav`,
  `collection`). The redirect page holds the single real App Store URL and
  appends `ct=website-<placement>` campaign tokens. Cloudflare Web Analytics
  pageviews of `/go/appstore.html` = badge clicks (CF WA has no custom
  events), so visits vs. clicks gives the conversion funnel.
  The redirect page carries the provider token (`pt=121730518`), which is
  what makes `ct` show up under Campaigns in App Store Connect. Links posted
  straight to social use the same URL with `ct=<channel>` (`threads`,
  `bluesky`) instead of the redirect page.
- Collection page badges (`p=collection`, in `scripts/build-collections.mjs`)
  additionally carry `data-collection-id="<id>"`. `js/main.js`'s
  `initDeepLinkBadges()` uses it to try the native
  `quips://public-collection/<id>` scheme first (for users who already have
  the app) and falls back to the badge's normal `/go/appstore.html?p=collection`
  href after 1.5s if the app doesn't open (detected via
  `visibilitychange`/`pagehide`). `collection.html` renders its badge after
  load, so it has no `data-collection-id` and uses the plain badge link.

## Forms (MailerLite)

- `js/main.js` POSTs JSON (`kind`, `email`, `name`, Turnstile `token`) to
  `/api/subscribe`, the Cloudflare Worker in `workers/signup/` (deployed on its
  own; see its README). The Worker checks the Turnstile token server-side, then
  adds the address to the MailerLite group through the REST API (the form
  endpoint 403s requests from Workers). **Never** load MailerLite
  scripts (`webforms.min.js`) or their `takel` tracking pixel — the site must
  not run third-party trackers — and never put a MailerLite form id or URL back
  in the site: bots read the old one out of `main.js` and posted to it directly,
  so double opt-in emailed confirmations to strangers (fixed 2026-11).
- **The HTML never carries the MailerLite URL.** A signup `<form>` has
  `data-signup="newsletter"` or `"course"`, and its `action` is the page's own
  URL (`/quote-unquote.html`, `/course.html`), so a crawler that replays the form
  HTML gets nothing. The MailerLite API token lives only in the Worker's secrets.
- **Turnstile.** `main.js` appends a `.signup-turnstile` slot to each form and
  renders an `interaction-only` widget there (action = the form's kind), loading
  Turnstile's script on the first focus or tap inside a form, never on page
  load. Most people see nothing; a puzzle shows only when Cloudflare is unsure.
  The public site key is `TURNSTILE_SITE_KEY` in `main.js`.
- **Page-side checks.** Every signup form carries the honeypot
  block (`<div class="signup-aside" aria-hidden="true">` holding a text input
  named `website`, `tabindex="-1"`, `autocomplete="off"`), plus a `<noscript>`
  note. Copy it from an existing form and give the input a unique id. `main.js`
  sends nothing, and still shows the normal success screen, if the honeypot has
  a value or the form is submitted less than 3 seconds after the page loaded.
  An email that fails a basic shape check gets the browser's own validation
  bubble. Never make the honeypot visible, remove its `aria-hidden`, or make it
  focusable.
- **Course-to-newsletter prefill (`quote-unquote.html` only).** The course's
  Day 7 email, and the footer of Day 1, link to
  `https://quipsapp.com/quote-unquote.html#email={$email}`. A form with
  `data-prefill="fragment"` reads `#email=` once, checks it with the same email
  test as the form, sets the input's `.value` (never HTML), then removes the
  fragment with `history.replaceState`, so no server, Referer, copied URL or
  screenshot carries the address. An invalid value is ignored silently. A
  `[data-prefill-note]` line near the form explains it, and nothing is sent until
  the person taps Subscribe. A prefilled form skips the 3-second clock and
  instead needs a trusted (`isTrusted`) tap, click or keypress inside the form;
  a blank form keeps the clock. The success paragraph's
  `data-prefilled-text` replaces its copy after a prefilled signup, because a
  course reader is already a confirmed subscriber and MailerLite sends no second
  confirmation to an active one. Don't add `data-prefill` to other pages.
- Every email input needs an associated visually-hidden `<label>`
  (`class="sr-only"`), not just a placeholder.
- Success copy must say "check your inbox to confirm" (double opt-in). A
  rejected or failed signup shows the `.signup-error` line `main.js` adds to
  the form, with the email-me-by-hand fallback.

## Copy & naming

- App name is **Quips** everywhere. "Quotebook" is the retired codename —
  the only permitted use is the legacy SEO keyword in index.html meta keywords.
- Marketing prose says "curated collections" (lowercase); the capitalized UI
  label "Public Collections" appears only in the press kit fact sheet.
- Feature names: Share Studio, Quote Style, Daily Quote, Private Collections.
- Voice: first person singular ("I", indie developer) on support/press/
  collections pages; avoid corporate "we".
- Public contact email: `nate@quipsapp.com` everywhere a person is invited to
  write in — support, press, collections, newsletter, the course. The legal
  pages (`privacy.html`, `terms.html`, and `legal/*.md` they build from) keep
  `feedback@quipsapp.com` as the formal contact address.
- Pricing: free tier = 100 saved quotes; Premium = $2.49/month or $19.99/year,
  unlocking unlimited quotes, all Quote Style colors and typefaces, and
  watermark-free Share Studio sharing. Keep faqs.json, terms.html, press.html,
  and the homepage pricing strip in sync.

## Quote Unquote editions (`quote-unquote/<n>-<slug>.html`)

Hand-authored from the Markdown drafts in the `quote-unquote` repo — there is
no generator, so the conventions below have to be applied by hand on every new
edition.

- **The feedback mailto carries a per-issue subject.** The closing line of the
  "One Question for You" section links to
  `mailto:nate@quipsapp.com?subject=<encoded>`, where the subject reads
  `Quote Unquote #<n>: <headline>` — the headline being the `<title>` text
  before the ` — Quote Unquote — Quips` suffix. Percent-encode the whole value
  (`#` → `%23`, `:` → `%3A`, space → `%20`, plus any quotes, commas or em
  dashes in the headline). Without it, replies give no clue which edition they
  are about; clients that ignore `mailto` params just open a blank compose to
  the same address, so nothing is lost.
- **No pull-quote boxes in the prose.** A bolded line standing alone in the
  Markdown is emphasis, not a callout — render it as `<p><strong>…</strong></p>`
  inside `.qu-prose`, like any other paragraph. The former `.qu-highlight` box
  was applied inconsistently (the same page had identical standalone bold lines
  both boxed and unboxed), so its markup and CSS rule were removed outright.
  `<blockquote>` remains correct for quoting someone; the box is not.
- **Back-to-back footnote markers share one superscript.** `[^1][^3]` in the
  Markdown becomes `<sup>1, 3</sup>`, never `<sup>1</sup><sup>3</sup>`: two
  touching superscripts read (and are announced) as note 13. The email builder,
  `scripts/build_issue_email.py` in `quote-unquote`, merges them the same way.

## Screenshot gallery (`images/screenshots.json`)

The home page's "See it in action" gallery is data-driven: `js/main.js`
(`initScreenshotGallery`) reads `images/screenshots.json` and builds the whole
section, so adding or removing a screen is a JSON edit, never an HTML one. The
same manifest drives `scripts/build-press-kit.mjs` and, in the app repo,
`bin/screenshots` / `bin/mac-screenshot` / `bin/widget-screenshot`.

- **`platforms[]`** declares the tabs, in the order they render (iPhone, iPad,
  Mac). Each carries the `device` to capture on, how it is captured (`fastlane`
  or `manual`), whether the shot ships with a device bezel (`frame`), and the
  `maxWidth` the publish step downscales to. Tabs are only drawn when more than
  one platform has screenshots.
- **`gallery[]`** is flat, and every entry names its `platform`. An entry with
  no `platform` means iPhone — that is what the pre-2.0 manifest's entries were,
  and every consumer still reads them that way.
- **`source`** is the Fastlane snapshot base name from
  `UITests/SnapshotUITests.swift` (`main`, `search`, `story-share`, …); the
  capture step looks for `<device>-<source>-light/-dark.png`. A `source` with no
  matching test is skipped with a warning, so a screen deleted from the suite
  leaves a stale image on the site rather than an error — check the run output.
- **`orientation`** (fastlane platforms) is `portrait` unless stated. iPad is
  `landscape` — the app is used that way at that size, and a portrait shot
  leaves a third of a wide gallery slot empty. `bin/screenshots` passes it as
  `TEST_RUNNER_QUIPS_SNAPSHOT_ORIENTATION`, an environment variable rather than
  an xcarg: that prefix is how xcodebuild reaches the XCUITest *runner*, and the
  test is what rotates the device. Passed as an xcarg it becomes an inert build
  setting and every shot comes out portrait with no error anywhere. Note the App
  Store set (`quips-marketing/appstore/appstore-assets.json`) is still portrait
  on iPad and is unaffected by this field.
- **`managed: false`** means the images are produced outside `bin/screenshots`
  and must never be overwritten by it: the iOS widget gallery (SpringBoard,
  captured by `bin/widget-screenshot`) and every Mac entry (captured by
  `bin/mac-screenshot`).
- Each entry names a `light` and a `dark` file. Both are rendered and the active
  theme shows one via CSS, the same pairing the app icons use.
- Mac shots come from `bin/mac-screenshot`, which has no simulator or UI
  automation to work with — the `UITests` target is iOS-only. It launches the
  real Debug app with the marketing seed, reaches each screen by launch argument
  or `quips://` deep link, and photographs the window with `screencapture -l`.
  It needs **Screen Recording** permission for the terminal running it. The
  window it captures is selected by title, so a navigation that silently did
  nothing fails the screen instead of publishing the library three times.
- iPhone shots carry a frameit device bezel baked into the PNG. iPad and Mac
  shots do not — the pinned frameit frame set has no bezel for either — so they
  get `.is-unframed` and take their rounded corners and shadow from CSS. Never
  put `.is-unframed` on a framed shot: the bezel is already rounded and a second
  radius clips its corners.

## App icon assets

- `images/app-icon.png` (512px, light/default) and `images/app-icon-dark.png`
  (512px, dark variant) are the site-chrome icons. Every logo/footer/CTA icon
  renders BOTH as a pair — `class="… app-icon-light"` then the dark img with
  `class="… app-icon-dark"` — and the active theme shows one via CSS
  (`.light-theme .app-icon-dark { display: none }` etc.), same pattern as the
  screenshot pairs.
- `images/app-icon@1024.png` / `images/app-icon-dark@1024.png` are full-res
  originals, linked only from the press kit downloads.
- `images/apple-touch-icon.png` (180px) and `images/favicon-64.png` (64px) are
  derived from the light/default icon (`sips -z`). Regenerate all derivatives
  whenever the icon changes.
- JSON-LD `logo` and OG images always use the light/default icon.

## Social preview (og-image)

`images/og-image.svg` is the editable source; `images/og-image.png` (exactly
1200×630) is what every page's `og:image`/`twitter:image` points at and what
the press kit bundles. To regenerate after editing the SVG: render it in
headless Chromium at a 1200×630 viewport with `deviceScaleFactor: 2`
(Playwright screenshot), downscale to 1200×630 (`sips -z 630 1200`), replace
og-image.png, then rerun `node scripts/build-press-kit.mjs`. Design notes:
brand teal gradient (#00D7D0 → #00B8B2), "Quips" in Baskerville (the site's
heading serif), tagline "QUOTES DESERVE MORE THAN A SCREENSHOT".

## Images

- Every `<img>` gets explicit `width`/`height` attributes (intrinsic pixel
  size — check with `sips -g pixelWidth -g pixelHeight <file>`); CSS keeps
  them responsive.
- Below-the-fold images get `loading="lazy"`. Above-the-fold hero images stay
  eager. PNG format (no WebP conversion — owner preference).

## Collection tint colors (Quips Palette 2.0)

Per-collection accents (listing card border/icon/badge, detail-page hero,
quote-item borders) are driven by the collection's `colorName`, emitted as a
`data-color` attribute and mapped to a hex in `css/styles.css`. The site brand
accent stays teal (`--accent-primary`); only these collection/quote accents use
the palette.

- The palette is the app's **Quips Palette 2.0** — 16 OKLCH tokens, each with a
  light + dark pair (`--c-rose … --c-gray`, defined in `:root` and `.dark-theme`).
  Source of truth is the app's `ColorTintOption.hexPair`; if the app retunes,
  update the `--c-*` values (see `app/proposals/quips-website-palette-update.md`).
- `[data-color="<token>"]` selectors cover all 16 new tokens **and** keep the
  old quips-collections data tokens (`gold`, `navyBlue`, `mint`, `forestGreen`,
  `lemon`, `brown`, `primaryBlue`, `cloudy`, …) as aliases to the nearest new
  hue, so pages render correctly both before and after the data repo migrates
  to the new token names (`app/proposals/quips-collections-token-migration.md`).
  When the data is fully migrated, the aliases can be dropped.
- The detail hero fills a large area with the tint under text, so it sets
  `--collection-ink` (near-black on light-fill tints and on every tint in dark
  theme, white otherwise) to hold WCAG AA. Card accents sit on neutral
  backgrounds and don't need it.
- The Palette 2.0 `teal` token was renamed **`jade`** (`--c-jade`) so "Teal"
  unambiguously means the brand color; `[data-color="jade"]` is canonical, with
  `teal`/`mint` kept as aliases to `--c-jade`.
- **Tints are for fills, icons, and borders — never text.** Saturated mid-tones
  fail contrast as text on white (Yellow is 1.3:1). Badge labels and card CTAs
  use `--text-primary` / `--accent-ink`, not `--collection-color`; the tint stays
  on the border, icon, and card top-rule.

## Brand color usage & accessibility

The brand accent `--accent-primary` (#00D7D0) is a bright teal — great as a
**fill/border/icon/focus** color, but too light for text (1.8:1 white-on-teal,
1.8:1 teal-on-white). Two derived tokens keep it accessible:

- `--accent-ink` — a darkened teal (#00726E light / #00D7D0 dark, theme-aware)
  for **teal text and links**. Use it, not `--accent-primary`, for any
  `color:` on text. Filled controls (`.btn-primary`, `.filter-pill.active`,
  badges) use a fixed dark ink label (`#1A1A1A`) on the bright fill, never white.
- `--danger` — a dedicated error red (#B3261E light / #FF5C4E dark), distinct
  from Coral (`--accent-complement`). **Coral = action/warmth; Danger = errors
  and "not included."** Never signal errors with Coral.
- `--cta-from` / `--cta-to` — the **brand Coral gradient** (`--accent-complement`
  → `--accent-complement-dark`, #FF6B6B → #E55A5A) used only by the large filled
  sections (`.cta`, `.course-final-cta`). Coral is too light for white text at
  any scale, so these bands set `--cta-ink` (#1A1A1A) as their text color —
  6.3:1 on the light end, 4.9:1 on the dark end. That headroom is thin: text on
  Coral runs at **full opacity**, never faded (dimmed ink lands near 3.5:1), and
  the ink is never lightened toward white. Small Coral controls (pricing badge)
  follow the same rule — bright fill, dark ink label.
- Color is never the sole differentiator: collections read by icon + name +
  color together, so the palette stays usable in color-blind vision.

See the living brand guide (published Artifact, "Quips Brand Guide") for the
full swatch set and rules.

## Generated files (never hand-edit)

`collections/*.html`, `sitemap.xml` and `collections-stats.json` are generated
by `scripts/build-collections.mjs` (run in CI by `.github/workflows/deploy.yml`
after the collections data pull; run locally with `node scripts/build-collections.mjs`).
All three are gitignored. `robots.txt` is static and committed.

`collections-stats.json` holds the dataset totals for the cards at the top of
`collections.html`: `collections`, `quotes`, and a `verification` object
counting the four `verificationStatus` values (`verified`, `attributed`,
`unverified`, `folk-wisdom`). Those statuses live per-quote inside
`collections/<id>.json`, never in the manifest, so the page would otherwise
have to fetch all 80+ files to show one number — hence the build-time tally.
The build fails on an unrecognised status rather than silently dropping a card.
The cards are hidden until the file loads, so a version that predates it (or a
failed fetch) leaves no empty shell.

The deploy workflow (and `serve.sh`) also pull five optional artifacts next to
the index: `recently-added.json`, `on-this-day.json`, `newsletter-picks.json`,
`featured-collections.json`, and `search-index.json`. All five are gitignored,
and a data version that doesn't publish one is **not** a build failure — the
page drops that feature and shows nothing in its place. `search-index.json` is
~1 MB and is fetched only on the first keystroke in the collections search box,
never on page load.

The pulled `collections.json` carries two per-collection dates from
`data.quipsapp.com`: `addedAt` (when the collection was first published, since
data v1.8.0) and `lastUpdated` (its most recent change). The collections page
sorts newest-added first by `addedAt`, falling back to `lastUpdated`. See
`docs/CONSUMING-COLLECTIONS-MANIFEST.md` for the full manifest/feed contract.

`images/quips-press-kit.zip` is generated by `scripts/build-press-kit.mjs`
(also in CI + locally). Its fact-sheet text is extracted from press.html at
build time and its screenshots come from `images/screenshots.json`, so editing
those sources is all that's needed — never hand-edit the zip.

`terms.html` and `privacy.html` are generated by `scripts/build-legal.mjs`
(also in CI + locally; run with `node scripts/build-legal.mjs`) from
`legal/terms.md` and `legal/privacy.md`. Edit the Markdown, not the HTML —
see "Legal documents" below.

## What the deploy publishes (allowlist)

`deploy.yml` builds the Pages artifact with its own `tar` (not
`actions/upload-pages-artifact`, which drops `.well-known/`), and the `tar`
names what it ships: the directories `.well-known collections css go images js
legal quote-unquote save spec`, every root `*.html`, and the root files listed
in the "Archive site (allowlist)" step. Everything else stays in the repo only:
`.data-version`, `.spec-version`, `.gitignore`, `.github/`, `docs/`, `scripts/`, `serve.sh`, and
any dotfile, including one nested inside a published directory (the step fails
the build on that, so a stray `.env` can't go live).

When you add something the live site must serve from the repo root (a new data
file, a new top-level directory), add it to that step, or it will 404. A new
root-level page needs nothing. Nothing may link to `docs/` or `scripts/`; the
app reads `legal/*.md`, `announcements.json` and `faqs.json`
from here, and `spec/` is the public Quote Markup spec.

## Legal documents (Markdown source)

`legal/terms.md` and `legal/privacy.md` are the source of truth for the
Terms and Privacy Policy. They're Markdown for two reasons: they stay
human-readable/diffable as a source, and the same file is fetched and
rendered natively by the iOS app — at `https://quipsapp.com/legal/terms.md`
and `/legal/privacy.md` — instead of showing a WebView (mirrors the existing
pattern of the app fetching `announcements.json`/`faqs.json` directly from
this repo).

`scripts/build-legal.mjs` converts each file to HTML at build time, using a
small hand-rolled, zero-dependency parser (matches the no-npm-deps
convention of `build-collections.mjs`/`build-press-kit.mjs`). It only
supports the subset these documents actually need — keep new edits inside
this subset so both the website and the app's native Markdown renderer
display them identically:

- `#` / `##` / `###` — headings. Add an explicit anchor with
  `## Heading {#custom-id}` (needed for the Privacy Policy's
  `#website-newsletter` cross-reference); there's no auto-slug fallback.
- Blank-line-separated paragraphs. A single `\n` inside one becomes `<br>`.
- `- item` / `1. item` — flat (non-nested) unordered/ordered lists only.
- `> line` — blockquote; renders as the "In simple terms" summary-box
  callout on the website. A bare `>` line is a blank line *inside* the
  quote (needed to separate the lead-in paragraph, the list, and the
  closing "Questions?" line without ending the callout early).
- `**bold**` and `[text](url)` inline. Links to `http(s)://` URLs outside
  `quipsapp.com` automatically get `target="_blank" rel="noopener"`.
- No italics, tables, or nested lists — the docs don't need them; don't add
  syntax to the parser without adding a document that actually uses it.
- Conspicuous disclaimers (e.g. the "AS IS" warranty section) are written
  in literal ALL CAPS in the Markdown itself, not via a CSS class — that
  way the emphasis survives being rendered by the app instead of a browser.
