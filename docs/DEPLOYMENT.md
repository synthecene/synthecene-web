# Deploying synthecene.ai

A one-time setup by a person, then every merge to `main` can deploy. This page covers three things in order: the Google
Sheet that stores the waitlist, the Netlify site, and the domains. A fourth section says how to check it all.

**Secrets never go in this repository, in a chat, in a ticket or in a prompt.** The only copy of the Google key lives
in Netlify's environment settings (and in the file Google gave you, which you delete once it is stored).

What you need before starting: a Google account that can create a Google Cloud project, a Netlify account (the free
tier is enough), an account at the registrar or DNS host of `synthecene.ai` and `synthecene.com`, and write access to
this repository's GitHub project (`synthecene/synthecene-web`).

## 1. The Google Sheet and its service account

The function appends one row per sign-up to a private sheet, using a Google *service account* (a robot identity with
its own email address and key). The sheet is shared with that address only.

### 1.1 Create the sheet

1. In Google Sheets, create a new spreadsheet. Name it, for example, `Synthecene waitlist`.
2. Rename the first tab to exactly `Waitlist` (the function writes to `Waitlist!A:C`).
3. Put a header in row 1: `A1` = `time`, `B1` = `email`, `C1` = `source`. The function appends below the last row of
   data, so the header is for people reading the sheet.
4. Leave the sheet private: do not turn on link sharing, and share it only with the people who may read sign-ups.
5. Copy the **sheet id** from the address bar: the long text between `/d/` and `/edit`, in
   `https://docs.google.com/spreadsheets/d/<SHEET_ID>/edit`. This is the value for `WAITLIST_SHEET_ID`. It is an
   identifier, not a secret, but keep it out of public places anyway.

What each column holds: `A` the time in ISO 8601 (UTC), `B` the email in lower case, `C` the page the form was on
(`/products`).

### 1.2 Create the service account

1. In the Google Cloud console, create a project (or choose one) and **enable the Google Sheets API** for it. The Drive
   API is not needed.
2. Under IAM and Admin, Service Accounts, create a service account, for example `waitlist-writer`. **Do not give it any
   project role.** It needs no access to the project; it only needs the sheet to be shared with it.
3. Copy its email address (it ends in `.iam.gserviceaccount.com`). This is `GOOGLE_SERVICE_ACCOUNT_EMAIL`.
4. Open the service account, Keys, Add key, Create new key, type JSON. A file downloads. It holds the private key.
   If the console refuses to create keys, your organisation has the policy that forbids them
   (`iam.disableServiceAccountKeyCreation`); an administrator must allow it for this project.
5. Back in the sheet, Share, and add the service account's email address as **Editor**. Untick any "notify" option.

### 1.3 Get the key into the right shape

The JSON file has a field `private_key` that starts `-----BEGIN PRIVATE KEY-----` and has real line breaks written as
`\n`. `GOOGLE_PRIVATE_KEY` is that field's value. The function turns a literal backslash-n back into a line break, so
both of these work: paste the value exactly as it is in the JSON (with the `\n` sequences), or paste it with real
line breaks. Include the BEGIN and END lines. Do not include the surrounding quotation marks.

Netlify limits the total size of the environment available to functions to about 4 KB. A key is about 1.7 KB, so there is
room, but do not add large variables.

When the value is stored in Netlify, **delete the downloaded JSON file** (and empty the bin).

## 2. The Netlify site

### 2.1 Create it from the repository

1. In Netlify, Add new site, Import an existing project, GitHub, and choose `synthecene/synthecene-web`. Install
   Netlify's GitHub app for that repository only if it asks.
2. Branch to deploy: `main`.
3. Leave the build settings as they are: `netlify.toml` holds them. For reference:
   build command `npm ci && cd web && npm ci && npm run build`, publish directory `web/dist/web/browser`, functions
   directory `netlify/functions`, Node 22. There is no base directory.
4. Before the first deploy, set the environment variables below (2.2), otherwise the first production deploy builds
   fine but the waitlist answers `502`.
5. Note the site's name (the part before `.netlify.app`), or choose a short one under Site configuration, General.

### 2.2 Environment variables

Site configuration, Environment variables. Create these four, all with the **scope Functions only** (not Builds). The
context differs:

* `GOOGLE_PRIVATE_KEY`, `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `WAITLIST_SHEET_ID`: **Production only** (not Deploy Previews,
  not Branch deploys, not Local development). Mark the private key as secret ("contains secret values") if Netlify
  offers it.
* `NETLIFY_SITE_NAME`: **all contexts**. It is not a secret, and the function needs it in a deploy preview to accept the
  preview's own address.

| Variable | Value | Secret | Contexts |
|---|---|---|---|
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | the service account's address (1.2, step 3) | no | Production |
| `GOOGLE_PRIVATE_KEY` | the `private_key` value (1.3) | **yes** | Production |
| `WAITLIST_SHEET_ID` | the sheet id (1.1, step 5) | no | Production |
| `NETLIFY_SITE_NAME` | the site's Netlify name (2.1, step 5) | no | all |

`NETLIFY_SITE_NAME` lets the function accept requests from deploy previews of this site
(`https://deploy-preview-<n>--<name>.netlify.app`). Without it a preview's form is refused with `403` before anything
else happens; with it, the preview passes the origin check.

Deploy previews and branch deploys get no Google credentials, by design: a preview must not be able to write into the
real sheet. With `NETLIFY_SITE_NAME` set, a sign-up made on a preview answers `502` and stores nothing. That is
expected; test the form on production (section 4).

