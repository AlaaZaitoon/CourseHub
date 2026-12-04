(function () {
  const { apiRequest, formatDate, showAlert } = window.CourseHubAPI;

  const CERT_WIDTH = 1000;
  const CERT_HEIGHT = 707;

  function fitCertificateToViewport() {
    const mainEl = document.getElementById('certificate-main');
    const viewportEl = document.getElementById('certificate-viewport');
    const sheetEl = document.getElementById('certificate-sheet');
    if (!mainEl || !viewportEl || !sheetEl || viewportEl.classList.contains('hidden')) {
      return;
    }

    const styles = window.getComputedStyle(mainEl);
    const padX = (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0);
    const availableWidth = Math.max(260, mainEl.clientWidth - padX);
    const scale = Math.min(1, availableWidth / CERT_WIDTH);

    viewportEl.style.width = `${Math.round(CERT_WIDTH * scale)}px`;
    viewportEl.style.height = `${Math.round(CERT_HEIGHT * scale)}px`;
    sheetEl.style.transform = `scale(${scale})`;
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }

  async function loadCertificate() {
    const params = new URLSearchParams(window.location.search);
    const certId = params.get('id');
    const enrollmentId = params.get('enrollmentId');

    const loadingEl = document.getElementById('cert-loading');
    const viewportEl = document.getElementById('certificate-viewport');
    const printBtn = document.getElementById('print-cert-btn');
    const copyBtn = document.getElementById('copy-cert-link-btn');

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
      viewportEl.classList.remove('hidden');
      printBtn.classList.remove('hidden');
      if (copyBtn) copyBtn.classList.remove('hidden');

      fitCertificateToViewport();
      window.addEventListener('resize', fitCertificateToViewport);

      printBtn.addEventListener('click', () => window.print());

      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const verifyUrl = `${window.location.origin}${window.location.pathname}?id=${encodeURIComponent(
            cert.certificate_id
          )}`;
          try {
            await copyText(verifyUrl);
            if (window.showToast) {
              window.showToast('Verification link copied to clipboard', 'success');
            }
          } catch {
            if (window.showToast) {
              window.showToast('Unable to copy link automatically', 'error');
            }
          }
        });
      }

      if (window.CourseHubUI && typeof window.CourseHubUI.refreshIcons === 'function') {
        window.CourseHubUI.refreshIcons();
      }

      const celebratedKey = `ch_cert_confetti_${cert.certificate_id}`;
      if (!sessionStorage.getItem(celebratedKey)) {
        sessionStorage.setItem(celebratedKey, '1');
        if (window.CourseHubUI && typeof window.CourseHubUI.celebrate === 'function') {
          window.CourseHubUI.celebrate('certificate');
        }
      }
    } catch (err) {
      loadingEl.classList.add('hidden');
      showAlert('cert-alert', err.message || 'Unable to load certificate.');
    }
  }

  document.addEventListener('DOMContentLoaded', loadCertificate);
})();
