# Demo Guide — EduTrack Student Performance Analytics Portal

A quick walkthrough for demonstrating the complete, integrated front-end.

## Fastest way to see everything (2 minutes)

1. Open **`login.html`**.
2. In the blue **"Demo Accounts"** box, click **Admin** — this auto-fills the
   login form. Click **Login**.
   → You'll land on the **Admin Dashboard**: total users, teacher/student
   counts, and a live table of every registered account.
3. Click **Logout** (top nav) → click **Login** in nav → click **Teacher** in
   the demo box → **Login**.
   → You'll land on the **Teacher Dashboard**: your class's average GPA and a
   student list filtered to your department.
4. Logout again → click **Student** in the demo box → **Login**.
   → You'll land on the full **Student Dashboard**: stat cards, two Chart.js
   charts, a recent activity feed, and the searchable/sortable/paginated
   student table with CSV/PDF export.
5. From the top nav, click **Report** → the report now shows **your own name**
   (since you're logged in as the Student demo account) instead of the generic
   demo data.
6. From the top nav, click **Profile** → edit your name/department, then use
   the **"View Full Report"** or **"Go to Dashboard"** quick links to jump
   back into the flow.
7. Try the **dark mode toggle** (moon icon, top-right) and the **notification
   bell** — both work identically across every page.

## Trying registration from scratch

1. Go to **`register.html`**, fill in a new account (pick any Role), submit.
2. You're redirected to Login with a success toast.
3. Log in with the account you just created — you're routed to the
   correct dashboard for the Role you picked.

## Things to point out during a demo

- **Search + Advanced Filters + Sort** on the Student Dashboard all combine
  together (try searching a name while also filtering by department).
- **Table View ↔ Card View** toggle re-renders the same filtered data two ways.
- **Pagination** — the demo data has 20 students, 5 per page.
- **Export CSV / Export PDF** — both download a real file built from whatever
  is currently filtered/sorted, not just the full dataset.
- **Mobile view** — resize the browser or use DevTools' device toolbar; the
  hamburger menu, stacked cards, and scrollable tables all adapt.
- **Forgot Password** flow — request a reset for a demo email, then reset it
  (this is a UI simulation, not a real email — the "reset link" is simulated
  via a session flag).
