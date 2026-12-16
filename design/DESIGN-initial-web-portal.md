---
uri: synth://root/initial-web-portal
kind: design
status: accepted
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
  home for unknown routes.
* **Waitlist.** One form on `/products`, posting JSON to a Netlify Function. The function validates the email, rejects
  bots, and appends a row (timestamp, email, source page) to a Google Sheet using a service account. Secrets are
  Netlify environment variables, never in the repository.
* **Logo.** One hand-written SVG is the source of truth: an **S built from stacked layers** in three gray tones, calm and
  precise. It has a subtle CSS animation (the layers ease a few pixels apart and settle, slowly, on a loop of
  about 8 seconds) that is switched off under `prefers-reduced-motion` and in all rendered assets. The icon and the name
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
* **Decisions (answered by the operator on 2026-12-16, both at the recommended default).** 1. A plain SPA, not
  prerendered. 2. The visitor supplies the email only; the function adds a timestamp and the source page.
* **Estimated size:** 45 files, 2,600 lines (the lockfile and rendered binary assets not counted).

### Content

All copy comes from the brief with typos fixed.

* **Home:** logo, "Synthecene", "AI accelerating good for the planet", centered horizontally and vertically in the
  space below the navigation.
* **About:** *What we are for*: "We believe that AI has reached a point where it is capable of making a profound
  difference in the quality of life for humans and the health of our planet. The systems and tools we build at
  Synthecene are intended to accelerate research and development in the fields that will bring about a better world."
  *The company*: "Synthecene LLC was founded in 2026."
* **Products:** three cards, then the waitlist.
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

**Style.** White background, off-black text `#1f1f1f`, secondary gray `#595959`, hairline gray `#d9d9d9`; Material 3
components used sparingly and restyled to this palette (text buttons, outlined text field, outlined cards). No colour
accent: the site is gray scale to match the logo. Base size 16 px, content column max 720 px, generous whitespace.

**Navigation** (all pages): left, the icon followed by "Synthecene" (the home link); right, About, Products, Contact.
The item for the current section is bold, and `/products/synthdeck` counts as Products. A one-pixel horizontal rule
separates the navigation from the content. On narrow screens the three links stay visible on one row (no menu); the
icon stays, and the name is kept.

```
┌────────────────────────────────────────────────────────────┐
│ [S] Synthecene                      About  Products  Contact │
├────────────────────────────────────────────────────────────┤
│                           [S]                               │
│                       Synthecene                            │
│         AI accelerating good for the planet                 │
└────────────────────────────────────────────────────────────┘
```

