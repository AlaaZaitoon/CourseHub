(function () {
  const TOKEN_KEY = 'coursehub_token';
  const USER_KEY = 'coursehub_user';

  function getApiBaseUrl() {
    const base = window.COURSEHUB_CONFIG && window.COURSEHUB_CONFIG.API_BASE_URL;
    if (!base) {
      throw new Error('COURSEHUB_CONFIG.API_BASE_URL is not configured.');
    }
    return base.replace(/\/+$/, '');
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  function showAlert(containerId, message, type = 'error') {
    const el = document.getElementById(containerId);
    if (!el) return;

    const palette = {
      error: 'bg-red-50 border-red-200 text-red-800',
      success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      info: 'bg-indigo-50 border-indigo-200 text-indigo-800',
      warning: 'bg-amber-50 border-amber-200 text-amber-900',
    };

    const labels = {
      error: 'Error',
      success: 'Success',
      info: 'Notice',
      warning: 'Attention',
    };

    const classes = palette[type] || palette.error;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.className = `rounded-xl border px-4 py-3 text-sm font-medium flex items-start gap-2.5 shadow-xs ${classes}`;
    el.innerHTML = `
      <span class="font-bold shrink-0 uppercase text-xs tracking-wide mt-0.5">${escapeHtml(
        labels[type] || 'Notice'
      )}:</span>
      <span class="flex-1 leading-relaxed">${escapeHtml(message)}</span>
    `;
    el.classList.remove('hidden');
  }

  function hideAlert(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.textContent = '';
    el.classList.add('hidden');
  }

  async function apiRequest(endpoint, options = {}) {
    const url = `${getApiBaseUrl()}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const token = localStorage.getItem(TOKEN_KEY);

    const headers = {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    };

    if (token && !headers.Authorization && !options.skipAuthClear) {
      headers.Authorization = `Bearer ${token}`;
    }

    let response;
    try {
      response = await fetch(url, {
        ...options,
        headers,
        body:
          options.body && typeof options.body !== 'string'
            ? JSON.stringify(options.body)
            : options.body,
      });
    } catch {
      throw new Error(
        `Unable to connect to the CourseHub API (${getApiBaseUrl()}). Please verify the backend server is running.`
      );
    }

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      if (response.status === 401 && token && !options.skipAuthClear) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      }

      const error = new Error(
        (payload && (payload.error || payload.message)) ||
          `Request failed with status ${response.status}`
      );
      error.status = response.status;
      error.payload = payload;
      throw error;
    }

    return payload;
  }

  window.CourseHubAPI = {
    TOKEN_KEY,
    USER_KEY,
    apiRequest,
    escapeHtml,
    formatDate,
    showAlert,
    hideAlert,
  };
})();
