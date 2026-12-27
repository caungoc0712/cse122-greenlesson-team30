// Màn 7 · pages/student-exercise-do.html — nạp bài tập theo ?exerciseId, dựng stepper, nộp bài qua API.
const GreenLessonExercisePage = (() => {
  const api = window.GreenLessonAPI;
  const aqi = window.GreenLessonAqi;
  const ui = window.GreenLessonUI;
  const access = window.GreenLessonAccess;
  // Khung ứng dụng + guard vai trò do js/shell.js lo (key menu: student-exercise-do).
  if (window.GLShell) window.GLShell.init({ role: 'student', active: 'student-exercise-do' });
  const user = access ? access.require({ roles: ['student'], returnTo: 'student-exercise-do.html' }) : { id: 'u3' };
  if (!user) return null;

  const params = new URLSearchParams(location.search);
  const exerciseId = params.get('exerciseId') || 'e1';
  const titleBox = document.getElementById('exercise-title');
  const metaBox = document.getElementById('exercise-meta');
  const scenarioBox = document.getElementById('exercise-scenario');
  const rubricBox = document.getElementById('exercise-rubric');
  const listBox = document.getElementById('exercise-list');
  const railBox = document.getElementById('stepper-rail');
  const panelsBox = document.getElementById('stepper-panels');
  const resultBox = document.getElementById('result-panel');

  function resetStepperDom() {
    if (railBox) ui.clear(railBox);
    if (panelsBox) ui.clear(panelsBox);
    if (resultBox) {
      resultBox.hidden = true;
      ui.clear(resultBox);
    }
    ['step-prev', 'step-next', 'step-save', 'step-submit'].forEach((id) => {
      const node = document.getElementById(id);
      if (node) node.hidden = false;
    });
    const message = document.getElementById('stepper-message');
    if (message) {
      message.hidden = true;
      message.textContent = '';
    }
  }

  function renderMeta(exercise, submission) {
    if (titleBox) titleBox.textContent = exercise.title;
    if (!metaBox) return;
    const due = new Date(exercise.dueAt).getTime() - Date.now();
    const days = Math.ceil(due / 86400000);
    metaBox.textContent = (exercise.status || 'Đang mở') + ' · hạn ' + (exercise.dueAt ? aqi.formatTime(exercise.dueAt) : 'chưa rõ') +
      (days < 0 ? ' · quá hạn ' + Math.abs(days) + ' ngày' : ' · còn ' + days + ' ngày') +
      ' · ' + (exercise.steps || []).length + ' bước · trạng thái bài của bạn: ' + ((submission && submission.status) || 'Chưa làm');
    metaBox.classList.toggle('is-late', days < 0);
  }

  function renderScenario(exercise) {
    if (!scenarioBox) return;
    ui.clear(scenarioBox);
    ui.busy(scenarioBox, false);
    scenarioBox.appendChild(ui.el('p', 'widget-title', 'Đề bài tình huống'));
    scenarioBox.appendChild(ui.el('p', 'scenario-text', exercise.scenario || exercise.summary || ''));
    if (rubricBox) {
      ui.clear(rubricBox);
      ui.busy(rubricBox, false);
      rubricBox.appendChild(ui.el('p', 'widget-title', 'Tiêu chí chấm'));
      const list = ui.el('ul', 'rubric-list');
      (exercise.rubric || []).forEach((item) => list.appendChild(ui.el('li', null, item)));
      rubricBox.appendChild(list);
    }
  }

  function renderSwitch(exercises, current) {
    if (!listBox) return;
    ui.clear(listBox);
    ui.busy(listBox, false);
    if (!exercises.length) {
      ui.empty(listBox, 'Chưa có bài tập đang mở', 'Khi giảng viên mở bài tập, danh sách này sẽ hiển thị.');
      return;
    }
    exercises.forEach((exercise) => {
      const closed = exercise.status === 'Đã đóng';
      const link = ui.el('a', 'exercise-switch-item' + (exercise.id === current.id ? ' is-current' : '') + (closed ? ' is-closed' : ''), exercise.title);
      link.href = 'student-exercise-do.html?exerciseId=' + encodeURIComponent(exercise.id);
      const note = ui.el('span', 'exercise-switch-note',
        closed ? 'đã đóng' : 'hạn ' + aqi.formatDay(exercise.dueAt));
      link.appendChild(note);
      listBox.appendChild(link);
    });
  }

  function bindSubmitSuccess() {
    const submitBtn = document.getElementById('step-submit');
    if (!submitBtn) return;
    // js/modules/stepper.js tự hiện dòng "Nộp bài lúc ..." nên trang chỉ bắt sự kiện click
    // để bật màn thành công khi bản nộp thật sự được chấp nhận.
    submitBtn.addEventListener('click', () => {
      let waited = 0;
      const timer = window.setInterval(() => {
        waited += 120;
        const message = document.getElementById('stepper-message');
        const text = message ? message.textContent : '';
        if (message && !message.hidden && /Nộp bài lúc/.test(text)) {
          if (window.GLPageState) window.GLPageState.flash('success');
          window.clearInterval(timer);
          return;
        }
        if (!submitBtn.disabled && waited > 600) window.clearInterval(timer);
      }, 120);
    });
  }

  async function load() {
    if (window.GLPageState) window.GLPageState.show('loading');
    if (panelsBox) ui.loading(panelsBox, 3, 'row');
    if (scenarioBox) ui.loading(scenarioBox, 2, 'row');
    try {
      const [exercises, submissions] = await Promise.all([
        api.getExercises({ status: 'Đã xuất bản' }),
        api.getSubmissions({ userId: user.id }),
      ]);
      const exercise = exercises.find((row) => row.id === exerciseId);
      if (!exercise) throw new Error('Bài tập chưa xuất bản hoặc đã đóng.');
      exercise.steps = window.GreenLessonApiCompat.shapeSteps(exercise.id, exercise.steps);
      exercise.rubric = (exercise.rubric || []).map((item) =>
        typeof item === 'string' ? item : item.criterion + ' (' + item.points + ' điểm)'
      );
      const submission = submissions.find((item) => item.exerciseId === exercise.id) || null;
      renderMeta(exercise, submission);
      renderScenario(exercise);
      renderSwitch(exercises, exercise);
      resetStepperDom();
      window.GreenLessonStepper.start({
        exercise: exercise,
        userId: user.id,
        submission: submission,
        closed: exercise.status === 'Đã đóng',
        onSubmit(answers) {
          return api.submitExercise({ userId: user.id, exerciseId: exercise.id, answers: answers });
        },
      });
      if (!(exercise.steps || []).length) {
        if (window.GLPageState) window.GLPageState.show('empty');
      } else if (window.GLPageState) {
        window.GLPageState.flash('success');
      }
    } catch (error) {
      if (window.GLPageState) window.GLPageState.show('error');
      if (panelsBox) ui.error(panelsBox, error && error.message ? error.message : 'Không tải được bài tập.', load);
      if (scenarioBox) ui.clear(scenarioBox);
    }
  }

  load();

  /* ----- bốn màn trạng thái của trang (xem docs/screen-list.md, mục trạng thái) ----- */
  var stateHost = document.querySelector('[data-state-host]');
  var stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  var DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';


  function showState(kind) {
    stateBoxes.forEach(function (box) {
      box.hidden = box.getAttribute('data-page-state') !== (DEMO_PIN || kind);
    });
    if (stateHost) stateHost.hidden = Boolean(kind);
  }

  window.GLPageState = {
    show: showState,
    clear: function () { showState(''); },
    flash: function (kind) {
      showState(kind);
      setTimeout(showState.bind(null, ''), 2500);
    },
  };

  stateBoxes.forEach(function (box) {
    var retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', function () { window.location.reload(); });
  });

  var demoState = new URLSearchParams(window.location.search).get('state');
  if (demoState && stateBoxes.some(function (b) { return b.getAttribute('data-page-state') === demoState; })) {
    showState(demoState);
  }

  bindSubmitSuccess();
  return { reload: load };
})();

window.GreenLessonExercisePage = GreenLessonExercisePage;
