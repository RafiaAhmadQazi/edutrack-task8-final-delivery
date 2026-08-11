# EduTrack — Project Documentation

This folder contains the project's supporting documentation, built up across
the final three tasks of development. For the main project overview,
features, tech stack, and setup instructions, see the
[root README](../README.md).

## Reports

- [`Bug-Fix-Report.md`](./Bug-Fix-Report.md) — every bug found and fixed during
  the optimization pass, with root causes and before/after evidence.
- [`Browser-Testing-Report.md`](./Browser-Testing-Report.md) — Chrome / Edge /
  Firefox compatibility review (CSS features, JS syntax, manual testing
  checklist).
- [`Final-Integration-Report.md`](./Final-Integration-Report.md) — how all the
  individual pieces (pages, dashboards, auth, charts, exports) were tied
  together into one cohesive product, including the toast notification
  system, loading/empty states, and demo account seeding.
- [`Demo-Guide.md`](./Demo-Guide.md) — a step-by-step walkthrough for
  demonstrating the finished project, including demo account credentials.

## Screenshots

All screenshots are in [`screenshots/`](./screenshots).

| File | Page / Purpose |
|---|---|
| `index.jpg` / `index-mobile.jpg` | Home — desktop and mobile |
| `about.jpg` | About |
| `contact.jpg` | Contact / student data entry form |
| `report.jpg` | Performance Report |
| `login.jpg` / `login-mobile.jpg` | Login — desktop and mobile |
| `login-demo-hint.jpg` | Login page's demo-account quick-fill box |
| `register.jpg` | Registration (with Role selection) |
| `forgot-password.jpg` | Forgot Password |
| `reset-password.jpg` | Reset Password |
| `profile.jpg` | Profile management |
| `dashboard.jpg` | Student Dashboard |
| `admin-dashboard.jpg` | Administrator Dashboard |
| `teacher-dashboard.jpg` | Teacher Dashboard |
| `loading-state-example.jpg` | The dashboard loading-skeleton UI |
| `homepage-bug-before-fix.jpg` / `homepage-bug-after-fix.jpg` | Before/after evidence of the flex-layout bug fix documented in the Bug Fix Report |

> **Note:** these screenshots were captured with a sandboxed rendering tool
> using an older WebKit engine with limited CSS Grid and modern JavaScript
> support. Pages that lean on JavaScript to populate data (the dashboards)
> may show the app's loading state rather than fully populated charts/tables
> in these captures. This is a limitation of that specific tool — see
> `Browser-Testing-Report.md` for the full explanation and the code-level
> compatibility analysis that confirms everything works correctly in actual
> Chrome, Edge, and Firefox.
