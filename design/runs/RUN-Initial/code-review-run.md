# Code review, run branch worktree-Initial

## Round 1: head 8c5e3b26075d421886c0c367295e40525b0c850d (base 40cd8f7), two isolated reviewers (sonnet)

Both answered `lgtm`, `reviewed_head` the head sent, no blocking finding. The record check found nothing changed by
them. Lockfile contents were excluded from their reading.

### Reviewer 1 (web/src, web/scripts, root files): 7 findings, none blocking

* bc-dead-redirect-check (web/scripts/browser-check.mjs): a fetch for the host redirect is never asserted.
* serve-dist-robustness (web/scripts/serve-dist.mjs): `decodeURIComponent` on a bad escape crashes the server; no
  message if `dist` is missing; the stub accepts any POST.
* app-focus-all-navigations (web/src/app/app.ts): focus moves to the h1 after every navigation, including fragment or
  query changes and re-clicks; the timeout is not cleared on destroy.
* honeypot-autofill (web/src/app/waitlist/waitlist-form.html): the honeypot input is named `website`, a common
  autofill target; a filled one makes a real sign-up look like a bot and is answered with success without being stored.
* email-regex-duplicated: the client and server patterns are copies with no test tying them.
* render-logo-test-env: the test needs Chromium and is not part of `npm test`; the social card font depends on the
  machine.
* check-netlify-coverage: the static check does not cover the build command, cache headers or NODE_VERSION.
* unused-font-deps: `@fontsource/*` devDependencies are not imported (the fonts are committed).

### Reviewer 2 (netlify/functions, web/public, web config): 7 findings, none blocking

* F1 web/tsconfig.json: no `strict` and no `strictTemplates`.
* F2 sheets.ts: no timeout on the two calls to Google.
* F3 ratelimit.ts: the in-memory map never drops keys.
* F4 handler.ts: requests without the client IP header share one key; failed validations count toward the quota.
* F5 origin.ts: previews accepted although they have no credentials, so a preview sign-up answers 502; README does not
  say so.
* F6 web/public: checked, licences and sizes agree; notes on the ICO size declaration and unused images.
* F7 handler.ts: checked against the contract, matches; README "about 60 writes per minute" is a loose figure.

### Decision

Real defects, to be fixed in one fix round: honeypot-autofill, serve-dist-robustness (crash on a bad escape),
app-focus-all-navigations, bc-dead-redirect-check, F1, F2, F3, F5 (document), stale `/products/synthdeck` in the
source allow-list (from followups), unused-font-deps. Not defects (left, noted in followups.md): the duplicated email
pattern, the render test's environment, the netlify check coverage, F4, F6, F7, the stub's success answer.

## Confirming review (after the round 1 fix round)

Reviewer: one isolated sonnet reviewer. Base `8c5e3b26075d421886c0c367295e40525b0c850d`, head sent and reviewed
`08114b4b16857359f0679891a20ba5c9e1ca1ae4` (equal). Record check: branch and worktree unchanged apart from the
orchestrator's own ledger commit. Status `lgtm`, no blocking finding. All ten defects of round 1 reported fixed.

Finding (non-blocking, a real defect, confirmed by the orchestrator against `origin.ts` line 8 to 17 and `handler.ts`
line 41):

* **doc-preview-env-scope** (`docs/DEPLOYMENT.md` section 2.2, and `README.md` Deploy step 5): all four variables, `NETLIFY_SITE_NAME`
  included, are scoped to Production only. On a deploy preview the variable is absent, so the origin check rejects the
  preview origin and the function answers **403**, before the Sheets code that gives 502. The documents say a preview
  answers 502, and that the variable lets previews call the function. Both are wrong. Fix: scope `NETLIFY_SITE_NAME`
  to all contexts (it is not a secret) so that previews pass the origin check and then answer 502 for want of
  credentials, as written; or say previews answer 403 and drop the claim.

