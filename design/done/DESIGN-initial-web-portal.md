---
uri: synth://root/initial-web-portal
kind: design
status: done
merged_commit: 584b725ec5cd48930b99bb42ec1f42e184c9eb4e
---

# DESIGN: Initial Web Portal

The first web presence for Synthecene: a small single-page Angular Material site on Netlify, a new logo, and a
waitlist. The operator's original brief is kept unchanged in
[DESIGN-initial-web-portal/brief.md](DESIGN-initial-web-portal/brief.md); this document is the design built from it,
the interview (`design/runs/RUN-Initial/interview-notes.md`) and `design/what_is_synthecene.md`. Typos in the brief are
fixed here ("Sythecene" → "Synthecene", "synthedeck" → "synthdeck", "ligth" → "light", `http://` redirect target →
`https://`).

## Part 1: Direction

**Keep it simple.** One Angular app, five routes, static files, one serverless function. No analytics, cookies, third
party scripts or accounts.

```
browser ──► Netlify CDN ──► static Angular build (index.html + hashed JS/CSS + Inter woff2 + logo SVG)
   │                 └──► /.netlify/functions/waitlist ──► Google Sheets API (service account) ──► "Waitlist" sheet
   └─ synthecene.com, www.synthecene.com, www.synthecene.ai ──301──► https://synthecene.ai
```

* **Stack.** TypeScript, Angular (current release) with Angular Material 3, standalone components, the router with
  lazy routes, `ng build` to static files. Inter is bundled locally (woff2, latin subset), never loaded from a CDN. Font
  stack: `Inter, system-ui, -apple-system, Roboto, sans-serif`.
* **Hosting.** Netlify free tier. The canonical host is `https://synthecene.ai`; `www.synthecene.ai`,
  `synthecene.com` and `www.synthecene.com` redirect to it with a 301. HTTPS only: Netlify provisions the
  certificates and redirects HTTP to HTTPS, and a `Strict-Transport-Security` header is sent.
  `deck.synthecene.ai` is out of scope and only noted in the README.
* **Routing.** `/`, `/about`, `/products`, `/products/synthdeck`, `/contact`. Netlify rewrites every other path to
  `/index.html` with status 200 (history-API catch-all), and the app shows a short "page not found" view with a link
  home for unknown routes (marked `noindex`). The soft 404 (status 200) is accepted for this release. The brief's spelling
  `/products/synthedeck` is not redirected (Decision 5).
* **Waitlist.** One form on `/products`, posting JSON to a Netlify Function. The function validates the email, rejects
  bots, and appends a row (timestamp, email, source page) to a Google Sheet using a service account. Secrets are
  Netlify environment variables, never in the repository.
* **Logo.** One hand-written SVG is the source of truth: an **S built from stacked layers** in three gray tones, calm and
  precise. It has a subtle CSS animation: once on load the layers ease a few pixels apart and settle, in 4 seconds or less, then
  rest (this keeps it inside WCAG 2.2.2, which exempts motion of 5 seconds or less); it plays again on hover or keyboard
  focus of the logo. It is switched off under `prefers-reduced-motion` and in all rendered assets (Decision 3). The icon and the name
  "Synthecene" are **separate elements** (icon beside the text in the navigation, icon above the text on the home page).
  Rendered from the resting frame by a committed script: favicon (SVG, 32 PNG, ICO with 16/32/48), Apple touch icon
  180, PWA icons 192 and 512, and a 1200x630 social card.
