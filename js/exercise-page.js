// Màn 7 · pages/student-exercise-do.html — nạp bài tập theo ?exerciseId, dựng stepper, lưu/sửa/xoá nháp
// qua GLStore (bảng drafts) và nộp bài qua API.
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
  const draftBox = document.getElementById('draft-list');
  const draftMsg = document.getElementById('draft-message');
  const draftChip = document.getElementById('draft-chip');

  let stepper = null;
  let allExercises = [];
  let currentExercise = null;

  function exerciseTitleOf(id) {
    const hit = allExercises.filter((item) => item.id === id)[0];
    return hit ? hit.title : id;
  }

  // Bảng nháp đọc từ GLStore (bảng drafts) — cùng nguồn dữ liệu mà nút "Lưu nháp" ghi xuống.
  async function renderDrafts() {
    if (!draftBox) return;
    let rows = [];
    try {
      rows = await api.getDrafts(user.id);
    } catch (error) {
      ui.error(draftBox, error && error.message ? error.message : 'Không đọc được bản nháp.', renderDrafts);
      return;
    }
    ui.clear(draftBox);
    if (draftChip) {
      draftChip.textContent = rows.length ? rows.length + ' bản nháp trong kho demo' : 'Chưa có bản nháp nào';
      draftChip.classList.toggle('is-done', rows.length > 0);
    }
    if (!rows.length) {
      ui.empty(draftBox, 'Chưa có bản nháp nào', 'Viết vào ít nhất một bước rồi bấm "Lưu nháp" để giữ bài giữa chừng.');
      return;
    }
    const wrap = ui.el('div', 'table-scroll');
    const table = ui.el('table', 'data-table mini-table');
    const head = ui.el('tr');
    ['Bài tập', 'Ô đã viết', 'Ký tự', 'Lưu lúc', 'Thao tác'].forEach((label) => head.appendChild(ui.el('th', null, label)));
    const thead = ui.el('thead');
    thead.appendChild(head);
    const body = ui.el('tbody');
    rows.forEach((row) => {
      const tr = ui.el('tr');
      tr.append(
        ui.el('td', null, exerciseTitleOf(row.exerciseId)),
        ui.el('td', 'num', String(row.filled || 0)),
        ui.el('td', 'num', String(row.chars || 0)),
        ui.el('td', null, new Date(row.updatedAt).toLocaleString('vi-VN')),
      );
      const cell = ui.el('td');
      const open = ui.el('button', 'btn btn-ghost btn-sm', row.exerciseId === exerciseId ? 'Mở lại' : 'Sửa bài này');
      open.type = 'button';
      open.addEventListener('click', () => reopen(row));
      const drop = ui.el('button', 'btn btn-ghost btn-sm', 'Xoá nháp');
      drop.type = 'button';
      drop.addEventListener('click', () => remove(row));
      cell.append(open, ' ', drop);
      tr.append(cell);
      body.appendChild(tr);
    });
    table.append(thead, body);
    wrap.appendChild(table);
    draftBox.appendChild(wrap);
  }

  function reopen(row) {
    if (row.exerciseId !== exerciseId) {
      location.href = 'student-exercise-do.html?exerciseId=' + encodeURIComponent(row.exerciseId);
      return;
    }
    if (!stepper) {
      ui.message(draftMsg, 'error', 'Khung làm bài chưa sẵn sàng, thử lại sau giây lát.');
      return;
    }
    stepper.load(row.answers, row.step);
    ui.message(draftMsg, 'success', 'Đã nạp bản nháp lưu lúc ' + new Date(row.updatedAt).toLocaleString('vi-VN') +
      ' vào các ô — sửa xong bấm "Lưu nháp" để ghi đè, hoặc "Nộp bài" để nộp hẳn.');
    const firstStep = currentExercise && currentExercise.steps && currentExercise.steps[0];
    const first = firstStep ? document.getElementById('answer-' + firstStep.id) : null;
    if (first) first.focus();
  }

  async function remove(row) {
    if (!window.confirm('Xoá bản nháp "' + exerciseTitleOf(row.exerciseId) + '" khỏi kho demo?')) return;
    try {
      await api.deleteDraft(row.id, user.id);
      if (row.exerciseId === exerciseId && stepper) stepper.load({}, 0);
      ui.message(draftMsg, 'success', 'Đã xoá bản nháp khỏi kho demo.');
      if (window.GLShell && window.GLShell.toast) window.GLShell.toast('Đã xoá bản nháp.');
      await renderDrafts();
    } catch (error) {
      ui.message(draftMsg, 'error', error && error.message ? error.message : 'Không xoá được bản nháp.');
    }
  }

  async function saveDraftToStore(answers, step) {
    const id = (currentExercise && currentExercise.id) || exerciseId;
    const row = await api.saveDraft({ userId: user.id, exerciseId: id, answers: answers, step: step });
    await renderDrafts();
    return row;
  }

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
      const data = await Promise.all([
        api.getExercises({ includeClosed: true }),
        api.getSubmissions({ userId: user.id }),
        api.getDraft(user.id, exerciseId).catch(() => null),
      ]);
      // js/api.js của SV2 lọc bài theo 'Đã xuất bản', nhưng kho demo trước đây mở bài bằng mốc
      // 'Đang mở' và máy đã nạp kho cũ thì GLStore không tự seed lại. Ở đây loại bản Nháp của
      // giảng viên, giữ 'Đã đóng' để xem lại (stepper tự khoá) nên cả hai kiểu dữ liệu đều chạy.
      const exercises = data[0].filter((row) => row.status !== 'Nháp');
      allExercises = data[0];
      const exercise = exercises.find((row) => row.id === exerciseId) || null;
      if (!exercise) throw new Error('Bài tập chưa xuất bản hoặc đã đóng.');
      exercise.steps = window.GreenLessonApiCompat.shapeSteps(exercise.id, exercise.steps);
      exercise.rubric = (exercise.rubric || []).map((item) =>
        typeof item === 'string' ? item : item.criterion + ' (' + item.points + ' điểm)'
      );
      const submission = data[1].find((item) => item.exerciseId === exercise.id) || null;
      currentExercise = exercise;
      renderMeta(exercise, submission);
      renderScenario(exercise);
      renderSwitch(exercises, exercise);
      resetStepperDom();
      stepper = window.GreenLessonStepper.start({
        exercise: exercise,
        userId: user.id,
        submission: submission,
        draft: data[2],
        closed: exercise.status === 'Đã đóng',
        onSubmit(answers) {
          return api.submitExercise({ userId: user.id, exerciseId: exercise.id, answers: answers })
            .then(async (saved) => {
              await renderDrafts();
              if (window.GLShell && window.GLShell.toast) window.GLShell.toast('Đã ghi nhận bản nộp, chờ giảng viên chấm.');
              return saved;
            });
        },
        onSave(answers, step) {
          return saveDraftToStore(answers, step);
        },
      });
      await renderDrafts();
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
  return { reload: load, drafts: renderDrafts, stepper: () => stepper };
})();

window.GreenLessonExercisePage = GreenLessonExercisePage;