Follow-ups of the reviewer (real defects in this change, saved in `followups.md`):

* BUG: a Google timeout or network error logs `sheets_error 0`, the same code the deployment doc gives to a missing
  variable (`handler.ts` log line). Log a distinct code, or add the case to the doc.
* test gap: the new focus rule in `web/src/app/app.ts` has no spec.

Next: the operator is asked (`Code Findings`) whether to fix these now (one more fix round and confirming review) or
to accept them open.

## Second confirming review (fix of the three defects above)

One isolated sonnet reviewer. Base `08114b4b16857359f0679891a20ba5c9e1ca1ae4`, head sent and reviewed
`0a09ba1967062422c33c2d6c9e6ca621cc293586` (equal); record check: worktree unchanged apart from the orchestrator's
ledger commit. Status `lgtm`, no blocking finding. Defects 1 and 2 (preview docs, timeout log code) confirmed fixed;
the first-navigation and query/fragment focus tests were shown to fail on a regression.

* **F1** (`web/src/app/app.spec.ts` 79 to 85, non-blocking, real; confirmed by the orchestrator): the test "does not move
  focus after the page is destroyed" passes with or without the `clearTimeout` on destroy: `fixture.destroy()` removes
  the DOM, so a late timer finds no `main h1`, and `document.body.focus()` does nothing. Fix: spy on
  `document.querySelector` and assert it is never called for `main h1` after destroy.
* **Follow-up BUG** (`.env.example` line 1, confirmed): says to set every variable in the Production context, but
  `NETLIFY_SITE_NAME` now belongs in all contexts. A reader of only that file would get 403 on previews.

## Third confirming review (fix of the two round 2 defects)

One isolated sonnet reviewer. Base `0a09ba1967062422c33c2d6c9e6ca621cc293586`, head sent and reviewed `656a426b6ebbe0b4b99ffebba5d62451d8ecc0bb` (equal to the branch code head; only ledger commits above it). Status `lgtm`, no blocking finding. The destroy test now fails when the `clearTimeout` on destroy is removed (also shown by the orchestrator by removing it); the `.env.example` header matches docs/DEPLOYMENT.md 2.2 and the README. One nit: the spy is not restored if the assertion throws (follow-up 26, not filed).

## Review of the triage fixes (step 19, new code review of fb2c383)

Round 1: one isolated sonnet reviewer, base `f49aca7`, head `fb2c383c376434d7f984a309faa4e3d66c1584b7` (equal to the sent head). Status `lgtm`, no blocking finding; five non-blocking findings:

* **F1** (docs, real): the docs said the cap is 1000 rows, but the code stops at more than 1000 (header plus 1000 sign-ups). Fixed in 2e80630: one wording in README, docs/DEPLOYMENT.md, the design paragraph and the `MAX_ROWS` comment.
* **F2** (not a defect): a 401 from Google empties the cache but that sign-up still answers 502. Follow-up 29.
* **F3** (no fix needed): the cap counts column A only and is not atomic; best effort by design. Now said in the README.
* **F4** (real, small): the email-pattern parity test compared the body, not the flags. Fixed in 2e80630; shown to fail with a flag added on one side.
* **F5** (no fix needed): the title-width check rests on a measured constant (478 px) with a 6 px tolerance; the orchestrator showed it fails with another font.

Reviewer follow-ups: alert when the waitlist is full (30), no real-Sheets boundary test (31). The sandbox placeholder files are not part of the change.

Confirming review of the fixes F1 and F4 (one isolated sonnet reviewer, base `fb2c383`, head sent and reviewed `2e806300d03738283dbab3d7c219e681ff0540c9`; the worktree held only ledger commits above it): `lgtm`, no blocking finding. Both defects confirmed fixed (every mention of the cap matches the code; the pattern test compares flags). One non-blocking defect, real, confirmed by the orchestrator: two comments in `netlify/functions/lib/sheets.ts` (lines 26 and 85) still say "already holds MAX_ROWS rows" where the code stops at more than MAX_ROWS rows. Follow-up 32. The operator is asked (`Code Findings · Round 3`).

