/* =========================================================
   EduTrack — Student Performance Analytics Portal
   Main Application Script

   This single script powers every page. Each page only runs the
   parts relevant to it — most functions start with a guard like
   `if (!someElement) return;` so it's safe to load this one file
   everywhere instead of splitting it per page.

   Rough map of what's in here, in order:
     1.  Mobile navigation + active link highlighting
     2.  localStorage helpers (user accounts) + demo account seeding
     3.  Auth-aware navigation (Login/Register vs Profile/Logout/roles)
     4.  Shared form-validation helpers
     5.  Register / Login / Forgot / Reset Password forms
     6.  Student data array (shared by the dashboard, profile, and report)
     7.  Dashboard: stats, table/card view, search, filters, sort, pagination
     8.  Charts (Chart.js), recent activity feed, CSV/PDF export
     9.  Profile page (view + edit) and personalized report page
     10. Admin & Teacher dashboards
     11. Contact page form validation
     12. Toast notifications + button loading states (used throughout)
   ========================================================= */

/* ---------------------------------------------------------
   1. MOBILE NAVIGATION MENU (toggle + auto-close + active link)
   --------------------------------------------------------- */
/* =========================================================
   0. GLOBAL TOAST NOTIFICATION SYSTEM
   A lightweight, reusable success/error message that appears
   top-right and disappears on its own — used across every page
   for consistent feedback (login, export, profile updates, etc.)
   ========================================================= */
function ensureToastContainer() {
  let container = document.getElementById("toastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
  }
  return container;
}

function showToast(message, type = "success", duration = 3000) {
  const container = ensureToastContainer();

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  const icon = type === "success" ? "fa-circle-check" : type === "error" ? "fa-circle-exclamation" : "fa-circle-info";
  toast.innerHTML = `<i class="fa-solid ${icon}"></i><span>${message}</span>`;

  container.appendChild(toast);

  // Trigger enter animation on the next frame
  requestAnimationFrame(() => toast.classList.add("toast-show"));

  setTimeout(() => {
    toast.classList.remove("toast-show");
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

function queueToast(message, type = "success") {
  sessionStorage.setItem("eduTrackPendingToast", JSON.stringify({ message, type }));
}

// On every page load, show any toast that was queued before a redirect
(function showQueuedToast() {
  const pending = sessionStorage.getItem("eduTrackPendingToast");
  if (pending) {
    sessionStorage.removeItem("eduTrackPendingToast");
    try {
      const { message, type } = JSON.parse(pending);
      showToast(message, type);
    } catch (e) {
      /* ignore malformed queued toast */
    }
  }
})();

/* ---------------------------------------------------------
   0B. BUTTON LOADING STATE
   Shows a spinner + disables a submit button while an action
   (like a simulated login/save) is in progress.
   --------------------------------------------------------- */
function setButtonLoading(button, isLoading, loadingText = "Please wait...") {
  if (!button) return;

  if (isLoading) {
    button.dataset.originalText = button.textContent;
    button.disabled = true;
    button.classList.add("btn-loading");
    button.innerHTML = `<span class="btn-spinner"></span> ${loadingText}`;
  } else {
    button.disabled = false;
    button.classList.remove("btn-loading");
    button.textContent = button.dataset.originalText || button.textContent;
  }
}

const menuIcon = document.getElementById("menuIcon");
const navLinks = document.querySelector(".nav-links");

if (menuIcon && navLinks) {
  menuIcon.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("active");
    menuIcon.setAttribute("aria-expanded", String(isOpen));
  });

  // Event delegation: one listener instead of one per link (better performance)
  navLinks.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      navLinks.classList.remove("active");
      menuIcon.setAttribute("aria-expanded", "false");
    }
  });
}

(function highlightActiveNavLink() {
  const currentPage = window.location.pathname.split("/").pop() || "index.html";

  document.querySelectorAll(".nav-links a").forEach((link) => {
    const linkPage = link.getAttribute("href");
    if (linkPage === currentPage) {
      link.classList.add("active");
    }
  });
})();

/* ---------------------------------------------------------
   1B. PERFORMANCE UTILITY: DEBOUNCE
   Prevents a function (e.g. search filtering) from running on
   every single keystroke — it waits until the user pauses typing.
   --------------------------------------------------------- */
function debounce(fn, delay = 250) {
  let timerId;
  return function (...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn.apply(this, args), delay);
  };
}

/* ---------------------------------------------------------
   2. LOCAL STORAGE HELPERS (User Simulation)
   --------------------------------------------------------- */
const USERS_KEY = "eduTrackUsers";
const SESSION_KEY = "eduTrackLoggedInUser";

