(function () {
  const { apiRequest, escapeHtml, showAlert, hideAlert } = window.CourseHubAPI;
  const { requireAuth } = window.CourseHubAuth;

  let quizState = null;

  function renderQuestions(questions) {
    const container = document.getElementById('quiz-questions-container');
    const total = questions.length;
    container.innerHTML = questions
      .map((q, index) => {
        const options = [
          ['A', q.option_a],
          ['B', q.option_b],
          ['C', q.option_c],
          ['D', q.option_d],
        ];
        return `
          <fieldset class="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
            <div class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Question ${index + 1} of ${total}
            </div>
            <legend class="text-base sm:text-lg font-bold text-slate-900 mb-4 leading-snug">
              ${escapeHtml(q.question_text)}
            </legend>
            <div class="space-y-2.5">
              ${options
                .map(
                  ([letter, text]) => `
                  <label class="flex items-start gap-3.5 min-h-[48px] p-3.5 rounded-xl border-2 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 has-[:checked]:border-indigo-600 has-[:checked]:bg-indigo-50/70 cursor-pointer transition">
                    <input
                      type="radio"
                      name="question_${escapeHtml(q.question_id)}"
                      value="${letter}"
                      class="mt-1 text-indigo-600 focus:ring-indigo-500 shrink-0"
                    />
                    <span class="text-sm text-slate-800 leading-relaxed">
                      <strong class="text-slate-900 mr-1.5">${letter}.</strong> ${escapeHtml(text)}
                    </span>
                  </label>
                `
                )
                .join('')}
            </div>
          </fieldset>
        `;
      })
      .join('');
  }

  function renderResultCard(result, courseId) {
    const card = document.getElementById('quiz-result-card');
    card.classList.remove('hidden');

    if (result.passed) {
      const certId = result.certificate && result.certificate.certificate_id;
      card.className =
        'rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8 shadow-xs space-y-4';
      card.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-200 text-emerald-900 mb-2">
              ASSESSMENT PASSED
            </span>
            <h2 class="text-2xl font-extrabold text-emerald-950 font-display">
              Final Score: ${escapeHtml(result.score)}%
            </h2>
            <p class="text-sm text-emerald-900 mt-1">
              You answered ${escapeHtml(result.correct_count)} of ${escapeHtml(
        result.total_questions
      )} questions correctly (Required: ${escapeHtml(result.passing_score)}%).
            </p>
            ${
              certId
                ? `<p class="text-xs font-mono font-bold text-emerald-800 mt-2">Issued Certificate: ${escapeHtml(
                    certId
                  )}</p>`
                : ''
            }
          </div>
          ${
            certId
              ? `<a href="certificate.html?id=${encodeURIComponent(certId)}"
                    class="min-h-[44px] inline-flex items-center justify-center px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition shrink-0">
                   View &amp; Print Certificate
                 </a>`
              : ''
          }
        </div>
      `;
    } else {
      card.className =
        'rounded-2xl border border-red-200 bg-red-50 p-6 sm:p-8 shadow-xs space-y-4';
      card.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-red-200 text-red-900 mb-2">
              SCORE BELOW PASSING THRESHOLD
            </span>
            <h2 class="text-2xl font-extrabold text-red-950 font-display">
              Your Score: ${escapeHtml(result.score)}%
            </h2>
            <p class="text-sm text-red-900 mt-1">
              You answered ${escapeHtml(result.correct_count)} of ${escapeHtml(
        result.total_questions
      )} questions correctly. Required passing score is ${escapeHtml(result.passing_score)}%.
            </p>
          </div>
          <div class="flex flex-wrap gap-2.5 shrink-0">
            <a href="learn.html?courseId=${encodeURIComponent(courseId)}"
               class="min-h-[44px] inline-flex items-center px-4 py-2.5 rounded-xl border border-red-300 bg-white text-red-800 text-sm font-semibold hover:bg-red-100 transition">
              Review Lessons
            </a>
            <button id="retake-quiz-btn" type="button"
               class="min-h-[44px] inline-flex items-center px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition">
              Retake Quiz
            </button>
          </div>
        </div>
      `;

      const retakeBtn = document.getElementById('retake-quiz-btn');
      if (retakeBtn) {
        retakeBtn.addEventListener('click', () => {
          document.getElementById('quiz-attempt-form').reset();
          card.classList.add('hidden');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      }
    }

    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function initQuizPage() {
    const user = requireAuth(['STUDENT']);
    if (!user) return;

    const params = new URLSearchParams(window.location.search);
    const courseId = params.get('courseId');

    const loadingEl = document.getElementById('quiz-loading');
    const lockedCard = document.getElementById('quiz-locked-card');
    const shell = document.getElementById('quiz-shell');

    if (courseId) {
      const learnHref = `learn.html?courseId=${encodeURIComponent(courseId)}`;
      document.getElementById('back-to-learn-link').href = learnHref;
      document.getElementById('locked-return-btn').href = learnHref;
    } else {
      loadingEl.classList.add('hidden');
      showAlert('quiz-alert', 'Missing courseId parameter.');
      return;
    }

    try {
      const res = await apiRequest(`/quizzes/course/${encodeURIComponent(courseId)}`);
      quizState = res.data;

      document.title = `${quizState.quiz.title} — CourseHub`;
      document.getElementById('quiz-course-title').textContent = quizState.course_title;
      document.getElementById('quiz-title').textContent = quizState.quiz.title;
      document.getElementById('quiz-passing-badge').textContent = `Passing Score: ${Math.round(
        Number(quizState.quiz.passing_score)
      )}%`;
      document.getElementById('quiz-count-label').textContent = `${quizState.questions.length} ${
        quizState.questions.length === 1 ? 'Question' : 'Questions'
      }`;

      if (quizState.existing_certificate) {
        const cert = quizState.existing_certificate;
        const banner = document.getElementById('existing-cert-banner');
        document.getElementById('existing-cert-text').textContent =
          `Already passed with ${Math.round(Number(cert.final_score))}% (${cert.certificate_id}).`;
        document.getElementById('existing-cert-link').href =
          `certificate.html?id=${encodeURIComponent(cert.certificate_id)}`;
        banner.classList.remove('hidden');
      }

      renderQuestions(quizState.questions);

      loadingEl.classList.add('hidden');
      shell.classList.remove('hidden');
    } catch (err) {
      loadingEl.classList.add('hidden');
      if (err.status === 403) {
        document.getElementById('quiz-locked-message').textContent = err.message;
        lockedCard.classList.remove('hidden');
      } else {
        showAlert('quiz-alert', err.message || 'Unable to load quiz.');
      }
      return;
    }

    document.getElementById('quiz-attempt-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert('quiz-alert');

      const answers = [];
      for (const q of quizState.questions) {
        const checked = document.querySelector(`input[name="question_${q.question_id}"]:checked`);
        if (!checked) {
          showAlert('quiz-alert', 'Please answer every question before submitting your quiz.');
          return;
        }
        answers.push({
          question_id: q.question_id,
          selected_option: checked.value,
        });
      }

      const submitBtn = document.getElementById('quiz-submit-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Grading...';

      try {
        const res = await apiRequest(`/quizzes/${encodeURIComponent(quizState.quiz.quiz_id)}/submit`, {
          method: 'POST',
          body: { answers },
        });
        renderResultCard(res.data, courseId);
      } catch (err) {
        showAlert('quiz-alert', err.message || 'Unable to submit quiz.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Quiz Answers';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initQuizPage);
})();
