(function () {
  const { apiRequest, escapeHtml, showAlert, hideAlert } = window.CourseHubAPI;

  const searchInput = document.getElementById('catalog-search');
  const categorySelect = document.getElementById('catalog-category');
  const categoryPillsContainer = document.getElementById('catalog-category-pills');
  const clearFiltersBtn = document.getElementById('clear-filters-btn');
  const courseGrid = document.getElementById('course-grid');
  const resultsSummary = document.getElementById('results-summary');
  const welcomeBanner = document.getElementById('welcome-banner');

  let debounceTimer = null;
  let categoriesList = [];

  function refreshUI() {
    if (window.CourseHubUI) {
      window.CourseHubUI.refreshIcons();
      window.CourseHubUI.observeReveals(courseGrid);
    }
  }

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
        <span>Signed in as <strong>${escapeHtml(user.full_name)}</strong> (${escapeHtml(
        user.role
      )}). Jump to <a href="${escapeHtml(
        dashboardHref
      )}" class="font-bold underline hover:text-emerald-950">your workspace</a>.</span>
      `;
      welcomeBanner.classList.remove('hidden');
    }
  }

  function renderCategoryPills() {
    if (!categoryPillsContainer || !categorySelect) return;
    const activeCat = categorySelect.value || 'all';
    const items = [{ value: 'all', label: 'All Courses' }].concat(
      categoriesList.map((c) => ({ value: c, label: c }))
    );

    categoryPillsContainer.innerHTML = items
      .map((item) => {
        const isActive = item.value === activeCat;
        const cls = isActive
          ? 'bg-brand-500 text-white border-brand-500 shadow-xs'
          : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300 hover:text-brand-600';
        return `
          <button
            type="button"
            data-category-pill="${escapeHtml(item.value)}"
            aria-pressed="${String(isActive)}"
            class="min-h-[36px] px-3.5 py-1.5 rounded-full border text-xs font-semibold transition ${cls}"
          >
            ${escapeHtml(item.label)}
          </button>
        `;
      })
      .join('');

    categoryPillsContainer.querySelectorAll('[data-category-pill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-category-pill') || 'all';
        categorySelect.value = val;
        if (window.CourseHubUI && typeof window.CourseHubUI.syncSelect === 'function') {
          window.CourseHubUI.syncSelect(categorySelect);
        }
        renderCategoryPills();
        fetchAndRenderCourses();
      });
    });
  }

  async function loadCategories() {
    if (!categorySelect) return;
    try {
      const result = await apiRequest('/courses/categories');
      categoriesList = (result.data && result.data.categories) || [];
      categoriesList.forEach((cat) => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categorySelect.appendChild(option);
      });
      renderCategoryPills();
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
        <div class="col-span-full bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center space-y-2">
          <p class="text-base font-bold text-slate-800">No matching courses found</p>
          <p class="text-sm text-slate-500">Try another keyword or reset the category filter.</p>
        </div>
      `;
      return;
    }

    courseGrid.innerHTML = courses
      .map((course, idx) => {
        const lessonLabel = course.lesson_count === 1 ? '1 Lesson' : `${course.lesson_count} Lessons`;
        const quizBadge = course.has_quiz
          ? '<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 ring-1 ring-inset ring-emerald-200 px-2.5 py-0.5 rounded-full"><i data-lucide="award" class="w-3 h-3"></i> Quiz + Cert</span>'
          : '';

        return `
          <article data-reveal data-reveal-delay="${Math.min(idx * 55, 220)}" class="ch-card group bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between overflow-hidden">
            <div class="h-1.5 bg-gradient-to-r from-brand-500 to-cyan-500"></div>
            <div class="p-6 flex-1 flex flex-col justify-between">
              <div>
                <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200">
                    ${escapeHtml(course.category)}
                  </span>
                  ${quizBadge}
                </div>

                <h3 class="text-lg font-bold text-slate-900 group-hover:text-brand-600 transition mb-2 line-clamp-2 font-display">
                  ${escapeHtml(course.title)}
                </h3>
                <p class="text-sm text-slate-600 leading-relaxed mb-5 line-clamp-2">
                  ${escapeHtml(course.description)}
                </p>
              </div>

              <div>
                <div class="flex items-center justify-between gap-2 text-xs text-slate-500 border-t border-slate-100 pt-3.5 mb-4">
                  <span class="inline-flex items-center gap-1.5 font-semibold text-slate-700 truncate">
                    <i data-lucide="user" class="w-3.5 h-3.5 text-slate-400 shrink-0"></i>
                    <span class="truncate">${escapeHtml(course.instructor_name)}</span>
                  </span>
                  <span class="shrink-0 font-semibold text-slate-600">${escapeHtml(lessonLabel)} &bull; Free</span>
                </div>
                <a
                  href="course.html?id=${encodeURIComponent(course.course_id)}"
                  class="ch-btn min-h-[44px] flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold shadow-xs transition"
                >
                  <span>Explore Course</span>
                  <i data-lucide="arrow-right" class="w-4 h-4"></i>
                </a>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    refreshUI();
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
        resultsSummary.textContent = `${courses.length} approved ${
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
    renderCategoryPills();
    await loadCategories();
    await fetchAndRenderCourses();

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(fetchAndRenderCourses, 250);
      });
    }

    if (categorySelect) {
      categorySelect.addEventListener('change', () => {
        renderCategoryPills();
        fetchAndRenderCourses();
      });
    }

    if (clearFiltersBtn) {
      clearFiltersBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        if (categorySelect) {
          categorySelect.value = 'all';
          if (window.CourseHubUI && typeof window.CourseHubUI.syncSelect === 'function') {
            window.CourseHubUI.syncSelect(categorySelect);
          }
        }
        renderCategoryPills();
        fetchAndRenderCourses();
      });
    }
  });
})();
