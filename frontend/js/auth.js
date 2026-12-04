(function () {
  const { TOKEN_KEY, USER_KEY, apiRequest, escapeHtml, showAlert, hideAlert } = window.CourseHubAPI;

  const ROLE_DASHBOARDS = {
    STUDENT: 'student-dashboard.html',
    INSTRUCTOR: 'instructor-dashboard.html',
    ADMIN: 'admin-dashboard.html',
  };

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

  async function redirectByRole(role) {
    const target = getDashboardPathForRole(role);
    try {
      const probe = await fetch(target, { method: 'HEAD' });
      if (probe.ok) {
        window.location.href = target;
        return;
      }
    } catch {
      // Fallback safely if running via file:// or dashboard page is not created yet
    }
    window.location.href = 'index.html?welcome=1';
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
      ADMIN: 'bg-purple-100 text-purple-700',
      INSTRUCTOR: 'bg-amber-100 text-amber-800',
      STUDENT: 'bg-indigo-100 text-indigo-700',
    };
    const cls = styles[role] || 'bg-slate-100 text-slate-700';
    return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${cls}">${escapeHtml(role)}</span>`;
  }

  function renderNavbar() {
    const navContainer = document.getElementById('navbar-actions');
    if (!navContainer) return;

    const user = getCurrentUser();
    const token = getToken();

    if (token && user) {
      const dashboardHref = getDashboardPathForRole(user.role);
      const dashboardLabel =
        user.role === 'ADMIN'
          ? 'Admin Panel'
          : user.role === 'INSTRUCTOR'
          ? 'Instructor Studio'
          : 'My Learning';

      navContainer.innerHTML = `
        <div class="flex flex-wrap items-center gap-3">
          <a href="index.html" class="text-sm font-medium text-slate-600 hover:text-indigo-600 transition">Catalog</a>
          <a id="nav-dashboard-link" href="${escapeHtml(dashboardHref)}" class="text-sm font-medium text-slate-700 hover:text-indigo-600 transition">${escapeHtml(dashboardLabel)}</a>
          <div class="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
            <span class="text-sm font-medium text-slate-800">${escapeHtml(user.full_name)}</span>
            ${getRoleBadgeHtml(user.role)}
          </div>
          <button id="logout-btn" type="button" class="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition">
            Logout
          </button>
        </div>
      `;

      const dashboardLink = document.getElementById('nav-dashboard-link');
      if (dashboardLink) {
        dashboardLink.addEventListener('click', async (event) => {
          event.preventDefault();
          await redirectByRole(user.role);
        });
      }

      const logoutBtn = document.getElementById('logout-btn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
      }
    } else {
      navContainer.innerHTML = `
        <div class="flex items-center gap-3">
          <a href="index.html" class="text-sm font-medium text-slate-600 hover:text-indigo-600 transition">Catalog</a>
          <a href="login.html" class="px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 transition">Login</a>
          <a href="register.html" class="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition">Get Started</a>
        </div>
      `;
    }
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
        showAlert('auth-alert', 'Please enter both email and password.');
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
        await redirectByRole(result.data.user.role);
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
        await redirectByRole(result.data.user.role);
      } catch (err) {
        showAlert('auth-alert', err.message || 'Unable to create account.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Account';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    renderNavbar();
    await syncCurrentUser();
    renderNavbar();
    initLoginPage();
    initRegisterPage();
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
