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
      error: 'bg-red-50 border-red-200 text-red-700',
      success: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      info: 'bg-blue-50 border-blue-200 text-blue-700',
      warning: 'bg-amber-50 border-amber-200 text-amber-800',
    };

    const classes = palette[type] || palette.error;
    el.className = `rounded-xl border px-4 py-3 text-sm font-medium ${classes}`;
    el.textContent = message;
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

    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
      body:
        options.body && typeof options.body !== 'string'
          ? JSON.stringify(options.body)
          : options.body,
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      // Clear stale token on 401 when request included an auth token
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
