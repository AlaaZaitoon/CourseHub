(function () {
  const { apiRequest, formatDate, showAlert } = window.CourseHubAPI;

  async function loadCertificate() {
    const params = new URLSearchParams(window.location.search);
    const certId = params.get('id');
    const enrollmentId = params.get('enrollmentId');

    const loadingEl = document.getElementById('cert-loading');
    const sheetEl = document.getElementById('certificate-sheet');
    const printBtn = document.getElementById('print-cert-btn');

    let endpoint = null;
    if (certId) {
      endpoint = `/certificates/${encodeURIComponent(certId)}`;
    } else if (enrollmentId) {
      endpoint = `/certificates/enrollment/${encodeURIComponent(enrollmentId)}`;
    } else {
      loadingEl.classList.add('hidden');
      showAlert('cert-alert', 'No certificate ID or enrollment ID provided.');
      return;
    }

    try {
      const res = await apiRequest(endpoint);
      const cert = res.data && res.data.certificate;

      document.title = `${cert.certificate_id} — CourseHub Certificate`;
      document.getElementById('cert-student-name').textContent = cert.student_name;
      document.getElementById('cert-course-title').textContent = cert.course_title;
      document.getElementById('cert-category').textContent = cert.category;
      document.getElementById('cert-score').textContent = `${Math.round(Number(cert.final_score))}%`;
      document.getElementById('cert-instructor-name').textContent = cert.instructor_name;
      document.getElementById('cert-issued-date').textContent = formatDate(cert.issued_at);
      document.getElementById('cert-id').textContent = cert.certificate_id;

      loadingEl.classList.add('hidden');
      sheetEl.classList.remove('hidden');
      printBtn.classList.remove('hidden');

      printBtn.addEventListener('click', () => window.print());
    } catch (err) {
      loadingEl.classList.add('hidden');
      showAlert('cert-alert', err.message || 'Unable to load certificate.');
    }
  }

  document.addEventListener('DOMContentLoaded', loadCertificate);
})();
