// Màn 5 · pages/student-lesson-view.html — mục lục cuộn + theo dõi mục đang đọc, nội dung từ API,
// tiến độ học theo từng mục lưu qua GLStore (bảng lessonProgress) và quiz nhanh có phản hồi tức thì.
const GreenLessonView = (() => {
  const api = window.GreenLessonAPI;
  const aqi = window.GreenLessonAqi;
  const ui = window.GreenLessonUI;
  const access = window.GreenLessonAccess;
  // Khung ứng dụng + guard vai trò do js/shell.js lo (key menu: student-lesson-view).
  if (window.GLShell) window.GLShell.init({ role: 'student', active: 'student-lesson-view' });
  const user = access ? access.require({ roles: ['student'], returnTo: 'student-lesson-view.html' }) : { id: 'u3' };
  if (!user) return null;

  // Mốc 3: tiến độ ghi vào GLStore. Hai key cũ chỉ được ĐỌC một lần để di trú máy đã học trước đó.
  const LEGACY_DONE_KEY = 'greenlesson-lesson-done-v1';
  const LEGACY_READ_KEY = 'greenlesson-lesson-read-v1';
  const params = new URLSearchParams(location.search);
  const lessonId = params.get('lessonId') || 'l1';

  const titleBox = document.getElementById('lesson-title');
  const metaBox = document.getElementById('lesson-meta');
  const tocBox = document.getElementById('lesson-toc');
  const bodyBox = document.getElementById('lesson-body');
  const quizBox = document.getElementById('lesson-quiz');
  const switchBox = document.getElementById('lesson-switch');
  const doneBtn = document.getElementById('mark-done');
  const statusBox = document.getElementById('lesson-status');
  const progressMsg = document.getElementById('progress-message');

  let lesson = null;
  let observer = null;
  let scrollBound = false;
  let ticking = false;
  let lastScan = 0;
  let rows = {};
  let saveTimer = null;

  function readLegacy(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || '{}') || {};
    } catch (error) {
      return {};
    }
  }

  function noteProgress(text, kind) {
    ui.message(progressMsg, kind || '', text);
  }

  function current() {
    return rows[lessonId] || { read: [], readCount: 0, done: false, quiz: null, completedAt: null };
  }

  function readMap(id) {
    const map = {};
    ((rows[id] || current()).read || []).forEach(function (sectionId) { map[sectionId] = true; });
    return map;
  }

  function progressDone(id) {
    if (rows[id]) return Boolean(rows[id].done);
    return Boolean(readLegacy(LEGACY_DONE_KEY)[id]);
  }

  // Đọc tiến độ từ kho, nếu máy này chỉ có dữ liệu cũ (LocalStorage riêng của trang) thì đẩy lên một lần.
  async function loadProgress() {
    rows = {};
    try {
      const list = await api.getLessonProgress(user.id);
      (list || []).forEach(function (row) { rows[row.lessonId] = row; });
    } catch (error) {
      rows = {};
    }
    if (rows[lessonId]) return;
    const oldRead = readLegacy(LEGACY_READ_KEY)[lessonId] || {};
    const oldDone = readLegacy(LEGACY_DONE_KEY)[lessonId];
    const readIds = Object.keys(oldRead).filter(function (id) { return oldRead[id]; });
    if (!readIds.length && !oldDone) return;
    try {
      const migrated = await api.saveLessonProgress({
        userId: user.id,
        lessonId: lessonId,
        read: readIds,
        total: lesson ? lesson.sections.length : readIds.length,
        quiz: null,
        done: Boolean(oldDone) && readIds.length > 0,
        completedAt: oldDone && oldDone.at ? oldDone.at : null,
      });
      if (migrated) rows[lessonId] = migrated;
    } catch (error) {
      // Dữ liệu cũ không còn hợp lệ theo luật mới (ví dụ chưa đọc mục nào) thì bỏ, tiến độ mới vẫn lưu bình thường.
    }
  }

  async function persist(reason) {
    if (!lesson) return false;
    const row = current();
    try {
      const saved = await api.saveLessonProgress({
        userId: user.id,
        lessonId: lessonId,
        read: row.read || [],
        total: lesson.sections.length,
        quiz: row.quiz || null,
        done: Boolean(row.done),
        completedAt: row.completedAt || null,
      });
      rows[lessonId] = saved;
      if (reason === 'read') {
        noteProgress('Đã lưu tiến độ ' + saved.readCount + '/' + lesson.sections.length + ' mục lúc ' +
          new Date().toLocaleTimeString('vi-VN') + '.', 'success');
      }
      return true;
    } catch (error) {
      noteProgress(error && error.message ? error.message : 'Không lưu được tiến độ học.', 'error');
      return false;
    }
  }

  // Cuộn trang quét nhiều mục liên tiếp -> gộp thành một lần ghi để không bóp cổ LocalStorage.
  function queueSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      persist('read');
    }, 500);
  }

  function markSectionsRead(sectionIds) {
    const have = readMap(lessonId);
    const added = sectionIds.filter((sectionId) => sectionId && !have[sectionId]);
    if (!added.length) return;
    added.forEach((sectionId) => { have[sectionId] = true; });
    const read = Object.keys(have);
    rows[lessonId] = Object.assign({}, current(), { read: read, readCount: read.length });
    syncToc();
    syncDoneButton();
    queueSave();
  }

  function markSectionRead(sectionId) {
    markSectionsRead([sectionId]);
  }

  function syncDoneButton() {
    if (!doneBtn) return;
    const row = current();
    doneBtn.textContent = row.done ? '✓ Đã hoàn thành bài giảng' : 'Đánh dấu hoàn thành';
    doneBtn.setAttribute('aria-pressed', String(Boolean(row.done)));
    doneBtn.classList.toggle('is-done', Boolean(row.done));
    if (statusBox) {
      const read = (row.read || []).length;
      const total = lesson ? lesson.sections.length : 0;
      const quiz = row.quiz ? ' · quiz ' + row.quiz.correct + '/' + row.quiz.total : '';
      statusBox.textContent = (row.done ? 'Bài giảng đã hoàn thành. ' : 'Chưa hoàn thành. ') +
        'Đã đọc ' + read + '/' + total + ' mục' + quiz + ' · ' +
        (lesson && lesson.updatedAt ? 'cập nhật ' + aqi.formatDay(lesson.updatedAt) : 'chưa có mốc cập nhật');
    }
  }

  function renderToc() {
    if (!tocBox) return;
    tocBox.textContent = '';
    lesson.sections.forEach((section, index) => {
      const li = ui.el('li', 'toc-item');
      const link = ui.el('a', 'toc-link', (index + 1) + '. ' + section.heading);
      link.href = '#sec-' + section.id;
      link.dataset.target = 'sec-' + section.id;
      const check = ui.el('span', 'toc-check', '✓');
      check.setAttribute('aria-hidden', 'true');
      li.append(link, check);
      tocBox.appendChild(li);
    });
    syncToc();
  }

  function syncToc() {
    if (!tocBox) return;
    const read = readMap();
    Array.from(tocBox.querySelectorAll('.toc-item')).forEach((item) => {
      const id = item.querySelector('.toc-link').dataset.target.replace('sec-', '');
      item.classList.toggle('is-read', Boolean(read[id]));
    });
  }

  function renderBody() {
    if (!bodyBox) return;
    ui.clear(bodyBox);
    ui.busy(bodyBox, false);
    lesson.sections.forEach((section) => {
      const block = ui.el('section', 'lesson-section');
      block.id = 'sec-' + section.id;
      block.appendChild(ui.el('h2', 'lesson-heading', section.heading));
      block.appendChild(ui.el('p', 'lesson-paragraph', section.body));
      if (section.list && section.list.length) {
        const list = ui.el('ul', 'lesson-list');
        section.list.forEach((item) => list.appendChild(ui.el('li', null, item)));
        block.appendChild(list);
      }
      if (section.hasAqiTable) block.appendChild(aqiTable());
      bodyBox.appendChild(block);
    });
    watchSections();
  }

  function aqiTable() {
    const wrap = ui.el('div', 'table-scroll');
    const table = ui.el('table', 'data-table mini-table');
    const head = ui.el('tr');
    ['Ngưỡng', 'Mức', 'Nên làm'].forEach((label) => head.appendChild(ui.el('th', null, label)));
    const thead = ui.el('thead');
    thead.appendChild(head);
    table.appendChild(thead);
    const body = ui.el('tbody');
    aqi.LEVELS.forEach((band) => {
      const row = ui.el('tr');
      row.append(ui.el('td', null, aqi.rangeLabel(band)), ui.el('td', null, band.label), ui.el('td', null, band.tip.replace(/^AQI[^:]*:\s*/, '')));
      body.appendChild(row);
    });
    table.appendChild(body);
    wrap.appendChild(table);
    return wrap;
  }

  function activeFromScroll() {
    const marker = Math.max(120, window.innerHeight * 0.42);
    let current = null;
    const passed = [];
    Array.from(bodyBox.querySelectorAll('.lesson-section')).forEach((section) => {
      const box = section.getBoundingClientRect();
      if (box.top <= marker) {
        current = section.id;
        passed.push(section.id.replace('sec-', ''));
      }
    });
    markSectionsRead(passed);
    if (!current) return;
    Array.from(tocBox.querySelectorAll('.toc-link')).forEach((link) => {
      link.classList.toggle('is-active', link.dataset.target === current);
    });
  }

  function onLessonScroll() {
    // Tab nền/trình duyệt tạm ngưng vẽ vẫn đánh dấu được mục: quét ngay khi đã trôi qua 120ms.
    if (Date.now() - lastScan >= 120) {
      lastScan = Date.now();
      activeFromScroll();
      return;
    }
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      ticking = false;
      lastScan = Date.now();
      activeFromScroll();
    });
  }

  function watchSections() {
    if (observer) observer.disconnect();
    if (scrollBound) {
      window.removeEventListener('scroll', onLessonScroll);
      scrollBound = false;
    }
    if (!bodyBox || !tocBox) return;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          Array.from(tocBox.querySelectorAll('.toc-link')).forEach((link) => {
            link.classList.toggle('is-active', link.dataset.target === entry.target.id);
          });
          markSectionRead(entry.target.id.replace('sec-', ''));
        });
      }, { rootMargin: '-72px 0px -60% 0px', threshold: 0.2 });
      Array.from(bodyBox.querySelectorAll('.lesson-section')).forEach((section) => observer.observe(section));
    }
    // Dự phòng khi IntersectionObserver không được cập nhật (trình duyệt cũ, tab nền).
    window.addEventListener('scroll', onLessonScroll, { passive: true });
    scrollBound = true;
    activeFromScroll();
  }

  function renderQuiz() {
    if (!quizBox) return;
    quizBox.textContent = '';
    const questions = lesson.quiz || [];
    if (!questions.length) {
      ui.empty(quizBox, 'Bài giảng chưa có quiz', 'Giảng viên thêm câu hỏi vào db.json thì khối này tự hiển thị.');
      return;
    }
    const score = ui.el('p', 'quiz-result', '');
    score.setAttribute('aria-live', 'polite');
    questions.forEach((question, index) => {
      const field = ui.el('fieldset', 'quiz-item');
      const legend = ui.el('legend', 'quiz-question', (index + 1) + '. ' + question.question);
      field.appendChild(legend);
      const feedback = ui.el('p', 'quiz-feedback', '');
      feedback.setAttribute('aria-live', 'polite');
      (question.options || []).forEach((option, optionIndex) => {
        const label = ui.el('label', 'quiz-option');
        const input = ui.el('input');
        input.type = 'radio';
        input.name = 'quiz-' + question.id;
        input.value = String(optionIndex);
        const text = ui.el('span', null, option);
        label.append(input, text);
        field.appendChild(label);
        input.addEventListener('change', () => {
          const right = optionIndex === question.correctIndex;
          feedback.textContent = right ? 'Đúng. ' + question.explanation : 'Chưa đúng. ' + question.explanation;
          feedback.className = 'quiz-feedback ' + (right ? 'is-ok' : 'is-bad');
          grade();
        });
      });
      field.appendChild(feedback);
      quizBox.appendChild(field);
    });
    quizBox.appendChild(score);

    function grade() {
      const answered = questions.filter((question) => quizBox.querySelector('input[name="quiz-' + question.id + '"]:checked'));
      const right = answered.filter((question) => {
        const picked = quizBox.querySelector('input[name="quiz-' + question.id + '"]:checked');
        return Number(picked.value) === question.correctIndex;
      });
      score.textContent = answered.length
        ? 'Quiz nhanh: đúng ' + right.length + '/' + questions.length + ' câu' + (right.length === questions.length ? ' · xuất sắc, bạn có thể mở bài tập liên quan.' : '')
        : '';
      if (!answered.length) return;
      if (answered.length < questions.length) {
        // Chưa chọn đủ đáp án thì chỉ nhắc, không lưu kết quả quiz vào tiến độ.
        noteProgress('Quiz chưa làm xong: còn ' + (questions.length - answered.length) + ' câu chưa chọn đáp án.', 'error');
        return;
      }
      rows[lessonId] = Object.assign({}, current(), {
        quiz: { correct: right.length, total: questions.length, at: new Date().toISOString() },
      });
      persist('quiet').then(function (saved) {
        if (!saved) return;
        noteProgress('Đã lưu kết quả quiz ' + right.length + '/' + questions.length + ' vào tiến độ học của bạn.', 'success');
        syncDoneButton();
        if (window.GLShell && window.GLShell.toast) window.GLShell.toast('Đã lưu kết quả quiz.');
      });
    }
  }

  function renderSwitch(lessons) {
    if (!switchBox) return;
    switchBox.textContent = '';
    lessons.forEach((item) => {
      const link = ui.el('a', 'lesson-switch-item' + (item.id === lessonId ? ' is-current' : ''), item.title);
      link.href = 'student-lesson-view.html?lessonId=' + encodeURIComponent(item.id);
      const done = progressDone(item.id);
      if (done) link.appendChild(ui.el('span', 'badge badge-tot', '✓'));
      switchBox.appendChild(link);
    });
  }

  async function load() {
    if (window.GLPageState) window.GLPageState.show('loading');
    ui.loading(bodyBox, 4);
    if (quizBox) ui.loading(quizBox, 2, 'row');
    try {
      const lessons = await api.getPublishedLessons();
      lesson = lessons.find((row) => row.id === lessonId) || null;
      if (!lesson) throw new Error('Bài giảng chưa xuất bản hoặc đã lưu trữ.');
      await loadProgress();
      if (titleBox) titleBox.textContent = lesson.title;
      if (metaBox) {
        metaBox.textContent = lesson.topic + ' · ' + (lesson.minutes || '—') + ' phút · ' +
          (lesson.sections.length) + ' mục · giảng viên phụ trách: ' + (lesson.authorId || '—') +
          ' · cập nhật ' + (lesson.updatedAt ? aqi.formatTime(lesson.updatedAt) : 'chưa rõ');
      }
      renderToc();
      renderBody();
      renderQuiz();
      renderSwitch(lessons);
      syncDoneButton();
      if (!lesson.sections.length) {
        if (window.GLPageState) window.GLPageState.show('empty');
      } else if (window.GLPageState) {
        // Khối success của trang dành riêng cho nút "Đánh dấu hoàn thành" để câu chữ khớp hành động.
        window.GLPageState.clear();
      }
    } catch (error) {
      if (window.GLPageState) window.GLPageState.show('error');
      ui.error(bodyBox, error && error.message ? error.message : 'Không tải được bài giảng.', load);
      if (quizBox) ui.clear(quizBox);
    }
  }

  if (doneBtn) {
    doneBtn.addEventListener('click', async () => {
      const row = current();
      const nextDone = !row.done;
      const finishedQuiz = row.quiz && row.quiz.total && row.quiz.correct >= row.quiz.total;
      if (nextDone && !(row.read || []).length && !finishedQuiz) {
        noteProgress('Chưa thể đánh dấu hoàn thành: mới đọc ' + (row.read || []).length + '/' +
          (lesson ? lesson.sections.length : 0) + ' mục và chưa làm hết quiz.', 'error');
        doneBtn.focus();
        return;
      }
      doneBtn.disabled = true;
      rows[lessonId] = Object.assign({}, row, {
        done: nextDone,
        completedAt: nextDone ? new Date().toISOString() : null,
      });
      syncDoneButton();
      const saved = await persist(nextDone ? 'done' : 'quiet');
      doneBtn.disabled = false;
      if (!saved) {
        rows[lessonId] = Object.assign({}, row);
        syncDoneButton();
        return;
      }
      noteProgress(nextDone
        ? 'Đã đánh dấu hoàn thành bài giảng lúc ' + new Date().toLocaleTimeString('vi-VN') + '.'
        : 'Đã bỏ đánh dấu hoàn thành.', 'success');
      if (window.GLShell && window.GLShell.toast) window.GLShell.toast(nextDone ? 'Đã lưu tiến độ hoàn thành.' : 'Đã bỏ đánh dấu hoàn thành.');
      if (nextDone && window.GLPageState) window.GLPageState.flash('success');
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
    progress: () => rows[lessonId] || null,
    flush: () => persist('quiet'),
  };
})();

window.GreenLessonView = GreenLessonView;