## Review of the retry and boundary tests (step 19)

One isolated sonnet reviewer, base `2e80630`, head sent and reviewed `af04ce0c66486b9018dcfeb7619e0f2fe17a5169`; only ledger commits above it. Status `lgtm`, no blocking finding. Non-blocking findings:

* **grid-range** (real risk, not confirmed against Google): the cap read asks for `Waitlist!A1:A1001`. A new sheet's tab has a 1000-row grid. If Google answers a read whose end row is past the grid with 400 instead of clamping it, every sign-up on a fresh tab would answer 502. Reading the whole column (`Waitlist!A:A`) avoids the question; the column cannot grow far past the cap, since the cap stops the writes.
* **retry-docs** (real): docs/DEPLOYMENT.md and the design paragraph do not say the write is tried once more after a 401, and a logged 401 now means two in a row.
* **retry-tests** (real gap): no test for a 401 on the append itself (where "stored once" matters most), none for a 401 from the token endpoint, none that a non-401 error is not retried.
* **test-title** (cosmetic): the `it.each` title `%s answers %i` formats the column array, not the status.
* **deadline** (real, minor, rare): with the retry, one request can make up to six Google calls of 5 s each (30 s) against Netlify's 10 s default limit; a shared overall deadline would bound it.

Reviewer follow-ups: the token cache is shared by concurrent requests (a 401 in one can discard a fresh token of another: only an extra fetch); no log marker tells a retried 401 or a token-endpoint 401 apart.

## Review of the round 4 fixes and the t26 fix (step 19)

One isolated sonnet reviewer, base `af04ce0`, head sent and reviewed `b108f3911d9125723d2d56e5c6da4df3a9191965`; only ledger commits above it. Status `lgtm`, no blocking finding. The whole-column read, the docs about the 401 retry, the new retry tests and the `finally` in the destroy test are confirmed. One non-blocking finding, a document wording gap (follow-up 39): docs/DEPLOYMENT.md's "list is full" bullet does not say the cap counts column A (README and the design paragraph do). Reviewer follow-up: the whole-column read downloads up to 1001 cells per sign-up, a known trade-off (follow-up 40, not a defect). The operator is asked (`Code Findings · Round 5`) and, separately, about the request time limit (follow-up 36).

## Last review (shared time budget), and its confirming review (step 19)

One isolated sonnet reviewer, base `b108f39`, head sent and reviewed `7a2468cc9f950d2f10acffc320222581a5b23baa`; only ledger commits above it. Status `changes-needed`: one blocking finding and one non-blocking.

* **F1, blocking** (documentation, confirmed by the orchestrator): docs/DEPLOYMENT.md said an empty cell inside column A counts and, in the same sentence, that a row with only B and C filled does not. The count is the position of the last filled cell in column A, so a row in the middle with an empty A counts. Reworded.
* **F2** (non-blocking, real): a test title claimed more than the test checks. Narrowed.
* Reviewer follow-up: no test of the handler's "timeout" log path with a real TimeoutError. Added (it fails when the budget check is removed), so it is fixed in this run.

Fix commit `584b725`: the three above. Checks: root 57 tests, typecheck. A confirming review follows.

Confirming review of the last fixes (one isolated sonnet reviewer, base `7a2468c`, head sent and reviewed `584b725ec5cd48930b99bb42ec1f42e184c9eb4e`; only ledger commits above it): `lgtm`, no finding. The column A wording, the test title and the new timeout test are confirmed. Reviewer note, a nit (follow-up 43): the README Answers line, the design paragraph and the `MAX_ROWS` comment say "rows" while docs/DEPLOYMENT.md says "values in column A"; they agree for a normal sheet.
