// Màn 12 – Chấm bài: hàng đợi bài nộp, panel chi tiết, điểm 0–10 có kiểm tra hợp lệ, lưu qua GLStore.
(() => {
  const el = (id) => document.getElementById(id);

  // db.json chỉ có exerciseId/userId/status/score nên nội dung lời giải được mồi ngay trong màn này.
  const SEED_ANSWERS = {
    sub1: [
      'Trạm Hà Nội ba ngày gần nhất: AQI 128 / 140 / 121, PM2.5 tương ứng 35 / 41 / 33 µg/m³.',
      'Cả ba ngày đều ở mức Kém (101–150), riêng ngày 2 sát ngưỡng Xấu vì nghịch nhiệt sáng sớm.',
      'Đề xuất dời giờ thể dục ngoài trời sang 10–11h và treo bảng AQI ở cổng trường.',
    ],
    sub2: [
      'Mình chọn nhóm thực phẩm thừa ở ký túc xá, ước tính 12 kg mỗi ngày.',
      'Quy trình: phân loại tại bồn rửa → túi kín → ủ compost tầng 1 → bón cây khuôn viên.',
      'Lợi ích giảm khoảng 30% rác đem chôn; rủi ro là mùi nếu xe thu gom thưa lịch.',
    ],
  };

  const QUICK_SCORES = [5, 6.5, 8, 9, 10];
  let statusFilter = 'Chờ chấm';
  let selectedId = null;

  function studentName(userId) {
    const u = GLStore.find('users', userId);
    return u ? u.name : 'Sinh viên ' + String(userId || '').toUpperCase();
  }

  function exerciseTitle(exerciseId) {
    const full = GLStore.find('exercisesFull', exerciseId);
    if (full) return full.title;
    const short = GLStore.find('exercises', exerciseId);
    return short ? short.title : 'Bài tập ' + String(exerciseId || '');
  }

  function submittedAt(sub) {
    return sub.submittedAt || sub.updatedAt || sub.createdAt || null;
  }

  function fmtDate(iso) {
    if (!iso) return 'không rõ thời gian';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? String(iso)
      : d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  function answersOf(sub) {
    if (Array.isArray(sub.answers) && sub.answers.length) return sub.answers;
    return SEED_ANSWERS[sub.id] || [];
  }

  // Bài nộp mới do sinh viên gửi chưa có thời gian/lớp thì bổ sung tại đây, không sửa store.js.
  function ensureSeedFields() {
    GLStore.list('submissions').forEach(function (sub, index) {
      const patch = {};
      if (!sub.submittedAt) {
        patch.submittedAt = new Date(new Date('2026-12-03T08:15:00+07:00').getTime() - index * 3 * 3600000).toISOString();
      }
      if (!sub.lop) patch.lop = index % 2 === 0 ? 'CSE122 – K62 (nhóm 1)' : 'CSE122 – K62 (nhóm 2)';
      if (Object.keys(patch).length) GLStore.update('submissions', sub.id, patch);
    });
  }

  function queue() {
    return GLStore.list('submissions')
      .filter((s) => statusFilter === 'all' ? true : s.status === statusFilter)
      .sort(function (a, b) { return String(submittedAt(b)) < String(submittedAt(a)) ? -1 : 1; });
  }

  /* ---------- bốn màn trạng thái cấp trang ---------- */

  const stateHost = document.querySelector('[data-state-host]');
  const pageStateBoxes = Array.from(document.querySelectorAll('[data-page-state]'));
  const previewState = new URLSearchParams(location.search).get('state');
  let demoState = pageStateBoxes.some(box => box.dataset.pageState === previewState) ? previewState : '';
  let currentState = '';
  let flashTimer;

  function showPageState(kind) {
    clearTimeout(flashTimer);
    currentState = kind;
    const active = demoState || kind;
    pageStateBoxes.forEach(box => { box.hidden = box.dataset.pageState !== active; });
    stateHost.hidden = Boolean(active);
    stateHost.setAttribute('aria-busy', String(active === 'loading'));
    stateHost.classList.toggle('split-2', !active);
  }

  // Khi giảng viên thao tác, thoát chế độ xem trước và dùng lại trạng thái thật.
  if (demoState) {
    const exitPreview = function (event) {
      if (!demoState || !event.target.closest('button, a, input, select')) return;
      main.removeEventListener('click', exitPreview, true);
      main.removeEventListener('input', exitPreview, true);
      demoState = '';
      const url = new URL(location.href);
      url.searchParams.delete('state');
      history.replaceState(null, '', url);
      showPageState(currentState);
    };
    const main = document.querySelector('.app-main');
    main.addEventListener('click', exitPreview, true);
    main.addEventListener('input', exitPreview, true);
  }

  window.GLPageState = {
    show: showPageState,
    clear: function () { showPageState(''); },
    flash: function (kind) {
      const previous = currentState;
      showPageState(kind);
      flashTimer = setTimeout(() => showPageState(previous), 4000);
    },
  };

  pageStateBoxes.forEach(function (box) {
    var retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', function () { window.location.href = window.location.pathname; });
    var back = box.querySelector('[data-state-back]');
    if (back) back.addEventListener('click', function () { window.location.href = window.location.pathname; });
  });

  /* ---------- hàng đợi ---------- */

  function renderQueue() {
    const all = GLStore.list('submissions');
    const pending = all.filter((s) => s.status === 'Chờ chấm').length;
    el('queue-summary').textContent = all.length + ' lượt nộp · còn ' + pending + ' bài chờ chấm.';
    const rows = queue();
    if (!rows.some((s) => s.id === selectedId)) selectedId = (rows[0] || {}).id || null;
    el('queue-count').textContent = rows.length + ' bài trong “'
      + (statusFilter === 'all' ? 'tất cả' : statusFilter.toLowerCase()) + '”';

    const list = el('queue-list');
    if (!rows.length) {
      list.innerHTML = '';
      if (all.length) {
        const empty = el('gr-empty');
        empty.querySelector('.state-title').textContent = statusFilter === 'Chờ chấm'
          ? 'Không còn bài chờ chấm' : 'Chưa có bài nào được chấm';
        empty.querySelector('.state-text').textContent = 'Chọn “Tất cả bài nộp” để xem lại ' + all.length + ' bài của lớp.';
        el('gr-empty-action').textContent = 'Xem tất cả bài nộp';
      }
      showPageState('empty');
      return;
    }
    showPageState('');
    list.innerHTML = rows.map(function (s) {
      const done = s.status === 'Đã chấm';
      return '<li><button class="queue-item' + (s.id === selectedId ? ' is-active' : '') + '" type="button" data-pick="' + s.id + '">'
        + '<span class="queue-title">' + escapeHtml(studentName(s.userId)) + '</span>'
        + '<span class="queue-sub">' + escapeHtml(exerciseTitle(s.exerciseId)) + ' · ' + fmtDate(submittedAt(s)) + '</span>'
        + '<span class="row-actions"><span class="' + (done ? 'tag' : 'tag tag-warn') + '">'
        + (done ? 'Đã chấm ' + (s.score == null ? '—' : s.score + '/10') : 'Chờ chấm') + '</span></span>'
        + '</button></li>';
    }).join('');
    list.querySelectorAll('[data-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedId = btn.dataset.pick;
        clearFormErrors();
        render();
      });
    });
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- panel chấm ---------- */

  function renderDetail() {
    const box = el('detail-body');
    const sub = selectedId ? GLStore.find('submissions', selectedId) : null;
    if (!sub) {
      el('detail-status').textContent = '—';
      el('detail-status').className = 'tag tag-off';
      GLShell.stateBox(box, 'empty', 'Chưa chọn bài nào để chấm',
        'Bấm một bài ở hàng đợi bên trái. Panel sẽ hiện đủ các bước làm bài và ô điểm.',
        null);
      return;
    }

    const done = sub.status === 'Đã chấm';
    el('detail-status').textContent = done ? 'Đã chấm' : 'Chờ chấm';
    el('detail-status').className = done ? 'tag' : 'tag tag-warn';

    const steps = (GLStore.find('exercisesFull', sub.exerciseId) || {}).steps || [];
    const answers = answersOf(sub);
    const rubric = (GLStore.find('exercisesFull', sub.exerciseId) || {}).rubric || '';

    box.innerHTML = '<div class="stack">'
      + '<div>'
      + '<p class="meta-note">' + escapeHtml(exerciseTitle(sub.exerciseId)) + '</p>'
      + '<h3 class="page-title">' + escapeHtml(studentName(sub.userId)) + '</h3>'
      + '<p class="meta-note">' + escapeHtml(sub.lop || 'Lớp chưa ghi nhận') + ' · nộp lúc ' + fmtDate(submittedAt(sub)) + '</p>'
      + '</div>'

      + (answers.length
        ? answers.map(function (ans, i) {
          return '<article class="answer-step">'
            + '<p class="answer-q">Bước ' + (i + 1) + (steps[i] ? ': ' + escapeHtml(steps[i].prompt) : '') + '</p>'
            + '<p class="answer-a">' + escapeHtml(ans) + '</p>'
            + (steps[i] && steps[i].hint ? '<p class="hint-note">Gợi ý đã trao cho lớp: ' + escapeHtml(steps[i].hint) + '</p>' : '')
            + '</article>';
        }).join('')
        : '')

      + (rubric ? '<div class="rubric-box"><b>Rubric:</b> ' + escapeHtml(rubric) + '</div>' : '')

      + '<div class="field"><label for="g-score">Điểm (0–10)</label>'
      + '<input id="g-score" data-g="score" type="number" min="0" max="10" step="0.5" inputmode="decimal" value="' + (sub.score == null ? '' : sub.score) + '" /></div>'
      + '<p class="field-error" id="e-score" data-g="scoreErr" role="alert"></p>'
      + '<div class="row-actions" id="quick-scores" data-g="quick">'
      + QUICK_SCORES.map((v) => '<button class="btn-icon" type="button" data-quick="' + v + '" aria-label="Chọn nhanh ' + v + ' điểm">' + v + '</button>').join('')
      + '</div>'
      + '<div class="field"><label for="g-comment">Nhận xét gửi sinh viên</label>'
      + '<textarea id="g-comment" data-g="comment" rows="3" placeholder="Nêu rõ bước nào tốt, bước nào cần bổ sung số liệu.">' + escapeHtml(sub.nhanXet || '') + '</textarea></div>'
      + '<p class="field-error" id="e-comment" data-g="commentErr" role="alert"></p>'
      + '<div class="row-actions">'
      + '<button class="btn btn-primary btn-sm" type="button" id="g-save" data-g="save">Lưu điểm</button>'
      + '<button class="btn btn-ghost btn-sm" type="button" id="g-return" data-g="back">Trả lại bài</button>'
      + '<button class="btn btn-ghost btn-sm" type="button" id="g-next" data-g="next"' + (pendingAfter() ? '' : ' disabled') + '>Chấm bài kế tiếp</button>'
      + '</div>'
      + '<p class="meta-note" id="g-status" data-g="status" role="status"></p>'
      + '</div>';

    const scoreInput = box.querySelector('[data-g="score"]');
    const commentInput = box.querySelector('[data-g="comment"]');
    scoreInput.addEventListener('input', function () { GLShell.fieldError(scoreInput, box.querySelector('[data-g="scoreErr"]'), ''); });
    box.querySelectorAll('[data-quick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        scoreInput.value = btn.dataset.quick;
        GLShell.fieldError(scoreInput, box.querySelector('[data-g="scoreErr"]'), '');
        scoreInput.focus();
      });
    });
    box.querySelector('[data-g="save"]').addEventListener('click', function () { saveGrade(sub, false); });
    box.querySelector('[data-g="back"]').addEventListener('click', function () { saveGrade(sub, true); });
    box.querySelector('[data-g="next"]').addEventListener('click', gotoNext);
  }

  // Panel chi tiết được dựng lại khi đổi bài nên lấy tham chiếu theo data-g trong #detail-body.
  function g(name) {
    return document.querySelector('#detail-body [data-g="' + name + '"]');
  }

  function pendingAfter() {
    return queue().some((s) => s.status === 'Chờ chấm' && s.id !== selectedId);
  }

  function gotoNext() {
    const next = queue().find((s) => s.status === 'Chờ chấm' && s.id !== selectedId);
    if (!next) {
      GLShell.toast('Không còn bài chờ chấm trong lọc hiện tại.', 'warn');
      return;
    }
    selectedId = next.id;
    clearFormErrors();
    render();
  }

  function clearFormErrors() {
    ['scoreErr', 'commentErr'].forEach(function (name) {
      const node = g(name);
      if (node) node.textContent = '';
    });
  }

  function saveGrade(sub, asReturn) {
    const scoreInput = g('score');
    const commentInput = g('comment');
    const raw = scoreInput.value.trim();
    const score = Number(raw);
    const comment = commentInput.value.trim();
    const okScore = GLShell.fieldError(scoreInput, g('scoreErr'),
      !asReturn && !raw ? 'Nhập điểm trước khi lưu.'
        : !Number.isFinite(score) ? 'Điểm phải là số.'
        : score < 0 || score > 10 ? 'Điểm phải trong khoảng từ 0 đến 10.' : '');
    const okComment = GLShell.fieldError(commentInput, g('commentErr'),
      !asReturn && !comment ? 'Viết ít nhất một câu nhận xét để sinh viên biết cách cải thiện.'
        : comment.length > 400 ? 'Nhận xét dài quá 400 ký tự.' : '');
    if (!okScore || !okComment) {
      GLShell.toast('Chưa lưu: điểm hoặc nhận xét chưa hợp lệ.', 'err');
      return;
    }
    GLStore.update('submissions', sub.id, {
      score: Math.round(score * 2) / 2,
      status: asReturn ? 'Trả lại' : 'Đã chấm',
      nhanXet: comment,
      gradedAt: new Date().toISOString(),
      gradedBy: (GLShell.user() || {}).name || 'Giảng viên',
    });
    g('status').textContent = asReturn
      ? 'Đã trả bài về cho sinh viên sửa.'
      : 'Đã lưu ' + (Math.round(score * 2) / 2) + '/10 lúc ' + new Date().toLocaleTimeString('vi-VN') + '.';
    GLShell.toast(asReturn ? 'Đã trả lại bài.' : 'Đã lưu điểm.');
    if (!asReturn) GLStore.create('notifications', {
      type: 'diem',
      title: 'Bài “' + exerciseTitle(sub.exerciseId) + '” đã có điểm',
      body: 'Giảng viên chấm ' + (Math.round(score * 2) / 2) + '/10 kèm nhận xét.',
      time: new Date().toISOString(),
      read: false,
      link: 'student-exercise-do.html',
    });
    render();
    el('gr-success').querySelector('.state-title').textContent = asReturn ? 'Đã trả lại bài' : 'Đã lưu điểm cho bài nộp';
    el('gr-success').querySelector('.state-text').textContent = asReturn
      ? 'Bài đã được trả lại để sinh viên sửa và nộp lại.'
      : 'Đã lưu điểm, nhận xét và gửi thông báo điểm cho sinh viên.';
    window.GLPageState.flash('success');
  }

  /* ---------- điều phối ---------- */

  function render() {
    renderQueue();
    renderDetail();
  }

  function boot() {
    showPageState('loading');
    GLShell.skeleton(el('gr-state').querySelector('.skeleton-slot'), 4);

    if (!window.GLStore) {
      showPageState('error');
      el('queue-summary').textContent = 'Không đọc được dữ liệu: tầng GLStore chưa nạp xong.';
      return;
    }
    GLStore.load()
      .then(function (db) {
        if (!db || !Array.isArray(db.submissions)) throw new Error('Thiếu danh sách submissions');
        ensureSeedFields();
        const wanted = new URLSearchParams(window.location.search).get('sub');
        if (wanted !== null) {
          const sub = wanted && GLStore.find('submissions', wanted);
          if (!sub) {
            el('queue-summary').textContent = 'Liên kết bài nộp không hợp lệ.';
            el('gr-error').querySelector('.state-title').textContent = 'Không tìm thấy bài nộp';
            el('gr-error').querySelector('.state-text').textContent = 'Bài nộp không tồn tại. Bấm “Thử lại” để mở lại hàng đợi.';
            showPageState('error');
            return;
          }
          selectedId = sub.id;
          if (sub.status !== statusFilter) {
            statusFilter = 'all';
            el('gr-status').value = statusFilter;
          }
        }
        el('gr-status').disabled = false;
        render();
      })
      .catch(function (error) {
        showPageState('error');
        el('queue-summary').textContent = 'Không tải được hàng đợi chấm bài – '
          + (error && error.message ? error.message : 'lỗi không xác định') + '.';
      });
  }

  el('gr-status').addEventListener('change', function () {
    statusFilter = this.value;
    render();
  });
  el('gr-empty-action').addEventListener('click', function () {
    if (!GLStore.list('submissions').length || queue().length) {
      window.location.href = 'teacher-exercise-build.html';
      return;
    }
    statusFilter = 'all';
    el('gr-status').value = statusFilter;
    render();
  });

  GLShell.init({ role: 'teacher', active: 'teacher-grading' });
  boot();
})();
