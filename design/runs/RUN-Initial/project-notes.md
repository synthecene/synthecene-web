# Project notes: Initial Web Portal

- **Language / frameworks:** none yet (greenfield). Planned: TypeScript, Angular with Angular Material, Netlify (hosting + one function).
- **Source directory:** none. Repository holds `design/DESIGN-initial-web-portal.md` and `design/what_is_synthecene.md`, `.gitignore`.
- **Project commands:** no `AGENT.md` or `CLAUDE.md`, so none are known. The design must define build/test/lint commands.
- **Documentation:** the two design files above.

## What exists
A one-page brief for a marketing site for Synthecene: five routes (`/`, `/about`, `/products`, `/products/synthedeck`, `/contact`), a top nav with an S logo, a white Inter-based style, a waitlist form backed by a Netlify function, and four domains that all serve the same site. `what_is_synthecene.md` describes the products (`synth`, `synthdeck`) and services (`datagrid`, `gridfs`, `grid-runner`, `scanner`, `identity`).

## Inconsistencies and gaps in the documents
1. HTTP redirect target is written as `http://synthecene.ai`; it must be `https://synthecene.ai` (HTTPS only).
2. Route `/products/synthedeck` is spelled with an extra "e"; the product is `synthdeck`.
3. Home page says "Sythecene"; product text says "ligth". Typos, to be fixed in copy.
4. Domain layout says all four domains "go to the same place" but does not say whether they redirect to one canonical host or each serve the site.
5. Waitlist: "use a Netlify function" in Page Layout, but Infra allows either a function with a Google service account or an Apps Script endpoint. Unsettled, and it affects security.
6. Products lists three offerings (`synth`, `synthdeck`, `synthecene services`) but only `synthdeck` has a sub-page; the other two have none.
7. The product copy says "synthecene services" while `what_is_synthecene.md` splits services into five named parts. The site copy needs to pick one level of detail.
8. The brief says "Keep this simple" while also asking for a waitlist backend, a logo and four domains; the design must hold to the simple end.
9. The logo is referenced as "(logo-S)" but no logo exists; it is part of this work.
10. A single-page Angular app needs a catch-all rewrite so deep links such as `/about` work on Netlify.
