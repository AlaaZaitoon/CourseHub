(function () {
  const { apiRequest, escapeHtml, formatDate, showAlert, hideAlert } = window.CourseHubAPI;
  const { requireAuth } = window.CourseHubAuth;

  let coursesCache = [];
  let lessonsCache = [];

  function statusBadge(status) {
    const map = {
      APPROVED: 'bg-emerald-100 text-emerald-700',
      PENDING: 'bg-amber-100 text-amber-800',
      REJECTED: 'bg-red-100 text-red-700',
    };
    const cls = map[status] || 'bg-slate-100 text-slate-700';
    return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${cls}">${escapeHtml(status)}</span>`;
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
      countEl.textContent = `${courses.length} ${courses.length === 1 ? 'course' : 'courses'}`;
    }

    if (courses.length === 0) {
      listEl.innerHTML = `
        <div class="col-span-full bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-500">
          You have not created any courses yet. Use the form above to submit your first course.
        </div>
      `;
      return;
    }

    listEl.innerHTML = courses
      .map((course) => {
        return `
          <article class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between gap-4">
            <div>
              <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                  ${escapeHtml(course.category)}
                </span>
                ${statusBadge(course.status)}
              </div>
              <h3 class="text-lg font-bold text-slate-900 mb-1">${escapeHtml(course.title)}</h3>
              <p class="text-sm text-slate-600 line-clamp-2 mb-4">${escapeHtml(course.description)}</p>
              <div class="flex flex-wrap gap-4 text-xs text-slate-500">
                <span><strong>${escapeHtml(course.lesson_count)}</strong> lessons</span>
                <span><strong>${escapeHtml(course.enrolled_count)}</strong> enrolled</span>
                <span>Quiz: <strong>${course.has_quiz ? 'Configured' : 'Not yet'}</strong></span>
              </div>
            </div>

            <div class="flex flex-wrap gap-2 pt-4 border-t border-slate-100">
              <button type="button" data-action="lessons" data-course-id="${escapeHtml(course.course_id)}"
                class="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition">
                Manage Lessons
              </button>
              <button type="button" data-action="students" data-course-id="${escapeHtml(course.course_id)}"
                class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition">
                Students (${escapeHtml(course.enrolled_count)})
              </button>
              <button type="button" data-action="quiz" data-course-id="${escapeHtml(course.course_id)}"
                class="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition">
                Quiz Builder
              </button>
              <button type="button" data-action="edit" data-course-id="${escapeHtml(course.course_id)}"
                class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition">
                Edit
              </button>
              <button type="button" data-action="delete" data-course-id="${escapeHtml(course.course_id)}"
                class="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition ml-auto">
                Delete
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
        if (action === 'quiz') {
          showAlert(
            'instructor-alert',
            `Quiz Builder for "${course.title}" will be activated in Increment 3.`,
            'info'
          );
        }
      });
    });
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
    if (!window.confirm(`Delete "${course.title}" and all its lessons/enrollments?`)) {
      return;
    }
    try {
      await apiRequest(`/courses/${encodeURIComponent(course.course_id)}`, { method: 'DELETE' });
      await loadMyCourses();
      showAlert('instructor-alert', `Deleted "${course.title}".`, 'success');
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
        '<p class="text-sm text-slate-500 text-center py-6">No lessons yet. Add your first lesson above.</p>';
      return;
    }

    listEl.innerHTML = lessonsCache
      .map(
        (lesson) => `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-white">
          <div class="min-w-0">
            <p class="text-sm font-bold text-slate-900">
              <span class="text-indigo-600">#${escapeHtml(lesson.lesson_order)}</span> ${escapeHtml(lesson.title)}
            </p>
            <div class="flex flex-wrap gap-3 text-xs text-slate-500 mt-1">
              ${lesson.video_url ? `<span class="truncate max-w-xs">Video: ${escapeHtml(lesson.video_url)}</span>` : ''}
              ${lesson.pdf_url ? `<span class="truncate max-w-xs">PDF: ${escapeHtml(lesson.pdf_url)}</span>` : ''}
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" data-edit-lesson="${escapeHtml(lesson.lesson_id)}"
              class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700">
              Edit
            </button>
            <button type="button" data-delete-lesson="${escapeHtml(lesson.lesson_id)}"
              class="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700">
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
        if (!window.confirm('Delete this lesson? Student progress percentages will be recalculated.')) {
          return;
        }
        hideAlert('lessons-modal-alert');
        try {
          await apiRequest(`/lessons/${encodeURIComponent(lessonId)}`, { method: 'DELETE' });
          await refreshLessonsModal(courseId);
          await loadMyCourses();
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
    body.innerHTML = '<p class="text-sm text-slate-500">Loading enrolled students...</p>';
    openModal('students-modal');

    try {
      const result = await apiRequest(`/courses/${encodeURIComponent(course.course_id)}/students`);
      const students = (result.data && result.data.students) || [];

      if (students.length === 0) {
        body.innerHTML =
          '<p class="text-sm text-slate-500 text-center py-6">No students enrolled in this course yet.</p>';
        return;
      }

      body.innerHTML = `
        <div class="overflow-x-auto">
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
                            <div class="h-full ${pct >= 100 ? 'bg-emerald-500' : 'bg-indigo-600'}" style="width: ${pct}%"></div>
                          </div>
                          <span class="text-xs font-semibold text-slate-700">${pct}%</span>
                        </div>
                      </td>
                      <td class="py-3 pr-4 text-xs text-slate-500">${escapeHtml(formatDate(s.enrolled_at))}</td>
                      <td class="py-3 text-xs">
                        ${
                          s.certificate_id
                            ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">${escapeHtml(s.certificate_id)} (${Math.round(Number(s.final_score))}%)</span>`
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

  document.addEventListener('DOMContentLoaded', () => {
    const user = requireAuth(['INSTRUCTOR']);
    if (!user) return;

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });

    document.getElementById('lesson-cancel-edit-btn').addEventListener('click', resetLessonForm);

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
        showAlert(
          'instructor-alert',
          'Course created with PENDING status. An Admin must approve it before students can enroll.',
          'success'
        );
      } catch (err) {
        showAlert('instructor-alert', err.message || 'Could not create course.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Course for Approval';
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
      } catch (err) {
        showAlert('lessons-modal-alert', err.message || 'Unable to save lesson.');
      }
    });

    loadMyCourses();
  });
})();