function getUsers() {
  const data = localStorage.getItem(USERS_KEY);
  return data ? JSON.parse(data) : [];
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getLoggedInUser() {
  const data = localStorage.getItem(SESSION_KEY);
  return data ? JSON.parse(data) : null;
}

function setLoggedInUser(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function clearLoggedInUser() {
  localStorage.removeItem(SESSION_KEY);
}

/* ---------------------------------------------------------
   2B. DEMO ACCOUNT SEEDING
   On first visit (no users registered yet), seed three demo
   accounts — one per role — so the full experience (including
   role-based dashboards) can be explored immediately without
   requiring manual registration first.
   --------------------------------------------------------- */
function seedDemoAccountsIfNeeded() {
  const existing = getUsers();
  if (existing.length > 0) return; // never overwrite real registered users

  const demoUsers = [
    {
      name: "Ayesha Demo",
      email: "admin@edutrack.com",
      department: "Computer Science",
      role: "Administrator",
      password: "Admin123",
    },
    {
      name: "Bilal Demo",
      email: "teacher@edutrack.com",
      department: "Software Engineering",
      role: "Teacher",
      password: "Teacher123",
    },
    {
      name: "Sara Demo",
      email: "student@edutrack.com",
      department: "Data Science",
      role: "Student",
      password: "Student123",
    },
  ];

  saveUsers(demoUsers);
}

seedDemoAccountsIfNeeded();

/* ---------------------------------------------------------
   3. AUTH-AWARE NAVIGATION (show Login/Register vs Profile/Logout)
   --------------------------------------------------------- */
function dashboardPageForRole(role) {
  if (role === "Administrator") return "admin-dashboard.html";
  if (role === "Teacher") return "teacher-dashboard.html";
  return "dashboard.html";
}

(function updateNavForAuthState() {
  const loggedInUser = getLoggedInUser();
  const guestLinks = document.querySelectorAll(".guest-only");
  const authLinks = document.querySelectorAll(".auth-only");
  const roleAdminLinks = document.querySelectorAll(".role-admin");
  const roleTeacherLinks = document.querySelectorAll(".role-teacher");
  const dashboardNavLink = document.getElementById("dashboardNavLink");

  if (loggedInUser) {
    guestLinks.forEach((el) => (el.style.display = "none"));
    authLinks.forEach((el) => (el.style.display = "block"));

    // Show role-specific menu items only for the matching role
    roleAdminLinks.forEach((el) => (el.style.display = loggedInUser.role === "Administrator" ? "block" : "none"));
    roleTeacherLinks.forEach((el) => (el.style.display = loggedInUser.role === "Teacher" ? "block" : "none"));

    // Point the main "Dashboard" link to the correct role-based dashboard
    if (dashboardNavLink) {
      dashboardNavLink.setAttribute("href", dashboardPageForRole(loggedInUser.role));
    }
  } else {
    guestLinks.forEach((el) => (el.style.display = "block"));
    authLinks.forEach((el) => (el.style.display = "none"));
    roleAdminLinks.forEach((el) => (el.style.display = "none"));
    roleTeacherLinks.forEach((el) => (el.style.display = "none"));
  }
})();

const logoutLink = document.getElementById("logoutLink");
if (logoutLink) {
  logoutLink.addEventListener("click", (event) => {
    event.preventDefault();
    clearLoggedInUser();
    queueToast("You have been logged out.", "success");
    window.location.href = "login.html";
  });
}

/* ---------------------------------------------------------
   3B. DARK MODE / LIGHT MODE TOGGLE
   --------------------------------------------------------- */
const THEME_KEY = "eduTrackTheme";
const darkModeToggle = document.getElementById("darkModeToggle");

function applyTheme(theme) {
  const icon = darkModeToggle ? darkModeToggle.querySelector("i") : null;

  if (theme === "dark") {
    document.body.classList.add("dark-mode");
    if (darkModeToggle) darkModeToggle.setAttribute("aria-pressed", "true");
    if (icon) {
      icon.classList.remove("fa-moon");
      icon.classList.add("fa-sun");
    }
  } else {
    document.body.classList.remove("dark-mode");
    if (darkModeToggle) darkModeToggle.setAttribute("aria-pressed", "false");
    if (icon) {
      icon.classList.remove("fa-sun");
      icon.classList.add("fa-moon");
    }
  }
}

// Apply saved preference on page load
applyTheme(localStorage.getItem(THEME_KEY) || "light");

if (darkModeToggle) {
  darkModeToggle.addEventListener("click", () => {
    const isDark = document.body.classList.contains("dark-mode");
    const newTheme = isDark ? "light" : "dark";
    applyTheme(newTheme);
    localStorage.setItem(THEME_KEY, newTheme);
  });
}

/* ---------------------------------------------------------
   3C. NOTIFICATION PANEL
   --------------------------------------------------------- */
const notifications = [
  {
    title: "Welcome to EduTrack",
    message: "Your dashboard has been updated with new performance insights.",
    time: "2 hours ago",
    unread: true,
  },
  {
    title: "New Report Available",
    message: "Your latest performance report is ready to view.",
    time: "5 hours ago",
    unread: true,
  },
  {
    title: "System Update",
    message: "We improved dashboard loading speed and accessibility.",
    time: "1 day ago",
    unread: false,
  },
];

const notificationBtn = document.getElementById("notificationBtn");
const notificationPanel = document.getElementById("notificationPanel");
const notificationList = document.getElementById("notificationList");
const notifBadge = document.getElementById("notifBadge");
const markAllReadBtn = document.getElementById("markAllReadBtn");

function renderNotifications() {
  if (!notificationList) return;

  const unreadCount = notifications.filter((n) => n.unread).length;
  if (notifBadge) {
    notifBadge.textContent = unreadCount;
    notifBadge.style.display = unreadCount > 0 ? "flex" : "none";
  }

  if (notifications.length === 0) {
    notificationList.innerHTML = '<li class="notification-empty">No notifications yet.</li>';
    return;
  }

  notificationList.innerHTML = notifications
    .map(
      (n) => `
        <li class="${n.unread ? "unread" : "read"}">
          <span class="notif-dot"></span>
          <div>
            <p class="notif-title">${n.title}</p>
            <p class="notif-message">${n.message}</p>
            <p class="notif-time">${n.time}</p>
          </div>
        </li>
      `
    )
    .join("");
}

if (notificationBtn && notificationPanel) {
  renderNotifications();

  notificationBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    const isOpen = notificationPanel.classList.toggle("open");
    notificationBtn.setAttribute("aria-expanded", String(isOpen));
  });

  // Close panel when clicking outside of it
  document.addEventListener("click", (event) => {
    if (!notificationPanel.contains(event.target) && event.target !== notificationBtn) {
      notificationPanel.classList.remove("open");
      notificationBtn.setAttribute("aria-expanded", "false");
    }
  });

  // Close panel on Escape key for accessibility
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      notificationPanel.classList.remove("open");
      notificationBtn.setAttribute("aria-expanded", "false");
    }
  });
}

if (markAllReadBtn) {
  markAllReadBtn.addEventListener("click", () => {
    notifications.forEach((n) => (n.unread = false));
    renderNotifications();
  });
}

