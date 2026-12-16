# Design reflection: Initial Web Portal

## How I understood the request
Build Synthecene's first public web presence: a small single-page Angular Material site with five routes, hosted on Netlify. In the same run, design a logo with you (interview, SVG/canvas build, bash it until right, render to assets including the site icon), then bash the whole site, with one design approval instead of one per part.

## Assumptions I am making (correct any that are wrong)
1. **Canonical host:** `https://synthecene.ai`. `www.synthecene.ai`, `synthecene.com` and `www.synthecene.com` redirect to it (301). All HTTP redirects to HTTPS.
2. **Angular Material:** current Angular with Material 3 theming, built to static files; no server rendering. Routes use the history API with a catch-all rewrite to `index.html`.
3. **Style:** white background, off-black and gray text, Inter with the stated fallback stack. Inter is bundled with the site, not loaded from a third-party CDN.
4. **Navigation:** logo plus "Synthecene" at left; About, Products, Contact at right; the current section is bold; a horizontal rule separates it from content.
5. **Content:** copy comes from the brief with typos fixed. The `/products` page lists the three offerings; only `synthdeck` gets a sub-page, as laid out. Background in `what_is_synthecene.md` informs wording but is not copied wholesale.
6. **Waitlist:** a Netlify function receives name-free minimal data (email, optional product), validates it, and stores it. Storage choice (Google Sheet via service account vs Apps Script) is a decision for you in the design.
7. **No analytics, cookies or third-party scripts** unless you ask.
8. **Logo:** an "S" mark plus wordmark; SVG is the source of truth; PNG, ICO and Apple/Android icons and a social image are rendered from it. Canvas or WebGL is used only if the interview shows you want motion.
9. **Out of scope:** `deck.synthecene.ai` (future), accounts, blog, CMS.
10. **Testing:** unit tests for the components and the function; a browser check of routes and redirects.
