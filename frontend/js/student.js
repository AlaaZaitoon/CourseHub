(function () {
  const { apiRequest, escapeHtml, showAlert, hideAlert } = window.CourseHubAPI;
  const { requireAuth } = window.CourseHubAuth;

  // =========================================================================
  // 1. STUDENT DASHBOARD (student-dashboard.html)
  // =========================================================================
  function renderEnrollmentsGrid(enrollments) {
    const grid = document.getElementById('student-enrollments-grid');
    if (!grid) return;

    const completedCount = enrollments.filter((e) => Number(e.progress_percent) >= 100).length;
    const certCount = enrollments.filter((e) => Boolean(e.certificate_id)).length;

    const statEnrolled = document.getElementById('stat-enrolled');
    const statCompleted = document.getElementById('stat-completed');
    const statCerts = document.getElementById('stat-certificates');
    if (statEnrolled) statEnrolled.textContent = String(enrollments.length);
    if (statCompleted) statCompleted.textContent = String(completedCount);
    if (statCerts) statCerts.textContent = String(certCount);

    if (enrollments.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center">
          <p class="text-lg font-bold text-slate-800 mb-1">You haven't enrolled in any courses yet</p>
          <p class="text-sm text-slate-500 mb-5">Explore our approved catalog to start learning for free.</p>
          <a href="index.html" class="inline-flex items-center px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition">
            Explore Catalog
          </a>
        </div>
      `;
      return;
    }

    grid.innerHTML = enrollments
      .map((item) => {
        const progress = Math.round(Number(item.progress_percent || 0));
        const isDone = progress >= 100;

        let secondaryCta = '';
        if (item.certificate_id) {
          secondaryCta = `
            <a href="certificate.html?id=${encodeURIComponent(item.certificate_id)}"
               class="block w-full text-center px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition">
              View Certificate (${escapeHtml(item.certificate_id)})
            </a>
          `;
        } else if (item.has_quiz && isDone) {
          secondaryCta = `
            <a href="quiz.html?courseId=${encodeURIComponent(item.course_id)}"
               class="block w-full text-center px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition">
              Take Final Quiz
            </a>
          `;
        } else if (item.has_quiz) {
          secondaryCta = `
            <span class="block w-full text-center px-4 py-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-medium">
              Quiz unlocks at 100% progress
            </span>
          `;
        }

        return `
          <article class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between gap-2 mb-3">
                <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                  ${escapeHtml(item.category)}
                </span>
                <span class="text-xs font-semibold ${isDone ? 'text-emerald-600' : 'text-slate-500'}">
                  ${progress}% Complete
                </span>
              </div>

              <h2 class="text-lg font-bold text-slate-900 mb-1 line-clamp-2">${escapeHtml(item.title)}</h2>
              <p class="text-xs text-slate-500 mb-4">Instructor: ${escapeHtml(item.instructor_name)}</p>

              <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden mb-2">
                <div class="h-full ${isDone ? 'bg-emerald-500' : 'bg-indigo-600'} transition-all" style="width: ${progress}%"></div>
              </div>
              <p class="text-xs text-slate-500 mb-5">
                ${escapeHtml(item.completed_lessons)} of ${escapeHtml(item.total_lessons)} lessons completed
              </p>
            </div>

            <div class="space-y-2">
              <a href="learn.html?courseId=${encodeURIComponent(item.course_id)}"
                 class="block w-full text-center px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition">
                ${progress > 0 ? 'Continue Learning' : 'Start Learning'}
              </a>
              ${secondaryCta}
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function initStudentDashboard() {
    const grid = document.getElementById('student-enrollments-grid');
    if (!grid) return;

    const user = requireAuth(['STUDENT']);
    if (!user) return;

    grid.innerHTML = '<div class="col-span-full text-sm text-slate-500">Loading your enrolled courses...</div>';
    try {
      const result = await apiRequest('/enrollments/my-courses');
      renderEnrollmentsGrid((result.data && result.data.enrollments) || []);
    } catch (err) {
      grid.innerHTML = '';
      showAlert('student-alert', err.message || 'Unable to load enrolled courses.');
    }
  }

  // =========================================================================
  // 2. LESSON PLAYER (learn.html)
  // =========================================================================
  function initLearnPlayer() {
    const shell = document.getElementById('learn-player-shell');
    if (!shell) return;

    const user = requireAuth(['STUDENT']);
    if (!user) return;

    const params = new URLSearchParams(window.location.search);
    const courseId = params.get('courseId');
    const requestedLessonId = Number(params.get('lessonId'));

    const loadingEl = document.getElementById('learn-loading');
    const contentEl = document.getElementById('learn-content');

    let state = {
      enrollment: null,
      course: null,
      lessons: [],
      quiz: null,
      certificate: null,
      activeLessonId: null,
    };

    function renderQuizGate() {
      const container = document.getElementById('quiz-gate-container');
      if (!container) return;

      const progress = Math.round(Number(state.enrollment.progress_percent || 0));

      if (state.certificate) {
        container.innerHTML = `
          <div class="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center space-y-2.5">
            <p class="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Passed (${Math.round(Number(state.certificate.final_score))}%)
            </p>
            <a href="certificate.html?id=${encodeURIComponent(state.certificate.certificate_id)}"
               class="block w-full px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition">
              View &amp; Print Certificate
            </a>
          </div>
        `;
        return;
      }

      if (!state.quiz) {
        container.innerHTML = `
          <button type="button" disabled
            class="w-full px-4 py-2.5 rounded-xl bg-slate-100 text-slate-400 text-sm font-semibold cursor-not-allowed">
            No Quiz Available Yet
          </button>
        `;
        return;
      }

      if (progress < 100) {
        container.innerHTML = `
          <button type="button" disabled
            title="Complete 100% of lessons to unlock the quiz"
            class="w-full px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-sm font-semibold cursor-not-allowed">
            &#128274; Proceed to Final Quiz (Locked at ${progress}%)
          </button>
          <p class="text-xs text-slate-500 text-center mt-2">
            Complete 100% of lessons to unlock the final quiz.
          </p>
        `;
        return;
      }

      container.innerHTML = `
        <a href="quiz.html?courseId=${encodeURIComponent(state.course.course_id)}"
           class="block w-full text-center px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition">
          Proceed to Final Quiz &rarr;
        </a>
        <p class="text-xs text-emerald-700 text-center mt-2 font-medium">
          100% complete! Quiz unlocked (${escapeHtml(state.quiz.question_count)} questions).
        </p>
      `;
    }

    function renderProgressSidebar() {
      const progress = Math.round(Number(state.enrollment.progress_percent || 0));
      const completedCount = state.lessons.filter((l) => l.is_completed).length;

      document.getElementById('player-progress-label').textContent = `${progress}%`;
      const bar = document.getElementById('player-progress-bar');
      bar.style.width = `${progress}%`;
      bar.className = `h-full transition-all duration-300 ${
        progress >= 100 ? 'bg-emerald-500' : 'bg-indigo-600'
      }`;
      document.getElementById('player-lesson-counts').textContent =
        `${completedCount} of ${state.lessons.length} lessons completed`;

      const listEl = document.getElementById('player-lesson-list');
      listEl.innerHTML = state.lessons
        .map((lesson) => {
          const isActive = lesson.lesson_id === state.activeLessonId;
          const activeClasses = isActive
            ? 'border-indigo-500 bg-indigo-50/70 text-indigo-900'
            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700';

          const statusIcon = lesson.is_completed
            ? '<span class="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center shrink-0">&#10003;</span>'
            : `<span class="w-5 h-5 rounded-full bg-slate-100 text-slate-500 text-xs font-semibold flex items-center justify-center shrink-0">${escapeHtml(lesson.lesson_order)}</span>`;

          return `
            <li>
              <button type="button" data-select-lesson="${escapeHtml(lesson.lesson_id)}"
                class="w-full text-left flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-sm transition ${activeClasses}">
                ${statusIcon}
                <span class="font-medium line-clamp-2">${escapeHtml(lesson.title)}</span>
              </button>
            </li>
          `;
        })
        .join('');

      listEl.querySelectorAll('[data-select-lesson]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.activeLessonId = Number(btn.getAttribute('data-select-lesson'));
          renderActiveLesson();
          renderProgressSidebar();
        });
      });

      renderQuizGate();
    }

    function renderActiveLesson() {
      const noLessonsEl = document.getElementById('no-lessons-state');
      const videoWrapper = document.getElementById('video-wrapper');
      const videoIframe = document.getElementById('lesson-video-iframe');
      const pdfWrapper = document.getElementById('pdf-wrapper');
      const pdfIframe = document.getElementById('lesson-pdf-iframe');
      const pdfExternal = document.getElementById('lesson-pdf-external');
      const markBtn = document.getElementById('mark-complete-btn');
      const prevBtn = document.getElementById('prev-lesson-btn');
      const nextBtn = document.getElementById('next-lesson-btn');

      if (state.lessons.length === 0) {
        noLessonsEl.classList.remove('hidden');
        videoWrapper.classList.add('hidden');
        pdfWrapper.classList.add('hidden');
        markBtn.classList.add('hidden');
        prevBtn.disabled = true;
        nextBtn.disabled = true;
        return;
      }

      noLessonsEl.classList.add('hidden');
      markBtn.classList.remove('hidden');

      const currentIndex = state.lessons.findIndex((l) => l.lesson_id === state.activeLessonId);
      const lesson = currentIndex >= 0 ? state.lessons[currentIndex] : state.lessons[0];
      state.activeLessonId = lesson.lesson_id;

      document.getElementById('active-lesson-order').textContent = `Lesson ${lesson.lesson_order}`;
      document.getElementById('active-lesson-title').textContent = lesson.title;

      if (lesson.video_url) {
        if (videoIframe.src !== lesson.video_url) {
          videoIframe.src = lesson.video_url;
        }
        videoWrapper.classList.remove('hidden');
      } else {
        videoIframe.src = '';
        videoWrapper.classList.add('hidden');
      }

      if (lesson.pdf_url) {
        if (pdfIframe.src !== lesson.pdf_url) {
          pdfIframe.src = lesson.pdf_url;
        }
        pdfExternal.href = lesson.pdf_url;
        pdfWrapper.classList.remove('hidden');
      } else {
        pdfIframe.src = '';
        pdfWrapper.classList.add('hidden');
      }

      if (lesson.is_completed) {
        markBtn.disabled = true;
        markBtn.textContent = 'Completed ✓';
        markBtn.className =
          'px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-100 text-emerald-800 cursor-default shrink-0';
      } else {
        markBtn.disabled = false;
        markBtn.textContent = 'Mark Lesson Completed';
        markBtn.className =
          'px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition shrink-0';
      }

      const idx = state.lessons.findIndex((l) => l.lesson_id === lesson.lesson_id);
      prevBtn.disabled = idx <= 0;
      nextBtn.disabled = idx >= state.lessons.length - 1;
    }

    async function handleMarkCompleted() {
      hideAlert('learn-alert');
      const lesson = state.lessons.find((l) => l.lesson_id === state.activeLessonId);
      if (!lesson || lesson.is_completed) return;

      const markBtn = document.getElementById('mark-complete-btn');
      markBtn.disabled = true;
      markBtn.textContent = 'Saving...';

      try {
        const result = await apiRequest(
          `/enrollments/${encodeURIComponent(state.enrollment.enrollment_id)}/lessons/${encodeURIComponent(lesson.lesson_id)}/complete`,
          { method: 'POST' }
        );

        lesson.is_completed = true;
        state.enrollment.progress_percent = result.data.progress_percent;
        state.enrollment.completed_lessons = result.data.completed_lessons;
        state.enrollment.total_lessons = result.data.total_lessons;

        renderActiveLesson();
        renderProgressSidebar();
      } catch (err) {
        showAlert('learn-alert', err.message || 'Could not update lesson completion.');
        renderActiveLesson();
      }
    }

    async function loadPlayer() {
      if (!courseId) {
        loadingEl.classList.add('hidden');
        showAlert('learn-alert', 'Missing courseId query parameter.');
        return;
      }

      try {
        const result = await apiRequest(`/enrollments/course/${encodeURIComponent(courseId)}`);
        state = {
          ...result.data,
          activeLessonId: null,
        };

        document.title = `${state.course.title} — CourseHub Player`;
        const catBadge = document.getElementById('player-course-category');
        catBadge.textContent = state.course.category;
        catBadge.classList.remove('hidden');

        document.getElementById('player-course-title').textContent = state.course.title;
        document.getElementById('player-course-instructor').textContent =
          `Instructor: ${state.course.instructor_name}`;

        if (state.lessons.length > 0) {
          const requested = state.lessons.find((l) => l.lesson_id === requestedLessonId);
          const firstIncomplete = state.lessons.find((l) => !l.is_completed);
          state.activeLessonId = (requested || firstIncomplete || state.lessons[0]).lesson_id;
        }

        document.getElementById('mark-complete-btn').addEventListener('click', handleMarkCompleted);
        document.getElementById('prev-lesson-btn').addEventListener('click', () => {
          const idx = state.lessons.findIndex((l) => l.lesson_id === state.activeLessonId);
          if (idx > 0) {
            state.activeLessonId = state.lessons[idx - 1].lesson_id;
            renderActiveLesson();
            renderProgressSidebar();
          }
        });
        document.getElementById('next-lesson-btn').addEventListener('click', () => {
          const idx = state.lessons.findIndex((l) => l.lesson_id === state.activeLessonId);
          if (idx >= 0 && idx < state.lessons.length - 1) {
            state.activeLessonId = state.lessons[idx + 1].lesson_id;
            renderActiveLesson();
            renderProgressSidebar();
          }
        });

        renderActiveLesson();
        renderProgressSidebar();

        loadingEl.classList.add('hidden');
        contentEl.classList.remove('hidden');
      } catch (err) {
        loadingEl.classList.add('hidden');
        showAlert('learn-alert', err.message || 'Unable to load enrolled course.');
      }
    }

    loadPlayer();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initStudentDashboard();
    initLearnPlayer();
  });
})();