/* ---------------------------------------------------------
   4. FIELD VALIDATION HELPER
   --------------------------------------------------------- */
function showError(fieldId, message) {
  const errorEl = document.getElementById(fieldId + "Error");
  const inputEl = document.getElementById(fieldId);
  if (errorEl) errorEl.textContent = message;
  if (inputEl) inputEl.classList.toggle("input-error", Boolean(message));
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* ---------------------------------------------------------
   5. REGISTRATION FORM
   --------------------------------------------------------- */
const registerForm = document.getElementById("registerForm");

if (registerForm) {
  registerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const department = document.getElementById("regDepartment").value;
    const role = document.getElementById("regRole").value;
    const password = document.getElementById("regPassword").value;
    const confirmPassword = document.getElementById("regConfirmPassword").value;

    let isValid = true;

    if (name === "") {
      showError("regName", "Full name is required.");
      isValid = false;
    } else {
      showError("regName", "");
    }

    if (!isValidEmail(email)) {
      showError("regEmail", "Enter a valid email address.");
      isValid = false;
    } else if (getUsers().some((u) => u.email === email)) {
      showError("regEmail", "An account with this email already exists.");
      isValid = false;
    } else {
      showError("regEmail", "");
    }

    if (password.length < 6) {
      showError("regPassword", "Password must be at least 6 characters.");
      isValid = false;
    } else {
      showError("regPassword", "");
    }

    if (confirmPassword !== password || confirmPassword === "") {
      showError("regConfirmPassword", "Passwords do not match.");
      isValid = false;
    } else {
      showError("regConfirmPassword", "");
    }

    const successMsg = document.getElementById("registerSuccessMsg");
    const submitBtn = document.getElementById("registerSubmitBtn");

    if (isValid) {
      setButtonLoading(submitBtn, true, "Creating account...");

      const users = getUsers();
      users.push({ name, email, department, role, password });
      saveUsers(users);

      successMsg.textContent = "Account created successfully! Redirecting to login...";
      registerForm.reset();
      queueToast("Account created successfully! Please log in.", "success");

      setTimeout(() => {
        window.location.href = "login.html";
      }, 1500);
    } else {
      successMsg.textContent = "";
    }
  });

  // Real-time validation: validate each field as soon as the user leaves it,
  // instead of waiting until they hit submit — catches mistakes earlier.
  document.getElementById("regName").addEventListener("blur", function () {
    showError("regName", this.value.trim() === "" ? "Full name is required." : "");
  });

  document.getElementById("regEmail").addEventListener("blur", function () {
    const email = this.value.trim();
    if (!isValidEmail(email)) {
      showError("regEmail", "Enter a valid email address (e.g. name@example.com).");
    } else if (getUsers().some((u) => u.email === email)) {
      showError("regEmail", "An account with this email already exists.");
    } else {
      showError("regEmail", "");
    }
  });

  document.getElementById("regPassword").addEventListener("blur", function () {
    showError("regPassword", this.value.length < 6 ? "Password must be at least 6 characters long." : "");
  });

  document.getElementById("regConfirmPassword").addEventListener("blur", function () {
    const password = document.getElementById("regPassword").value;
    showError("regConfirmPassword", this.value !== password || this.value === "" ? "Passwords do not match." : "");
  });
}

/* ---------------------------------------------------------
   6. LOGIN FORM (validates against localStorage users)
   --------------------------------------------------------- */
/* ---------------------------------------------------------
   5B. DEMO ACCOUNT QUICK-FILL (Login page)
   --------------------------------------------------------- */
document.querySelectorAll(".demo-fill-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const emailField = document.getElementById("loginEmail");
    const passwordField = document.getElementById("loginPassword");
    if (!emailField || !passwordField) return;

    emailField.value = btn.dataset.email;
    passwordField.value = btn.dataset.password;
    showError("loginEmail", "");
    showError("loginPassword", "");
    showToast(`Filled in ${btn.textContent.trim()} demo credentials.`, "info");
  });
});

const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    let isValid = true;

    if (!isValidEmail(email)) {
      showError("loginEmail", "Enter a valid email address.");
      isValid = false;
    } else {
      showError("loginEmail", "");
    }

    if (password === "") {
      showError("loginPassword", "Password is required.");
      isValid = false;
    } else {
      showError("loginPassword", "");
    }

    const loginSuccessMsg = document.getElementById("loginSuccessMsg");
    const loginBtn = document.getElementById("loginSubmitBtn");

    if (!isValid) {
      loginSuccessMsg.textContent = "";
      return;
    }

    const matchedUser = getUsers().find((u) => u.email === email && u.password === password);

    if (!matchedUser) {
      loginSuccessMsg.style.color = "#dc2626";
      loginSuccessMsg.textContent = "Invalid email or password. Please register if you don't have an account.";
      showToast("Invalid email or password.", "error");
      return;
    }

    setButtonLoading(loginBtn, true, "Logging in...");
    setLoggedInUser(matchedUser);
    loginSuccessMsg.style.color = "#16a34a";
    loginSuccessMsg.textContent = "Login successful! Redirecting to your dashboard...";

    const destination = dashboardPageForRole(matchedUser.role);
    queueToast(`Welcome back, ${matchedUser.name.split(" ")[0]}!`, "success");

    setTimeout(() => {
      window.location.href = destination;
    }, 1200);
  });

  // Real-time validation on blur
  document.getElementById("loginEmail").addEventListener("blur", function () {
    showError("loginEmail", !isValidEmail(this.value.trim()) ? "Enter a valid email address." : "");
  });

  document.getElementById("loginPassword").addEventListener("blur", function () {
    showError("loginPassword", this.value === "" ? "Password is required." : "");
  });
}

/* ---------------------------------------------------------
   7. FORGOT PASSWORD FORM (UI simulation)
   --------------------------------------------------------- */
const forgotPasswordForm = document.getElementById("forgotPasswordForm");