* **Established approach.** A static SPA on a CDN with a catch-all rewrite is the standard way to host an Angular
  single-page app on Netlify ([Netlify: redirects and rewrites, "history pushstate and single-page apps"](https://docs.netlify.com/routing/redirects/rewrites-proxies/#history-pushstate-and-single-page-apps)),
  and a Netlify Function calling the Google Sheets REST API with a service account follows
  [Netlify Functions](https://docs.netlify.com/functions/overview/) and
  [Google: service accounts with OAuth 2.0](https://developers.google.com/identity/protocols/oauth2/service-account).
  The design follows both. Domain redirects use Netlify's primary-domain setting
  ([Netlify: domain aliases](https://docs.netlify.com/domains-https/custom-domains/)) with explicit `netlify.toml`
  redirects as a backstop. It departs from the standard only by choosing no server-side rendering (Decision 1).
* **Decisions 3 to 5 (answered with the findings approval):** 3. Logo animation: plays once then rests, replays on hover or focus. 4. Home page links to Products. 5. The brief's `/products/synthedeck` spelling is not redirected (operator chose no redirect).
* **Decisions (answered by the operator after the interview, both left at the recommended default).** 1. A plain SPA, not
  prerendered. 2. The visitor supplies the email only; the function adds a timestamp and the source page.
* **Estimated size:** 62 files, 3,400 lines (the lockfile and rendered binary assets not counted).

### Content

All copy comes from the brief with typos fixed.

* **Home:** logo, "Synthecene", "AI accelerating good for the planet", and one plain text link "See our products" to
  `/products`, centered horizontally and vertically in the space below the navigation.
* **About:** *What we are for*: "We believe that AI has reached a point where it is capable of making a profound
  difference in the quality of life for humans and the health of our planet. The systems and tools we build at
  Synthecene are intended to accelerate research and development in the fields that will bring about a better world."
  *The company*: "Synthecene LLC was founded in 2026."
* **Products:** three outlined cards, then the waitlist. Only the synthdeck card has a "Learn more" text link; the synth
  and services cards are plain text with no link or hover effect, so nothing looks clickable that is not.
  * **synth**: "A coding harness that enables humans to bring their taste and expertise to swarms of SoTA agents."
  * **synthdeck**: "A human-centered portal for working with your agent swarms." Links to `/products/synthdeck`.
  * **Synthecene services**: "A collection of services and tools that agents can use to build and collaborate at the
    speed of light while being safe and human centered by design."
  * "Join the waitlist": email field and button. One waitlist for everything. Under the form, one line: "We store your
    email, the time and the page you signed up from, only to tell you when Synthecene products are ready. Write to
    info@synthecene.ai to be removed." The README repeats it.
* **`/products/synthdeck`:** a short page written from `design/what_is_synthecene.md` (what the web console is for:
  structured design interviews, comparison reviews, approvals, reverse centaur tasks, project and roadmap management,
  agent session monitoring, and access to trajectories and ledgers), with the same waitlist form.
* **Contact:** "General contact", `info@synthecene.ai` as a `mailto:` link.

The five named services (datagrid, gridfs, grid-runner, scanner, identity) are not listed on the site in this release:
the services card stays one paragraph, as the brief says.

## Part 2: Problem

Synthecene has no web presence and no logo. The site must say, briefly and clearly, what the company is for and what it
makes, give a way to be told when products are ready, and be cheap and safe to run.

Critical issues:

* **Single-page app on a static host.** Deep links such as `/products/synthdeck` must load directly, so the rewrite is
  mandatory, and the 404 view must be inside the app.
* **The waitlist stores personal data.** Collect only what is needed, state in one line what is stored and why, keep
  the sheet private, prevent spreadsheet formula injection, and never log email addresses.
* **Secrets.** The service-account key can only be created by the operator in Google Cloud. It goes into a Netlify
  environment variable by the operator; it is never in the repository, synthdeck, a prompt or a log. A reverse centaur
  task walks the operator through it.
* **Four domains, one site.** Redirects must be permanent, preserve the path, and never loop.
* **Accessibility.** An animated logo must stop for people who ask for reduced motion; gray-on-white text must meet
  WCAG AA contrast (off-black body text, secondary gray no lighter than `#595959`); the current navigation item is
  bold and also marked with `aria-current="page"`.
* **Logo quality** is subjective, so the logo gets its own interactive design-bash before any asset is rendered.

## Part 3: User Interface

**Style.** White background, off-black text `#1f1f1f`, secondary gray `#595959`, hairline gray `#d9d9d9` (decorative rules only; the email field border is `#595959`, at least 3:1 on white, and the focus indicator is a 2 px off-black outline with 2 px offset on every link, button and field); Material 3
components used sparingly and restyled to this palette (text buttons, outlined text field, outlined cards). No colour
accent: the site is gray scale to match the logo. Base size 16 px, content column max 720 px, generous whitespace.

**Navigation** (all pages): left, the icon followed by "Synthecene" (the home link); right, About, Products, Contact.
The item for the current section is bold, and `/products/synthdeck` counts as Products. A one-pixel horizontal rule
separates the navigation from the content. At 320 CSS px the links wrap to a second row under the icon and name; all three stay visible, no menu, no horizontal
scrolling. Each page has a `main` landmark and one `h1`; after a route change focus moves to the `h1` and the page title is updated.

```
┌────────────────────────────────────────────────────────────┐
│ [S] Synthecene                      About  Products  Contact │
├────────────────────────────────────────────────────────────┤
│                           [S]                               │
│                       Synthecene                            │
│         AI accelerating good for the planet                 │
└────────────────────────────────────────────────────────────┘
```

**Waitlist form:** a visible label "Email" that stays visible, `autocomplete="email"`, `type="email"`; the invalid state
sets `aria-invalid="true"` and links the message with `aria-describedby`. **States:** idle; sending (button disabled with progress text); success ("Thanks, you are on the list."
and the field cleared); invalid email (inline message, field focused); failure ("Something went wrong. Please try again
or write to info@synthecene.ai."). Messages are in an `aria-live` region.

**Page title and description** are set per route; Open Graph tags use the social card.

## Part 4: Alternatives

The design follows the established approach. Decisions 1 and 2 are answered; chosen options come first. The operator
chose the Function plus Google Sheet, redirects to `synthecene.ai`, and one waitlist with three cards in the interview
on 2026-12-15 (kept in `design/runs/RUN-Initial/interview-notes.md`).

| Alternative | What it would give us | Why it was not selected |
|---|---|---|
| **Plain static SPA** (chosen, Decision 1) | Matches the brief ("single-page app"); the simplest build; one rewrite rule | First paint is blank without JavaScript; fine for a five-page company site but weaker for link previews (covered by static Open Graph tags in `index.html`) |
| Prerender the five routes at build time | Real HTML per route for crawlers and no-JS readers | Adds build configuration and per-route output; not asked for |
| **Waitlist stores email only** (chosen, Decision 2) | Smallest personal-data footprint | No name or interest, so follow-up is less targeted |
| Email plus optional "what are you interested in" | Tells us which product people want | An extra field and more data to protect; the products can be asked later by email |
| Netlify Forms | No Google setup | Rejected by the operator in the interview; free tier limits and data stays in Netlify |
| Apps Script `doPost` | No Google Cloud project | Rejected by the operator in the interview; weaker validation and rate limiting |

## Part 5: Files and Tests

### Slices

The work is built in three slices, each its own coding step; the logo gets a design-bash between slices 1 and 2, and
the whole site gets one after slice 3.

1. **Logo prototype.** The logo lives with the site.
   * `web/public/logo/synthecene-mark.svg`: the layered S (animated source).
   * `web/public/logo/synthecene-mark-static.svg`: the resting frame, no animation, used for renders and as the
     favicon source.
   * `web/logo-preview/index.html` (removed in slice 2 once the logo is approved): a throwaway page showing the mark at 16, 32, 64 and 256 px, on white and on dark
     gray, animated and static, with a reduced-motion toggle, for the design-bash. Removed after the logo is approved.
2. **Render assets and site icon.**
   * `web/package.json` (minimal; slice 3 scaffolds the Angular workspace first and merges these scripts and dev
     dependencies into the generated file): `@resvg/resvg-js` to rasterize SVG and `png-to-ico` to pack the ICO, versions
     pinned. `.nvmrc` holds `22` (the README tells a developer to use it).
   * `web/scripts/render-logo.mjs`: renders the static SVG (text in the social card is drawn with the committed Inter file loaded into resvg, system fonts off, so the output is deterministic) to `favicon-32.png`, `favicon.ico` (16/32/48),
     `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png` and `social-card.png` (1200x630) in `web/public/`;
     deterministic and re-runnable.
   * `web/public/favicon.svg` (copy of the static mark), `web/public/site.webmanifest` (`name` and `short_name`
     "Synthecene", `theme_color` and `background_color` `#ffffff`, the 192 and 512 icons, `display` `browser`).
3. **Angular portal and waitlist function.**
   * `web/package.json` (extended), `web/angular.json`, `web/tsconfig*.json`: Angular workspace with the Material 3 theme.
   * `web/src/index.html`: title, description, Open Graph tags, icon links.
   * `web/src/main.ts`, `web/src/app/app.config.ts`, `web/src/app/app.routes.ts`: bootstrap and lazy routes.
   * `web/src/app/shell/`: navigation and layout (`aria-current`, bold current item).
   * `web/src/app/logo/logo.component.ts`: inline SVG with the animation and the reduced-motion rule; a test compares its
     markup with `web/public/logo/synthecene-mark.svg` so the two cannot drift.
   * `web/src/app/pages/{home,about,products,synthdeck,contact,not-found}/`: the six views.
   * `web/src/app/waitlist/waitlist-form.component.ts`, `waitlist.service.ts`: the form and the `fetch` call.
   * `web/src/styles.scss`, `web/src/theme.scss`: palette, type scale, Inter `@font-face`.
   * `web/public/fonts/inter-latin-400-normal.woff2`, `inter-latin-600-normal.woff2` and `LICENSE.txt` (SIL OFL), copied
     from `@fontsource/inter` at a pinned version (the build uses the copies; the package is a dev dependency only).
     `angular.json` serves `web/public/` as the single static root, sets `optimization.styles.inlineCritical` and
     `optimization.fonts.inline` to false (so no inline `onload` handler or cross-origin font fetch breaks the CSP), and
     the unit test runner is the Angular default of the pinned release.
   * `netlify.toml`, with no `base` (every path is relative to the repository root, per
     [Netlify file-based configuration](https://docs.netlify.com/configure-builds/file-based-configuration/)):
     `command = "npm ci && cd web && npm ci && npm run build"`, `publish = "web/dist/web/browser"`,
     `[functions] directory = "netlify/functions"` with `node_bundler = "esbuild"`, `NODE_VERSION = "22"`. Redirects are
     host-specific (`https://www.synthecene.ai/*`, `https://synthecene.com/*`, `https://www.synthecene.com/*` to
     `https://synthecene.ai/:splat`, 301, `force = true`), then the SPA rewrite last. Headers: `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'
     'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors
     'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests` (`'unsafe-inline'` only for styles, because
     Angular Material injects style elements), `Strict-Transport-Security: max-age=31536000` (no `includeSubDomains`
     until the `deck.synthecene.ai` plan is known, no `preload`), `X-Content-Type-Options: nosniff`,
     `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
     No CORS headers (the form is same-origin). Components may not use `innerHTML`, `bypassSecurityTrust*` or dynamic URL
     bindings (a lint rule).
   * Root `package.json` and lockfile: `google-auth-library`, `esbuild`, `netlify-cli` (dev, for `netlify dev`), the
     function unit-test script. `netlify/functions/tsconfig.json`.
   * `netlify/functions/waitlist.ts`, `netlify/functions/lib/validate.ts`, `netlify/functions/lib/sheets.ts`: the
     function, validation, and the Sheets append with a service-account token.
   * `.env.example`: names of the variables only (`GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`,
     `WAITLIST_SHEET_ID`, `NETLIFY_SITE_NAME`).
   * Test tooling (pinned dev dependencies): Playwright for the browser checks; `web/scripts/serve-dist.mjs` serves the
     built site applying the `netlify.toml` headers and rewrites; `web/scripts/check-netlify-toml.mjs` is the static
     check; spec files sit beside each source file.
   * `README.md` (also: Node 22 via `.nvmrc`, the sheet is private and who can open it, the single-notification use,
     hosting providers keep request logs, removal by the operator on request within 14 days, key rotation steps, rate and
     quota limits) and `design/DESIGN.md` (both written at update-documentation, step 15): `design/DESIGN.md` is the
     index of the project's designs, with one line on what is built and links to `DESIGN-initial-web-portal.md` and
     `what_is_synthecene.md`.

### Waitlist function behaviour

`POST` only, `Content-Type: application/json`, Netlify Functions v2 (`Request` and `Response`). The body is read as
text and its byte length checked (1 KB limit, 413) before `JSON.parse` in a try/catch; every field must be a string
(otherwise 400).

**Request:** `{"email": string, "website": string (honeypot, empty), "source": string (route path such as "/products")}`;
`source` must be one of `/products`, `/products/synthdeck` and is otherwise stored as `unknown`.
**Responses** (JSON `{"ok": boolean, "error"?: string}`, generic messages): 200 success (also the honeypot case);
400 invalid email or malformed body or wrong content type; 403 missing or bad `Origin`; 405 wrong method; 413 body too
large; 429 rate limited; 502 the Sheets append failed.

`email` is trimmed and lower-cased, at most 254 characters, and must match
`^[a-z0-9][a-z0-9._+-]*@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$` (ASCII only,
so it cannot start with `=`, `+`, `-` or `@` and holds no quote, space, parenthesis or newline). A filled honeypot
`website` gets a normal 200 and no row. The `Origin` header is required: it must be `https://synthecene.ai`, or match
`^https://deploy-preview-[0-9]+--<site>\.netlify\.app$` where `<site>` is the regex-escaped `NETLIFY_SITE_NAME` (when it
is unset only the production origin is accepted), or `http://localhost:8888` when `NETLIFY_DEV=true`.

**Sheets append:** `spreadsheets.values.append` on range `Waitlist!A:C`, `valueInputOption=RAW`,
`insertDataOption=INSERT_ROWS`, OAuth scope `https://www.googleapis.com/auth/spreadsheets`; columns `timestamp` (ISO 8601
UTC), `email`, `source`; the operator creates the tab and a header row. `GOOGLE_PRIVATE_KEY` has its `\n` sequences
replaced by newlines. Because RAW stores values literally, no apostrophe prefix is applied: the validated email, the
fixed `source` list and the server timestamp cannot start with a formula character. Duplicates are accepted and appended.

**Limits and logging.** Rate limit: Netlify's function `config.rateLimit` per IP, plus a small in-memory window of 5
requests per 10 minutes per `x-nf-client-connection-ip` (a courtesy only, as it resets with each instance); a bot burst
can still use up the Sheets quota, and then sign-ups get 502 with the retry text, which is accepted for this release.
Errors return generic messages. On a Sheets failure only the fixed code `sheets_error` and the HTTP status are logged,
never the error object, message, email or any key material.

**Secrets.** The three secret variables are scoped to the Production context and the Functions runtime only (not to
builds or deploy previews); previews use no sheet. The service account holds no other IAM role and the sheet is shared
only with it. The README holds the key-rotation steps. `npm ci` runs with the committed lockfile and `npm audit` is part
of the build check.

### Tests

* **unit** Waitlist validation: accepts `a@b.co`, rejects `a@b`, `a@@b.co`, empty, 255 characters, and an email with a
  newline.
* **unit** Formula injection: an email value of `=HYPERLINK("http://x")@evil.example` is rejected by the validator
  with status 400, and a `source` outside the allowed list is stored as `unknown` (fails an implementation that only
  trims the email).
* **unit** Sheets request: the append call carries `valueInputOption=RAW`, `insertDataOption=INSERT_ROWS` and range
  `Waitlist!A:C`, with the row `[timestamp, email, source]`.
* **unit** Logging: a Sheets failure whose error text contains a fake private key and the email produces no log output
  holding either, only `sheets_error` and the status.
* **unit** Function handler with a mocked Sheets call: `GET` gives 405, an invalid email gives 400 with `ok: false`, an
  oversize body gives 413 (also when `Content-Length` is absent), a non-JSON content type or a non-string field gives
  400, a missing or bad `Origin` gives 403, the sixth request in 10 minutes from one IP gives 429, a deploy-preview `Origin` of this site is accepted, another site's
  is not, a filled honeypot
  gives 200 and makes no Sheets call, a valid request makes exactly one append with the timestamp, email and source,
  and a Sheets failure gives 502 with no email in the response or log output.
* **unit** Navigation component: the current route's link is bold and has `aria-current="page"`, and
  `/products/synthdeck` marks Products.
* **unit** Waitlist form: invalid email shows the message, sets `aria-invalid` and `aria-describedby`, and does not call
  the service; the sending state disables the button; success clears the field; failure shows the retry text; messages
  are in the live region; the field has a visible label and `autocomplete="email"`; the privacy line is shown under the
  form on `/products` and `/products/synthdeck`.
* **unit** Logo component: the animation is not applied when `prefers-reduced-motion: reduce` matches; it runs for 4
  seconds or less; its inline markup equals the SVG file.
* **unit** Pages: each route sets its own title and description; Contact has the `mailto:` link; the not-found view has
  `noindex`; after a route change focus is on the new `h1`.
* **unit** Render script: generates every listed file at the right pixel size, and the same output twice (deterministic).
* **real-packages** `ng build` succeeds with no warnings, the output holds no request to another origin (no CDN, font
  or script host), and the build output size is reported.
* **real-packages** Static check of `netlify.toml`: the SPA rewrite is last, the three alias hosts redirect with 301,
  `force = true` and keep the path, every header listed above is present with
  the stated value, and the CSP has no `unsafe-inline` for scripts.
* **real-packages** The built site, served with the `netlify.toml` headers, loads every route with no
  Content-Security-Policy violation in the browser console.
* **real-packages** Headless-browser run against the built site served with the rewrite: every route loads by direct
  URL, an unknown route shows the not-found view, there are no console errors, the home page is centered, and at a
  320 px viewport there is no horizontal scroll and all three navigation links are visible.
* **operator** Logo design-bash (step 11) and site design-bash (step 14): the operator approves the rendered logo and
  the site on the running preview.
* **operator** After the operator's one-time Netlify, DNS and Google setup: `http://` and the three alias hosts land on
  `https://synthecene.ai`, and a test sign-up appears in the sheet.

### Operator setup (reverse centaur tasks, not code)

Create the Netlify site and attach the four domains with `synthecene.ai` as primary (the operator controls DNS for both
`synthecene.ai` and `synthecene.com`); point DNS at Netlify; create the Google Cloud service account (no other role) and a
private sheet with a `Waitlist` tab and a header row, shared with it as editor; set the four environment variables
(`GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `WAITLIST_SHEET_ID`, `NETLIFY_SITE_NAME`) in Netlify, scoped as
above; then check that a deploy preview serves the site and that `GET /.netlify/functions/waitlist` answers 405. The tasks give each step in order, and pass no secrets through synthdeck.

## Revision 2026-12-16: operator-supplied logo

After three evolution rounds the operator stopped the evolutionary-design step ("we're not making any progress") and
supplied their own logo, `design/synthecene-logo-31.jpeg`: an isometric slice of landscape, a gold mountain above a
green and teal river valley, whose layers and river form an S, in full colour. This **supersedes** the logo parts above
(Part 1 Logo, slices 1 and 2, the logo-animation Decision 3, and the gray-only palette):

* **Source of truth** is that image, not an SVG. `web/scripts/render-logo.mjs` converts it to a transparent PNG
  (flood fill from the edges plus soft-edge unmixing) and renders `favicon.ico` (16, 32, 48), `favicon-32.png`, 64,
  `apple-touch-icon.png` (180, on white), 192, 512 and a 1200x630 `social-card.png` into `web/public/`, using the headless
  Chromium that Playwright installs (no image library is needed; `CHROME_PATH` overrides). The transparent logo is
  `web/public/logo/synthecene-logo.png` (square, 1024 px) and `synthecene-logo-full.png` (2048 px, original framing).
  The render dependency in slice 2 is therefore Chromium, not `@resvg/resvg-js` and `png-to-ico` (the ICO is packed in
  the script).
* **No animation**: a raster logo has none. Decision 3 (play once, then rest) falls away, and with it the logo
  component's inline SVG, reduced-motion rule and the test that compares markup with an SVG file.
* **Colour**: the logo is the site's only colour. The site stays white with off-black and gray text; whether it takes
  one accent from the logo's teal or green is left to the site design-bash. The WCAG contrast rules in Part 2 still hold.
* **The logo in the navigation** is the PNG at 28 px beside "Synthecene" (alt text empty, as the name is next to it); on
  the home page it is shown large above the name.
* The logo evolution rounds are kept in `design/runs/RUN-Initial/evolve-logo/` as the record of the experiment.

## Revision 2026-12-16 (b): the site design-bash

The operator chose the look by evolution (two rounds, winner "G · Hairline") and then refined the running site through
an item list (17 items, all done). The built site differs from Parts 1 to 5 as follows; **where this section and an
earlier one disagree, this one wins**.

* **Pages.** The `/products/synthdeck` page is dropped, with its route, its "Learn more" link and its test. That path now
  shows the not-found view. Products is the word "Coming soon", centred, with much space above and below, then the
  waitlist form. The product cards (synth, synthdeck, Synthecene services) are no longer shown. The About page is a
  borderless two-column table (rows "What we are for" and "The company"); Contact is the same kind of table (one row,
  "General contact", with the mail link). Both stack to one column below 600 px. The home page has the large logo, the
  name, the tagline and a bordered button "See our products" to `/products`.
* **Headings.** About, Products and Contact keep their `h1` for screen readers and for focus after navigation, but it is
  hidden visually (the `sr-only` class). Home still shows "Synthecene" as its `h1`. The waitlist form has no visible
  heading; its accessible name is "Join the waitlist".
* **Type.** Inter only (400 and 600). The serif headings of the candidate variants were removed. Space Mono is bundled
  (`web/public/fonts/`) for product titles that no longer show; the file can be deleted if the cards do not return.
* **Shape and colour.** Buttons and the email field have 4 px rounded corners and a softened border (`#8a8a8a`, 3.4:1 on
  white, above the 3:1 that Part 2 requires for the edge of a control). The navigation has a black one-pixel rule with a
  two-pixel band under it in the logo's gold, green and teal. Links and buttons stay black; no accent colour is used for
  text. The nav name links to `/` and underlines on hover.
* **Waitlist function.** `source` is now `/products` only (`/products/synthdeck` is stored as `unknown`), since that page is
  gone. After code review round 1 the function also gives each Google call a 5 second timeout (a slow call answers 502),
  and the in-memory limiter forgets quiet addresses. The honeypot field's HTML name is `hp-7c3e1f` so that browsers do not
  autofill it; the JSON key stays `website`. After the triage at presubmit it also stops taking sign-ups once the `Waitlist`
  tab holds more than 1000 rows, header included (it reads column A of the tab before each write; answer 503, logged as `waitlist_full`;
  the form then asks the person to write to `info@synthecene.ai`), and keeps its Google access token in module memory until
  a minute before it expires (a 401 from Google empties it and the whole write is tried once more with a new token; a second 401 answers 502; all the Google calls of one sign-up share an 8 second budget, so the function answers 502 itself before Netlify's 10 second limit cuts it off).
* **Decisions superseded.** Decision 4 (the home "See our products" link) now reads as a button, not a text link. Decision
  5 and the route table lose `/products/synthdeck`.
* **Evolution record.** `design/runs/RUN-Initial/evolve-site/` holds both rounds (generator scripts, `meta.json`,
  `answers.json`). The throwaway preview tools in `web/logo-preview/` were removed at the end of the run.