**Waitlist form states:** idle; sending (button disabled with progress text); success ("Thanks, you are on the list."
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
   * `web/src/assets/logo/synthecene-mark.svg`: the layered S (animated source).
   * `web/src/assets/logo/synthecene-mark-static.svg`: the resting frame, no animation, used for renders and as the
     favicon source.
   * `web/logo-preview/index.html`: a throwaway page showing the mark at 16, 32, 64 and 256 px, on white and on dark
     gray, animated and static, with a reduced-motion toggle, for the design-bash. Removed after the logo is approved.
2. **Render assets and site icon.**
   * `web/package.json` (minimal, scripts and dev dependencies only: `@resvg/resvg-js` to rasterize SVG and
     `png-to-ico` to pack the ICO, versions pinned; slice 3 extends this same file with Angular): created in this slice.
   * `web/scripts/render-logo.mjs`: renders the static SVG to `favicon-32.png`, `favicon.ico` (16/32/48),
     `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png` and `social-card.png` (1200x630) in `web/public/`;
     deterministic and re-runnable.
   * `web/public/favicon.svg` (copy of the static mark), `web/public/site.webmanifest`.
3. **Angular portal and waitlist function.**
   * `web/package.json` (extended), `web/angular.json`, `web/tsconfig*.json`: Angular workspace with the Material 3 theme.
   * `web/src/index.html`: title, description, Open Graph tags, icon links.
   * `web/src/main.ts`, `web/src/app/app.config.ts`, `web/src/app/app.routes.ts`: bootstrap and lazy routes.
   * `web/src/app/shell/`: navigation and layout (`aria-current`, bold current item).
   * `web/src/app/logo/logo.component.ts`: inline SVG with the animation and the reduced-motion rule.
   * `web/src/app/pages/{home,about,products,synthdeck,contact,not-found}/`: the six views.
   * `web/src/app/waitlist/waitlist-form.component.ts`, `waitlist.service.ts`: the form and the `fetch` call.
   * `web/src/styles.scss`, `web/src/theme.scss`: palette, type scale, Inter `@font-face`.
   * `web/src/assets/fonts/inter-latin-*.woff2` and its licence file (SIL OFL).
   * `netlify.toml`: `[build] base = "web"`, `command = "npm ci && npm run build"`, `publish = "web/dist/web/browser"`,
     `[functions] directory = "netlify/functions"`, `node_bundler = "esbuild"` (bundles the function and
     `google-auth-library`), `NODE_VERSION = "22"`; domain redirects, the SPA rewrite last, and security headers:
     `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'
     data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`
     (`'unsafe-inline'` only for styles, because Angular Material injects style elements), HSTS, `nosniff`,
     `Referrer-Policy: strict-origin-when-cross-origin`. The function's dependencies live in
     `netlify/functions/package.json`.
   * `netlify/functions/waitlist.ts`, `netlify/functions/lib/validate.ts`, `netlify/functions/lib/sheets.ts`: the
     function, validation, and the Sheets append with a service-account token.
   * `.env.example`: names of the variables only (`GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`,
     `WAITLIST_SHEET_ID`).
   * `README.md` and `design/DESIGN.md` (both written at update-documentation, step 15): `design/DESIGN.md` is the
     index of the project's designs, with one line on what is built and links to `DESIGN-initial-web-portal.md` and
     `what_is_synthecene.md`.

### Waitlist function behaviour

`POST` only (others get 405). JSON body up to 1 KB.

**Request:** `{"email": string, "website": string (honeypot, empty), "source": string (route path such as "/products")}`;
`source` must be one of `/products`, `/products/synthdeck` and is otherwise stored as `unknown`.
**Responses** (JSON `{"ok": boolean, "error"?: string}`, generic messages): 200 success (also the honeypot case);
400 invalid email or malformed body; 403 bad `Origin`; 405 wrong method; 413 body too large; 429 rate limited;
502 the Sheets append failed.

`email` is trimmed and lower-cased, at most 254 characters, and must match
`^[a-z0-9][a-z0-9._+-]*@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$` (ASCII only,
so it cannot start with `=`, `+`, `-` or `@` and holds no quote, space, parenthesis or newline). A hidden `website` field must be empty (honeypot); a filled one gets a normal 200 and no row. The
`Origin` header must be `https://synthecene.ai` or match `^https://deploy-preview-[0-9]+--<site-name>\.netlify\.app$`
(the site name is the `NETLIFY_SITE_NAME` setting, a plain name, not a secret). As defence in depth, any
written cell starting with `=`, `+`, `-` or `@` is prefixed with `'`. Duplicate emails are accepted and appended (no read
access to the sheet is needed). Errors return a generic JSON message; nothing sensitive is logged. Rate limiting is
best effort per instance (a small in-memory window); true limits come from Netlify and Google quotas, which the README
states.

### Tests

* **unit** Waitlist validation: accepts `a@b.co`, rejects `a@b`, `a@@b.co`, empty, 255 characters, and an email with a
  newline.
* **unit** Formula injection: an email value of `=HYPERLINK("http://x")@evil.example` is rejected by the validator
  with status 400, and the cell writer prefixes any value starting with `=`, `+`, `-` or `@` with `'` (fails an
  implementation that only validates the email).
* **unit** Function handler with a mocked Sheets call: `GET` gives 405, an invalid email gives 400 with `ok: false`, an
  oversize body gives 413, a bad `Origin` gives 403, a deploy-preview `Origin` of this site is accepted, another site's
  is not, a filled honeypot
  gives 200 and makes no Sheets call, a valid request makes exactly one append with the timestamp, email and source,
  and a Sheets failure gives 502 with no email in the response or log output.
* **unit** Navigation component: the current route's link is bold and has `aria-current="page"`, and
  `/products/synthdeck` marks Products.
* **unit** Waitlist form: invalid email shows the message and does not call the service; success clears the field;
  failure shows the retry text; messages are in the live region.
* **unit** Logo component: the animation is not applied when `prefers-reduced-motion: reduce` matches.
* **unit** Render script: generates every listed file at the right pixel size, and the same output twice (deterministic).
* **real-packages** `ng build` succeeds with no warnings, the output holds no request to another origin (no CDN, font
  or script host), and the build output size is reported.
* **real-packages** Static check of `netlify.toml`: the SPA rewrite is last, the three alias hosts redirect with 301 and
  keep the path, and the CSP header has no `unsafe-inline` for scripts.
* **real-packages** The built site, served with the `netlify.toml` headers, loads every route with no
  Content-Security-Policy violation in the browser console.
* **real-packages** Headless-browser run against the built site served with the rewrite: every route loads by direct
  URL, an unknown route shows the not-found view, there are no console errors, and the home page is centered.
* **operator** Logo design-bash (step 11) and site design-bash (step 14): the operator approves the rendered logo and
  the site on the running preview.
* **operator** After the operator's one-time Netlify, DNS and Google setup: `http://` and the three alias hosts land on
  `https://synthecene.ai`, and a test sign-up appears in the sheet.

### Operator setup (reverse centaur tasks, not code)

Create the Netlify site and attach the four domains with `synthecene.ai` as primary; point DNS at Netlify; create the
Google Cloud service account and a private sheet shared with it as editor; set the three environment variables in
Netlify. The tasks give each step in order, and pass no secrets through synthdeck.