if (forgotPasswordForm) {
  forgotPasswordForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const email = document.getElementById("forgotEmail").value.trim();
    const msgEl = document.getElementById("forgotSuccessMsg");
    const proceedLink = document.getElementById("proceedToResetLink");

    if (!isValidEmail(email)) {
      showError("forgotEmail", "Enter a valid email address.");
      msgEl.textContent = "";
      if (proceedLink) proceedLink.style.display = "none";
      return;
    }

    const userExists = getUsers().some((u) => u.email === email);

    if (!userExists) {
      showError("forgotEmail", "No account found with this email.");
      msgEl.textContent = "";
      if (proceedLink) proceedLink.style.display = "none";
      return;
    }

    showError("forgotEmail", "");
    sessionStorage.setItem("eduTrackResetEmail", email);

    msgEl.style.color = "#16a34a";
    msgEl.textContent = "A password reset link has been simulated for your email.";
    if (proceedLink) proceedLink.style.display = "inline-block";
  });
}

/* ---------------------------------------------------------
   8. RESET PASSWORD FORM (UI simulation)
   --------------------------------------------------------- */
const resetPasswordForm = document.getElementById("resetPasswordForm");

if (resetPasswordForm) {
  const resetEmail = sessionStorage.getItem("eduTrackResetEmail");
  const noResetRequestMsg = document.getElementById("noResetRequestMsg");

  if (!resetEmail) {
    resetPasswordForm.style.display = "none";
    if (noResetRequestMsg) noResetRequestMsg.style.display = "block";
  } else {
    resetPasswordForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const newPassword = document.getElementById("newPassword").value;
      const confirmNewPassword = document.getElementById("confirmNewPassword").value;

      let isValid = true;

      if (newPassword.length < 6) {
        showError("newPassword", "Password must be at least 6 characters.");
        isValid = false;
      } else {
        showError("newPassword", "");
      }

      if (confirmNewPassword !== newPassword || confirmNewPassword === "") {
        showError("confirmNewPassword", "Passwords do not match.");
        isValid = false;
      } else {
        showError("confirmNewPassword", "");
      }

      const resetSuccessMsg = document.getElementById("resetSuccessMsg");

      if (isValid) {
        const users = getUsers();
        const userIndex = users.findIndex((u) => u.email === resetEmail);

        if (userIndex !== -1) {
          users[userIndex].password = newPassword;
          saveUsers(users);
        }

        sessionStorage.removeItem("eduTrackResetEmail");
        resetSuccessMsg.textContent = "Password reset successfully! Redirecting to login...";
        queueToast("Password reset successfully. Please log in.", "success");
        resetPasswordForm.reset();

        setTimeout(() => {
          window.location.href = "login.html";
        }, 1500);
      } else {
        resetSuccessMsg.textContent = "";
      }
    });
  }
}

/* ---------------------------------------------------------
   9. STUDENT DATA (used by Dashboard + Profile performance)
   --------------------------------------------------------- */
const students = [
  { id: "001", name: "Maimoona Khan", department: "Computer Science", gpa: 3.80, performance: "Excellent", semester: "4" },
  { id: "002", name: "Maaz Rehman", department: "Software Engineering", gpa: 3.50, performance: "Good", semester: "3" },
  { id: "003", name: "Saim Ahmad", department: "Information Technology", gpa: 3.20, performance: "Average", semester: "2" },
  { id: "004", name: "Ayesha Bilal", department: "Data Science", gpa: 3.45, performance: "Average", semester: "4" },
  { id: "005", name: "Hassan Raza", department: "Computer Science", gpa: 3.90, performance: "Excellent", semester: "3" },
  { id: "006", name: "Zainab Fatima", department: "Software Engineering", gpa: 2.90, performance: "Average", semester: "1" },
  { id: "007", name: "Bilal Ahmed", department: "Information Technology", gpa: 3.65, performance: "Good", semester: "2" },
  { id: "008", name: "Areeba Siddiqui", department: "Data Science", gpa: 3.95, performance: "Excellent", semester: "4" },
  { id: "009", name: "Usman Tariq", department: "Computer Science", gpa: 3.10, performance: "Average", semester: "1" },
  { id: "010", name: "Fatima Noor", department: "Software Engineering", gpa: 3.75, performance: "Good", semester: "3" },
  { id: "011", name: "Ahmed Hassan", department: "Information Technology", gpa: 2.85, performance: "Average", semester: "2" },
  { id: "012", name: "Sana Malik", department: "Data Science", gpa: 3.60, performance: "Good", semester: "4" },
  { id: "013", name: "Ali Raza", department: "Computer Science", gpa: 3.30, performance: "Average", semester: "2" },
  { id: "014", name: "Hira Shahid", department: "Software Engineering", gpa: 3.85, performance: "Excellent", semester: "3" },
  { id: "015", name: "Talha Farooq", department: "Information Technology", gpa: 3.05, performance: "Average", semester: "1" },
  { id: "016", name: "Mahnoor Aziz", department: "Data Science", gpa: 3.55, performance: "Good", semester: "4" },
  { id: "017", name: "Danish Iqbal", department: "Computer Science", gpa: 3.70, performance: "Good", semester: "3" },
  { id: "018", name: "Rabia Yousaf", department: "Software Engineering", gpa: 3.15, performance: "Average", semester: "2" },
  { id: "019", name: "Omar Sheikh", department: "Information Technology", gpa: 3.92, performance: "Excellent", semester: "4" },
  { id: "020", name: "Laiba Anwar", department: "Data Science", gpa: 2.95, performance: "Average", semester: "1" },
];

function performanceBadgeClass(performance) {
  if (performance === "Excellent") return "badge-excellent";
  if (performance === "Good") return "badge-good";
  return "badge-average";
}

/* ---------------------------------------------------------
   9B. LOADING STATE: reveal dashboard content after a brief,
   simulated fetch delay (skeleton loader shown until then)
   --------------------------------------------------------- */
