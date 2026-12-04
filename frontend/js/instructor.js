(function () {
  const { apiRequest, escapeHtml, formatDate, showAlert, hideAlert } = window.CourseHubAPI;
  const { requireAuth } = window.CourseHubAuth;

  let coursesCache = [];
  let lessonsCache = [];
  let quizCache = { quiz: null, questions: [] };

  const MODAL_IDS = ['edit-course-modal', 'lessons-modal', 'students-modal', 'quiz-modal'];

  function refreshUI(root) {
    if (window.CourseHubUI) {
      window.CourseHubUI.refreshIcons();
      if (root) window.CourseHubUI.observeReveals(root);
    }
  }

  async function askConfirmation(title, message, confirmLabel = 'Delete') {
    if (window.CourseHubUI && typeof window.CourseHubUI.confirmAction === 'function') {
      return window.CourseHubUI.confirmAction({ title, message, confirmLabel, tone: 'danger' });
    }
    return window.confirm(message);
  }

  function statusBadge(status) {
    const map = {
      APPROVED: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
      PENDING: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200',
      REJECTED: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
    };
    const cls = map[status] || 'bg-slate-100 text-slate-700';
    return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${cls}">${escapeHtml(
      status
    )}</span>`;
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  function renderCourses(courses) {
    const listEl = document.getElementById('instructor-courses-list');
    const countEl = document.getElementById('instructor-course-count');
    if (countEl) {
      countEl.textContent = `${courses.length} ${courses.length === 1 ? 'Course' : 'Courses'}`;
    }

    if (courses.length === 0) {
      listEl.innerHTML = `
        <div class="col-span-full bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-500">
          No courses yet. Create your first course above.
        </div>
      `;
      return;
    }

    listEl.innerHTML = courses
      .map((course, idx) => {
        return `
          <article data-reveal data-reveal-delay="${Math.min(idx * 55, 220)}" class="ch-card bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between gap-5">
            <div>
              <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200">
                  ${escapeHtml(course.category)}
                </span>
                ${statusBadge(course.status)}
              </div>
              <h3 class="text-lg font-bold text-slate-900 mb-1.5 font-display">${escapeHtml(course.title)}</h3>
              <p class="text-sm text-slate-600 line-clamp-2 mb-4">${escapeHtml(course.description)}</p>
              <div class="flex flex-wrap gap-2.5 text-xs text-slate-600">
                <span class="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200"><strong>${escapeHtml(
                  course.lesson_count
                )}</strong> Lessons</span>
                <span class="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200"><strong>${escapeHtml(
                  course.enrolled_count
                )}</strong> Enrolled</span>
                <span class="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200">Quiz: <strong>${
                  course.has_quiz ? 'Ready' : 'None'
                }</strong></span>
              </div>
            </div>

            <div class="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-4 border-t border-slate-100">
              <button type="button" data-action="lessons" data-course-id="${escapeHtml(course.course_id)}"
                class="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-semibold transition">
                <i data-lucide="list-video" class="w-3.5 h-3.5"></i>
                <span>Lessons</span>
              </button>
              <button type="button" data-action="quiz" data-course-id="${escapeHtml(course.course_id)}"
                class="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition">
                <i data-lucide="help-circle" class="w-3.5 h-3.5"></i>
                <span>Quiz</span>
              </button>
              <button type="button" data-action="students" data-course-id="${escapeHtml(course.course_id)}"
                class="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition">
                <i data-lucide="users" class="w-3.5 h-3.5"></i>
                <span>Students (${escapeHtml(course.enrolled_count)})</span>
              </button>
              <button type="button" data-action="edit" data-course-id="${escapeHtml(course.course_id)}"
                class="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition">
                <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                <span>Edit</span>
              </button>
              <button type="button" data-action="delete" data-course-id="${escapeHtml(course.course_id)}"
                class="col-span-2 sm:col-span-1 sm:ml-auto min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                <span>Delete</span>
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-action');
        const courseId = Number(btn.getAttribute('data-course-id'));
        const course = coursesCache.find((c) => c.course_id === courseId);
        if (!course) return;

        if (action === 'edit') openEditCourseModal(course);
        if (action === 'lessons') openLessonsModal(course);
        if (action === 'students') openStudentsModal(course);
        if (action === 'delete') handleDeleteCourse(course);
        if (action === 'quiz') openQuizModal(course);
      });
    });

    refreshUI(listEl);
  }

  async function loadMyCourses() {
    hideAlert('instructor-alert');
    try {
      const result = await apiRequest('/courses/instructor/my-courses');
      coursesCache = (result.data && result.data.courses) || [];
      renderCourses(coursesCache);
    } catch (err) {
      showAlert('instructor-alert', err.message || 'Unable to load instructor courses.');
    }
  }

  function openEditCourseModal(course) {
    hideAlert('edit-course-alert');
    document.getElementById('edit-course-id').value = course.course_id;
    document.getElementById('edit-course-title').value = course.title;
    document.getElementById('edit-course-category').value = course.category;
    document.getElementById('edit-course-description').value = course.description;
    openModal('edit-course-modal');
  }

  async function handleDeleteCourse(course) {
    const confirmed = await askConfirmation(
      'Delete Course',
      `Delete "${course.title}" along with all lessons, enrollments, and quiz questions?`,
      'Delete Course'
    );
    if (!confirmed) return;

    try {
      await apiRequest(`/courses/${encodeURIComponent(course.course_id)}`, { method: 'DELETE' });
      await loadMyCourses();
      if (window.showToast) window.showToast(`Deleted "${course.title}".`, 'success');
    } catch (err) {
      showAlert('instructor-alert', err.message || 'Could not delete course.');
    }
  }

  function resetLessonForm() {
    document.getElementById('lesson-edit-id').value = '';
    document.getElementById('lesson-title').value = '';
    document.getElementById('lesson-video-url').value = '';
    document.getElementById('lesson-pdf-url').value = '';
    const nextOrder =
      lessonsCache.length > 0
        ? Math.max(...lessonsCache.map((l) => Number(l.lesson_order))) + 1
        : 1;
    document.getElementById('lesson-order').value = String(nextOrder);
    document.getElementById('lesson-form-heading').textContent = 'Add New Lesson';
    document.getElementById('lesson-submit-btn').textContent = 'Add Lesson';
    document.getElementById('lesson-cancel-edit-btn').classList.add('hidden');
  }

  function renderLessonsList(courseId) {
    const listEl = document.getElementById('lessons-modal-list');
    if (lessonsCache.length === 0) {
      listEl.innerHTML =
        '<p class="text-sm text-slate-500 text-center py-6">No lessons yet. Add one above.</p>';
      return;
    }

    listEl.innerHTML = lessonsCache
      .map(
        (lesson) => `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-white">
          <div class="min-w-0">
            <p class="text-sm font-bold text-slate-900">
              <span class="text-brand-600 mr-1">#${escapeHtml(lesson.lesson_order)}</span> ${escapeHtml(
          lesson.title
        )}
            </p>
            <div class="flex flex-wrap gap-3 text-xs text-slate-500 mt-1">
              ${lesson.video_url ? `<span class="truncate max-w-xs">Video: ${escapeHtml(lesson.video_url)}</span>` : ''}
              ${lesson.pdf_url ? `<span class="truncate max-w-xs">PDF: ${escapeHtml(lesson.pdf_url)}</span>` : ''}
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" data-edit-lesson="${escapeHtml(lesson.lesson_id)}"
              class="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700">
              Edit
            </button>
            <button type="button" data-delete-lesson="${escapeHtml(lesson.lesson_id)}"
              class="min-h-[38px] px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700">
              Delete
            </button>
          </div>
        </div>
      `
      )
      .join('');

    listEl.querySelectorAll('[data-edit-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lessonId = Number(btn.getAttribute('data-edit-lesson'));
        const lesson = lessonsCache.find((l) => l.lesson_id === lessonId);
        if (!lesson) return;
        document.getElementById('lesson-edit-id').value = String(lesson.lesson_id);
        document.getElementById('lesson-title').value = lesson.title;
        document.getElementById('lesson-order').value = String(lesson.lesson_order);
        document.getElementById('lesson-video-url').value = lesson.video_url || '';
        document.getElementById('lesson-pdf-url').value = lesson.pdf_url || '';
        document.getElementById('lesson-form-heading').textContent = `Edit Lesson #${lesson.lesson_order}`;
        document.getElementById('lesson-submit-btn').textContent = 'Save Lesson';
        document.getElementById('lesson-cancel-edit-btn').classList.remove('hidden');
      });
    });

    listEl.querySelectorAll('[data-delete-lesson]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const lessonId = Number(btn.getAttribute('data-delete-lesson'));
        const confirmed = await askConfirmation(
          'Delete Lesson',
          'Remove this lesson? Enrolled student progress will recalculate automatically.',
          'Delete Lesson'
        );
        if (!confirmed) return;

        hideAlert('lessons-modal-alert');
        try {
          await apiRequest(`/lessons/${encodeURIComponent(lessonId)}`, { method: 'DELETE' });
          await refreshLessonsModal(courseId);
          await loadMyCourses();
          if (window.showToast) window.showToast('Lesson deleted.', 'success');
        } catch (err) {
          showAlert('lessons-modal-alert', err.message || 'Could not delete lesson.');
        }
      });
    });
  }

  async function refreshLessonsModal(courseId) {
    const result = await apiRequest(`/courses/${encodeURIComponent(courseId)}/lessons`);
    lessonsCache = (result.data && result.data.lessons) || [];
    renderLessonsList(courseId);
    resetLessonForm();
  }

  async function openLessonsModal(course) {
    hideAlert('lessons-modal-alert');
    document.getElementById('lesson-course-id').value = String(course.course_id);
    document.getElementById('lessons-modal-subtitle').textContent = course.title;
    document.getElementById('lessons-modal-list').innerHTML =
      '<p class="text-sm text-slate-500">Loading lessons...</p>';
    openModal('lessons-modal');

    try {
      await refreshLessonsModal(course.course_id);
    } catch (err) {
      showAlert('lessons-modal-alert', err.message || 'Unable to load lessons.');
    }
  }

  async function openStudentsModal(course) {
    hideAlert('students-modal-alert');
    document.getElementById('students-modal-subtitle').textContent = course.title;
    const body = document.getElementById('students-modal-body');
    body.innerHTML = '<p class="text-sm text-slate-500">Loading students...</p>';
    openModal('students-modal');

    try {
      const result = await apiRequest(`/courses/${encodeURIComponent(course.course_id)}/students`);
      const students = (result.data && result.data.students) || [];

      if (students.length === 0) {
        body.innerHTML =
          '<p class="text-sm text-slate-500 text-center py-6">No students enrolled yet.</p>';
        return;
      }

      const mobileCards = students
        .map((s) => {
          const pct = Math.round(Number(s.progress_percent || 0));
          return `
            <div class="rounded-xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/50">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="font-bold text-slate-900 truncate">${escapeHtml(s.full_name)}</p>
                  <p class="text-xs text-slate-500 truncate">${escapeHtml(s.email)}</p>
                </div>
                <span class="text-xs font-bold ${pct >= 100 ? 'text-emerald-600' : 'text-brand-600'}">${pct}%</span>
              </div>
              <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div class="h-full ${pct >= 100 ? 'bg-emerald-500' : 'bg-brand-500'}" style="width: ${pct}%"></div>
              </div>
              <div class="flex items-center justify-between text-xs text-slate-500">
                <span>${escapeHtml(formatDate(s.enrolled_at))}</span>
                <span>${
                  s.certificate_id
                    ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">${escapeHtml(
                        s.certificate_id
                      )}</span>`
                    : 'In progress'
                }</span>
              </div>
            </div>
          `;
        })
        .join('');

      body.innerHTML = `
        <div class="md:hidden space-y-3">${mobileCards}</div>
        <div class="hidden md:block overflow-x-auto">
          <table class="w-full text-left text-sm border-collapse">
            <thead>
              <tr class="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th class="py-2.5 pr-4">Student</th>
                <th class="py-2.5 pr-4">Progress</th>
                <th class="py-2.5 pr-4">Enrolled</th>
                <th class="py-2.5">Certificate</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${students
                .map((s) => {
                  const pct = Math.round(Number(s.progress_percent || 0));
                  return `
                    <tr>
                      <td class="py-3 pr-4">
                        <p class="font-semibold text-slate-900">${escapeHtml(s.full_name)}</p>
                        <p class="text-xs text-slate-500">${escapeHtml(s.email)}</p>
                      </td>
                      <td class="py-3 pr-4 w-44">
                        <div class="flex items-center gap-2">
                          <div class="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div class="h-full ${pct >= 100 ? 'bg-emerald-500' : 'bg-brand-500'}" style="width: ${pct}%"></div>
                          </div>
                          <span class="text-xs font-semibold text-slate-700">${pct}%</span>
                        </div>
                      </td>
                      <td class="py-3 pr-4 text-xs text-slate-500">${escapeHtml(formatDate(s.enrolled_at))}</td>
                      <td class="py-3 text-xs">
                        ${
                          s.certificate_id
                            ? `<span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">${escapeHtml(
                                s.certificate_id
                              )} (${Math.round(Number(s.final_score))}%)</span>`
                            : '<span class="text-slate-400">Not issued</span>'
                        }
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    } catch (err) {
      body.innerHTML = '';
      showAlert('students-modal-alert', err.message || 'Unable to load student roster.');
    }
  }

  function resetQuizQuestionForm() {
    const hasQuiz = Boolean(quizCache && quizCache.quiz);
    document.getElementById('q-edit-id').value = '';
    document.getElementById('quiz-question-form').reset();
    document.getElementById('q-correct').value = 'A';
    if (window.CourseHubUI && typeof window.CourseHubUI.syncSelect === 'function') {
      window.CourseHubUI.syncSelect(document.getElementById('q-correct'));
    }
    document.getElementById('quiz-question-heading').textContent = 'Add MCQ Question';
    document.getElementById('quiz-cancel-edit-btn').classList.add('hidden');
    document.getElementById('quiz-add-question-btn').textContent = hasQuiz
      ? 'Add Question'
      : 'Create Quiz & Add Question';
  }

  function renderQuizModalContent() {
    const quiz = quizCache.quiz;
    const questions = quizCache.questions || [];

    const quizIdInput = document.getElementById('quiz-id');
    const titleInput = document.getElementById('quiz-title-input');
    const passingInput = document.getElementById('quiz-passing-input');
    const saveSettingsBtn = document.getElementById('quiz-save-settings-btn');
    const newBadge = document.getElementById('quiz-new-badge');
    const listEl = document.getElementById('quiz-questions-list');

    if (quiz) {
      quizIdInput.value = String(quiz.quiz_id);
      titleInput.value = quiz.title;
      passingInput.value = String(Math.round(Number(quiz.passing_score)));
      saveSettingsBtn.classList.remove('hidden');
      newBadge.classList.add('hidden');
    } else {
      quizIdInput.value = '';
      titleInput.value = '';
      passingInput.value = '60';
      saveSettingsBtn.classList.add('hidden');
      newBadge.classList.remove('hidden');
    }

    resetQuizQuestionForm();

    if (questions.length === 0) {
      listEl.innerHTML =
        '<p class="text-sm text-slate-500 text-center py-6">No questions yet. Add your first MCQ question above.</p>';
      return;
    }

    listEl.innerHTML = questions
      .map((q, idx) => {
        const opts = [
          ['A', q.option_a],
          ['B', q.option_b],
          ['C', q.option_c],
          ['D', q.option_d],
        ];
        return `
          <div class="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
            <div class="flex items-start justify-between gap-3">
              <p class="text-sm font-bold text-slate-900">
                <span class="text-brand-600">Q${idx + 1}.</span> ${escapeHtml(q.question_text)}
              </p>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" data-edit-question="${escapeHtml(q.question_id)}"
                  class="min-h-[36px] px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700">
                  Edit
                </button>
                <button type="button" data-delete-question="${escapeHtml(q.question_id)}"
                  class="min-h-[36px] px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700">
                  Delete
                </button>
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              ${opts
                .map(([key, text]) => {
                  const isCorrect = key === q.correct_option;
                  return `
                    <div class="px-3 py-2 rounded-lg border ${
                      isCorrect
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }">
                      <span>${key}.</span> ${escapeHtml(text)} ${isCorrect ? '&#10003;' : ''}
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-edit-question]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const questionId = Number(btn.getAttribute('data-edit-question'));
        const qIdx = questions.findIndex((item) => item.question_id === questionId);
        const question = questions[qIdx];
        if (!question) return;

        document.getElementById('q-edit-id').value = String(question.question_id);
        document.getElementById('q-text').value = question.question_text;
        document.getElementById('q-opt-a').value = question.option_a;
        document.getElementById('q-opt-b').value = question.option_b;
        document.getElementById('q-opt-c').value = question.option_c;
        document.getElementById('q-opt-d').value = question.option_d;
        document.getElementById('q-correct').value = question.correct_option;
        if (window.CourseHubUI && typeof window.CourseHubUI.syncSelect === 'function') {
          window.CourseHubUI.syncSelect(document.getElementById('q-correct'));
        }
        document.getElementById('quiz-question-heading').textContent = `Edit Question #${qIdx + 1}`;
        document.getElementById('quiz-add-question-btn').textContent = 'Save Question';
        document.getElementById('quiz-cancel-edit-btn').classList.remove('hidden');

        document.getElementById('quiz-question-form').scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      });
    });

    listEl.querySelectorAll('[data-delete-question]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const questionId = Number(btn.getAttribute('data-delete-question'));
        const courseId = Number(document.getElementById('quiz-course-id').value);
        const confirmed = await askConfirmation(
          'Delete Question',
          'Remove this MCQ question from the quiz?',
          'Delete Question'
        );
        if (!confirmed) return;

        hideAlert('quiz-modal-alert');
        try {
          await apiRequest(`/quizzes/questions/${encodeURIComponent(questionId)}`, {
            method: 'DELETE',
          });
          await refreshQuizModal(courseId);
          if (window.showToast) window.showToast('Question deleted.', 'success');
        } catch (err) {
          showAlert('quiz-modal-alert', err.message || 'Unable to delete question.');
        }
      });
    });
  }

  async function refreshQuizModal(courseId) {
    const result = await apiRequest(`/quizzes/course/${encodeURIComponent(courseId)}/manage`);
    quizCache = result.data || { quiz: null, questions: [] };
    renderQuizModalContent();
  }

  async function openQuizModal(course) {
    hideAlert('quiz-modal-alert');
    document.getElementById('quiz-course-id').value = String(course.course_id);
    document.getElementById('quiz-modal-subtitle').textContent = course.title;
    document.getElementById('quiz-questions-list').innerHTML =
      '<p class="text-sm text-slate-500">Loading quiz...</p>';
    openModal('quiz-modal');

    try {
      await refreshQuizModal(course.course_id);
    } catch (err) {
      showAlert('quiz-modal-alert', err.message || 'Unable to load quiz.');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const user = requireAuth(['INSTRUCTOR']);
    if (!user) return;

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });

    MODAL_IDS.forEach((modalId) => {
      const modalEl = document.getElementById(modalId);
      if (modalEl) {
        modalEl.addEventListener('click', (event) => {
          if (event.target === modalEl) closeModal(modalId);
        });
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        MODAL_IDS.forEach(closeModal);
      }
    });

    document.getElementById('lesson-cancel-edit-btn').addEventListener('click', resetLessonForm);
    document.getElementById('quiz-cancel-edit-btn').addEventListener('click', resetQuizQuestionForm);

    document.getElementById('create-course-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert('instructor-alert');

      const submitBtn = document.getElementById('create-course-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';

      try {
        await apiRequest('/courses', {
          method: 'POST',
          body: {
            title: document.getElementById('course-title').value.trim(),
            category: document.getElementById('course-category').value.trim(),
            description: document.getElementById('course-description').value.trim(),
          },
        });
        event.target.reset();
        await loadMyCourses();
        if (window.showToast) window.showToast('Course submitted for Admin approval!', 'success');
      } catch (err) {
        showAlert('instructor-alert', err.message || 'Could not create course.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i data-lucide="plus-circle" class="w-4 h-4"></i><span>Submit for Approval</span>';
        refreshUI();
      }
    });

    document.getElementById('edit-course-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert('edit-course-alert');
      const courseId = document.getElementById('edit-course-id').value;

      try {
        await apiRequest(`/courses/${encodeURIComponent(courseId)}`, {
          method: 'PUT',
          body: {
            title: document.getElementById('edit-course-title').value.trim(),
            category: document.getElementById('edit-course-category').value.trim(),
            description: document.getElementById('edit-course-description').value.trim(),
          },
        });
        closeModal('edit-course-modal');
        await loadMyCourses();
        if (window.showToast) window.showToast('Course updated.', 'success');
      } catch (err) {
        showAlert('edit-course-alert', err.message || 'Failed to update course.');
      }
    });

    document.getElementById('lesson-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert('lessons-modal-alert');

      const courseId = Number(document.getElementById('lesson-course-id').value);
      const editLessonId = document.getElementById('lesson-edit-id').value;
      const body = {
        title: document.getElementById('lesson-title').value.trim(),
        lesson_order: Number(document.getElementById('lesson-order').value),
        video_url: document.getElementById('lesson-video-url').value.trim(),
        pdf_url: document.getElementById('lesson-pdf-url').value.trim(),
      };

      try {
        if (editLessonId) {
          await apiRequest(`/lessons/${encodeURIComponent(editLessonId)}`, {
            method: 'PUT',
            body,
          });
        } else {
          await apiRequest(`/courses/${encodeURIComponent(courseId)}/lessons`, {
            method: 'POST',
            body,
          });
        }
        await refreshLessonsModal(courseId);
        await loadMyCourses();
        if (window.showToast) {
          window.showToast(editLessonId ? 'Lesson updated.' : 'Lesson added!', 'success');
        }
      } catch (err) {
        showAlert('lessons-modal-alert', err.message || 'Unable to save lesson.');
      }
    });

    document.getElementById('quiz-settings-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert('quiz-modal-alert');
      const quizId = document.getElementById('quiz-id').value;
      const courseId = Number(document.getElementById('quiz-course-id').value);
      if (!quizId) return;

      try {
        await apiRequest(`/quizzes/${encodeURIComponent(quizId)}`, {
          method: 'PUT',
          body: {
            title: document.getElementById('quiz-title-input').value.trim(),
            passing_score: Number(document.getElementById('quiz-passing-input').value),
          },
        });
        await refreshQuizModal(courseId);
        if (window.showToast) window.showToast('Quiz settings saved.', 'success');
      } catch (err) {
        showAlert('quiz-modal-alert', err.message || 'Unable to update quiz settings.');
      }
    });

    document.getElementById('quiz-question-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert('quiz-modal-alert');

      const courseId = Number(document.getElementById('quiz-course-id').value);
      const quizId = document.getElementById('quiz-id').value;
      const editQuestionId = document.getElementById('q-edit-id').value;

      const questionPayload = {
        question_text: document.getElementById('q-text').value.trim(),
        option_a: document.getElementById('q-opt-a').value.trim(),
        option_b: document.getElementById('q-opt-b').value.trim(),
        option_c: document.getElementById('q-opt-c').value.trim(),
        option_d: document.getElementById('q-opt-d').value.trim(),
        correct_option: document.getElementById('q-correct').value,
      };

      try {
        if (editQuestionId) {
          await apiRequest(`/quizzes/questions/${encodeURIComponent(editQuestionId)}`, {
            method: 'PUT',
            body: questionPayload,
          });
        } else if (!quizId) {
          const title = document.getElementById('quiz-title-input').value.trim();
          const passingScore = Number(document.getElementById('quiz-passing-input').value);
          if (title.length < 3) {
            showAlert('quiz-modal-alert', 'Enter a Quiz Title (at least 3 characters) above.');
            return;
          }
          await apiRequest('/quizzes', {
            method: 'POST',
            body: {
              course_id: courseId,
              title,
              passing_score: passingScore,
              questions: [questionPayload],
            },
          });
        } else {
          await apiRequest(`/quizzes/${encodeURIComponent(quizId)}/questions`, {
            method: 'POST',
            body: questionPayload,
          });
        }

        await refreshQuizModal(courseId);
        await loadMyCourses();
        if (window.showToast) {
          window.showToast(editQuestionId ? 'Question updated!' : 'Quiz saved!', 'success');
        }
      } catch (err) {
        showAlert('quiz-modal-alert', err.message || 'Unable to save question.');
      }
    });

    loadMyCourses();
  });
})();
