# Documentation (step 17), run Initial

Written by the orchestrator directly, not by a documentation subagent (the run's context was needed and the content is
all about this run; a subagent would have had to be given all of it).

## Files

* `README.md` (new): what the repository is, how to develop, deploy setup for the operator, the waitlist's data and
  privacy, key rotation, limits, what is out of scope.
* `.nvmrc` (new): `22`.
* `design/done/DESIGN-initial-web-portal.md` (moved there at the completion record): appended "Revision 2026-12-16 (b): the site design-bash"; Parts 1 to 5 left
  as the design that was approved, with the revision stating where it wins.
* `design/DESIGN.md` (new): index of designs and documents.
* `design/talents/evolutionary-design.md`: the instructions for the new talent, finished with the experiment notes of
  both runs and the lessons. Published in the repository as the operator asked.
* `web/logo-preview/` removed (throwaway preview tools; their output is in the run folder).

## Deviations from the design text

* The design is not edited in its body: the revision section records the built differences (synthdeck page dropped,
  Coming soon, Inter only, 4 px corners, tables on About and Contact, hidden headings).
* The function still accepts `/products/synthdeck` as a `source` value; harmless, left as is.
* `web/public/fonts/space-mono-latin-400-normal.woff2` is shipped but unused (product cards removed).
* `evolve-logo/round-3/answers.json` was written late, from the ledger log.

## Follow-ups

* Whether the Netlify build still works with `npm ci` given the install-scripts warning for esbuild: only a deploy
  preview shows it.
* The rate limit numbers (10 per minute, 5 per 10 minutes) are the function agent's choice; the design gave none.
* The review tool counts lockfiles in the size of a change; the reviewers should be told to skip them.