function revealDashboardContent(delay = 500) {
  const loader = document.getElementById("dashboardLoader");
  const content = document.getElementById("dashboardContent");
  if (!loader || !content) return;

  setTimeout(() => {
    loader.style.display = "none";
    content.style.display = "block";
  }, delay);
}

/* ---------------------------------------------------------
   10. DASHBOARD: DYNAMIC CARDS, TABLE/CARD VIEW, SORT, SEARCH & PAGINATION
   --------------------------------------------------------- */
let currentView = "table";
let currentPage = 1;
const PAGE_SIZE = 5;
let lastFilteredData = students; // used by CSV/PDF export

function renderStats() {
  const totalStudentsEl = document.getElementById("totalStudents");
  const avgGpaEl = document.getElementById("avgGpa");
  const topPerformersEl = document.getElementById("topPerformers");

  if (!totalStudentsEl) return;

  const totalStudents = students.length;
  const avgGpa = (students.reduce((sum, s) => sum + s.gpa, 0) / totalStudents).toFixed(2);
  const topPerformers = students.filter((s) => s.performance === "Excellent").length;

  totalStudentsEl.textContent = totalStudents;
  avgGpaEl.textContent = avgGpa;
  topPerformersEl.textContent = topPerformers;
}

function renderTable(data) {
  const tbody = document.getElementById("studentTableBody");
  const cardsGrid = document.getElementById("performanceCardsGrid");
  const noResults = document.getElementById("noResults");
  if (!tbody) return;

  const tableWrapper = document.getElementById("tableWrapper");
  lastFilteredData = data;

  if (data.length === 0) {
    noResults.style.display = "block";
    tbody.innerHTML = "";
    cardsGrid.innerHTML = "";
    renderPagination(0);
    return;
  }

  noResults.style.display = "none";

  // Pagination: slice only the current page's records
  const totalPages = Math.max(1, Math.ceil(data.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pageData = data.slice(startIndex, startIndex + PAGE_SIZE);

  if (currentView === "table") {
    tableWrapper.style.display = "block";
    cardsGrid.style.display = "none";

    tbody.innerHTML = "";
    pageData.forEach((s) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${s.id}</td>
        <td>${s.name}</td>
        <td>${s.department}</td>
        <td>${s.gpa.toFixed(2)}</td>
        <td>${s.performance}</td>
      `;
      tbody.appendChild(row);
    });
  } else {
    tableWrapper.style.display = "none";
    cardsGrid.style.display = "grid";

    cardsGrid.innerHTML = "";
    pageData.forEach((s) => {
      const card = document.createElement("div");
      card.className = "student-performance-card";
      card.innerHTML = `
        <h4>${s.name}</h4>
        <p class="student-dept">${s.department} &bull; ID: ${s.id}</p>
        <p>GPA: <strong>${s.gpa.toFixed(2)}</strong></p>
        <span class="gpa-badge ${performanceBadgeClass(s.performance)}">${s.performance}</span>
      `;
      cardsGrid.appendChild(card);
    });
  }

  renderPagination(totalPages);
}

/* ---------------------------------------------------------
   10B. PAGINATION CONTROLS
   --------------------------------------------------------- */
function renderPagination(totalPages) {
  const pageIndicator = document.getElementById("pageIndicator");
  const prevBtn = document.getElementById("prevPageBtn");
  const nextBtn = document.getElementById("nextPageBtn");
  if (!pageIndicator) return;

  pageIndicator.textContent = `Page ${totalPages === 0 ? 0 : currentPage} of ${totalPages}`;
  prevBtn.disabled = currentPage <= 1;
  nextBtn.disabled = currentPage >= totalPages;
}

function initPagination() {
  const prevBtn = document.getElementById("prevPageBtn");
  const nextBtn = document.getElementById("nextPageBtn");
  if (!prevBtn) return;

  prevBtn.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage -= 1;
      renderTable(lastFilteredData);
    }
  });

  nextBtn.addEventListener("click", () => {
    const totalPages = Math.max(1, Math.ceil(lastFilteredData.length / PAGE_SIZE));
    if (currentPage < totalPages) {
      currentPage += 1;
      renderTable(lastFilteredData);
    }
  });
}

/* ---------------------------------------------------------
   10C. ADVANCED SEARCH & FILTER SYSTEM
   --------------------------------------------------------- */
function applyFilters() {
  const searchInput = document.getElementById("searchInput");
  const departmentFilter = document.getElementById("departmentFilter");
  const performanceFilter = document.getElementById("performanceFilter");
  const minGpaFilter = document.getElementById("minGpaFilter");
  const maxGpaFilter = document.getElementById("maxGpaFilter");
  const semesterFilter = document.getElementById("semesterFilter");
  const sortSelect = document.getElementById("sortSelect");
  if (!searchInput) return;

  const searchTerm = searchInput.value.trim().toLowerCase();
  const department = departmentFilter.value;
  const performance = performanceFilter.value;
  const minGpa = minGpaFilter.value ? parseFloat(minGpaFilter.value) : 0;
  const maxGpa = maxGpaFilter.value ? parseFloat(maxGpaFilter.value) : 4;
  const semester = semesterFilter.value;

  let filtered = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm) || s.id.toLowerCase().includes(searchTerm);
    const matchesDepartment = department === "All" || s.department === department;
    const matchesPerformance = performance === "All" || s.performance === performance;
    const matchesGpaRange = s.gpa >= minGpa && s.gpa <= maxGpa;
    const matchesSemester = semester === "All" || s.semester === semester;

    return matchesSearch && matchesDepartment && matchesPerformance && matchesGpaRange && matchesSemester;
  });

  const sortBy = sortSelect ? sortSelect.value : "default";
  if (sortBy === "name-asc") {
    filtered.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortBy === "gpa-high") {
    filtered.sort((a, b) => b.gpa - a.gpa);
  } else if (sortBy === "gpa-low") {
    filtered.sort((a, b) => a.gpa - b.gpa);
  }

  currentPage = 1; // reset to first page whenever filters change
  renderTable(filtered);
}

function initAdvancedFilters() {
  const toggleBtn = document.getElementById("advancedFilterToggle");
  const panel = document.getElementById("advancedFilterPanel");
  const resetBtn = document.getElementById("resetFiltersBtn");
  if (!toggleBtn) return;

  toggleBtn.addEventListener("click", () => {
    const isOpen = panel.classList.toggle("open");
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
  });

  resetBtn.addEventListener("click", () => {
    document.getElementById("searchInput").value = "";
    document.getElementById("departmentFilter").value = "All";
    document.getElementById("performanceFilter").value = "All";
    document.getElementById("minGpaFilter").value = "";
    document.getElementById("maxGpaFilter").value = "";
    document.getElementById("semesterFilter").value = "All";
    document.getElementById("sortSelect").value = "default";
    applyFilters();
  });
}

function initDashboard() {
  const searchInput = document.getElementById("searchInput");
  const departmentFilter = document.getElementById("departmentFilter");
  const performanceFilter = document.getElementById("performanceFilter");
  const minGpaFilter = document.getElementById("minGpaFilter");
  const maxGpaFilter = document.getElementById("maxGpaFilter");
  const semesterFilter = document.getElementById("semesterFilter");
  const sortSelect = document.getElementById("sortSelect");
  const tableViewBtn = document.getElementById("tableViewBtn");
  const cardViewBtn = document.getElementById("cardViewBtn");

  if (!searchInput) return;

  renderStats();
  renderTable(students);
  initPagination();
  initAdvancedFilters();
  renderCharts();
  renderActivityFeed();

  // Debounced search: filtering runs only after the user pauses typing,
  // instead of on every keystroke — reduces unnecessary re-renders.
  const debouncedApplyFilters = debounce(applyFilters, 250);

  searchInput.addEventListener("input", debouncedApplyFilters);
  departmentFilter.addEventListener("change", applyFilters);
  performanceFilter.addEventListener("change", applyFilters);
  minGpaFilter.addEventListener("input", debouncedApplyFilters);
  maxGpaFilter.addEventListener("input", debouncedApplyFilters);
  semesterFilter.addEventListener("change", applyFilters);
  sortSelect.addEventListener("change", applyFilters);

  tableViewBtn.addEventListener("click", () => {
    currentView = "table";
    tableViewBtn.classList.add("active-view");
    cardViewBtn.classList.remove("active-view");
    renderTable(lastFilteredData);
  });

  cardViewBtn.addEventListener("click", () => {
    currentView = "cards";
    cardViewBtn.classList.add("active-view");
    tableViewBtn.classList.remove("active-view");
    renderTable(lastFilteredData);
  });

  initExportButtons();
  revealDashboardContent();
}

initDashboard();

/* ---------------------------------------------------------
   10D. INTERACTIVE CHARTS (Chart.js)
   --------------------------------------------------------- */
function renderCharts() {
  const deptCanvas = document.getElementById("deptGpaChart");
  const perfCanvas = document.getElementById("performanceChart");

  // Guard: only run on the dashboard page, and only if Chart.js loaded successfully
  if (!deptCanvas || !perfCanvas || typeof Chart === "undefined") return;

  const departments = [...new Set(students.map((s) => s.department))];
  const avgGpaByDept = departments.map((dept) => {
    const deptStudents = students.filter((s) => s.department === dept);
    return (deptStudents.reduce((sum, s) => sum + s.gpa, 0) / deptStudents.length).toFixed(2);
  });

  new Chart(deptCanvas, {
    type: "bar",
    data: {
      labels: departments,
      datasets: [
        {
          label: "Average GPA",
          data: avgGpaByDept,
          backgroundColor: "#1E3A8A",
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, max: 4 } },
    },
  });

  const performanceCounts = {
    Excellent: students.filter((s) => s.performance === "Excellent").length,
    Good: students.filter((s) => s.performance === "Good").length,
    Average: students.filter((s) => s.performance === "Average").length,
  };

  new Chart(perfCanvas, {
    type: "doughnut",
    data: {
      labels: Object.keys(performanceCounts),
      datasets: [
        {
          data: Object.values(performanceCounts),
          backgroundColor: ["#16a34a", "#2563EB", "#f08718"],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
    },
  });
}

/* ---------------------------------------------------------
   10E. RECENT ACTIVITY WIDGET
   --------------------------------------------------------- */
const recentActivity = [
  { icon: "fa-user-plus", text: "Areeba Siddiqui was added to Data Science", time: "10 min ago" },
  { icon: "fa-chart-line", text: "Hassan Raza's GPA updated to 3.90", time: "1 hour ago" },
  { icon: "fa-file-lines", text: "New performance report generated", time: "3 hours ago" },
  { icon: "fa-triangle-exclamation", text: "Zainab Fatima's attendance below 80%", time: "Yesterday" },
  { icon: "fa-graduation-cap", text: "5 students moved to Semester 4", time: "2 days ago" },
];

function renderActivityFeed() {
  const list = document.getElementById("activityList");
  if (!list) return;

  list.innerHTML = recentActivity
    .map(
      (a) => `
        <li class="activity-item">
          <span class="activity-icon"><i class="fa-solid ${a.icon}"></i></span>
          <div>
            <p class="activity-text">${a.text}</p>
            <p class="activity-time">${a.time}</p>
          </div>
        </li>
      `
    )
    .join("");
}

/* ---------------------------------------------------------
   10F. EXPORT OPTIONS (CSV / PDF)
   --------------------------------------------------------- */
function initExportButtons() {
  const csvBtn = document.getElementById("exportCsvBtn");
  const pdfBtn = document.getElementById("exportPdfBtn");

  if (csvBtn) {
    csvBtn.addEventListener("click", exportToCsv);
  }

  if (pdfBtn) {
    pdfBtn.addEventListener("click", exportToPdf);
  }
}

function exportToCsv() {
  if (lastFilteredData.length === 0) {
    showToast("No records to export. Adjust your filters and try again.", "error");
    return;
  }

  const headers = ["Student ID", "Name", "Department", "GPA", "Performance"];
  const rows = lastFilteredData.map((s) => [s.id, s.name, s.department, s.gpa.toFixed(2), s.performance]);

  const csvContent = [headers, ...rows].map((row) => row.join(",")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "student-records.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showToast(`Exported ${lastFilteredData.length} records to CSV.`, "success");
}

function exportToPdf() {
  if (typeof window.jspdf === "undefined") {
    showToast("PDF library is still loading. Please try again in a moment.", "error");
    return;
  }

  if (lastFilteredData.length === 0) {
    showToast("No records to export. Adjust your filters and try again.", "error");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.setTextColor(30, 58, 138);
  doc.text("EduTrack - Student Records Report", 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated on ${new Date().toLocaleDateString()}`, 14, 25);

  const headers = ["ID", "Name", "Department", "GPA", "Performance"];
  const colWidths = [15, 45, 55, 20, 30];
  let y = 35;

  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.setFillColor(30, 58, 138);
  doc.rect(14, y - 5, 165, 7, "F");

  let x = 14;
  headers.forEach((header, i) => {
    doc.text(header, x + 2, y);
    x += colWidths[i];
  });

  y += 8;
  doc.setTextColor(30, 41, 59);

  lastFilteredData.forEach((s, index) => {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }

    if (index % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y - 5, 165, 7, "F");
    }

    x = 14;
    const rowValues = [s.id, s.name, s.department, s.gpa.toFixed(2), s.performance];
    rowValues.forEach((value, i) => {
      doc.text(String(value), x + 2, y);
      x += colWidths[i];
    });

    y += 7;
  });

  doc.save("student-records.pdf");
  showToast(`Exported ${lastFilteredData.length} records to PDF.`, "success");
}

/* ---------------------------------------------------------
   11. DYNAMIC STUDENT PROFILE PAGE
   --------------------------------------------------------- */
function initProfilePage() {
  const profileContainer = document.getElementById("profileContainer");
  if (!profileContainer) return;

  const loggedInUser = getLoggedInUser();

  if (!loggedInUser) {
    window.location.href = "login.html";
    return;
  }

  document.getElementById("profileInitial").textContent = loggedInUser.name.charAt(0).toUpperCase();
  document.getElementById("profileName").textContent = loggedInUser.name;
  document.getElementById("profileDepartment").textContent = loggedInUser.department;
  document.getElementById("profileEmail").textContent = loggedInUser.email;

  const roleBadgeEl = document.getElementById("profileRoleBadge");
  if (roleBadgeEl) roleBadgeEl.textContent = loggedInUser.role || "Student";

  const matchedRecord =
    students.find((s) => s.department === loggedInUser.department) || students[0];

  document.getElementById("profileGpa").textContent = matchedRecord.gpa.toFixed(2);
  document.getElementById("profilePerformance").textContent = matchedRecord.performance;

  const badge = document.getElementById("profileBadge");
  badge.textContent = matchedRecord.performance;
  badge.className = "gpa-badge " + performanceBadgeClass(matchedRecord.performance);

  const dashboardLink = document.getElementById("profileDashboardLink");
  if (dashboardLink) {
    dashboardLink.setAttribute("href", dashboardPageForRole(loggedInUser.role));
  }

  initProfileEdit(loggedInUser);
}

/* ---------------------------------------------------------
   11B. PROFILE MANAGEMENT (Edit Name / Department)
   --------------------------------------------------------- */
function initProfileEdit(loggedInUser) {
  const editBtn = document.getElementById("editProfileBtn");
  const editForm = document.getElementById("profileEditForm");
  const cancelBtn = document.getElementById("cancelEditBtn");

  if (!editBtn || !editForm) return;

  editBtn.addEventListener("click", () => {
    document.getElementById("editName").value = loggedInUser.name;
    document.getElementById("editDepartment").value = loggedInUser.department;
    editForm.classList.add("open");
    editBtn.style.display = "none";
  });

  cancelBtn.addEventListener("click", () => {
    editForm.classList.remove("open");
    editBtn.style.display = "inline-block";
  });

  editForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const newName = document.getElementById("editName").value.trim();
    const newDepartment = document.getElementById("editDepartment").value;
    const msgEl = document.getElementById("profileEditMsg");

    if (newName === "") {
      msgEl.style.color = "#dc2626";
      msgEl.textContent = "Name cannot be empty.";
      return;
    }

    // Update session
    const updatedUser = { ...loggedInUser, name: newName, department: newDepartment };
    setLoggedInUser(updatedUser);

    // Update stored users list
    const users = getUsers();
    const index = users.findIndex((u) => u.email === loggedInUser.email);
    if (index !== -1) {
      users[index] = { ...users[index], name: newName, department: newDepartment };
      saveUsers(users);
    }

    msgEl.style.color = "#16a34a";
    msgEl.textContent = "Profile updated successfully!";
    showToast("Profile updated successfully!", "success");

    setTimeout(() => {
      window.location.reload();
    }, 1000);
  });
}

