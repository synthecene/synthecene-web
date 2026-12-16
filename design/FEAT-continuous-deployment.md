---
uri: synth://root/continuous-deployment
kind: feat
status: open
complexity: L
importance: medium
depends_on:
  - synth://root/ci-pipeline
  - synth://root/netlify-config-as-code
  - synth://root/post-deploy-smoke-test
---

# Continuous deployment: main goes live only after CI is green

> **Found in:** run Initial, requested by the operator ("move it to CICD"). Fifth of five.

## Goal
A merge to `main` publishes to production without a person doing anything, and only when every check has passed. Today
Netlify's own Git integration builds every push to `main` the moment it lands, whether or not any check passed, and
nobody is told if the build fails.

## Design
Two ways; the design chooses the second.

1. *Netlify builds on push* (today): simple, but deploys before CI answers.
2. *CI builds and deploys* (chosen): turn off Netlify's automatic builds for production ("stop auto publishing" or
   unlink the build hook), and let a workflow `.github/workflows/deploy.yml` run on `workflow_run` of the CI workflow
   succeeding on `main`: it builds, then `netlify deploy --prod --dir=web/dist/web/browser --functions=netlify/functions`
   using the Netlify CLI, then runs the smoke test against production. Deploy previews for pull requests stay on
   Netlify's integration (they only need to exist, and carry no secrets) or move to the same workflow with `netlify
   deploy` (no `--prod`), whichever `netlify-config-as-code` finds simpler.

Secrets: `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` are repository secrets used by the deploy job only; the job runs in
a GitHub *environment* named `production` with the branch restricted to `main` (and, if wanted, required reviewers for a
manual gate). The Google key stays in Netlify's environment; **the deploy workflow never sees it**.

Rollback: a workflow `rollback.yml`, run by hand with a deploy id, calls Netlify's `restoreSiteDeploy`; the smoke test
failing on production runs it automatically once the operator has agreed in this design to automatic rollback (see
`post-deploy-smoke-test`).

Concurrency: one production deploy at a time (`concurrency: production`), later ones queue, none cancels a running one.

**Decision needed:** whether to keep Netlify's own `main` build as a safety net during the change-over (a week with
both, to compare), then turn it off.

## Files
* `.github/workflows/deploy.yml`, `.github/workflows/rollback.yml` (new)
* `docs/DEPLOYMENT.md`: section 5 ("Day to day") and a new section on the pipeline, including how to deploy by hand if
  GitHub is down
* `netlify.toml`: unchanged, except a comment that builds are driven from CI

## Tests
* **operator:** merge a change that makes a unit test fail on a branch: nothing deploys. Merge a good change: production
  updates and the smoke test is green. This would fail under the obvious wrong implementation, a deploy job that does not
  depend on the CI result.
* **operator:** run the rollback workflow against a known good deploy id; the site serves it.
* **unit:** the workflows are checked by the `ci-pipeline` repository check: no `secrets.` outside the deploy job, actions
  pinned, `permissions` minimal.