### 2.3 Deploy

Trigger the first deploy (Deploys, Trigger deploy, Deploy site) or push to `main`. Open the deploy log. A successful
build ends with the publish directory uploaded and the function `waitlist` listed. The log may show a warning about
install scripts of `esbuild` during `npm ci`; it is harmless.

## 3. Domains and HTTPS

Four names: `synthecene.ai` (the real one), `www.synthecene.ai`, `synthecene.com` and `www.synthecene.com`. The three
others redirect to `https://synthecene.ai`, keeping the path; `netlify.toml` does that.

1. In Netlify, Domain management, add `synthecene.ai` as the **primary** domain, then add the other three as domain
   aliases.
2. DNS. Two ways; pick one per domain.
   * **Netlify DNS** (simplest): in Netlify, let it manage the domain and copy the four name servers it shows into the
     registrar. Netlify then creates the records itself.
   * **Your own DNS host:** create the records Netlify shows for each name. For the bare names (`synthecene.ai`,
     `synthecene.com`) that is an `ALIAS` or `ANAME` record, or A records if your host has no alias type; for the
     `www` names it is a `CNAME` pointing at `<site name>.netlify.app`. Use the exact values on Netlify's domain page;
     do not copy numbers from anywhere else.
3. HTTPS: in Domain management, HTTPS, provision the certificate (Let's Encrypt). Do this after DNS points at Netlify;
   it can take some minutes. Turn on "Force HTTPS" if it is offered. The site also sends an HSTS header.
4. Email: `info@synthecene.ai` is the contact address shown on the site. Make sure that mailbox exists at your mail
   provider. It is not part of this deployment; if you use Netlify DNS, add the mail provider's MX records there.

## 4. Check it

Do these in order. They need only a browser and a terminal.

1. **A deploy preview first.** Open a pull request, wait for its deploy preview, and open it. Each of `/`, `/about`,
   `/products` and `/contact` must load when typed directly into the address bar, and an unknown path shows the
   "not found" page. In a terminal:
   `curl -i https://deploy-preview-<n>--<site>.netlify.app/.netlify/functions/waitlist` must answer `405`.
2. **Production hosts.** `curl -sI http://synthecene.ai`, `https://www.synthecene.ai/about`, `https://synthecene.com/`
   and `https://www.synthecene.com/products` must each answer `301` with a `location` of `https://synthecene.ai/...`
   (the first through HTTPS). `https://synthecene.ai/` itself answers `200`.
3. **Headers.** `curl -sI https://synthecene.ai/` shows `content-security-policy`, `strict-transport-security`,
   `x-content-type-options`, `referrer-policy` and `permissions-policy`.
4. **A real sign-up.** On `https://synthecene.ai/products`, enter an address you control, and submit. The page says it
   worked, and one new row `time, email, /products` appears in the `Waitlist` tab within a few seconds. Delete that
   test row.
5. **The browser.** Open the browser's developer tools on the site and use the form: there must be no console errors,
   and no request to any host other than `synthecene.ai`.
6. **The limits (optional).** Netlify limits the function to 10 requests a minute per address; the function itself adds
   a best-effort limit of 5 per 10 minutes. Sending many sign-ups writes real rows, so skip this unless you suspect the
   limit is off, and delete the test rows afterwards.

## 5. Day to day

* **A change:** merge to `main`. Netlify builds and publishes it. Look at the deploy log if the site does not change.
* **Rotate the key** (at least once a year, and at once if it may have leaked): in Google, create a new key for the
  service account; update `GOOGLE_PRIVATE_KEY` in Netlify; trigger a deploy; test with a real sign-up (4.4); then
  delete the old key in Google.
* **Remove someone from the list:** delete their row. People who write to `info@synthecene.ai` asking to be removed are
  removed within 14 days.
* **The waitlist stopped storing sign-ups:** the function answers `502` and logs `sheets_error` and a status code in
  Netlify's function log. `0` means a variable is missing or the key cannot be read; `timeout` means Google did not answer within 5 seconds, or the 8 seconds one sign-up may use in all (a retry after a 401 included) ran out;
  `network` means the call failed before any answer; `401` or `400` means Google
  refused the key (rotated or deleted; the function tries once more with a new token before it gives up, so one logged
  `401` means two refusals in a row); `403` means the sheet is not shared with the service account, or the Sheets API
  is off; `404` means a wrong sheet id or no tab named `Waitlist`; `429` means Google's quota.
* **The list is full:** the function answers `503` and logs `waitlist_full` once column A of the `Waitlist` tab holds more
  than 1000 values (the header counts, so that is header plus 1000 sign-ups). The count is the position of the last
  filled cell in column A: empty cells above it count, empty rows below it do not. The form tells the person to write to `info@synthecene.ai`. To take more, delete rows you have
  finished with, or raise `MAX_ROWS` in `netlify/functions/lib/sheets.ts` and deploy.
* **Roll back:** in Netlify, Deploys, choose the last good deploy, Publish deploy.

## 6. What is not automated yet

Everything above is done by hand. The follow-up designs in `design/` (`FEAT-ci-pipeline`,
`FEAT-netlify-config-as-code`, `FEAT-google-sheet-bootstrap`, `FEAT-post-deploy-smoke-test`,
`FEAT-continuous-deployment`) turn it into a pipeline in steps.