initProfilePage();

/* ---------------------------------------------------------
   11D. PERSONALIZED REPORT PAGE
   If a user is logged in, show their own name/ID/department
   on the report instead of the generic demo record — keeps the
   Login -> Dashboard -> Reports -> Profile flow feeling connected.
   --------------------------------------------------------- */
function initReportPage() {
  const nameEl = document.getElementById("reportStudentName");
  if (!nameEl) return; // not on the report page

  const loggedInUser = getLoggedInUser();
  if (!loggedInUser) return; // keep the generic demo report for guests

  const matchedRecord =
    students.find((s) => s.department === loggedInUser.department) || students[0];

  nameEl.textContent = loggedInUser.name;
  document.getElementById("reportStudentId").textContent = matchedRecord.id;
  document.getElementById("reportStudentDept").textContent = loggedInUser.department;

  const subtitle = document.getElementById("reportSubtitle");
  if (subtitle) subtitle.textContent = `Personalized report for ${loggedInUser.name.split(" ")[0]}.`;
}

initReportPage();

/* ---------------------------------------------------------
   11C. ADMIN & TEACHER DASHBOARDS
   --------------------------------------------------------- */
function initAdminDashboard() {
  const totalUsersEl = document.getElementById("totalUsers");
  if (!totalUsersEl) return;

  const loggedInUser = getLoggedInUser();
  if (!loggedInUser || loggedInUser.role !== "Administrator") {
    window.location.href = "login.html";
    return;
  }

  const users = getUsers();
  const totalTeachers = users.filter((u) => u.role === "Teacher").length;
  const totalStudentsCount = users.filter((u) => u.role === "Student").length;

  totalUsersEl.textContent = users.length;
  document.getElementById("totalTeachers").textContent = totalTeachers;
  document.getElementById("totalStudentsCount").textContent = totalStudentsCount;
  document.getElementById("systemReports").textContent = students.length;

  const tbody = document.getElementById("userTableBody");
  const noUsers = document.getElementById("noUsers");

  if (users.length === 0) {
    noUsers.style.display = "block";
    revealDashboardContent();
    return;
  }

  noUsers.style.display = "none";
  tbody.innerHTML = users
    .map(
      (u) => `
        <tr>
          <td>${u.name}</td>
          <td>${u.email}</td>
          <td>${u.department}</td>
          <td>${u.role || "Student"}</td>
        </tr>
      `
    )
    .join("");

  revealDashboardContent();
}

