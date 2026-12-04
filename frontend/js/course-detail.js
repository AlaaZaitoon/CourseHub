(function () {
  const { apiRequest, escapeHtml, formatDate, showAlert, hideAlert } = window.CourseHubAPI;

  const loadingEl = document.getElementById('course-loading');
  const contentEl = document.getElementById('course-content');
  const ctaContainer = document.getElementById('enroll-cta-container');

  function refreshUI() {
    if (window.CourseHubUI) {
      window.CourseHubUI.refreshIcons();
      window.CourseHubUI.observeReveals(contentEl);
    }
  }

  function renderSyllabus(lessons) {
    const listEl = document.getElementById('lesson-syllabus');
    if (!listEl) return;

    if (!lessons || lessons.length === 0) {
      listEl.innerHTML = `
        <li class="p-5 text-sm text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center">
          No lessons published yet.
        </li>
      `;
      return;
    }

    listEl.innerHTML = lessons
      .map(
        (lesson) => `
        <li class="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-brand-200 transition">
          <div class="flex items-center gap-3.5 min-w-0">
            <span class="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-200 font-bold text-sm flex items-center justify-center shrink-0">
              ${escapeHtml(lesson.lesson_order)}
            </span>
            <span class="font-semibold text-slate-800 text-sm sm:text-base truncate">${escapeHtml(
              lesson.title
            )}</span>
          </div>
          <span class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 bg-white border border-slate-200 px-2.5 py-1 rounded-lg shrink-0">
            <i data-lucide="play-circle" class="w-3.5 h-3.5 text-brand-500"></i>
            <span>Video / PDF</span>
          </span>
        </li>
      `
      )
      .join('');
  }

  function renderActionCta(course) {
    if (!ctaContainer) return;
    const user = window.CourseHubAuth && window.CourseHubAuth.getCurrentUser();

    if (!user) {
      ctaContainer.innerHTML = `
        <a href="login.html" class="ch-btn min-h-[44px] flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm shadow-sm transition">
          <i data-lucide="log-in" class="w-4 h-4"></i>
          <span>Sign In to Enroll</span>
        </a>
        <p class="text-xs text-slate-500 text-center mt-2">Free enrollment for students.</p>
      `;
      return;
    }

    if (user.role !== 'STUDENT') {
      ctaContainer.innerHTML = `
        <div class="rounded-xl bg-slate-100 border border-slate-200 px-4 py-3 text-xs font-medium text-slate-700 text-center">
          Signed in as <strong>${escapeHtml(user.role)}</strong>. Student account required to enroll.
        </div>
      `;
      return;
    }

    if (course.enrollment) {
      const pct = Math.round(Number(course.enrollment.progress_percent || 0));
      ctaContainer.innerHTML = `
        <div class="mb-3 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 text-center">
          Enrolled &bull; Progress: ${escapeHtml(pct)}%
        </div>
        <a href="learn.html?courseId=${encodeURIComponent(course.course_id)}" class="ch-btn min-h-[44px] flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition">
          <span>Continue Learning</span>
          <i data-lucide="arrow-right" class="w-4 h-4"></i>
        </a>
      `;
      return;
    }

    ctaContainer.innerHTML = `
      <button id="enroll-now-btn" type="button" class="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm shadow-sm transition">
        <i data-lucide="sparkles" class="w-4 h-4"></i>
        <span>Enroll for Free</span>
      </button>
      <p class="text-xs text-slate-500 text-center mt-2">Full access to lessons, quiz &amp; certificate.</p>
    `;

    const enrollBtn = document.getElementById('enroll-now-btn');
    if (enrollBtn) {
      enrollBtn.addEventListener('click', async () => {
        hideAlert('course-alert');
        enrollBtn.disabled = true;
        enrollBtn.textContent = 'Enrolling...';
        try {
          await apiRequest('/enrollments', {
            method: 'POST',
            body: { course_id: course.course_id },
          });
          if (window.showToast) window.showToast('Enrolled! Opening course player...', 'success');
          window.location.href = `learn.html?courseId=${encodeURIComponent(course.course_id)}`;
        } catch (err) {
          showAlert('course-alert', err.message || 'Unable to enroll right now.');
          enrollBtn.disabled = false;
          enrollBtn.innerHTML = '<i data-lucide="sparkles" class="w-4 h-4"></i><span>Enroll for Free</span>';
          refreshUI();
        }
      });
    }
  }

  async function loadCourseDetail() {
    const params = new URLSearchParams(window.location.search);
    const courseId = params.get('id');

    if (!courseId) {
      if (loadingEl) loadingEl.classList.add('hidden');
      showAlert('course-alert', 'No course ID specified.');
      return;
    }

    try {
      const result = await apiRequest(`/courses/${encodeURIComponent(courseId)}`);
      const course = result.data && result.data.course;

      document.title = `${course.title} — CourseHub`;
      document.getElementById('course-category').textContent = course.category;
      document.getElementById('course-title').textContent = course.title;
      document.getElementById('course-description').textContent = course.description;
      document.getElementById('course-instructor').textContent = course.instructor_name;
      document.getElementById('course-created').textContent = formatDate(course.created_at);
      document.getElementById('course-lesson-count').textContent = String(course.lesson_count || 0);

      const quizSummaryEl = document.getElementById('course-quiz-summary');
      if (quizSummaryEl) {
        quizSummaryEl.textContent = course.quiz
          ? `${course.quiz.title} (${course.quiz.question_count} Qs, ${Math.round(
              Number(course.quiz.passing_score)
            )}% pass)`
          : 'Completion tracking included';
      }

      renderSyllabus(course.lessons || []);
      renderActionCta(course);

      if (loadingEl) loadingEl.classList.add('hidden');
      if (contentEl) contentEl.classList.remove('hidden');
      refreshUI();
    } catch (err) {
      if (loadingEl) loadingEl.classList.add('hidden');
      showAlert('course-alert', err.message || 'Unable to load course details.');
    }
  }

  document.addEventListener('DOMContentLoaded', loadCourseDetail);
})();
