// Màn 4 · pages/student-dashboard.html — KPI tiến độ, banner cảnh báo AQI, danh sách bài tập sắp hạn,
// mục tiêu tuần ghi qua GLStore (users.studyGoal) và bản ghi hoạt động tổng hợp từ 4 luồng ghi của
// sinh viên (drafts / simResults / lessonProgress / readingRequests).
const GreenLessonDashboard = (() => {
  const api = window.GreenLessonAPI;
  const aqi = window.GreenLessonAqi;
  const ui = window.GreenLessonUI;
  const access = window.GreenLessonAccess;
  // Khung ứng dụng + guard vai trò do js/shell.js lo (key menu: student-dashboard).
  if (window.GLShell) window.GLShell.init({ role: 'student', active: 'student-dashboard' });
  const user = access ? access.require({ roles: ['student'], returnTo: 'student-dashboard.html' }) : { id: 'u3', name: 'Sinh viên' };
  if (!user) return null;

  const TRACK_KEY = 'greenlesson-track-progress-v1';
  const LESSON_DONE_KEY = 'greenlesson-lesson-done-v1';
  const greeting = document.getElementById('student-greeting');
  const kpiBox = document.getElementById('kpi-cards');
  const bannerBox = document.getElementById('aqi-banner');
  const exerciseBox = document.getElementById('exercise-list');
  const lessonBox = document.getElementById('lesson-list');
  const resetBtn = document.getElementById('reset-local');
  const goalForm = document.getElementById('goal-form');
  const goalMsg = document.getElementById('goal-message');
  const goalChip = document.getElementById('goal-chip');
  const goalDetail = document.getElementById('goal-detail');
  const goalSubmit = document.getElementById('goal-submit');
  const minutesField = document.getElementById('g-minutes');
  const lessonsField = document.getElementById('g-lessons');
  const noteField = document.getElementById('g-note');
  const activityBox = document.getElementById('activity-list');
  const activityChip = document.getElementById('activity-chip');

  // Tiến độ bài giảng lấy từ kho demo (bảng lessonProgress) thay cho LocalStorage cũ để màn 4
  // và màn 5 nhìn cùng một số liệu. Bản cũ trên máy vẫn được đọc cộng dồn cho người học từ Mốc 2.
  let lessonRows = [];
  let goal = null;
  let activity = { drafts: [], sims: [], lessons: [], requests: [] };

  function readJson(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || '{}') || {};
    } catch (error) {
      return {};
    }
  }

  function trackProgress() {
    const progress = readJson(TRACK_KEY);
    const keys = Object.keys(progress);
    const done = keys.filter((key) => progress[key] && progress[key].done);
    const correct = done.reduce((sum, key) => sum + Number(progress[key].correct || 0), 0);
    const answered = done.reduce((sum, key) => sum + Number(progress[key].total || 0), 0);
    return {
      doneTracks: done.length,
      totalTracks: 4,
      percent: answered ? Math.round((correct / answered) * 100) : 0,
    };
  }

  // Bảng tiến độ trong kho demo là nguồn chính; dấu tích cũ trên máy (Mốc 2) chỉ cộng thêm cho
  // người học đã đánh dấu trước khi có bảng lessonProgress, không xoá dữ liệu cũ của họ.
  function doneLessons() {
    const map = {};
    lessonRows.forEach((row) => {
      if (row && row.lessonId) map[row.lessonId] = row;
    });
    const legacy = readJson(LESSON_DONE_KEY);
    Object.keys(legacy).forEach((id) => {
      if (legacy[id] && !map[id]) map[id] = { lessonId: id, done: true, read: [], readCount: 0, total: 0, legacy: true };
    });
    return map;
  }

  function lessonsCompleted() {
    const map = doneLessons();
    return Object.keys(map).filter((id) => map[id].done).length;
  }

  function activityTotal() {
    return activity.drafts.length + activity.sims.length + activity.lessons.length + activity.requests.length;
  }

  function kpiCard(value, label, note, tone) {
    const card = ui.el('article', 'kpi-card' + (tone ? ' kpi-' + tone : ''));
    card.append(ui.el('p', 'kpi-value', value));
    card.append(ui.el('p', 'kpi-label', label));
    if (note) card.append(ui.el('p', 'kpi-note', note));
    return card;
  }

  function renderKpi(exercises, submissions) {
    ui.clear(kpiBox);
    ui.busy(kpiBox, false);
    const progress = trackProgress();
    const graded = submissions.filter((item) => item.status === 'Đã chấm' && item.score !== null && item.score !== undefined);
    const avg = graded.length ? (graded.reduce((sum, item) => sum + Number(item.score), 0) / graded.length).toFixed(1) : '—';
    const byExercise = new Map(submissions.map((item) => [item.exerciseId, item]));
    const dueSoon = exercises.filter((exercise) => {
      const submission = byExercise.get(exercise.id);
      if (submission && (submission.status === 'Đã chấm' || submission.status === 'Đang chờ')) return false;
      return new Date(exercise.dueAt).getTime() - Date.now() < 10 * 24 * 3600 * 1000;
    }).length;
    kpiBox.append(
      kpiCard(progress.percent + '%', 'Tiến độ học', 'Đã hoàn thành ' + progress.doneTracks + '/' + progress.totalTracks + ' chặng · ' + lessonsCompleted() + ' bài giảng'),
      kpiCard(avg, 'Điểm bài tập trung bình', graded.length ? graded.length + ' bài đã chấm' : 'Chưa có bài nào được chấm', graded.length ? 'ok' : 'muted'),
      kpiCard(String(dueSoon), 'Bài tập còn hạn nộp', 'Tính cả bài Nháp và Bị trả lại', dueSoon ? 'warn' : 'muted'),
      kpiCard(String(activityTotal()), 'Bản ghi của bạn', activity.drafts.length + ' nháp · ' + activity.sims.length + ' vòng mô phỏng · ' +
        activity.lessons.length + ' tiến độ bài · ' + activity.requests.length + ' điểm đo gửi', activityTotal() ? 'ok' : 'muted'),
    );
  }

  function renderBanner(stations) {
    ui.clear(bannerBox);
    const measured = stations.filter((station) => station.active !== false && station.latest && Number.isFinite(station.latest.aqi));
    if (!measured.length) {
      bannerBox.appendChild(ui.el('p', 'banner', 'Chưa có số liệu AQI để đánh giá chất lượng không khí.'));
      return;
    }
    const risky = measured
      .filter((station) => station.latest.aqi >= aqi.WARN_FROM)
      .sort((a, b) => b.latest.aqi - a.latest.aqi);
    if (!risky.length) {
      const ok = ui.el('p', 'banner banner-ok');
      ok.textContent = 'Các trạm có số liệu mới nhất đều ghi nhận AQI dưới ' + aqi.WARN_FROM + '.';
      bannerBox.appendChild(ok);
      return;
    }
    const worst = risky[0];
    const level = aqi.classify(worst.latest.aqi);
    const box = ui.el('div', 'banner banner-' + level.key);
    const head = ui.el('p', 'banner-title');
    head.textContent = '⚠ AQI ' + worst.latest.aqi + ' · ' + level.label + ' — ' + worst.name;
    const text = ui.el('p', 'banner-text');
    text.textContent = level.tip + ' (cập nhật ' + aqi.formatTime(worst.latest.time) + ')' +
      (risky.length > 1 ? ' · ' + (risky.length - 1) + ' trạm khác cũng đang vượt ngưỡng.' : '');
    const link = ui.el('a', 'banner-link', 'Mở Sensor Dashboard →');
    link.href = 'student-sensor-dashboard.html?station=' + encodeURIComponent(worst.id);
    box.append(head, text, link);
    bannerBox.appendChild(box);
  }

  function statusOf(submission) {
    if (!submission) return { label: 'Chưa làm', cls: 'badge badge-tb' };
    if (submission.status === 'Đã chấm') return { label: 'Đã chấm · ' + submission.score + '/10', cls: 'badge badge-tot' };
    if (submission.status === 'Đang chờ' || submission.status === 'Chờ chấm') return { label: 'Đã nộp · chờ chấm', cls: 'badge badge-kem' };
    if (submission.status === 'Bị trả lại') return { label: 'Bị trả lại', cls: 'badge badge-xau' };
    return { label: 'Đang làm', cls: 'badge badge-tb' };
  }

  function dueLabel(dueAt) {
    const days = Math.ceil((new Date(dueAt).getTime() - Date.now()) / 86400000);
    if (Number.isNaN(days)) return '—';
    if (days < 0) return 'Quá hạn ' + Math.abs(days) + ' ngày';
    if (days === 0) return 'Hạn hôm nay';
    return 'Còn ' + days + ' ngày';
  }

  function renderExercises(exercises, submissions) {
    ui.clear(exerciseBox);
    ui.busy(exerciseBox, false);
    if (!exercises.length) {
      ui.empty(exerciseBox, 'Chưa có bài tập đang mở', 'Giảng viên mở bài tập nào thì danh sách này hiển thị bài đó.');
      return;
    }
    const byExercise = new Map(submissions.map((item) => [item.exerciseId, item]));
    const table = ui.el('table', 'data-table due-table');
    const head = ui.el('thead');
    const headRow = ui.el('tr');
    ['Bài tập', 'Hạn nộp', 'Trạng thái', ''].forEach((label) => headRow.appendChild(ui.el('th', null, label)));
    head.appendChild(headRow);
    const body = ui.el('tbody');
    exercises
      .slice()
      .sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt))
      .forEach((exercise) => {
        const submission = byExercise.get(exercise.id);
        const status = statusOf(submission);
        const row = ui.el('tr');
        const title = ui.el('th');
        title.scope = 'row';
        const link = ui.el('a', 'due-link', exercise.title);
        link.href = 'student-exercise-do.html?exerciseId=' + encodeURIComponent(exercise.id);
        title.append(link, ui.el('p', 'due-summary', exercise.summary || ''));
        row.append(title, ui.el('td', 'due-date', dueLabel(exercise.dueAt) + ' · ' + aqi.formatDay(exercise.dueAt)));
        const cell = ui.el('td');
        const badge = ui.el('span', status.cls, status.label);
        cell.appendChild(badge);
        row.append(cell);
        const action = ui.el('td');
        const btn = ui.el('a', 'btn btn-primary btn-sm', submission ? 'Mở lại bài' : 'Làm bài');
        btn.href = 'student-exercise-do.html?exerciseId=' + encodeURIComponent(exercise.id);
        action.appendChild(btn);
        row.append(action);
        body.appendChild(row);
      });
    table.append(head, body);
    const scroll = ui.el('div', 'table-scroll');
    scroll.appendChild(table);
    exerciseBox.appendChild(scroll);
  }

  function renderLessons(lessons) {
    ui.clear(lessonBox);
    ui.busy(lessonBox, false);
    if (!lessons.length) {
      if (window.GLPageState) window.GLPageState.show('empty');
      ui.empty(lessonBox, 'Chưa có bài giảng đã xuất bản', 'Bài giảng Nháp chỉ hiển thị với quản trị viên.');
      return;
    }
    if (window.GLPageState) window.GLPageState.clear();
    const done = doneLessons();
    lessons.forEach((lesson) => {
      const card = ui.el('article', 'lesson-card');
      card.append(ui.el('h3', 'lesson-card-title', lesson.title));
      card.append(ui.el('p', 'lesson-card-meta', lesson.topic + (lesson.minutes ? ' · ' + lesson.minutes + ' phút' : '') + ' · ' + lesson.sections.length + ' mục'));
      card.append(ui.el('p', 'lesson-card-summary', lesson.summary));
      const foot = ui.el('p', 'lesson-card-foot');
      const link = ui.el('a', 'btn btn-ghost btn-sm', 'Đọc bài giảng');
      link.href = 'student-lesson-view.html?lessonId=' + encodeURIComponent(lesson.id);
      foot.append(link);
      const row = done[lesson.id];
      if (row && row.done) foot.append(ui.el('span', 'badge badge-tot', '✓ Đã hoàn thành'));
      else if (row) {
        foot.append(ui.el('span', 'badge badge-tb', 'Đang đọc ' + (row.readCount || 0) + '/' + (row.total || lesson.sections || 0) + ' mục'));
        if (row.quiz && row.quiz.total) foot.append(ui.el('span', 'badge badge-kem', 'Quiz ' + row.quiz.correct + '/' + row.quiz.total));
      }
      card.appendChild(foot);
      lessonBox.appendChild(card);
    });
  }

  /* ---------- Mốc 3 · mục tiêu tuần và bản ghi hoạt động (màn 4 ghi thật xuống kho demo) ---------- */

  function stamp(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('vi-VN');
  }

  function paintGoal() {
    if (goalChip) {
      goalChip.textContent = goal ? goal.weeklyMinutes + ' phút · ' + goal.lessons + ' bài/tuần' : 'Chưa đặt mục tiêu';
      goalChip.classList.toggle('is-done', Boolean(goal));
    }
    if (goalDetail) {
      if (!goal) {
        goalDetail.textContent = 'Bạn chưa đặt mục tiêu tuần. Điền số phút học và số bài giảng muốn xong rồi bấm "Lưu mục tiêu".';
      } else {
        const done = lessonsCompleted();
        const percent = goal.lessons ? Math.round((Math.min(done, goal.lessons) / goal.lessons) * 100) : 0;
        goalDetail.textContent = 'Lưu lúc ' + stamp(goal.updatedAt) + ' bởi ' + (goal.updatedBy || user.name) +
          (goal.note ? ' · ghi chú: "' + goal.note + '"' : '') +
          ' · Đã xong ' + done + '/' + goal.lessons + ' bài giảng (' + percent + '%), dự kiến ' + goal.weeklyMinutes + ' phút học/tuần.';
      }
    }
    if (minutesField && goal) {
      minutesField.value = String(goal.weeklyMinutes);
      if (lessonsField) lessonsField.value = String(goal.lessons);
      if (noteField) noteField.value = goal.note || '';
    }
  }

  function showGoalErrors(errors) {
    [[minutesField, 'weeklyMinutes'], [lessonsField, 'lessons'], [noteField, 'note']].forEach((pair) => {
      if (pair[0]) ui.setFieldError(pair[0], errors[pair[1]] || '');
    });
  }

  async function onGoalSubmit(event) {
    event.preventDefault();
    if (!goalForm) return;
    ui.resetForm(goalForm);
    ui.message(goalMsg, '', '');
    const payload = {
      userId: user.id,
      weeklyMinutes: minutesField ? minutesField.value : '',
      lessons: lessonsField ? lessonsField.value : '',
      note: noteField ? noteField.value : '',
    };
    const check = api.validateStudyGoal(payload);
    if (!check.ok) {
      showGoalErrors(check.errors);
      ui.message(goalMsg, 'error', 'Mục tiêu chưa hợp lệ: 15–600 phút mỗi tuần, 1–10 bài giảng, ghi chú dưới 120 ký tự.');
      const focusMap = { weeklyMinutes: minutesField, lessons: lessonsField, note: noteField };
      const first = Object.keys(check.errors)[0];
      if (focusMap[first]) focusMap[first].focus();
      return;
    }
    goalSubmit.disabled = true;
    goalSubmit.setAttribute('aria-busy', 'true');
    try {
      goal = await api.saveStudyGoal(payload);
      paintGoal();
      ui.message(goalMsg, 'success', 'Đã lưu mục tiêu ' + goal.weeklyMinutes + ' phút và ' + goal.lessons +
        ' bài giảng cho tuần này vào tài khoản của bạn.');
      if (window.GLShell && window.GLShell.toast) window.GLShell.toast('Đã lưu mục tiêu tuần.');
      if (window.GLPageState) window.GLPageState.flash('success');
    } catch (error) {
      if (error && error.errors) showGoalErrors(error.errors);
      ui.message(goalMsg, 'error', error && error.message ? error.message : 'Không lưu được mục tiêu.');
    } finally {
      goalSubmit.disabled = false;
      goalSubmit.removeAttribute('aria-busy');
    }
  }

  function activityRows() {
    const rows = [];
    activity.drafts.forEach((row) => rows.push({
      at: row.updatedAt, kind: 'Nháp bài tập', tone: 'tb',
      what: (row.filled || 0) + ' ô có nội dung · ' + (row.chars || 0) + ' ký tự · đang ở bước ' + ((row.step || 0) + 1),
      link: 'student-exercise-do.html?exerciseId=' + encodeURIComponent(row.exerciseId),
      action: 'Sửa / xoá',
    }));
    activity.sims.forEach((row) => rows.push({
      at: row.at, kind: 'Vòng mô phỏng', tone: 'tot',
      what: row.score + ' điểm · đúng ' + row.correct + '/' + row.roundSize + ' món · chính xác ' + row.accuracy + '%',
      link: 'student-recycle-sim.html', action: 'Chơi lại',
    }));
    activity.lessons.forEach((row) => rows.push({
      at: row.updatedAt, kind: row.done ? 'Hoàn thành bài giảng' : 'Tiến độ bài giảng', tone: row.done ? 'tot' : 'kem',
      what: 'đọc ' + (row.readCount || 0) + '/' + (row.total || 0) + ' mục' +
        (row.quiz && row.quiz.total ? ' · quiz ' + row.quiz.correct + '/' + row.quiz.total : ''),
      link: 'student-lesson-view.html?lessonId=' + encodeURIComponent(row.lessonId), action: 'Đọc tiếp',
    }));
    activity.requests.forEach((row) => rows.push({
      at: row.updatedAt || row.createdAt,
      kind: 'Điểm đo · ' + (row.status || 'Chờ duyệt'),
      tone: row.status === 'Đã duyệt' ? 'tot' : (row.status === 'Từ chối' ? 'xau' : 'tb'),
      what: (row.station || row.sensorId) + ' · AQI ' + row.aqi + ' · đo lúc ' + stamp(row.time),
      link: 'student-sensor-dashboard.html', action: 'Xem hàng đợi',
    }));
    return rows.sort((a, b) => new Date(b.at) - new Date(a.at));
  }

  function renderActivity() {
    if (!activityBox) return;
    ui.clear(activityBox);
    const rows = activityRows();
    if (activityChip) {
      activityChip.textContent = rows.length ? rows.length + ' bản ghi trên máy này' : 'Chưa có bản ghi nào';
      activityChip.classList.toggle('is-done', rows.length > 0);
    }
    if (!rows.length) {
      ui.empty(activityBox, 'Chưa có hoạt động nào được lưu',
        'Lưu nháp bài tập, chơi mô phỏng, đánh dấu bài giảng hoặc gửi điểm đo thì bản ghi xuất hiện ở đây.', {
        actionLabel: 'Mở bài giảng đầu tiên',
        onAction: () => { location.href = 'student-lesson-view.html?lessonId=l1'; },
      });
      return;
    }
    const wrap = ui.el('div', 'table-scroll');
    const table = ui.el('table', 'data-table mini-table');
    const head = ui.el('tr');
    ['Bản ghi', 'Nội dung đã lưu', 'Cập nhật lúc', 'Mở'].forEach((label) => head.appendChild(ui.el('th', null, label)));
    const thead = ui.el('thead');
    thead.appendChild(head);
    const body = ui.el('tbody');
    rows.slice(0, 12).forEach((row) => {
      const tr = ui.el('tr');
      const kind = ui.el('td');
      kind.appendChild(ui.el('span', 'badge badge-' + row.tone, row.kind));
      const cell = ui.el('td');
      const link = ui.el('a', 'btn btn-ghost btn-sm', row.action);
      link.href = row.link;
      cell.appendChild(link);
      tr.append(kind, ui.el('td', null, row.what), ui.el('td', null, stamp(row.at)), cell);
      body.appendChild(tr);
    });
    table.append(thead, body);
    wrap.appendChild(table);
    activityBox.appendChild(wrap);
    if (rows.length > 12) {
      activityBox.appendChild(ui.el('p', 'meta-note', 'Đang hiển thị 12 bản ghi gần nhất / ' + rows.length + ' bản ghi của ' + (user.name || user.id) + '.'));
    }
  }

  // Bốn luồng ghi của sinh viên gom về một chỗ; lỗi từng bảng không được làm hỏng cả màn hình.
  async function loadActivity() {
    const [drafts, sims, lessons, requests] = await Promise.all([
      api.getDrafts(user.id).catch(() => []),
      api.getSimResults(user.id, 20).catch(() => []),
      api.getLessonProgress(user.id).catch(() => []),
      api.getReadingRequests(user.id).catch(() => []),
    ]);
    activity = { drafts: drafts, sims: sims, lessons: lessons, requests: requests };
    lessonRows = lessons;
    renderActivity();
  }

  async function load() {
    if (window.GLPageState) window.GLPageState.show('loading');
    ui.loading(kpiBox, 4);
    ui.loading(bannerBox, 1, 'row');
    ui.loading(exerciseBox, 3, 'row');
    ui.loading(lessonBox, 2);
    if (activityBox) ui.loading(activityBox, 3, 'row');
    const name = document.getElementById('student-greeting');
    if (name) name.textContent = 'Chào ' + user.name + ', hôm nay bạn học gì?';
    try {
      const data = await Promise.all([
        api.getStations(),
        api.getExercises({ includeClosed: true }),
        api.getSubmissions({ userId: user.id }),
        api.getPublishedLessons(),
        api.getStudyGoal(user.id).catch(() => null),
      ]);
      goal = data[4];
      // Bài Nháp của giảng viên không xuất hiện ở màn sinh viên; 'Đang mở' (kho cũ) và
      // 'Đã xuất bản' (kho mới của SV2) đều được tính để máy chưa seed lại không trống danh sách.
      data[1] = data[1].filter((row) => row.status !== 'Nháp');
      await loadActivity();
      if (greeting) greeting.textContent = 'Chào ' + user.name + ', hôm nay bạn học gì?';
      paintGoal();
      renderBanner(data[0]);
      renderKpi(data[1], data[2]);
      renderExercises(data[1], data[2]);
      renderLessons(data[3]);
      if (data[3].length && window.GLPageState) window.GLPageState.flash('success');
    } catch (error) {
      if (window.GLPageState) window.GLPageState.show('error');
      const message = error && error.message ? error.message : 'Không tải được dữ liệu học tập.';
      ui.error(exerciseBox, message, load);
      ui.error(lessonBox, message, load);
      if (activityBox) ui.error(activityBox, message, load);
      ui.clear(kpiBox);
      ui.clear(bannerBox);
      ui.message(goalMsg, 'error', message);
    }
  }

  if (goalForm) goalForm.addEventListener('submit', onGoalSubmit);
  if ([minutesField, lessonsField, noteField].every(Boolean)) {
    [minutesField, lessonsField, noteField].forEach((input) => {
      input.addEventListener('input', () => ui.setFieldError(input, ''));
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!window.confirm('Xóa số liệu mẫu và toàn bộ bản ghi SV1 đã tạo trên máy bạn (nháp, điểm mô phỏng, tiến độ bài, điểm đo gửi, mục tiêu tuần)?')) return;
      api.resetLocalData();
      goal = null;
      activity = { drafts: [], sims: [], lessons: [], requests: [] };
      lessonRows = [];
      load();
      if (window.GLPageState) window.GLPageState.flash('success');
    });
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

  return {
    reload: load,
    goal: () => goal,
    activity: () => ({ counts: { drafts: activity.drafts.length, sims: activity.sims.length, lessons: activity.lessons.length, requests: activity.requests.length }, rows: activityRows() }),
  };
})();

window.GreenLessonDashboard = GreenLessonDashboard;
