---
uri: synth://root/netlify-config-as-code
kind: feat
status: open
complexity: M
importance: medium
depends_on:
  - synth://root/ci-pipeline
---

# Netlify site settings as code, with a drift check

> **Found in:** run Initial, requested by the operator (automating deployment). Second of five.

## Goal
Everything about the Netlify site that can be written down is in the repository or in a script, so that creating the
site again, or noticing that someone changed a setting by hand, does not rely on memory. Today `netlify.toml` holds the
build, redirects and headers, but the site itself, its domains and its environment variables exist only in the Netlify
console and in `docs/DEPLOYMENT.md`.

## Design
A script `scripts/netlify-bootstrap.mjs` (Node, no dependencies beyond `fetch`) that talks to the Netlify API with a
personal access token read from the **environment of the person running it** (never stored, never in CI logs, never
passed through any assistant or ticket). It is idempotent. Modes:

* `plan` (default, read-only): prints what differs between the live site and the expected state: build settings
  matching `netlify.toml`, the primary domain and the three aliases, HTTPS on, and the **names and scopes** of the four
  environment variables (`GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `WAITLIST_SHEET_ID`,
  `NETLIFY_SITE_NAME`: Functions scope, Production context only). Values are never read or printed.
* `apply`: creates or corrects what `plan` reports, except secret values, which it asks for on a terminal prompt without
  echo (or skips when the variable already exists).

The same read-only `plan` runs on a schedule in CI (weekly) with a token that can read the site and nothing else, and
opens an issue when it finds drift. That token is the only secret of the pipeline and is stored as a repository
secret; the job has `permissions: issues: write` only.

**Decision needed:** Netlify has a Terraform provider (community-maintained) that could replace the script. The script
is smaller and has no state file to protect, so it is preferred here; revisit when there is more than one site.

## Files
* `scripts/netlify-bootstrap.mjs`, `scripts/lib/netlify-api.mjs` (new), with tests that use a fake API
* `.github/workflows/drift.yml` (new)
* `docs/DEPLOYMENT.md`: replace the manual steps of section 2 with the command, keep the manual steps as the fallback

## Tests
* **unit:** against a fake API, `plan` reports a missing alias, an env var scoped to Builds, and a missing variable;
  and prints no value. Would fail under the obvious wrong implementation that prints the variables it reads.
* **unit:** `apply` run twice makes no second change.
* **operator:** run `plan` against the real site; it shows no differences once the manual setup is done.
