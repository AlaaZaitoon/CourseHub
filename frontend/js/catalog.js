(function () {
  const { apiRequest, escapeHtml, showAlert, hideAlert } = window.CourseHubAPI;

  const searchInput = document.getElementById('catalog-search');
  const categorySelect = document.getElementById('catalog-category');
  const clearFiltersBtn = document.getElementById('clear-filters-btn');
  const courseGrid = document.getElementById('course-grid');
  const resultsSummary = document.getElementById('results-summary');
  const welcomeBanner = document.getElementById('welcome-banner');

  let debounceTimer = null;

  function checkWelcomeBanner() {
    if (!welcomeBanner) return;
    const params = new URLSearchParams(window.location.search);
    const user = window.CourseHubAuth && window.CourseHubAuth.getCurrentUser();
    if (params.get('welcome') === '1' && user) {
      const dashboardHref =
        window.CourseHubAuth && typeof window.CourseHubAuth.getDashboardPathForRole === 'function'
          ? window.CourseHubAuth.getDashboardPathForRole(user.role)
          : 'index.html';
      welcomeBanner.innerHTML = `
        <span>Welcome back, <strong>${escapeHtml(user.full_name)}</strong> (${escapeHtml(
        user.role
      )}). Browse approved courses below or jump to <a href="${escapeHtml(
        dashboardHref
      )}" class="font-bold underline hover:text-emerald-950">your workspace</a>.</span>
      `;
      welcomeBanner.classList.remove('hidden');
    }
  }

  async function loadCategories() {
    if (!categorySelect) return;
    try {
      const result = await apiRequest('/courses/categories');
      const categories = (result.data && result.data.categories) || [];
      categories.forEach((cat) => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categorySelect.appendChild(option);
      });
    } catch (err) {
      console.warn('[Catalog] Unable to load categories:', err.message);
    }
  }

  function renderLoadingSkeleton() {
    courseGrid.innerHTML = Array.from({ length: 3 })
      .map(
        () => `
        <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden p-6 animate-pulse space-y-4">
          <div class="h-5 w-28 bg-slate-200 rounded-full"></div>
          <div class="h-6 w-3/4 bg-slate-200 rounded"></div>
          <div class="space-y-2">
            <div class="h-4 w-full bg-slate-100 rounded"></div>
            <div class="h-4 w-5/6 bg-slate-100 rounded"></div>
          </div>
          <div class="pt-4 border-t border-slate-100">
            <div class="h-11 w-full bg-slate-200 rounded-xl"></div>
          </div>
        </div>
      `
      )
      .join('');
  }

  function renderCourseCards(courses) {
    if (!courses || courses.length === 0) {
      courseGrid.innerHTML = `
        <div class="col-span-full bg-white border border-dashed border-slate-300 rounded-2xl p-10 sm:p-12 text-center space-y-2">
          <p class="text-lg font-bold text-slate-800">No matching courses found</p>
          <p class="text-sm text-slate-500 max-w-md mx-auto">Try a different keyword or reset the category filter to browse all approved courses.</p>
        </div>
      `;
      return;
    }

    courseGrid.innerHTML = courses
      .map((course) => {
        const lessonLabel = course.lesson_count === 1 ? '1 Lesson' : `${course.lesson_count} Lessons`;
        const quizBadge = course.has_quiz
          ? '<span class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 ring-1 ring-inset ring-emerald-200 px-2.5 py-1 rounded-full">Quiz &amp; Certificate</span>'
          : '';

        return `
          <article class="group bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between overflow-hidden">
            <div class="h-1.5 bg-gradient-to-r from-indigo-600 to-blue-500"></div>
            <div class="p-6 flex-1 flex flex-col justify-between">
              <div>
                <div class="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                  <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100">
                    ${escapeHtml(course.category)}
                  </span>
                  ${quizBadge}
                </div>

                <h3 class="text-lg font-bold text-slate-900 group-hover:text-indigo-700 transition mb-2 line-clamp-2 font-display">
                  ${escapeHtml(course.title)}
                </h3>
                <p class="text-sm text-slate-600 leading-relaxed mb-6 line-clamp-3">
                  ${escapeHtml(course.description)}
                </p>
              </div>

              <div>
                <div class="flex items-center justify-between gap-2 text-xs text-slate-500 border-t border-slate-100 pt-4 mb-4">
                  <span class="font-semibold text-slate-700 truncate">By ${escapeHtml(course.instructor_name)}</span>
                  <span class="shrink-0 font-medium text-slate-600">${escapeHtml(lessonLabel)} &bull; Free</span>
                </div>
                <a
                  href="course.html?id=${encodeURIComponent(course.course_id)}"
                  class="min-h-[44px] flex items-center justify-center w-full px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs transition"
                >
                  View Syllabus &amp; Enroll
                </a>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function fetchAndRenderCourses() {
    if (!courseGrid) return;
    hideAlert('catalog-alert');
    renderLoadingSkeleton();

    const search = searchInput ? searchInput.value.trim() : '';
    const category = categorySelect ? categorySelect.value : '';

    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category && category !== 'all') params.set('category', category);

    const queryString = params.toString() ? `?${params.toString()}` : '';

    try {
      const result = await apiRequest(`/courses${queryString}`);
      const courses = (result.data && result.data.courses) || [];
      if (resultsSummary) {
        resultsSummary.textContent = `Showing ${courses.length} approved ${
          courses.length === 1 ? 'course' : 'courses'
        }`;
      }
      renderCourseCards(courses);
    } catch (err) {
      courseGrid.innerHTML = '';
      if (resultsSummary) resultsSummary.textContent = 'Catalog unavailable';
      showAlert(
        'catalog-alert',
        err.message || 'Unable to load courses. Make sure the backend server is running.'
      );
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!courseGrid) return;

    checkWelcomeBanner();
    await loadCategories();
    await fetchAndRenderCourses();

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(fetchAndRenderCourses, 250);
      });
    }

    if (categorySelect) {
      categorySelect.addEventListener('change', fetchAndRenderCourses);
    }

    if (clearFiltersBtn) {
      clearFiltersBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        if (categorySelect) categorySelect.value = 'all';
        fetchAndRenderCourses();
      });
    }
  });
})();
