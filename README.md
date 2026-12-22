# UK Salary Sacrifice Calculator — Ready for Domain

Static HTML/CSS/JS site, built 22 December 2026. Repo: github.com/mansoorchaudary71-ship-it/salary-sacrifice-calculator-uk. No domain bought yet; GitHub Pages preview until domain launch.
Verified niche (per brief): UK salary sacrifice calculator cluster, 20K volume, KD 6, CPS 1.58, lowest DR 0.

## Pages (14)
- `/` hub calculator (£45,000 / £3,600 default)
- `/pension-salary-sacrifice-calculator/` (£65,000 / £6,000, April 2029 £2,000 NI cap)
- `/ev-salary-sacrifice-calculator/` (£50,000, £500/mo, £40,000 list, 4% BiK 2026/27)
- `/nhs-salary-sacrifice-calculator/` (£38,000, £400/mo, pensionable-pay + 1/54 CARE warning)
- `/cycle-to-work-calculator/` (£35,000, £1,200 package, 12 months)
- `/childcare-salary-sacrifice/` (vouchers closed to new applicants since 4 Oct 2018; vs Tax-Free Childcare)
- `/about/` `/privacy/` `/cookie-policy/` `/terms/` `/disclaimer/` `/methodology/` `/contact/` `404.html` `sitemap.xml` `robots.txt`
- Assets: `assets/style.css`, `assets/calc.js`, `assets/logo.svg` (Logo 5 Pension Sprout, selected 2026-12-22; header/footer lockup), `assets/favicon.svg` (same mark), `assets/og-image.png` (1200×630, regenerated with Logo 5)
- Tests: `tests/calc.test.js` — run `node --test tests/calc.test.js` (10/10 pass)
- Screenshots: `screenshots/home-desktop.png`, `home-mobile390.png`, `nhs-mobile360.png`, `ev-desktop.png`

## Calculator rules (2026/27, England/Wales/NI)
Income tax: Personal Allowance £12,570, taper £1 per £2 over £100,000 (nil £125,140);
20% to £50,270, 40% to £125,140, 45% above. Employee NI: 8% £12,570–£50,270, 2% above.
EV BiK 4% of list price taxed at marginal rate. NHS accrual 1/54 of pensionable pay.
Minimum wage floor warning at £12.71/hr (Apr 2026, 21+). April 2029 pension NI cap £2,000/yr.
Sources linked on each page are only GOV.UK/HMRC/NHSBSA URLs verified by search/fetch on 22 Dec 2026.

## Design
Forest Lime premium (Variation 4, replicated 22 Dec 2026): dark forest gradient hero
(#163300 → #2f6b3a), lime buttons #9fe870 with dark forest text, One UI rounded cards,
3D hover polish, Plus Jakarta Sans headings + Inter body, Logo 5 Pension Sprout,
no pink/purple, tabular money figures, reduced-motion respected.
Reading: calculator tool site for UK employees, calm/exact, variance 3 / motion 2 / density 5.
Screenshots visually checked desktop + 390 + 360 — no overflow seen.

## QA results
- Math: 10/10 node tests pass (bands, PA taper, NI, all page defaults, 2029 cap, NMW floor).
- Word counts (main content excl. related-cards): home 1,392, pension 1,363, EV 1,317,
  NHS 1,330, cycle 1,212, childcare 1,215 — all within 900–1,400.
- Pairwise similarity (5-gram, main excl. related): max 6.5% — under the 10% rule.
- Internal links: 0 broken across 11 pages. Unique title + meta description on all 11 pages.
- JSON-LD valid: FAQPage (5–6 Qs/tool page), WebApplication + BreadcrumbList on tool pages.
- Professional Excel (.xlsx) report download + print/save-PDF report on every calculator. Dropdown nav: hover, click, Esc, mobile.
- Accessibility: labels on inputs, aria-live results, focus rings, 44px targets, skip link, noscript note.

## 20-point checklist — honest status
Pass: custom 404, CTA above fold, unique meta, OG image, favicon, robots, sitemap, responsive,
form validation/warnings, privacy, terms, no fake analytics/AdSense ID, error handling, accessibility,
dropdowns, mobile 390/360, calculator QA, Excel/PDF report export.
N/A: alt text (no content images), loading states (instant static calc), thank-you page (no form
submission), cookie policy page present; cookie consent banner N/A (no cookies set — add consent before analytics/ads).
Missing / needs owner: real contact email (contact page is an honest placeholder — no mailbox
invented), analytics ID, AdSense publisher ID for ads.txt (do NOT create ads.txt with a fake ID;
add `google.com, pub-XXXX, DIRECT, f08c47fec0942fa0` only once a real ID exists).

## Ready-for-Domain checklist
1. Choose/buy domain. Suggestions (availability NOT checked): salarysacrificecalculator.co.uk,
   uksalarysacrifice.co.uk, salarysacrificeuk.co.uk, mysalarysacrifice.co.uk.
2. Replace placeholder domain `https://www.salarysacrificecalculator.co.uk` in canonicals,
   OG tags, sitemap.xml and robots.txt if a different domain is chosen (find-and-replace).
3. Add real contact email on `/contact/` (and support mailbox if wanted).
4. Host static files (GitHub Pages / Cloudflare Pages), force HTTPS, confirm 404.html is served.
5. Google Search Console: verify, submit sitemap.xml, request indexing hub + 5 tool pages.
6. Analytics + AdSense only with real IDs; then update privacy policy + cookie consent + ads.txt.
7. Re-check rates each April (tax/NI/NMW/BiK) and HMRC guidance before April 2029 cap.