initAdminDashboard();

function initTeacherDashboard() {
  const myStudentsEl = document.getElementById("myStudentsCount");
  if (!myStudentsEl) return;

  const loggedInUser = getLoggedInUser();
  if (!loggedInUser || loggedInUser.role !== "Teacher") {
    window.location.href = "login.html";
    return;
  }

  const myDepartmentStudents = students.filter((s) => s.department === loggedInUser.department);
  const classAvgGpa =
    myDepartmentStudents.length > 0
      ? (myDepartmentStudents.reduce((sum, s) => sum + s.gpa, 0) / myDepartmentStudents.length).toFixed(2)
      : "0.00";

  myStudentsEl.textContent = myDepartmentStudents.length;
  document.getElementById("classAvgGpa").textContent = classAvgGpa;
  document.getElementById("myDepartmentName").textContent = loggedInUser.department;

  const tbody = document.getElementById("myStudentsTableBody");
  const noMyStudents = document.getElementById("noMyStudents");
  const myStudentsTable = tbody.closest("table");

  if (myDepartmentStudents.length === 0) {
    tbody.innerHTML = "";
    if (myStudentsTable) myStudentsTable.style.display = "none";
    if (noMyStudents) noMyStudents.style.display = "block";
    revealDashboardContent();
    return;
  }

  if (myStudentsTable) myStudentsTable.style.display = "table";
  if (noMyStudents) noMyStudents.style.display = "none";

  tbody.innerHTML = myDepartmentStudents
    .map(
      (s) => `
        <tr>
          <td>${s.id}</td>
          <td>${s.name}</td>
          <td>${s.gpa.toFixed(2)}</td>
          <td>${s.performance}</td>
        </tr>
      `
    )
    .join("");

  revealDashboardContent();
}

