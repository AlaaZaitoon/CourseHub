(function () {
  const { TOKEN_KEY, USER_KEY, apiRequest, escapeHtml, showAlert, hideAlert } = window.CourseHubAPI;

  const ROLE_DASHBOARDS = {
    STUDENT: 'student-dashboard.html',
    INSTRUCTOR: 'instructor-dashboard.html',
    ADMIN: 'admin-dashboard.html',
  };

  function refreshIcons() {
    if (window.CourseHubUI && typeof window.CourseHubUI.refreshIcons === 'function') {
      window.CourseHubUI.refreshIcons();
    }
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getCurrentUser() {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      localStorage.removeItem(USER_KEY);
      return null;
    }
  }

  function setAuthSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearAuthSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function getDashboardPathForRole(role) {
    return ROLE_DASHBOARDS[role] || 'index.html';
  }

  function redirectByRole(role) {
    window.location.href = getDashboardPathForRole(role);
  }

  function logout() {
    clearAuthSession();
    window.location.href = 'login.html';
  }

  function requireAuth(allowedRoles = []) {
    const token = getToken();
    const user = getCurrentUser();
    if (!token || !user) {
      window.location.href = 'login.html';
      return null;
    }
    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      window.location.href = 'index.html';
      return null;
    }
    return user;
  }

  async function syncCurrentUser() {
    const token = getToken();
    if (!token) return null;
    try {
      const result = await apiRequest('/auth/me');
      if (result && result.data && result.data.user) {
        localStorage.setItem(USER_KEY, JSON.stringify(result.data.user));
        return result.data.user;
      }
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        clearAuthSession();
      }
    }
    return getCurrentUser();
  }

  function getRoleBadgeHtml(role) {
    const styles = {
      ADMIN: 'bg-slate-900 text-white ring-1 ring-inset ring-slate-700',
      INSTRUCTOR: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200',
      STUDENT: 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200',
    };
    const cls = styles[role] || 'bg-slate-100 text-slate-700';
    return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide ${cls}">${escapeHtml(
      role
    )}</span>`;
  }

  function isCurrentPage(filename) {
    const path = window.location.pathname.toLowerCase();
    const base = filename.replace('.html', '');
    if (
      filename === 'index.html' &&
      (path === '/' || path.endsWith('/index') || path.endsWith('/index.html'))
    ) {
      return true;
    }
    return path.endsWith(`/${filename}`) || path.endsWith(`/${base}`);
  }

  function renderNavbar() {
    const navContainer = document.getElementById('navbar-actions');
    if (!navContainer) return;

    const user = getCurrentUser();
    const token = getToken();
    const header = navContainer.closest('header');

    const existingPanel = document.getElementById('mobile-nav-panel');
    if (existingPanel) {
      existingPanel.remove();
    }

    const catalogActive = isCurrentPage('index.html');
    const catalogLinkClass = catalogActive
      ? 'text-brand-600 bg-brand-50'
      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80';

    if (token && user) {
      const dashboardHref = getDashboardPathForRole(user.role);
      const dashboardLabel =
        user.role === 'ADMIN'
          ? 'Admin Console'
          : user.role === 'INSTRUCTOR'
          ? 'Instructor Studio'
          : 'My Learning';
      const dashboardActive = isCurrentPage(dashboardHref);
      const dashboardLinkClass = dashboardActive
        ? 'text-brand-600 bg-brand-50'
        : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100/80';

      navContainer.innerHTML = `
        <div class="hidden md:flex items-center gap-2">
          <a href="index.html" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition ${catalogLinkClass}">
            <i data-lucide="book-open" class="w-4 h-4"></i>
            <span>Catalog</span>
          </a>
          <a id="nav-dashboard-link" href="${escapeHtml(dashboardHref)}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition ${dashboardLinkClass}">
            <i data-lucide="layout-dashboard" class="w-4 h-4"></i>
            <span>${escapeHtml(dashboardLabel)}</span>
          </a>
          <div class="flex items-center gap-2.5 pl-3 ml-1 border-l border-slate-200">
            <p class="text-sm font-semibold text-slate-800 max-w-[160px] truncate">${escapeHtml(user.full_name)}</p>
            ${getRoleBadgeHtml(user.role)}
          </div>
          <button id="logout-btn" type="button" class="ml-1 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition">
            <i data-lucide="log-out" class="w-4 h-4"></i>
            <span>Sign Out</span>
          </button>
        </div>

        <button
          id="mobile-nav-toggle"
          type="button"
          aria-expanded="false"
          aria-controls="mobile-nav-panel"
          aria-label="Toggle navigation menu"
          class="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
        >
          <i data-lucide="menu" class="w-5 h-5"></i>
        </button>
      `;

      if (header) {
        const mobilePanel = document.createElement('div');
        mobilePanel.id = 'mobile-nav-panel';
        mobilePanel.className =
          'hidden md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 shadow-lg';
        mobilePanel.innerHTML = `
          <div class="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div class="min-w-0">
              <p class="text-sm font-bold text-slate-900 truncate">${escapeHtml(user.full_name)}</p>
              <p class="text-xs text-slate-500 truncate">${escapeHtml(user.email || '')}</p>
            </div>
            ${getRoleBadgeHtml(user.role)}
          </div>
          <div class="flex flex-col gap-1.5">
            <a href="index.html" class="min-h-[44px] flex items-center gap-2 px-3.5 rounded-xl text-sm font-semibold ${catalogLinkClass}">
              <i data-lucide="book-open" class="w-4 h-4"></i>
              <span>Course Catalog</span>
            </a>
            <a id="mobile-nav-dashboard-link" href="${escapeHtml(dashboardHref)}" class="min-h-[44px] flex items-center gap-2 px-3.5 rounded-xl text-sm font-semibold ${dashboardLinkClass}">
              <i data-lucide="layout-dashboard" class="w-4 h-4"></i>
              <span>${escapeHtml(dashboardLabel)}</span>
            </a>
            <button id="mobile-logout-btn" type="button" class="min-h-[44px] w-full flex items-center gap-2 text-left px-3.5 rounded-xl text-sm font-semibold text-red-700 bg-red-50 hover:bg-red-100 transition">
              <i data-lucide="log-out" class="w-4 h-4"></i>
              <span>Sign Out</span>
            </button>
          </div>
        `;
        header.appendChild(mobilePanel);
      }

      const dashboardLink = document.getElementById('nav-dashboard-link');
      if (dashboardLink) {
        dashboardLink.addEventListener('click', (event) => {
          event.preventDefault();
          redirectByRole(user.role);
        });
      }

      const mobileDashboardLink = document.getElementById('mobile-nav-dashboard-link');
      if (mobileDashboardLink) {
        mobileDashboardLink.addEventListener('click', (event) => {
          event.preventDefault();
          redirectByRole(user.role);
        });
      }

      const logoutBtn = document.getElementById('logout-btn');
      if (logoutBtn) logoutBtn.addEventListener('click', logout);

      const mobileLogoutBtn = document.getElementById('mobile-logout-btn');
      if (mobileLogoutBtn) mobileLogoutBtn.addEventListener('click', logout);
    } else {
      const loginActive = isCurrentPage('login.html');
      const registerActive = isCurrentPage('register.html');

      navContainer.innerHTML = `
        <div class="hidden md:flex items-center gap-2">
          <a href="index.html" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition ${catalogLinkClass}">
            <i data-lucide="book-open" class="w-4 h-4"></i>
            <span>Catalog</span>
          </a>
          <a href="login.html" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            loginActive ? 'text-brand-600 bg-brand-50' : 'text-slate-700 hover:bg-slate-100'
          }">
            <i data-lucide="log-in" class="w-4 h-4"></i>
            <span>Sign In</span>
          </a>
          <a href="register.html" class="ch-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-brand-500 hover:bg-brand-600 shadow-xs transition ${
            registerActive ? 'ring-2 ring-brand-200' : ''
          }">
            <span>Get Started</span>
            <i data-lucide="arrow-right" class="w-4 h-4"></i>
          </a>
        </div>

        <button
          id="mobile-nav-toggle"
          type="button"
          aria-expanded="false"
          aria-controls="mobile-nav-panel"
          aria-label="Toggle navigation menu"
          class="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
        >
          <i data-lucide="menu" class="w-5 h-5"></i>
        </button>
      `;

      if (header) {
        const mobilePanel = document.createElement('div');
        mobilePanel.id = 'mobile-nav-panel';
        mobilePanel.className =
          'hidden md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg';
        mobilePanel.innerHTML = `
          <a href="index.html" class="min-h-[44px] flex items-center gap-2 px-3.5 rounded-xl text-sm font-semibold ${catalogLinkClass}">
            <i data-lucide="book-open" class="w-4 h-4"></i>
            <span>Course Catalog</span>
          </a>
          <a href="login.html" class="min-h-[44px] flex items-center gap-2 px-3.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100">
            <i data-lucide="log-in" class="w-4 h-4"></i>
            <span>Sign In</span>
          </a>
          <a href="register.html" class="min-h-[44px] flex items-center justify-center gap-2 px-4 rounded-xl text-sm font-semibold text-white bg-brand-500 hover:bg-brand-600 shadow-xs">
            <span>Create Free Account</span>
            <i data-lucide="arrow-right" class="w-4 h-4"></i>
          </a>
        `;
        header.appendChild(mobilePanel);
      }
    }

    const toggleBtn = document.getElementById('mobile-nav-toggle');
    const mobilePanel = document.getElementById('mobile-nav-panel');
    if (toggleBtn && mobilePanel) {
      toggleBtn.addEventListener('click', () => {
        const isOpen = !mobilePanel.classList.contains('hidden');
        mobilePanel.classList.toggle('hidden', isOpen);
        toggleBtn.setAttribute('aria-expanded', String(!isOpen));
      });
    }

    refreshIcons();
  }

  function initLoginPage() {
    const form = document.getElementById('login-form');
    if (!form) return;

    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const submitBtn = document.getElementById('login-submit-btn');

    document.querySelectorAll('[data-demo-email]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emailInput.value = btn.getAttribute('data-demo-email') || '';
        passwordInput.value = btn.getAttribute('data-demo-password') || '';
        hideAlert('auth-alert');
      });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert('auth-alert');

      const email = emailInput.value.trim();
      const password = passwordInput.value;

      if (!email || !password) {
        showAlert('auth-alert', 'Enter your email and password.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';

      try {
        const result = await apiRequest('/auth/login', {
          method: 'POST',
          body: { email, password },
          skipAuthClear: true,
        });

        setAuthSession(result.data.token, result.data.user);
        redirectByRole(result.data.user.role);
      } catch (err) {
        showAlert('auth-alert', err.message || 'Unable to sign in.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In';
      }
    });
  }

  function initRegisterPage() {
    const form = document.getElementById('register-form');
    if (!form) return;

    const fullNameInput = document.getElementById('full_name');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const submitBtn = document.getElementById('register-submit-btn');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert('auth-alert');

      const full_name = fullNameInput.value.trim();
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      const selectedRole = form.querySelector('input[name="role"]:checked');
      const role = selectedRole ? selectedRole.value : 'STUDENT';

      if (full_name.length < 2) {
        showAlert('auth-alert', 'Full name must be at least 2 characters.');
        return;
      }
      if (password.length < 6) {
        showAlert('auth-alert', 'Password must be at least 6 characters.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';

      try {
        const result = await apiRequest('/auth/register', {
          method: 'POST',
          body: { full_name, email, password, role },
          skipAuthClear: true,
        });

        setAuthSession(result.data.token, result.data.user);
        redirectByRole(result.data.user.role);
      } catch (err) {
        showAlert('auth-alert', err.message || 'Unable to create account.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Free Account';
      }
    });
  }

  // CRITICAL: Bind login/register handlers synchronously before background session sync
  document.addEventListener('DOMContentLoaded', () => {
    renderNavbar();
    initLoginPage();
    initRegisterPage();

    if (getToken()) {
      syncCurrentUser().then(() => renderNavbar());
    }
  });

  window.CourseHubAuth = {
    getToken,
    getCurrentUser,
    setAuthSession,
    clearAuthSession,
    requireAuth,
    logout,
    renderNavbar,
    getDashboardPathForRole,
    redirectByRole,
  };
})();
