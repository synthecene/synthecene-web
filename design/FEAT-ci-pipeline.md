---
uri: synth://root/ci-pipeline
kind: feat
status: open
complexity: M
importance: high
---

# CI pipeline: run every check on every pull request

> **Found in:** run Initial, requested by the operator ("future FEATs for how we automate deployment and move it to
> CICD"). First of five: `ci-pipeline`, `netlify-config-as-code`, `google-sheet-bootstrap`, `post-deploy-smoke-test`,
> `continuous-deployment`.

## Goal
Every pull request and every push to `main` runs the repository's checks on a clean machine, and a red check blocks the
merge. Today the checks run only on the author's machine, so nothing proves that a fresh `npm ci` works or that the
checks pass for anyone else.

## Design
The repository is on GitHub (`synthecene/synthecene-web`), so the pipeline is a GitHub Actions workflow
`.github/workflows/ci.yml`, triggered on `pull_request` and on `push` to `main`. Jobs, each on `ubuntu-latest`, Node
from `.nvmrc`, npm cache keyed on the two lockfiles:

1. `function`: `npm ci`, `npm test`, `npm run typecheck` at the root.
2. `web`: `cd web && npm ci`, then `npm run lint`, `npm test`, `npm run build`, `npm run check:netlify`,
   `npm run test:scripts`.
3. `browser`: needs `web`; downloads the build artifact, installs Chromium with `npx playwright install --with-deps
   chromium`, runs `npm run check:browser`.

Rules: no secrets are available to these jobs (the workflow never references `secrets.*`; pull requests from forks
run with none anyway); `permissions: contents: read`; third-party actions are pinned by full commit id; the job names
are stable because branch protection refers to them.

**Decided:** GitHub Actions, because the remote is GitHub and the free tier covers a site this size.
**Decision needed:** whether to turn on branch protection on `main` (required checks, no direct pushes) once this
exists. The skill's own rule (fast-forward only, reviewed before merge) is enforced by the orchestrator, not by GitHub;
protection would add a second guard but can block the fast-forward flow if "require pull request" is chosen.

## Files
* `.github/workflows/ci.yml` (new)
* `README.md`: a line on the CI and how to run the same commands locally
* `package.json` (root) and `web/package.json`: an `npm run ci` script that runs all of the above in order, so the
  workflow and a person run the same thing

## Tests
* **operator:** open a pull request that breaks a unit test; the `web` job fails and the merge button is blocked.
  This would pass under the obvious wrong implementation (a workflow that runs only `build`).
* **operator:** a pull request from a fork runs and finds no secret.
* **unit:** a repository check (`web/scripts/lint-rules.mjs` or a new one) fails when a workflow references
  `secrets.` or an action not pinned to a commit id.
