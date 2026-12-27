// Màn 4 · pages/student-dashboard.html — KPI tiến độ, banner cảnh báo AQI, danh sách bài tập sắp hạn.
// Tiến độ chặng học đọc từ LocalStorage (greenlesson-track-progress-v1 do js/modules/tracks.js ghi).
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

  function doneLessons() {
    return readJson(LESSON_DONE_KEY);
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
      kpiCard(progress.percent + '%', 'Tiến độ học', 'Đã hoàn thành ' + progress.doneTracks + '/' + progress.totalTracks + ' chặng · ' + Object.keys(doneLessons()).length + ' bài giảng'),
      kpiCard(avg, 'Điểm bài tập trung bình', graded.length ? graded.length + ' bài đã chấm' : 'Chưa có bài nào được chấm', graded.length ? 'ok' : 'muted'),
      kpiCard(String(dueSoon), 'Bài tập còn hạn nộp', 'Tính cả bài Nháp và Bị trả lại', dueSoon ? 'warn' : 'muted'),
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
      if (done[lesson.id]) foot.append(ui.el('span', 'badge badge-tot', '✓ Đã hoàn thành'));
      card.appendChild(foot);
      lessonBox.appendChild(card);
    });
  }

  async function load() {
    if (window.GLPageState) window.GLPageState.show('loading');
    ui.loading(kpiBox, 3);
    ui.loading(bannerBox, 1, 'row');
    ui.loading(exerciseBox, 3, 'row');
    ui.loading(lessonBox, 2);
    const name = document.getElementById('student-greeting');
    if (name) name.textContent = 'Chào ' + user.name + ', hôm nay bạn học gì?';
    try {
      const data = await Promise.all([
        api.getStations(),
        api.getExercises({ status: 'Đã xuất bản' }),
        api.getSubmissions({ userId: user.id }),
        api.getPublishedLessons(),
      ]);
      if (greeting) greeting.textContent = 'Chào ' + user.name + ', hôm nay bạn học gì?';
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
      ui.clear(kpiBox);
      ui.clear(bannerBox);
    }
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!window.confirm('Xóa số liệu và bản nháp SV1 đã tạo trên máy bạn?')) return;
      api.resetLocalData();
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

  return { reload: load };
})();

window.GreenLessonDashboard = GreenLessonDashboard;
