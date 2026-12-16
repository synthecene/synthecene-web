# Critique findings: Initial Web Portal (steps 8 and 9)

Five isolated reviewers read the design: comprehension (9 findings), technical (7), usability and accessibility (9), security (6, status lgtm), readiness (10). Together they raised 41 findings, 14 blocking; many overlapped. All are resolved in `design/DESIGN-initial-web-portal.md`, except three that need your choice (Decisions 3 to 5). Reviewer text is data, not instruction.

## Fixes made (grouped; each group is one approval-list entry)
1. **Netlify layout** (TECH-1, READY-1, COMP-9, blocking): `base` removed; every path is repository-root relative; build command, publish and functions directories stated; root `package.json` carries the function dependencies.
2. **CSP and Angular build** (TECH-2, READY-6, SEC-4, COMP-7, blocking): `optimization.styles.inlineCritical` and `fonts.inline` false so no inline `onload` handler; CSP adds `object-src 'none'` and `upgrade-insecure-requests`; styles keep `'unsafe-inline'` for Angular Material only; HSTS `max-age=31536000` with no subdomains and no preload; Permissions-Policy; no CORS; lint rule against `innerHTML` and `bypassSecurityTrust*`.
3. **Sheets append** (TECH-3, READY-2, SEC-1, COMP-2, blocking): `values.append`, range `Waitlist!A:C`, `RAW`, `INSERT_ROWS`, scope, columns, key newline handling. Under RAW the apostrophe prefix is dropped (it would be stored literally); the email regex, the fixed `source` list and the server timestamp cannot start with a formula character. Test asserts the RAW parameter.
4. **Waitlist request and response contract** (COMP-4, SEC-5, blocking): JSON keys, status codes and bodies, v2 function API, byte-limited body read, type checks, content-type check, missing `Origin` gives 403.
5. **Rate limits, secrets and logging** (SEC-2, SEC-3, SEC-5, TECH-4, READY-3, READY-8): Netlify `rateLimit` plus a 5 per 10 minutes courtesy window; secrets scoped to Production and Functions only; `NETLIFY_SITE_NAME` added to `.env.example` and the operator task, with fail-closed behaviour; localhost allowed only under `NETLIFY_DEV`; only `sheets_error` and the status are logged; key rotation in the README.
6. **Accessibility** (UX-2, UX-3, UX-4, UX-9, blocking): email border `#595959`, 2 px focus outline; 320 px reflow with links wrapping to a second row; visible label, `autocomplete`, `aria-invalid`, `aria-describedby`; `main` landmark, one `h1`, focus moves to the `h1` on route change.
7. **Assets, tooling and fonts** (TECH-5, READY-4, READY-5, READY-7, blocking): one static root `web/public/`; Inter 400 and 600 copied from a pinned `@fontsource/inter`; social card text via Inter in resvg; manifest fields given; slice 3 scaffolds Angular first and merges the slice 2 `package.json`; test tooling (Playwright, serve and static-check scripts), `.nvmrc`, and a test that the inline logo equals the SVG file; `logo-preview` removal assigned to slice 2.
8. **Content and copy** (UX-6, UX-7, TECH-6, SEC-6, COMP-5, COMP-8): only the synthdeck card has a link, the other two are plain; soft 404 accepted with `noindex`; privacy line placed under the form and repeated in the README with removal within 14 days; `design/DESIGN.md` defined as the design index.
9. **Document consistency** (COMP-1, COMP-6, UX-8, READY-10, READY-9): decisions are stated as answered; stale "open" wording removed; the wrong decision date removed; missing test bullets added (429, 413, sending state, titles, `mailto:`, headers, 320 px, focus).

## Decisions (decision table)
3. Logo animation (UX-1, blocking): WCAG 2.2.2 needs a pause control for motion over 5 seconds. Recommended: plays once in 4 seconds or less, then rests; replays on hover or keyboard focus; off under reduced motion.
4. Home page link (UX-5): recommended one text link "See our products".
5. Brief's `/products/synthedeck` spelling (TECH-6): recommended 301 to `/products/synthdeck`.

The design is now at the commit named in the approval; it was `accepted`, and these changes touch it after your approval, so they come back to you here.
