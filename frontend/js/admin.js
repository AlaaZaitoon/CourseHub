(function () {
  const { apiRequest, escapeHtml, formatDate, showAlert, hideAlert } = window.CourseHubAPI;
  const { requireAuth } = window.CourseHubAuth;

  let currentAdmin = null;
  let allCourses = [];
  let allUsers = [];

  function refreshIcons() {
    if (window.CourseHubUI && typeof window.CourseHubUI.refreshIcons === 'function') {
      window.CourseHubUI.refreshIcons();
    }
  }

  function courseStatusBadge(status) {
    const styles = {
      APPROVED: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
      PENDING: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200',
      REJECTED: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
    };
    return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
      styles[status] || 'bg-slate-100 text-slate-700'
    }">${escapeHtml(status)}</span>`;
  }

  function updateStats() {
    const pendingCount = allCourses.filter((c) => c.status === 'PENDING').length;
    const approvedCount = allCourses.filter((c) => c.status === 'APPROVED').length;
    const activeUsersCount = allUsers.filter((u) => u.is_active).length;

    const pEl = document.getElementById('admin-stat-pending');
    const aEl = document.getElementById('admin-stat-approved');
    const uEl = document.getElementById('admin-stat-users');
    const actEl = document.getElementById('admin-stat-active');

    if (window.CourseHubUI && typeof window.CourseHubUI.animateCount === 'function') {
      window.CourseHubUI.animateCount(pEl, pendingCount);
      window.CourseHubUI.animateCount(aEl, approvedCount);
      window.CourseHubUI.animateCount(uEl, allUsers.length);
      window.CourseHubUI.animateCount(actEl, activeUsersCount);
    } else {
      pEl.textContent = String(pendingCount);
      aEl.textContent = String(approvedCount);
      uEl.textContent = String(allUsers.length);
      actEl.textContent = String(activeUsersCount);
    }
  }

  function renderCoursesTable() {
    const filter = document.getElementById('admin-course-filter').value;
    const container = document.getElementById('admin-courses-container');

    const filtered =
      filter === 'ALL' ? allCourses : allCourses.filter((c) => c.status === filter);

    if (filtered.length === 0) {
      container.innerHTML =
        '<p class="p-8 text-center text-sm text-slate-500">No courses match this filter.</p>';
      return;
    }

    const mobileCards = filtered
      .map(
        (course) => `
        <div class="p-4 border-b border-slate-100 last:border-b-0 space-y-3">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="font-bold text-slate-900">${escapeHtml(course.title)}</p>
              <p class="text-xs text-slate-500">${escapeHtml(course.category)} &bull; ${escapeHtml(
          formatDate(course.created_at)
        )}</p>
            </div>
            ${courseStatusBadge(course.status)}
          </div>
          <p class="text-xs text-slate-600">
            <strong>${escapeHtml(course.instructor_name)}</strong> &bull;
            ${escapeHtml(course.lesson_count)} lessons &bull; ${escapeHtml(course.enrolled_count)} enrolled
          </p>
          <div class="flex gap-2">
            <button
              type="button"
              data-moderate-course="${escapeHtml(course.course_id)}"
              data-target-status="APPROVED"
              ${course.status === 'APPROVED' ? 'disabled' : ''}
              class="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold transition"
            >
              Approve
            </button>
            <button
              type="button"
              data-moderate-course="${escapeHtml(course.course_id)}"
              data-target-status="REJECTED"
              ${course.status === 'REJECTED' ? 'disabled' : ''}
              class="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-semibold transition"
            >
              Reject
            </button>
          </div>
        </div>
      `
      )
      .join('');

    container.innerHTML = `
      <div class="md:hidden">${mobileCards}</div>
      <div class="hidden md:block overflow-x-auto">
        <table class="w-full text-left text-sm border-collapse">
          <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th class="py-3 px-5">Course</th>
              <th class="py-3 px-4">Instructor</th>
              <th class="py-3 px-4">Stats</th>
              <th class="py-3 px-4">Status</th>
              <th class="py-3 px-5 text-right">Moderation</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${filtered
              .map(
                (course) => `
              <tr class="hover:bg-slate-50/70 transition">
                <td class="py-4 px-5">
                  <p class="font-bold text-slate-900">${escapeHtml(course.title)}</p>
                  <p class="text-xs text-slate-500">${escapeHtml(course.category)} &bull; ${escapeHtml(
                  formatDate(course.created_at)
                )}</p>
                </td>
                <td class="py-4 px-4">
                  <p class="font-medium text-slate-800">${escapeHtml(course.instructor_name)}</p>
                  <p class="text-xs text-slate-500">${escapeHtml(course.instructor_email)}</p>
                </td>
                <td class="py-4 px-4 text-xs text-slate-600">
                  ${escapeHtml(course.lesson_count)} lessons &bull; ${escapeHtml(course.enrolled_count)} enrolled
                </td>
                <td class="py-4 px-4">${courseStatusBadge(course.status)}</td>
                <td class="py-4 px-5 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    data-moderate-course="${escapeHtml(course.course_id)}"
                    data-target-status="APPROVED"
                    ${course.status === 'APPROVED' ? 'disabled' : ''}
                    class="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold transition"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    data-moderate-course="${escapeHtml(course.course_id)}"
                    data-target-status="REJECTED"
                    ${course.status === 'REJECTED' ? 'disabled' : ''}
                    class="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-semibold transition"
                  >
                    Reject
                  </button>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    container.querySelectorAll('[data-moderate-course]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        hideAlert('admin-alert');
        const courseId = Number(btn.getAttribute('data-moderate-course'));
        const status = btn.getAttribute('data-target-status');
        try {
          await apiRequest(`/admin/courses/${encodeURIComponent(courseId)}/status`, {
            method: 'PATCH',
            body: { status },
          });
          await loadAdminData();
          if (window.showToast) {
            window.showToast(
              `Course ${status === 'APPROVED' ? 'approved' : 'rejected'}.`,
              status === 'APPROVED' ? 'success' : 'warning'
            );
          }
        } catch (err) {
          showAlert('admin-alert', err.message || 'Could not update course status.');
        }
      });
    });

    refreshIcons();
  }

  function renderUsersTable() {
    const filter = document.getElementById('admin-user-filter').value;
    const container = document.getElementById('admin-users-container');

    const filtered = filter === 'ALL' ? allUsers : allUsers.filter((u) => u.role === filter);

    if (filtered.length === 0) {
      container.innerHTML =
        '<p class="p-8 text-center text-sm text-slate-500">No users match this role filter.</p>';
      return;
    }

    const mobileCards = filtered
      .map((u) => {
        const isSelf = currentAdmin && u.user_id === currentAdmin.user_id;
        const statusBadge = u.is_active
          ? '<span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200">Active</span>'
          : '<span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 ring-1 ring-inset ring-red-200">Deactivated</span>';

        return `
          <div class="p-4 border-b border-slate-100 last:border-b-0 space-y-2.5">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="font-bold text-slate-900 truncate">${escapeHtml(u.full_name)}</p>
                <p class="text-xs text-slate-500 truncate">${escapeHtml(u.email)}</p>
              </div>
              ${statusBadge}
            </div>
            <div class="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span>Role: <strong>${escapeHtml(u.role)}</strong></span>
              <span>Joined: ${escapeHtml(formatDate(u.created_at))}</span>
            </div>
            <div>
              ${
                isSelf
                  ? '<span class="text-xs font-medium text-slate-400">Current Admin</span>'
                  : `<button
                       type="button"
                       data-toggle-user="${escapeHtml(u.user_id)}"
                       class="w-full min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                         u.is_active
                           ? 'bg-red-50 hover:bg-red-100 text-red-700'
                           : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                       }"
                     >
                       ${u.is_active ? 'Deactivate' : 'Activate'}
                     </button>`
              }
            </div>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="md:hidden">${mobileCards}</div>
      <div class="hidden md:block overflow-x-auto">
        <table class="w-full text-left text-sm border-collapse">
          <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th class="py-3 px-5">User</th>
              <th class="py-3 px-4">Role</th>
              <th class="py-3 px-4">Status</th>
              <th class="py-3 px-4">Joined</th>
              <th class="py-3 px-5 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${filtered
              .map((u) => {
                const isSelf = currentAdmin && u.user_id === currentAdmin.user_id;
                const statusBadge = u.is_active
                  ? '<span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200">Active</span>'
                  : '<span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 ring-1 ring-inset ring-red-200">Deactivated</span>';

                return `
                  <tr class="hover:bg-slate-50/70 transition">
                    <td class="py-4 px-5">
                      <p class="font-bold text-slate-900">${escapeHtml(u.full_name)}</p>
                      <p class="text-xs text-slate-500">${escapeHtml(u.email)}</p>
                    </td>
                    <td class="py-4 px-4">
                      <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">${escapeHtml(
                        u.role
                      )}</span>
                    </td>
                    <td class="py-4 px-4">${statusBadge}</td>
                    <td class="py-4 px-4 text-xs text-slate-500">${escapeHtml(formatDate(u.created_at))}</td>
                    <td class="py-4 px-5 text-right">
                      ${
                        isSelf
                          ? '<span class="text-xs font-medium text-slate-400">Current Admin</span>'
                          : `<button
                               type="button"
                               data-toggle-user="${escapeHtml(u.user_id)}"
                               class="min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                                 u.is_active
                                   ? 'bg-red-50 hover:bg-red-100 text-red-700'
                                   : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                               }"
                             >
                               ${u.is_active ? 'Deactivate' : 'Activate'}
                             </button>`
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

    container.querySelectorAll('[data-toggle-user]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        hideAlert('admin-alert');
        const userId = Number(btn.getAttribute('data-toggle-user'));
        try {
          const res = await apiRequest(`/admin/users/${encodeURIComponent(userId)}/toggle-status`, {
            method: 'PATCH',
          });
          await loadAdminData();
          if (window.showToast) {
            window.showToast(res.message || 'User status updated.', 'success');
          }
        } catch (err) {
          showAlert('admin-alert', err.message || 'Unable to toggle user status.');
        }
      });
    });

    refreshIcons();
  }

  async function loadAdminData() {
    try {
      const [coursesRes, usersRes] = await Promise.all([
        apiRequest('/admin/courses'),
        apiRequest('/admin/users'),
      ]);
      allCourses = (coursesRes.data && coursesRes.data.courses) || [];
      allUsers = (usersRes.data && usersRes.data.users) || [];
      updateStats();
      renderCoursesTable();
      renderUsersTable();
    } catch (err) {
      showAlert('admin-alert', err.message || 'Unable to load admin console data.');
    }
  }

  function setupTabs() {
    const tabCoursesBtn = document.getElementById('tab-btn-courses');
    const tabUsersBtn = document.getElementById('tab-btn-users');
    const panelCourses = document.getElementById('tab-panel-courses');
    const panelUsers = document.getElementById('tab-panel-users');

    function activate(tab) {
      const isCourses = tab === 'courses';
      panelCourses.classList.toggle('hidden', !isCourses);
      panelUsers.classList.toggle('hidden', isCourses);

      tabCoursesBtn.setAttribute('aria-selected', String(isCourses));
      tabUsersBtn.setAttribute('aria-selected', String(!isCourses));

      tabCoursesBtn.className = isCourses
        ? 'min-h-[44px] inline-flex items-center gap-2 pb-3 text-sm font-bold border-b-2 border-brand-500 text-brand-600 transition'
        : 'min-h-[44px] inline-flex items-center gap-2 pb-3 text-sm font-semibold border-b-2 border-transparent text-slate-500 hover:text-slate-800 transition';
      tabUsersBtn.className = !isCourses
        ? 'min-h-[44px] inline-flex items-center gap-2 pb-3 text-sm font-bold border-b-2 border-brand-500 text-brand-600 transition'
        : 'min-h-[44px] inline-flex items-center gap-2 pb-3 text-sm font-semibold border-b-2 border-transparent text-slate-500 hover:text-slate-800 transition';
    }

    tabCoursesBtn.addEventListener('click', () => activate('courses'));
    tabUsersBtn.addEventListener('click', () => activate('users'));
  }

  document.addEventListener('DOMContentLoaded', () => {
    currentAdmin = requireAuth(['ADMIN']);
    if (!currentAdmin) return;

    setupTabs();
    document.getElementById('admin-course-filter').addEventListener('change', renderCoursesTable);
    document.getElementById('admin-user-filter').addEventListener('change', renderUsersTable);

    loadAdminData();
  });
})();
