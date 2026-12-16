---
uri: synth://root/post-deploy-smoke-test
kind: feat
status: open
complexity: S
importance: high
depends_on:
  - synth://root/ci-pipeline
---

# Smoke-test every deploy preview and the production site

> **Found in:** run Initial, requested by the operator (automating deployment). Fourth of five. It automates section 4
> of `docs/DEPLOYMENT.md`.

## Goal
After a deploy preview or a production deploy finishes, a check against the real URL proves that the routes load, the
host redirects work, the security headers are present and the function answers, with nobody opening a browser.
`check:browser` today tests only a local build with a stub function, so the real Netlify behaviour (redirect rules,
headers, function routing) is never checked until a person looks.

## Design
`web/scripts/smoke.mjs <base-url>`, Node only, no browser needed for most of it:

* `GET` each of `/`, `/about`, `/products`, `/contact` answers 200 with the app's HTML; an unknown path answers 200 with
  the app (the single-page rewrite) and the app shows "not found";
* the five security headers equal the values in `netlify.toml` (reuse the parser in `web/scripts/lib/toml-lite.mjs`);
* `GET /.netlify/functions/waitlist` answers 405; `POST` with a wrong `Origin` answers 403 (no row is written);
* on production only: the three alias hosts answer 301 to `https://synthecene.ai` with the path kept (a request to the
  alias with `curl --resolve`-style host handling, or against the real DNS).

It never submits a real sign-up. The existing headless-Chromium check is run against the URL when `--browser` is given.

A GitHub Actions job `smoke` runs it: for a preview, on the `deployment_status` event (Netlify reports previews as
GitHub deployments), against the event's `environment_url`; for production, after the `main` deploy, against
`https://synthecene.ai`. A failure on production opens an issue.

**Decision needed:** whether a failed production smoke test should also roll the site back through the Netlify API
(`restoreSiteDeploy`). Not decided here: it needs `continuous-deployment` first and a Netlify token with write access.

## Files
* `web/scripts/smoke.mjs`, tests under `web/scripts/` with a local server that mimics Netlify's answers
* `.github/workflows/smoke.yml` (new)

## Tests
* **unit:** against `serve:dist`, the smoke test passes; against a copy of it with one header removed it fails and
  names the header. Would fail under the obvious wrong implementation that checks only status codes.
* **unit:** `POST` with a wrong origin is reported as a failure if the server answers 200.
* **operator:** point it at the live site after the manual deployment; it passes.
