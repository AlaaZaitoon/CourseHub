// Single source of truth for the CourseHub REST API base URL.
// Automatically uses localhost in development and your Render service URL in production.
window.COURSEHUB_CONFIG = {
  API_BASE_URL:
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://localhost:5000/api'
      : 'https://YOUR-RENDER-BACKEND.onrender.com/api',
};
