---
uri: synth://root/google-sheet-bootstrap
kind: feat
status: open
complexity: M
importance: medium
---

# A script that creates the waitlist sheet and its service account

> **Found in:** run Initial, requested by the operator ("how the google sheet gets configured", then automation).
> Third of five.

## Goal
Setting up the waitlist storage is one command run by a person who is signed in to Google, not a page of console
clicks. The result is the same as section 1 of `docs/DEPLOYMENT.md`: a private sheet with a `Waitlist` tab and header,
a service account with no project role, the sheet shared with it as Editor, and a key.

## Design
`scripts/google-sheet-bootstrap.sh` using the `gcloud` command-line tool for the project and service account, and a
small Node step for the sheet (the Sheets API, with the signed-in person's own access token from
`gcloud auth print-access-token`):

1. check that `gcloud` is signed in and a project is chosen (stop with a plain message otherwise);
2. enable the Sheets API; create `waitlist-writer` if it is missing; grant it **no** role;
3. create the spreadsheet, rename the first tab to `Waitlist`, write the header row, share it with the service
   account as Editor (no link sharing);
4. create a key **into a file with mode 600 in a temporary directory the script makes**, print the four variable
   names and their values for the person to paste into Netlify (or, with `--netlify`, hand the key to
   `scripts/netlify-bootstrap.mjs apply`), then securely delete the key file. The script never writes a value to the
   repository, a log or a command line (values on a command line show in process lists).

Re-running finds the existing account and sheet (by name and by a note stored in the sheet's properties) and creates
neither again. A `--rotate-key` mode creates a new key, and after the person confirms a deploy and a test sign-up, deletes
the old key.

**Decision needed:** if the organisation forbids service-account keys (`iam.disableServiceAccountKeyCreation`), the
alternative is workload identity federation between Netlify and Google, which Netlify does not offer for functions
today; the fallback is to say so and stop.

## Files
* `scripts/google-sheet-bootstrap.sh`, `scripts/google-sheet-bootstrap.mjs` (new)
* `docs/DEPLOYMENT.md`: section 1 gains "or run the script"
* `.gitignore`: `*.json` key files under `scripts/` as a guard

## Tests
* **unit:** with a stubbed `gcloud` and fake Sheets API, a first run makes the account, the sheet, the share and the
  key; a second run makes none of them; and neither run prints the key to a log. Would fail if the key were echoed.
* **unit:** the key file is removed even when a later step fails.
* **operator:** run it in a scratch Google project; the real function then stores a sign-up in the new sheet.
