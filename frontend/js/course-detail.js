(function () {
  const { apiRequest, escapeHtml, formatDate, showAlert, hideAlert } = window.CourseHubAPI;

  const loadingEl = document.getElementById('course-loading');
  const contentEl = document.getElementById('course-content');
  const ctaContainer = document.getElementById('enroll-cta-container');

  function renderSyllabus(lessons) {
    const listEl = document.getElementById('lesson-syllabus');
    if (!listEl) return;

    if (!lessons || lessons.length === 0) {
      listEl.innerHTML = `
        <li class="p-5 text-sm text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center">
          Lessons have not been published for this course yet.
        </li>
      `;
      return;
    }

    listEl.innerHTML = lessons
      .map(
        (lesson) => `
        <li class="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white transition">
          <div class="flex items-center gap-3.5 min-w-0">
            <span class="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 font-bold text-sm flex items-center justify-center shrink-0">
              ${escapeHtml(lesson.lesson_order)}
            </span>
            <span class="font-semibold text-slate-800 text-sm sm:text-base truncate">${escapeHtml(lesson.title)}</span>
          </div>
          <span class="text-xs font-medium text-slate-500 bg-white border border-slate-200 px-2.5 py-1 rounded-lg shrink-0">
            Video / PDF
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
        <a href="login.html" class="min-h-[44px] flex items-center justify-center w-full px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition">
          Sign In as Student to Enroll
        </a>
        <p class="text-xs text-slate-500 text-center mt-2.5">
          Free access upon registration—takes under 30 seconds.
        </p>
      `;
      return;
    }

    if (user.role !== 'STUDENT') {
      ctaContainer.innerHTML = `
        <div class="rounded-xl bg-slate-100 border border-slate-200 px-4 py-3 text-sm text-slate-700 text-center">
          Signed in as <strong>${escapeHtml(user.role)}</strong>. Only Student accounts can enroll in courses.
        </div>
      `;
      return;
    }

    if (course.enrollment) {
      const pct = Math.round(Number(course.enrollment.progress_percent || 0));
      ctaContainer.innerHTML = `
        <div class="mb-3 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 text-center">
          Already Enrolled &bull; Progress: ${escapeHtml(pct)}%
        </div>
        <a href="learn.html?courseId=${encodeURIComponent(course.course_id)}" class="min-h-[44px] flex items-center justify-center w-full px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition">
          Continue Learning &rarr;
        </a>
      `;
      return;
    }

    ctaContainer.innerHTML = `
      <button id="enroll-now-btn" type="button" class="w-full min-h-[44px] px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition">
        Enroll in Course (Free)
      </button>
      <p class="text-xs text-slate-500 text-center mt-2.5">
        Includes all lessons, final quiz &amp; completion certificate.
      </p>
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
          window.location.href = `learn.html?courseId=${encodeURIComponent(course.course_id)}`;
        } catch (err) {
          showAlert('course-alert', err.message || 'Unable to enroll right now.');
          enrollBtn.disabled = false;
          enrollBtn.textContent = 'Enroll in Course (Free)';
        }
      });
    }
  }

  async function loadCourseDetail() {
    const params = new URLSearchParams(window.location.search);
    const courseId = params.get('id');

    if (!courseId) {
      if (loadingEl) loadingEl.classList.add('hidden');
      showAlert('course-alert', 'No course ID was specified in the URL.');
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
          ? `${course.quiz.title} (${course.quiz.question_count} questions, Pass: ${Math.round(
              Number(course.quiz.passing_score)
            )}%)`
          : 'Completion tracking included';
      }

      renderSyllabus(course.lessons || []);
      renderActionCta(course);

      if (loadingEl) loadingEl.classList.add('hidden');
      if (contentEl) contentEl.classList.remove('hidden');
    } catch (err) {
      if (loadingEl) loadingEl.classList.add('hidden');
      showAlert('course-alert', err.message || 'Unable to load course details.');
    }
  }

  document.addEventListener('DOMContentLoaded', loadCourseDetail);
})();
