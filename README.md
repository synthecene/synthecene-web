# Synthecene web

The public site for Synthecene (`synthecene.ai`): a small single-page Angular Material app on Netlify, with one
Netlify Function that stores waitlist emails in a private Google Sheet.

* Design: [design/done/DESIGN-initial-web-portal.md](design/done/DESIGN-initial-web-portal.md) (start with its last revision
  sections: the built site differs from Part 1 in places).
* Background on the products: [design/what_is_synthecene.md](design/what_is_synthecene.md).

## What is here

| Path | What |
|---|---|
| `web/` | The Angular 22 app (standalone components, Angular Material 3, no analytics, no third-party scripts). |
| `web/public/` | Static files: the logo and icons, Inter and Space Mono (bundled locally, SIL OFL), `site.webmanifest`. |
| `netlify/functions/waitlist.mts` | The waitlist function (Functions v2). Logic and tests are in `netlify/functions/lib/`. |
| `netlify.toml` | Build, host redirects, the single-page-app rewrite, security headers. |
| `design/` | Designs, the run record of how this was built (`design/runs/`), and the experimental talent document. |

The site has four views: Home (`/`), About (`/about`), Products (`/products`, "Coming soon" and the waitlist form) and
Contact (`/contact`). Every other path shows a not-found view. The mail address is `info@synthecene.ai`.

## Develop

Node 22 (`nvm use`, from `.nvmrc`).

```bash
npm ci && (cd web && npm ci)      # root: the function's tooling; web: the app
cd web
npm start                         # dev server on :4200 (the waitlist call fails here: no function)
npm test                          # unit tests (Vitest through ng test)
npm run build                     # production build into web/dist/web/browser
npm run lint                      # repository rules: no innerHTML, bypassSecurityTrust*, document.write
npm run check:netlify             # static check of netlify.toml against the design
npm run check:browser             # headless-Chromium check of the built site (run the build first)
npm run test:scripts              # the logo render script
cd .. && npm test && npm run typecheck   # the function: tests and tsc
```

`check:browser` and `render-logo` use the headless Chromium that Playwright installs
(`npx playwright install chromium`); set `CHROME_PATH` to use another one. `npm run serve:dist [port|socket]` serves the
build with the `netlify.toml` headers and redirects, and a stub for the function that always answers success.

### The logo

The source of truth is `design/synthecene-logo-31.jpeg`. `npm run render-logo` (in `web/`) makes the transparent PNG
and the icons in `web/public/`. Commit the results; the build does not run it.

## Deploy (Netlify, free tier)

The full, step-by-step instructions, including the Google Sheet and the domains, are in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). A summary:

One-time setup by a person, in Netlify and at the DNS host. No step needs a secret in this repository.

1. Create the site from this repository. `netlify.toml` holds the build command and publish directory.
2. Domains: add `synthecene.ai` as the primary domain, and `www.synthecene.ai`, `synthecene.com` and `www.synthecene.com`
   as aliases. Point DNS for both `.ai` and `.com` at Netlify, and enable HTTPS (Let's Encrypt). The redirects in
   `netlify.toml` send the three aliases to `https://synthecene.ai`, keeping the path.
3. Google: create a service account (no project role), a private Google Sheet with a tab named `Waitlist`, and share
   the sheet with the service account's address as Editor. Columns are `A` time (ISO 8601), `B` email, `C` source page.
   Put a header row in the first row; the function appends below it.
4. In Netlify set these variables, all scoped to the Functions runtime (never Builds): `GOOGLE_SERVICE_ACCOUNT_EMAIL`,
   `GOOGLE_PRIVATE_KEY` and `WAITLIST_SHEET_ID` in the Production context only (never Deploy Previews), and
   `NETLIFY_SITE_NAME` (the site's Netlify name) in all contexts, which lets the function accept requests from deploy
   previews. See `.env.example`.
5. Check a deploy preview: the site loads on every route by direct URL, and
   `GET /.netlify/functions/waitlist` answers `405`.

   Deploy previews have no Google credentials on purpose, so the waitlist form on a preview answers `502` (`403` if
   `NETLIFY_SITE_NAME` is not set for previews) and stores nothing. Test a real sign-up on production only.

## The waitlist

`POST /.netlify/functions/waitlist` with JSON `{"email", "website", "source"}`. `website` is a hidden honeypot field that
people leave empty. Answers: `200` stored, `400` bad input, `403` wrong origin, `405` wrong method, `413` body too large,
`429` too many requests, `503` the sheet holds more than 1000 rows (the list is full), `502` Google refused. The function checks the `Origin` header (the production site, deploy
previews of this site, and `localhost:8888` only under `netlify dev`).

* **What is stored:** the email (lower-cased), the time and the page the form was on. Nothing else, in the sheet or in
  logs (only the status of a failed Google call is logged).
* **Use:** to tell the person when Synthecene products are ready, in one notice. Anyone who writes to
  `info@synthecene.ai` is removed from the sheet; do it within 14 days. Keep the sheet private to the people who send
  the notice.
* **Limits:** the list stops once the `Waitlist` tab holds more than 1000 rows, header included (`MAX_ROWS` in
  `netlify/functions/lib/sheets.ts`): the function reads the first 1001 cells of column A before each write and answers
  `503` when the 1001st is filled, so the last sign-up stored makes row 1001. The check is best effort: sign-ups that
  arrive together can pass it together. The page then tells the person to write to `info@synthecene.ai`. Netlify's rate limit (10 requests per minute per address) plus 5 per 10 minutes per address in the
  function's memory (best effort, since function instances come and go). The Sheets API allows about 60 writes per
  minute on a normal quota, far above what the limits above let through.
* **Rotating the key:** create a new key for the service account in Google, update `GOOGLE_PRIVATE_KEY` in Netlify,
  trigger a deploy, test with a real sign-up, then delete the old key in Google.

## Not in scope

`deck.synthecene.ai`, the analytics of the site (there are none), and any product page: the `synthdeck` page was
dropped in the site design-bash.
