// Màn 11 – Tạo bài tập nhiều bước: form động thêm/bớt/sắp xếp bước, xem trước, lưu nháp hoặc xuất bản.
(() => {
  const el = (id) => document.getElementById(id);

  let steps = [];
  let editingId = null;
  let stepSeq = 0;

  /* ---------- dựng khối bước ---------- */

  function addStep(data) {
    stepSeq += 1;
    steps.push(Object.assign({
      uid: 'st' + stepSeq + '-' + Date.now().toString(36).slice(-3),
      key: 'buoc' + stepSeq,
      label: '',
      prompt: '',
      hint: '',
    }, data || {}));
    renderSteps();
    preview();
  }

  function removeStep(uid) {
    steps = steps.filter((s) => s.uid !== uid);
    renderSteps();
    preview();
  }

  function moveStep(uid, delta) {
    const from = steps.findIndex((s) => s.uid === uid);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= steps.length) return;
    const moved = steps[from];
    steps.splice(from, 1);
    steps.splice(to, 0, moved);
    renderSteps();
    preview();
    const btn = el('steps-list').querySelector('[data-uid="' + uid + '"] [data-move="' + delta + '"]');
    if (btn) btn.focus();
  }

  function patchStep(uid, field, value) {
    const step = steps.find((s) => s.uid === uid);
    if (!step) return;
    step[field] = value;
    if (field === 'label') {
      const name = el('steps-list').querySelector('[data-uid="' + uid + '"] .step-name');
      if (name) name.textContent = value || 'Bước chưa đặt tên';
    }
    preview();
  }

  function renderSteps() {
    const list = el('steps-list');
    if (!steps.length) {
      list.innerHTML = '';
      GLShell.stateBox(list, 'empty', 'Bài chưa có bước nào',
        'Thêm ít nhất một bước để sinh viên làm theo.',
        { label: '＋ Thêm bước', onClick: function () { addStep(); focusLastPrompt(); } });
      return;
    }
    list.innerHTML = steps.map(function (s, i) {
      return '<article class="step-card" data-uid="' + s.uid + '">'
        + '<div class="step-head">'
        + '<span class="step-no" aria-hidden="true">' + (i + 1) + '</span>'
        + '<span class="step-name">' + escapeHtml(s.label || 'Bước chưa đặt tên') + '</span>'
        + '<div class="row-actions">'
        + '<button class="btn-icon" type="button" data-move="-1" aria-label="Đưa bước ' + (i + 1) + ' lên trước"' + (i === 0 ? ' disabled' : '') + '>↑</button>'
        + '<button class="btn-icon" type="button" data-move="1" aria-label="Đưa bước ' + (i + 1) + ' xuống sau"' + (i === steps.length - 1 ? ' disabled' : '') + '>↓</button>'
        + '<button class="btn-icon btn-danger" type="button" data-del aria-label="Xoá bước ' + (i + 1) + '">Xoá</button>'
        + '</div></div>'
        + '<div class="field"><label for="lb-' + s.uid + '">Tên bước</label>'
        + '<input id="lb-' + s.uid + '" type="text" data-f="label" autocomplete="off" placeholder="Nhận số liệu" value="' + escapeHtml(s.label) + '" /></div>'
        + '<div class="field"><label for="pr-' + s.uid + '">Câu hỏi cho bước này</label>'
        + '<textarea id="pr-' + s.uid + '" rows="2" data-f="prompt" placeholder="Ghi lại AQI và PM2.5 của ba ngày gần nhất.">' + escapeHtml(s.prompt) + '</textarea></div>'
        + '<div class="field"><label for="hn-' + s.uid + '">Gợi ý hiển thị khi bí</label>'
        + '<input id="hn-' + s.uid + '" type="text" data-f="hint" autocomplete="off" placeholder="Lấy ở màn Cảm biến, bảng số liệu." value="' + escapeHtml(s.hint) + '" /></div>'
        + '</article>';
    }).join('');

    list.querySelectorAll('.step-card').forEach(function (card) {
      const uid = card.dataset.uid;
      card.querySelectorAll('[data-f]').forEach(function (input) {
        input.addEventListener('input', function () { patchStep(uid, input.dataset.f, input.value); });
      });
      card.querySelectorAll('[data-move]').forEach(function (btn) {
        btn.addEventListener('click', function () { moveStep(uid, Number(btn.dataset.move)); });
      });
      card.querySelector('[data-del]').addEventListener('click', function () {
        removeStep(uid);
        GLShell.toast('Đã bỏ một bước khỏi bài.');
      });
    });
  }

  function focusLastPrompt() {
    const last = steps[steps.length - 1];
    if (!last) return;
    const box = el('pr-' + last.uid);
    if (box) box.focus();
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- xem trước ---------- */

  function preview() {
    const title = el('b-title').value.trim();
    el('pv-title').textContent = title || 'Chưa đặt tiêu đề';
    const due = el('b-due').value;
    el('pv-meta').textContent = steps.length + ' bước · hạn nộp '
      + (due ? new Date(due).toLocaleDateString('vi-VN') : 'chưa đặt')
      + ' · chặng ' + el('b-topic').value;
    el('pv-scenario').textContent = el('b-scenario').value.trim()
      || 'Tình huống dẫn dắt sẽ hiển thị ở đây khi bạn nhập.';
    const filled = steps.filter((s) => s.prompt.trim());
    el('pv-steps').innerHTML = filled.length
      ? filled.map(function (s, i) {
        return '<div class="preview-step"><b>Bước ' + (i + 1) + '. ' + escapeHtml(s.label || 'Chưa đặt tên') + '</b>'
          + '<p>' + escapeHtml(s.prompt) + '</p>'
          + (s.hint.trim() ? '<p class="hint-note">Gợi ý: ' + escapeHtml(s.hint) + '</p>' : '') + '</div>';
      }).join('')
      : '<p class="hint-note">Chưa có bước nào đủ điều kiện xem trước (cần câu hỏi).</p>';
    const rubric = el('b-rubric').value.trim();
    el('pv-rubric').textContent = rubric ? 'Rubric: ' + rubric : 'Rubric chưa được điền.';
    el('pv-solution').textContent = el('b-solution').value.trim()
      ? 'Đã có ' + el('b-solution').value.trim().split('\n').length + ' dòng gợi ý lời giải kèm bài.'
      : 'Phần gợi ý lời giải chỉ giảng viên thấy, không hiển thị cho sinh viên.';
  }

  function setPublished(status) {
    const chip = el('pv-status');
    chip.textContent = status;
    chip.className = status === 'Đã xuất bản' ? 'tag' : 'tag tag-warn';
  }

  /* ---------- kiểm dữ liệu ---------- */

  let invalidField = null;

  function clearErrors() {
    invalidField = null;
    el('builder').querySelectorAll('[aria-invalid]').forEach((field) => field.removeAttribute('aria-invalid'));
    el('builder').querySelectorAll('.field-error').forEach((box) => { box.textContent = ''; });
  }

  function validate() {
    clearErrors();
    const title = el('b-title').value.trim();
    const okTitle = GLShell.fieldError(el('b-title'), el('e-title'),
      !title ? 'Tiêu đề bài tập không được để trống.'
        : title.length < 6 ? 'Tiêu đề nên rõ ràng, ít nhất 6 ký tự.' : '');

    const due = el('b-due').value;
    const okDue = GLShell.fieldError(el('b-due'), el('e-due'),
      !due ? 'Chọn hạn nộp để nhắc lớp.'
        : new Date(due).getTime() < new Date(new Date().toDateString()).getTime() ? 'Hạn nộp đã qua, hãy chọn ngày khác.' : '');

    const missing = steps.findIndex((s) => !s.prompt.trim());
    const stepField = missing >= 0 ? el('pr-' + steps[missing].uid) : el('add-step');
    const okSteps = GLShell.fieldError(stepField, el('e-steps'),
      !steps.length ? 'Bài cần ít nhất một bước.'
        : missing >= 0 ? 'Bước ' + (missing + 1) + ' còn thiếu câu hỏi.' : '');

    const rubric = el('b-rubric').value.trim();
    const okRubric = GLShell.fieldError(el('b-rubric'), el('e-rubric'),
      !rubric ? 'Nhập rubric, ví dụ “Đúng dữ liệu 3đ · Lập luận 4đ · Giải pháp 3đ”.'
        : !/\d/.test(rubric) ? 'Rubric nên có con số điểm cho từng phần.' : '');

    return okTitle && okDue && okSteps && okRubric;
  }

  /* ---------- lưu ---------- */

  function save(status) {
    if (!validate()) {
      invalidField = el('builder').querySelector('[aria-invalid="true"]');
      const error = el('build-error');
      error.querySelector('.state-title').textContent = 'Chưa lưu được bài tập';
      error.querySelector('.state-text').textContent = Array.from(el('builder').querySelectorAll('.field-error'))
        .map((box) => box.textContent).filter(Boolean).join(' ');
      showPageState('error');
      error.querySelector('[data-state-retry]').focus();
      return;
    }
    const payload = {
      title: el('b-title').value.trim(),
      topic: el('b-topic').value,
      scenario: el('b-scenario').value.trim(),
      due: el('b-due').value,
      rubric: el('b-rubric').value.trim(),
      solution: el('b-solution').value.split('\n').map((s) => s.trim()).filter(Boolean),
      status: status,
      updatedAt: new Date().toISOString(),
      steps: steps.map(function (s, i) {
        return {
          key: s.key || ('buoc' + (i + 1)),
          label: s.label.trim() || ('Bước ' + (i + 1)),
          prompt: s.prompt.trim(),
          hint: s.hint.trim(),
        };
      }),
    };
    if (editingId) {
      GLStore.update('exercisesFull', editingId, payload);
      if (GLStore.find('exercises', editingId)) GLStore.update('exercises', editingId, { title: payload.title, summary: payload.scenario, status: status });
      GLShell.toast('Đã cập nhật “' + payload.title + '” (' + status.toLowerCase() + ').');
    } else {
      const created = GLStore.create('exercisesFull', payload);
      GLStore.create('exercises', {
        title: payload.title,
        summary: payload.scenario || (payload.steps.length + ' bước phân tích'),
        status: status === 'Đã xuất bản' ? 'Đang mở' : 'Nháp',
      });
      editingId = created.id;
      GLShell.toast('Đã tạo bài “' + payload.title + '” và lưu vào danh sách.');
    }
    setPublished(status);
    el('saved-at').textContent = 'Đã lưu lúc ' + new Date().toLocaleTimeString('vi-VN');
    el('archive-ex').hidden = false;
    fillPicker();
    window.GLPageState.flash('success');
  }

  function resetForm() {
    editingId = null;
    steps = [];
    stepSeq = 0;
    el('b-title').value = '';
    el('b-scenario').value = '';
    el('b-rubric').value = '';
    el('b-solution').value = '';
    el('b-due').value = defaultDue();
    el('b-topic').value = 'Ô nhiễm không khí';
    clearErrors();
    el('saved-at').textContent = 'Chưa lưu';
    el('archive-ex').hidden = true;
    el('pick-existing').value = '';
    addStep({ label: 'Nhận số liệu', prompt: '', hint: '' });
    setPublished('Nháp');
    renderSteps();
    preview();
  }

  function defaultDue() {
    const d = new Date();
    d.setDate(d.getDate() + 10);
    return d.toISOString().slice(0, 10);
  }

  function loadInto(ex) {
    clearErrors();
    editingId = ex.id;
    el('b-title').value = ex.title || '';
    el('b-scenario').value = ex.scenario || ex.summary || '';
    el('b-rubric').value = ex.rubric || '';
    el('b-solution').value = Array.isArray(ex.solution) ? ex.solution.join('\n') : (ex.solution || '');
    el('b-due').value = ex.due || defaultDue();
    if (ex.topic) el('b-topic').value = ex.topic;
    steps = (ex.steps || []).map(function (s, i) {
      stepSeq += 1;
      return {
        uid: 'ld' + i + '-' + stepSeq,
        key: s.key || ('buoc' + (i + 1)),
        label: s.label || '',
        prompt: s.prompt || '',
        hint: s.hint || '',
      };
    });
    setPublished(ex.status || 'Nháp');
    el('saved-at').textContent = 'Đang sửa bản đã lưu';
    el('archive-ex').hidden = false;
    renderSteps();
    preview();
  }

  function fillPicker() {
    const rows = GLStore.list('exercisesFull');
    el('pick-existing').innerHTML = '<option value="">— Chọn bài —</option>'
      + rows.map((r) => '<option value="' + r.id + '">' + escapeHtml(r.title) + ' · ' + escapeHtml(r.status || 'Nháp') + '</option>').join('');
    if (editingId) el('pick-existing').value = editingId;
    el('picker-count').textContent = rows.length
      ? rows.length + ' bài trong danh sách bên trái'
      : 'Danh sách bên trái chưa có bài nào';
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
    if (retry) retry.addEventListener('click', function () {
      if (!invalidField) return boot();
      showPageState('');
      invalidField.focus();
      invalidField = null;
    });
    var newBtn = box.querySelector('[data-state-new]');
    if (newBtn) newBtn.addEventListener('click', function () { resetForm(); showPageState(''); GLShell.toast('Đã sẵn sàng một bài tập mới.'); });
    var back = box.querySelector('[data-state-back]');
    if (back) back.addEventListener('click', function () { window.location.href = window.location.pathname; });
  });

  /* ---------- khởi động ---------- */

  function boot() {
    showPageState('loading');
    GLShell.skeleton(el('build-state').querySelector('.skeleton-slot'), 4);

    if (!window.GLStore) {
      showPageState('error');
      el('build-sub').textContent = 'Không đọc được dữ liệu: tầng GLStore chưa nạp xong.';
      return;
    }
    GLStore.load()
      .then(function (db) {
        if (!db || !Array.isArray(db.exercisesFull)) throw new Error('Thiếu danh sách exercisesFull');
        fillPicker();
        if (!db.exercisesFull.length) {
          showPageState('empty');
          el('build-sub').textContent = 'Danh sách bài tập đang trống. Soạn bài đầu tiên để sinh viên có bài làm.';
          return;
        }
        const first = db.exercisesFull[0];
        showPageState('');
        loadInto(first);
        el('build-sub').textContent = 'Đang mở “' + first.title + '”. Bấm “＋ Bài mới” để dựng bài khác.';
      })
      .catch(function (error) {
        showPageState('error');
        el('build-sub').textContent = 'Không tải được bài tập mẫu – '
          + (error && error.message ? error.message : 'lỗi không xác định') + '.';
      });
  }

  el('add-step').addEventListener('click', function () {
    addStep();
    focusLastPrompt();
  });
  el('reset-form').addEventListener('click', function () {
    resetForm();
    showPageState('');
    GLShell.toast('Đã sẵn sàng một bài tập mới.');
  });
  el('save-draft').addEventListener('click', function () { save('Nháp'); });
  el('publish').addEventListener('click', function () { save('Đã xuất bản'); });
  el('archive-ex').addEventListener('click', function () {
    if (!editingId) return;
    GLStore.archive('exercisesFull', editingId);
    if (GLStore.find('exercises', editingId)) GLStore.archive('exercises', editingId);
    setPublished('Lưu trữ');
    GLShell.toast('Đã lưu trữ bài này.', 'warn');
    fillPicker();
    window.GLPageState.flash('success');
  });
  el('pick-existing').addEventListener('change', function () {
    const ex = GLStore.find('exercisesFull', this.value);
    if (ex) {
      loadInto(ex);
      showPageState('');
      GLShell.toast('Đang mở “' + ex.title + '”.');
    }
  });
  ['b-title', 'b-scenario', 'b-rubric', 'b-solution', 'b-due', 'b-topic'].forEach(function (id) {
    el(id).addEventListener('input', preview);
    el(id).addEventListener('change', preview);
  });
  el('b-title').addEventListener('input', function () { GLShell.fieldError(this, el('e-title'), ''); });
  el('b-rubric').addEventListener('input', function () { GLShell.fieldError(this, el('e-rubric'), ''); });

  GLShell.init({ role: 'teacher', active: 'teacher-exercise-build' });
  boot();
})();