initTeacherDashboard();

/* ---------------------------------------------------------
   12. STUDENT DATA ENTRY FORM VALIDATION (Contact Page)
   --------------------------------------------------------- */
const studentForm = document.getElementById("studentForm");

if (studentForm) {
  studentForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = document.getElementById("studentName").value.trim();
    const id = document.getElementById("studentId").value.trim();
    const email = document.getElementById("email").value.trim();
    const gpaValue = document.getElementById("gpa").value.trim();

    let isValid = true;

    if (name === "") {
      showError("studentName", "Student name is required.");
      isValid = false;
    } else {
      showError("studentName", "");
    }

    if (id === "") {
      showError("studentId", "Student ID is required.");
      isValid = false;
    } else {
      showError("studentId", "");
    }

    if (!isValidEmail(email)) {
      showError("email", "Enter a valid email address.");
      isValid = false;
    } else {
      showError("email", "");
    }

    const gpa = Number(gpaValue);
    if (gpaValue === "" || isNaN(gpa) || gpa < 0 || gpa > 4) {
      showError("gpa", "GPA must be a number between 0 and 4.");
      isValid = false;
    } else {
      showError("gpa", "");
    }

    const successMsg = document.getElementById("formSuccessMsg");

    if (isValid) {
      successMsg.textContent = "Student data submitted successfully!";
      showToast("Student data submitted successfully!", "success");
      studentForm.reset();
    } else {
      successMsg.textContent = "";
    }
  });

  // Real-time validation on blur
  document.getElementById("studentName").addEventListener("blur", function () {
    showError("studentName", this.value.trim() === "" ? "Student name is required." : "");
  });

  document.getElementById("studentId").addEventListener("blur", function () {
    showError("studentId", this.value.trim() === "" ? "Student ID is required." : "");
  });

  document.getElementById("email").addEventListener("blur", function () {
    showError("email", !isValidEmail(this.value.trim()) ? "Enter a valid email address (e.g. name@example.com)." : "");
  });

  document.getElementById("gpa").addEventListener("blur", function () {
    const gpa = Number(this.value.trim());
    const invalid = this.value.trim() === "" || isNaN(gpa) || gpa < 0 || gpa > 4;
    showError("gpa", invalid ? "GPA must be a number between 0 and 4." : "");
  });
}
