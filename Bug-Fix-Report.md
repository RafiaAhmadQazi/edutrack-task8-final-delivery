# Bug Fix Report — EduTrack Student Performance Analytics Portal

**Task:** Optimize the Front-End and Improve User Experience
**Date:** August 2026
**Scope:** Full codebase audit of `style.css`, `script.js`, and all 12 HTML pages

---

## Summary

A full audit of the project (accumulated across six development tasks) was carried
out to catch bugs, dead code, and usability issues before treating the front-end as
production-ready. Six real, verifiable issues were found and fixed. Each one below
was confirmed either by direct code inspection or by rendering the page and visually
comparing before/after.

---

## Bugs Found & Fixed

### 1. Duplicate `.card` rule caused unintended orange text color
**Severity:** Medium (visual bug, site-wide)

`style.css` had **two separate top-level `.card` rules**. The second one (added
during Task 3) redeclared `color: #f08718` without meaning to. Because `.card p`
never explicitly set its own color, every number inside every stat card — Total
Students, Average GPA, Top Performers, and the same cards on the Admin/Teacher
dashboards — was silently inheriting an orange color that was never intended by the
original design (`.card h3` correctly showed navy, but `.card p` didn't override the
leaked orange).

**Fix:** Consolidated both rules into one clean, single source of truth for `.card`,
`.card h3`, and `.card p`, with an explicit navy color on the numbers so cascade
behavior can no longer silently change it.

---

### 2. Fixed-width card broke the flex layout on the homepage
**Severity:** High (introduced *by this optimization pass itself*, then caught and fixed)

While fixing bug #1, the original `.card { width: 200px; }` was changed to
`width: 100%` to make dashboard stat cards behave inside their CSS Grid container.
Testing this change with a rendered screenshot revealed it broke the **homepage**
stats section (`.stats`), which uses `display: flex`. Inside a flex row,
`width: 100%` makes every card claim the full row width, forcing each card onto its
own line instead of sitting side-by-side.

**Fix:** Changed to `flex: 1 1 200px; max-width: 220px;` — this sizes correctly in
the homepage's flex layout *and* is fully overridden by the grid track in
`.stats-container .card { max-width: none; }` used on the dashboards. Verified with
before/after screenshots (see `screenshots/homepage-bug-after-fix.jpg`).

> This is a good example of why every CSS change was re-tested visually rather than
> assumed correct from reading the rule in isolation.

---

### 3. Invalid CSS declaration silently ignored by the browser
**Severity:** Low (dead code)

`.about-content` contained `width: default;` — `default` is not a valid CSS value
for `width`. Browsers silently drop invalid declarations, so this line did nothing
at all; it was leftover/dead code from an earlier edit.

**Fix:** Replaced with `width: 100%`, a real, intentional value.

---

### 4. Hamburger menu button had no button-style reset
**Severity:** Medium (visual bug, mobile navigation)

In Task 4, the mobile menu toggle was changed from a `<div>` to a `<button>` to
improve keyboard accessibility. However, `.menu-icon` never received a button
reset, so browsers were rendering it with their **default gray button
background and border** instead of the clean "☰" icon the design called for.

**Fix:** Added `background: none; border: none; padding: 0;` to `.menu-icon`, and
confirmed the icon renders correctly on mobile widths (see
`screenshots/index-mobile.jpg`).

---

### 5. Redundant duplicate CSS rules
**Severity:** Low (maintainability / file size)

Several rules were declared twice at the top level with no real difference in
effect (`.student-records { overflow-x: auto; }` as a separate block, for example).
These don't break anything, but they make the stylesheet harder to maintain and
slightly bloat file size.

**Fix:** Merged duplicate declarations into their base rules and removed the
redundant blocks.

---

### 6. Repeated inline styles instead of reusable classes
**Severity:** Low (maintainability)

Twelve elements across `admin-dashboard.html`, `teacher-dashboard.html`,
`dashboard.html`, and `profile.html` used one-off `style="..."` attributes for
static styling (e.g. `style="overflow-x:auto;"`, `style="color:#64748b;"`).

**Fix:** Extracted these into reusable utility classes (`.table-scroll`,
`.section-subtitle`, `.profile-edit-actions`, `.btn-secondary`) in `style.css`.
Inline styles that are *dynamically toggled by JavaScript* (e.g. `display:none` on
elements shown/hidden at runtime) were intentionally left as-is, since that's
standard, appropriate practice.

---

## Verified — No Issues Found

The following were checked and came back clean:

- **JS syntax** — validated with `node --check` after every change; no errors.
- **CSS syntax** — brace count balanced (266 open / 266 close).
- **No leftover `console.log` / debug code** anywhere in `script.js`.
- **No `var` usage** — consistently `let`/`const` throughout.
- **HTML tag balance** — `<div>`, `<section>`, `<form>`, `<main>`, `<header>`,
  `<footer>`, `<nav>`, `<ul>`, `<button>` all open/close evenly on every page.
- **No duplicate `id` attributes** on any page.
- **Every `<img>` has an `alt` attribute.**
- **Every form input/select has an associated `<label for>` or `aria-label`.**
- **Every icon-only button has an `aria-label`.**
- **No broken asset paths** (`style.css`, `script.js`, `images/logo.jpg` resolve
  correctly on all 12 pages).
- **No modern/bleeding-edge JS syntax** that could fail in current-generation
  browsers (no optional chaining, nullish coalescing, or `Array.at` — not that
  those would actually be a problem in Chrome/Edge/Firefox today, but the codebase
  turned out not to use them anyway).

---

## Performance Optimizations Applied

| Change | Why |
|---|---|
| `defer` on all `<script>` tags | Scripts no longer block HTML parsing while downloading |
| `rel="preconnect"` for `cdnjs.cloudflare.com` | Starts the DNS/TLS handshake for the icon font CDN earlier, shaving connection time |
| Explicit `width`/`height` on the logo `<img>` | Prevents layout shift (CLS) while the image loads |
| Chart.js / jsPDF only loaded on `dashboard.html` | These libraries are ~200KB+ combined; every other page correctly avoids downloading them since they're unused there |
| Consolidated duplicate CSS rules | Smaller stylesheet, fewer redundant style recalculations |

---

## Files Changed

- `style.css` — bug fixes above, new utility classes, `preconnect` support
- `script.js` — header comment updated; logic itself was already clean from prior
  tasks (debounce, event delegation, guarded DOM lookups were already in place)
- All 12 `.html` files — `defer` attribute, `preconnect` hint, logo `width`/`height`,
  inline styles replaced with utility classes where applicable
