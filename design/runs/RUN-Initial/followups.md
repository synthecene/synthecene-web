# Follow-ups, run Initial

Each entry has `item:` empty until filed, or `none: fixed in this run` once fixed here.

1. BUG, honeypot input named `website` can be autofilled, turning a real sign-up into a silent bot answer. item: none: fixed in this run
2. BUG, `serve-dist.mjs` crashes on a malformed URL escape and gives no hint when `dist` is missing. item: none: fixed in this run
3. BUG, focus moves to the h1 on every NavigationEnd, including same-page navigations; timeout not cleared. item: none: fixed in this run
4. BUG, `browser-check.mjs` fetches the host redirect and never asserts it. item: none: fixed in this run
5. BUG, `web/tsconfig.json` has no `strict` or `strictTemplates`. item: none: fixed in this run
6. BUG, the two Google calls in `sheets.ts` have no timeout. item: none: fixed in this run
7. BUG, rate limiter map never drops keys. item: none: fixed in this run
8. BUG, README does not say deploy previews cannot store sign-ups (no credentials, answer 502). item: none: fixed in this run
9. BUG, `ALLOWED_SOURCES` still lists `/products/synthdeck`. item: none: fixed in this run
10. BUG, `@fontsource/*` devDependencies are unused. item: none: fixed in this run
11. FEAT, durable rate limiting for the waitlist (shared store or proof of work) if abuse appears. disposition: fix in this run; triaged: yes; item: none: fixed in this run (fb2c383). Operator note: simple fix, cut off sign-ups at 1000 rows in the sheet; done as a 503 when the sheet holds more than 1000 rows
12. FEAT, cache the Google access token in module scope. disposition: fix in this run; triaged: yes; item: none: fixed in this run (fb2c383)
13. FEAT, run lint, unit tests and the netlify.toml check in CI or before the build. disposition: none; triaged: yes; item: none: covered by design/FEAT-ci-pipeline.md
14. FEAT, a test that the client and server email patterns stay identical, or one shared module. disposition: fix in this run; triaged: yes; item: none: fixed in this run (fb2c383), as a test that the two patterns are the same source text
15. FEAT, widen `check-netlify-toml.mjs` (build command, cache headers, NODE_VERSION against .nvmrc) and harden `toml-lite`. disposition: none; triaged: yes; item: none: covered by design/FEAT-netlify-config-as-code.md
16. FEAT, render-logo test: load Inter before drawing the social card so the output does not depend on the machine; check pixels (transparency), not only sizes. disposition: fix in this run; triaged: yes; item: none: fixed in this run (fb2c383), Inter is bundled into the render page and pixels are checked
17. FEAT, deploy preview sign-ups: accept preview origins only when credentials are present, or document. disposition: none; triaged: yes; item: none: documented in docs/DEPLOYMENT.md and the README (accepted default)
18. FEAT, check on a real deploy that `npm ci` works with the esbuild install-scripts warning, and that the ICO's third entry matches `sizes="48x48"`. disposition: none; triaged: yes; item: none: covered by design/FEAT-post-deploy-smoke-test.md (accepted default)
19. BUG, the synthdeck task plan went stale from step 9 to step 18 with no mechanical check (and the item-list subscription and states of the design-bash talent were not followed). Filed as `design/BUG-synth-plan-report-not-enforced.md` (a bug in the synth skill, to be moved to its repository by the operator). item: design/BUG-synth-plan-report-not-enforced.md
20. BUG, the git protocol never says how a worktree-isolated session reaches main, and the orchestrator asked the operator to run the merge (against the skill's own rule). Filed as `design/BUG-synth-fast-forward-main-unreachable.md` (a bug in the synth skill, to be moved by the operator). item: design/BUG-synth-fast-forward-main-unreachable.md
21. BUG, found by the confirming review of step 18: docs/DEPLOYMENT.md section 2.2 and README Deploy step 5 say a sign-up on a deploy preview answers 502 and that NETLIFY_SITE_NAME lets previews call the function, but the variable is scoped to Production only, so a preview answers 403 at the origin check. Confirmed against origin.ts and handler.ts. item: none: fixed in this run
22. BUG, found by the confirming review of step 18: a Google timeout or network error is logged as `sheets_error 0` (handler.ts), the same code the deployment doc gives for a missing variable. item: none: fixed in this run
23. FEAT, found by the confirming review of step 18: no unit test for the focus-on-path-change rule in web/src/app/app.ts. item: none: fixed in this run
24. BUG, found by the second confirming review of step 18: the test "does not move focus after the page is destroyed" in web/src/app/app.spec.ts cannot fail when the clearTimeout on destroy is removed (the destroyed fixture has no h1 for a late timer to focus). Confirmed by reading it. item: none
25. BUG, found by the second confirming review of step 18: .env.example line 1 says every variable belongs in the Production context, but NETLIFY_SITE_NAME belongs in all contexts (README and docs/DEPLOYMENT.md). Confirmed. item: none
24 and 25 above: fixed in this run (656a426). item: none: fixed in this run
26. nit, found by the third confirming review of step 18: the destroy test in web/src/app/app.spec.ts calls `lookup.mockRestore()` after the assertion, so a failing assertion leaves the spy in place for later tests. A try/finally or `restoreMocks` would remove it. disposition: fix in this run; triaged: yes; item: none: fixed in this run (774a7cd)

Triage asked at step 19 (item 01MA0529Z7YT3RBVK9SA5NFG8B): entries 11 to 18 and 26 are `disposition: unanswered`, `triaged: no`. Entries 13, 15 and 18 match FEAT-ci-pipeline, FEAT-netlify-config-as-code and FEAT-post-deploy-smoke-test; 17 is documented.

Triage answered at step 19 (item 01MA0529Z7YT3RBVK9SA5NFG8B): t11, t12, t14, t16 fix in this run; t13, t15 none; t17, t18 none (accepted default, unreviewed); t26 `defer to a new wave` left at its default, so it is not the operator's yes: `disposition: unanswered`, asked again alone before the merge approval.
27. BUG, found by the review of the triage fixes (step 19): the docs said the cap is "1000 rows" while the code stops at more than 1000 rows (header plus 1000 sign-ups). Confirmed. disposition: fix in this run; triaged: yes; item: none: fixed in this run (wording made one everywhere)
28. BUG, found by the review of the triage fixes (step 19): the email-pattern parity test compared the pattern body but not its flags. Confirmed. disposition: fix in this run; triaged: yes; item: none: fixed in this run
29. FEAT, found by the review of the triage fixes: a 401 from Google empties the token cache but that sign-up still answers 502; retrying once with a fresh token would save it. Not a defect (the request only asked for the cache to be emptied). disposition: fix in this run; triaged: yes; item: none: fixed in this run (af04ce0)
30. FEAT, found by the review of the triage fixes: `waitlist_full` is only a log line, so nobody is told when sign-ups are being refused. A known limit. disposition: none; triaged: yes; item: none: operator: they should not know, the limit is only reached by abuse
31. METHOD, found by the review of the triage fixes: no test checks the real Sheets response at the 1001-row boundary (trailing empty cells omitted, exactly 1001 values). Rests on Google's documented behaviour. disposition: fix in this run; triaged: yes; item: none: fixed in this run (af04ce0) as boundary tests on a model of Google's documented read; not run against a real sheet (no credentials)
32. BUG, found by the confirming review of the review fixes (step 19): two comments in netlify/functions/lib/sheets.ts (above `WaitlistFull` and `appendRow`) say the sheet "already holds MAX_ROWS rows" where the code stops at more than MAX_ROWS rows. Comments only. Confirmed. disposition: fix now (Code Findings round 3); item: none: fixed in this run (af04ce0)
33. BUG, found by the review of the retry (step 19): the cap read asks for Waitlist!A1:A1001; if Google refuses a read past a tab's grid (a new tab has 1000 rows) every sign-up would answer 502. Not confirmed against Google; `Waitlist!A:A` avoids it. disposition: fix now (Code Findings round 4, default); item: none: fixed in this run (b108f39)
34. BUG, found by the review of the retry: docs/DEPLOYMENT.md and the design paragraph do not say the write is tried once more after a 401. Confirmed. disposition: fix now (Code Findings round 4, default); item: none: fixed in this run (b108f39)
35. BUG, found by the review of the retry: no test for a 401 on the append, a 401 from the token endpoint, or that a non-401 error is not retried; the `it.each` title in handler.test.ts misformats. Confirmed. disposition: fix now (Code Findings round 4, default); item: none: fixed in this run (b108f39)
36. BUG, found by the review of the retry: up to six Google calls of 5 s each per request after a retry, against Netlify's 10 s default limit; a shared deadline would bound it. Rare. Confirmed by reading. disposition: unanswered (Code Findings round 4 row left at its default accept open; asked again alone, item 01MA0810190F8K3EED1FKTSV3B); item: none
37. METHOD, found by the review of the retry: the module-level token cache is shared by concurrent requests; a 401 in one empties a fresh token of another (an extra fetch only). item:
38. FEAT, found by the review of the retry: no log marker tells a retried 401 or a token-endpoint 401 apart from a plain one. item:
37 and 38: triage not yet asked; they are asked with the final triage before the merge approval.
