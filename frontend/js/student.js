(function () {
  const { apiRequest, escapeHtml, showAlert, hideAlert } = window.CourseHubAPI;
  const { requireAuth } = window.CourseHubAuth;

  function refreshUI(root) {
    if (window.CourseHubUI) {
      window.CourseHubUI.refreshIcons();
      if (root) window.CourseHubUI.observeReveals(root);
    }
  }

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
    if (window.CourseHubUI && typeof window.CourseHubUI.animateCount === 'function') {
      window.CourseHubUI.animateCount(statEnrolled, enrollments.length);
      window.CourseHubUI.animateCount(statCompleted, completedCount);
      window.CourseHubUI.animateCount(statCerts, certCount);
    } else {
      if (statEnrolled) statEnrolled.textContent = String(enrollments.length);
      if (statCompleted) statCompleted.textContent = String(completedCount);
      if (statCerts) statCerts.textContent = String(certCount);
    }

    if (enrollments.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center space-y-3">
          <p class="text-lg font-bold text-slate-800">No enrolled courses yet</p>
          <p class="text-sm text-slate-500">Pick any approved course from the catalog to start learning.</p>
          <div class="pt-1">
            <a href="index.html" class="ch-btn min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold shadow-sm transition">
              <span>Explore Catalog</span>
              <i data-lucide="arrow-right" class="w-4 h-4"></i>
            </a>
          </div>
        </div>
      `;
      refreshUI(grid);
      return;
    }

    grid.innerHTML = enrollments
      .map((item, idx) => {
        const progress = Math.round(Number(item.progress_percent || 0));
        const isDone = progress >= 100;

        let secondaryCta = '';
        if (item.certificate_id) {
          secondaryCta = `
            <a href="certificate.html?id=${encodeURIComponent(item.certificate_id)}"
               class="ch-btn min-h-[44px] flex items-center justify-center gap-1.5 w-full px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition">
              <i data-lucide="award" class="w-4 h-4"></i>
              <span>Certificate (${escapeHtml(item.certificate_id)})</span>
            </a>
          `;
        } else if (item.has_quiz && isDone) {
          secondaryCta = `
            <a href="quiz.html?courseId=${encodeURIComponent(item.course_id)}"
               class="ch-btn min-h-[44px] flex items-center justify-center gap-1.5 w-full px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition">
              <span>Take Final Quiz</span>
              <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </a>
          `;
        } else if (item.has_quiz) {
          secondaryCta = `
            <span class="min-h-[40px] flex items-center justify-center gap-1.5 w-full px-4 py-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-medium">
              <i data-lucide="lock" class="w-3.5 h-3.5"></i>
              <span>Quiz unlocks at 100%</span>
            </span>
          `;
        }

        return `
          <article data-reveal data-reveal-delay="${Math.min(idx * 55, 220)}" class="ch-card bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between gap-2 mb-3.5">
                <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200">
                  ${escapeHtml(item.category)}
                </span>
                <span class="text-xs font-bold ${isDone ? 'text-emerald-600' : 'text-brand-600'}">
                  ${progress}%
                </span>
              </div>

              <h2 class="text-lg font-bold text-slate-900 mb-1 line-clamp-2 font-display">${escapeHtml(
                item.title
              )}</h2>
              <p class="text-xs font-medium text-slate-500 mb-4">${escapeHtml(item.instructor_name)}</p>

              <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden mb-2">
                <div class="ch-progress-fill h-full ${
                  isDone ? 'bg-emerald-500' : 'bg-brand-500'
                } rounded-full transition-all duration-500" style="width: ${progress}%"></div>
              </div>
              <p class="text-xs text-slate-500 mb-5">
                ${escapeHtml(item.completed_lessons)} / ${escapeHtml(item.total_lessons)} lessons completed
              </p>
            </div>

            <div class="space-y-2.5">
              <a href="learn.html?courseId=${encodeURIComponent(item.course_id)}"
                 class="ch-btn min-h-[44px] flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold shadow-xs transition">
                <i data-lucide="play-circle" class="w-4 h-4"></i>
                <span>${progress > 0 ? 'Continue Learning' : 'Start Course'}</span>
              </a>
              ${secondaryCta}
            </div>
          </article>
        `;
      })
      .join('');

    refreshUI(grid);
  }

  async function initStudentDashboard() {
    const grid = document.getElementById('student-enrollments-grid');
    if (!grid) return;

    const user = requireAuth(['STUDENT']);
    if (!user) return;

    grid.innerHTML = Array.from({ length: 3 })
      .map(
        () => `
        <div class="bg-white rounded-2xl border border-slate-200 p-6 animate-pulse space-y-4">
          <div class="h-5 w-24 bg-slate-200 rounded-full"></div>
          <div class="h-6 w-3/4 bg-slate-200 rounded"></div>
          <div class="h-3 w-full bg-slate-100 rounded-full"></div>
          <div class="h-11 w-full bg-slate-200 rounded-xl"></div>
        </div>
      `
      )
      .join('');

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
      mediaView: 'video',
    };

    function applyMediaTabVisibility(hasVideo, hasPdf) {
      const tabsBar = document.getElementById('media-tabs-bar');
      const videoTab = document.getElementById('media-tab-video');
      const pdfTab = document.getElementById('media-tab-pdf');
      const bothTab = document.getElementById('media-tab-both');
      const videoWrapper = document.getElementById('video-wrapper');
      const pdfWrapper = document.getElementById('pdf-wrapper');

      if (!hasVideo && !hasPdf) {
        tabsBar.classList.add('hidden');
        videoWrapper.classList.add('hidden');
        pdfWrapper.classList.add('hidden');
        return;
      }

      if (hasVideo && hasPdf) {
        tabsBar.classList.remove('hidden');
        if (!['video', 'pdf', 'both'].includes(state.mediaView)) {
          state.mediaView = 'video';
        }
      } else {
        tabsBar.classList.add('hidden');
        state.mediaView = hasVideo ? 'video' : 'pdf';
      }

      const showVideo = hasVideo && (state.mediaView === 'video' || state.mediaView === 'both');
      const showPdf = hasPdf && (state.mediaView === 'pdf' || state.mediaView === 'both');

      videoWrapper.classList.toggle('hidden', !showVideo);
      pdfWrapper.classList.toggle('hidden', !showPdf);

      const activeTabCls = 'bg-white text-brand-600 shadow-xs';
      const idleTabCls = 'text-slate-600 hover:text-slate-900';

      if (videoTab) {
        videoTab.setAttribute('aria-selected', String(state.mediaView === 'video'));
        videoTab.className = `min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition ${
          state.mediaView === 'video' ? activeTabCls : idleTabCls
        }`;
      }
      if (pdfTab) {
        pdfTab.setAttribute('aria-selected', String(state.mediaView === 'pdf'));
        pdfTab.className = `min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition ${
          state.mediaView === 'pdf' ? activeTabCls : idleTabCls
        }`;
      }
      if (bothTab) {
        bothTab.setAttribute('aria-selected', String(state.mediaView === 'both'));
        bothTab.className = `hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-bold transition ${
          state.mediaView === 'both' ? activeTabCls : idleTabCls
        }`;
      }
    }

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
               class="ch-btn min-h-[44px] flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs transition">
              <i data-lucide="award" class="w-4 h-4"></i>
              <span>View Certificate</span>
            </a>
          </div>
        `;
        refreshUI();
        return;
      }

      if (!state.quiz) {
        container.innerHTML = `
          <button type="button" disabled
            class="min-h-[44px] w-full px-4 py-2.5 rounded-xl bg-slate-100 text-slate-400 text-sm font-semibold cursor-not-allowed">
            No Quiz Attached Yet
          </button>
        `;
        return;
      }

      if (progress < 100) {
        container.innerHTML = `
          <button type="button" disabled
            title="Complete 100% of lessons to unlock the quiz"
            class="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-xs sm:text-sm font-semibold cursor-not-allowed">
            <i data-lucide="lock" class="w-4 h-4 shrink-0"></i>
            <span>Quiz Locked (${progress}% / 100%)</span>
          </button>
          <p class="text-xs text-slate-500 text-center mt-2">Complete all lessons to unlock.</p>
        `;
        refreshUI();
        return;
      }

      container.innerHTML = `
        <a href="quiz.html?courseId=${encodeURIComponent(state.course.course_id)}"
           class="ch-btn min-h-[44px] flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition">
          <span>Take Final Quiz</span>
          <i data-lucide="arrow-right" class="w-4 h-4"></i>
        </a>
        <p class="text-xs text-emerald-700 text-center mt-2 font-semibold">
          Unlocked &bull; ${escapeHtml(state.quiz.question_count)} questions
        </p>
      `;
      refreshUI();
    }

    function renderProgressSidebar() {
      const progress = Math.round(Number(state.enrollment.progress_percent || 0));
      const completedCount = state.lessons.filter((l) => l.is_completed).length;

      document.getElementById('player-progress-label').textContent = `${progress}%`;
      const bar = document.getElementById('player-progress-bar');
      bar.style.width = `${progress}%`;
      bar.className = `ch-progress-fill h-full transition-all duration-500 rounded-full ${
        progress >= 100 ? 'bg-emerald-500' : 'bg-brand-500'
      }`;
      document.getElementById('player-lesson-counts').textContent =
        `${completedCount} of ${state.lessons.length} lessons completed`;

      const listEl = document.getElementById('player-lesson-list');
      listEl.innerHTML = state.lessons
        .map((lesson) => {
          const isActive = lesson.lesson_id === state.activeLessonId;
          const activeClasses = isActive
            ? 'border-brand-500 bg-brand-50 text-slate-900 shadow-xs'
            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700';

          const statusIcon = lesson.is_completed
            ? '<span class="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0"><i data-lucide="check" class="w-3.5 h-3.5"></i></span>'
            : `<span class="w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center shrink-0">${escapeHtml(
                lesson.lesson_order
              )}</span>`;

          return `
            <li>
              <button type="button" data-select-lesson="${escapeHtml(lesson.lesson_id)}"
                class="min-h-[44px] w-full text-left flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-sm transition ${activeClasses}">
                ${statusIcon}
                <span class="font-semibold line-clamp-2">${escapeHtml(lesson.title)}</span>
              </button>
            </li>
          `;
        })
        .join('');

      listEl.querySelectorAll('[data-select-lesson]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.activeLessonId = Number(btn.getAttribute('data-select-lesson'));
          state.mediaView = 'video';
          renderActiveLesson();
          renderProgressSidebar();
        });
      });

      renderQuizGate();
      refreshUI();
    }

    function renderActiveLesson() {
      const noLessonsEl = document.getElementById('no-lessons-state');
      const videoIframe = document.getElementById('lesson-video-iframe');
      const pdfIframe = document.getElementById('lesson-pdf-iframe');
      const pdfExternal = document.getElementById('lesson-pdf-external');
      const markBtn = document.getElementById('mark-complete-btn');
      const prevBtn = document.getElementById('prev-lesson-btn');
      const nextBtn = document.getElementById('next-lesson-btn');

      if (state.lessons.length === 0) {
        noLessonsEl.classList.remove('hidden');
        applyMediaTabVisibility(false, false);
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

      document.getElementById('active-lesson-order').textContent = `Lesson ${lesson.lesson_order} of ${state.lessons.length}`;
      document.getElementById('active-lesson-title').textContent = lesson.title;

      const hasVideo = Boolean(lesson.video_url);
      const hasPdf = Boolean(lesson.pdf_url);

      if (hasVideo) {
        if (videoIframe.src !== lesson.video_url) {
          videoIframe.src = lesson.video_url;
        }
      } else {
        videoIframe.src = '';
      }

      if (hasPdf) {
        if (pdfIframe.src !== lesson.pdf_url) {
          pdfIframe.src = lesson.pdf_url;
        }
        pdfExternal.href = lesson.pdf_url;
      } else {
        pdfIframe.src = '';
      }

      applyMediaTabVisibility(hasVideo, hasPdf);

      if (lesson.is_completed) {
        markBtn.disabled = true;
        markBtn.innerHTML = '<i data-lucide="check-circle-2" class="w-4 h-4"></i><span>Completed</span>';
        markBtn.className =
          'min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-default shrink-0';
      } else {
        markBtn.disabled = false;
        markBtn.innerHTML = '<i data-lucide="check" class="w-4 h-4"></i><span>Mark Lesson Completed</span>';
        markBtn.className =
          'min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white shadow-sm transition shrink-0';
      }

      const idx = state.lessons.findIndex((l) => l.lesson_id === lesson.lesson_id);
      prevBtn.disabled = idx <= 0;
      nextBtn.disabled = idx >= state.lessons.length - 1;
      refreshUI();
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
          `/enrollments/${encodeURIComponent(state.enrollment.enrollment_id)}/lessons/${encodeURIComponent(
            lesson.lesson_id
          )}/complete`,
          { method: 'POST' }
        );

        lesson.is_completed = true;
        state.enrollment.progress_percent = result.data.progress_percent;
        state.enrollment.completed_lessons = result.data.completed_lessons;
        state.enrollment.total_lessons = result.data.total_lessons;

        renderActiveLesson();
        renderProgressSidebar();

        if (window.showToast) {
          const msg =
            Number(state.enrollment.progress_percent) >= 100
              ? '100% complete! Final Quiz unlocked.'
              : `Lesson completed (${state.enrollment.progress_percent}%).`;
          window.showToast(msg, 'success');
        }
      } catch (err) {
        showAlert('learn-alert', err.message || 'Could not update lesson completion.');
        renderActiveLesson();
      }
    }

    async function loadPlayer() {
      if (!courseId) {
        loadingEl.classList.add('hidden');
        showAlert('learn-alert', 'Missing courseId parameter.');
        return;
      }

      try {
        const result = await apiRequest(`/enrollments/course/${encodeURIComponent(courseId)}`);
        state = {
          ...result.data,
          activeLessonId: null,
          mediaView: 'video',
        };

        document.title = `${state.course.title} — CourseHub`;
        const catBadge = document.getElementById('player-course-category');
        catBadge.textContent = state.course.category;
        catBadge.classList.remove('hidden');

        document.getElementById('player-course-title').textContent = state.course.title;
        document.getElementById('player-course-instructor').textContent = state.course.instructor_name;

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
            state.mediaView = 'video';
            renderActiveLesson();
            renderProgressSidebar();
          }
        });
        document.getElementById('next-lesson-btn').addEventListener('click', () => {
          const idx = state.lessons.findIndex((l) => l.lesson_id === state.activeLessonId);
          if (idx >= 0 && idx < state.lessons.length - 1) {
            state.activeLessonId = state.lessons[idx + 1].lesson_id;
            state.mediaView = 'video';
            renderActiveLesson();
            renderProgressSidebar();
          }
        });

        ['video', 'pdf', 'both'].forEach((viewMode) => {
          const tabBtn = document.getElementById(`media-tab-${viewMode}`);
          if (tabBtn) {
            tabBtn.addEventListener('click', () => {
              state.mediaView = viewMode;
              const current = state.lessons.find((l) => l.lesson_id === state.activeLessonId);
              applyMediaTabVisibility(
                Boolean(current && current.video_url),
                Boolean(current && current.pdf_url)
              );
            });
          }
        });

        renderActiveLesson();
        renderProgressSidebar();

        loadingEl.classList.add('hidden');
        contentEl.classList.remove('hidden');
        refreshUI(contentEl);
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
