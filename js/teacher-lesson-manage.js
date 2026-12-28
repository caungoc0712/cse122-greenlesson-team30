// Màn 10 – Quản lý bài giảng: bảng + lọc, form tạo/sửa có kiểm dữ liệu, xuất bản và lưu trữ (xoá mềm).
(() => {
  const el = (id) => document.getElementById(id);

  let filter = 'all';
  let term = '';
  let topicFilter = 'all';
  let editingId = null;

  const TAG = {
    'Đã xuất bản': 'tag',
    'Nháp': 'tag tag-warn',
    'Lưu trữ': 'tag tag-off',
  };

  /* ---------- gộp nguồn dữ liệu ---------- */

  function lessonsAll() {
    const records = new Map(GLStore.list('lessonsFull').map((row) => [row.id, row]));
    GLStore.list('lessons').forEach(function (row) {
      records.set(row.id, { ...records.get(row.id), ...row });
    });
    return Array.from(records.values());
  }

  // db.json không có updatedAt nên suy ra từ id để bảng vẫn có cột "Cập nhật" ổn định.
  function updatedAt(row) {
    if (row.updatedAt) return row.updatedAt;
    const n = parseInt(String(row.id).replace(/\D/g, ''), 10);
    const base = new Date('2026-11-27T09:00:00+07:00').getTime();
    return new Date(base - (Number.isNaN(n) ? 4 : n - 1) * 86400000).toISOString();
  }

  function fmtDay(iso) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  }

  function visible(rows) {
    return rows.filter(function (row) {
      const okStatus = filter === 'all' ? true : row.status === filter;
      const okTopic = topicFilter === 'all' ? true : String(row.topic) === topicFilter;
      const hay = (String(row.title) + ' ' + String(row.topic) + ' ' + String(row.summary || '')).toLowerCase();
      return okStatus && okTopic && (!term || hay.indexOf(term) >= 0);
    });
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
      const previous = currentState === 'success' ? '' : currentState;
      showPageState(kind);
      flashTimer = setTimeout(() => showPageState(previous), 4000);
    },
  };

  pageStateBoxes.forEach(function (box) {
    var retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', boot);
    var clearBtn = box.querySelector('[data-state-clear]');
    if (clearBtn) clearBtn.addEventListener('click', clearFilters);
    var newBtn = box.querySelector('[data-state-new]');
    if (newBtn) newBtn.addEventListener('click', openCreate);
    var back = box.querySelector('[data-state-back]');
    if (back) back.addEventListener('click', render);
  });

  /* ---------- bảng ---------- */

  function render() {
    const all = lessonsAll();
    fillTopics(all);
    const rows = visible(all);
    const body = el('ls-body');

    el('list-summary').textContent = all.length + ' bài giảng · '
      + all.filter((r) => r.status === 'Đã xuất bản').length + ' đã xuất bản · '
      + all.filter((r) => r.status === 'Lưu trữ').length + ' bản lưu trữ.';

    if (!rows.length) {
      body.replaceChildren();
      showPageState('empty');
      el('list-empty').querySelector('[data-state-clear]').hidden = !all.length;
      if (!all.length) {
        el('list-empty').querySelector('.state-title').textContent = 'Chưa có bài giảng nào';
        el('list-empty').querySelector('.state-text').textContent =
          'Dữ liệu demo đang trống. Tạo bài đầu tiên để có nội dung cho sinh viên đọc.';
        el('ls-foot').textContent = '—';
      } else {
        el('list-empty').querySelector('.state-title').textContent = 'Không bài nào khớp bộ lọc';
        el('list-empty').querySelector('.state-text').textContent =
          'Đang có ' + all.length + ' bài nhưng bị ẩn vì lọc. Bỏ bớt chip trạng thái, chủ đề hoặc từ khoá để xem lại.';
        el('ls-foot').textContent = '0 kết quả trong tổng số ' + all.length + ' bài.';
      }
      return;
    }

    showPageState('');
    body.innerHTML = rows.map(function (row) {
      const archived = row.status === 'Lưu trữ';
      const published = row.status === 'Đã xuất bản';
      const id = escapeHtml(row.id);
      return '<tr class="' + (archived ? 'is-archived' : '') + '">'
        + '<th scope="row">' + escapeHtml(row.title) + '</th>'
        + '<td>' + escapeHtml(row.topic || 'Chưa phân loại') + '</td>'
        + '<td class="num">' + (row.minutes ? escapeHtml(row.minutes) + ' phút' : '—') + '</td>'
        + '<td><span class="' + (TAG[row.status] || 'tag tag-off') + '">' + escapeHtml(row.status || 'Không rõ') + '</span></td>'
        + '<td>' + fmtDay(updatedAt(row)) + '</td>'
        + '<td><div class="row-actions">'
        + (archived
          ? '<button class="btn-icon" type="button" data-act="restore" data-id="' + id + '" aria-label="Khôi phục bài ' + escapeHtml(row.title) + '">Khôi phục</button>'
          : '<button class="btn-icon" type="button" data-act="edit" data-id="' + id + '" aria-label="Sửa bài ' + escapeHtml(row.title) + '">Sửa</button>'
            + '<button class="btn-icon" type="button" data-act="toggle" data-id="' + id + '">' + (published ? 'Ngừng xuất bản' : 'Xuất bản') + '</button>'
            + '<button class="btn-icon btn-danger" type="button" data-act="archive" data-id="' + id + '">Lưu trữ</button>')
        + '</div></td></tr>';
    }).join('');

    el('ls-foot').textContent = 'Hiển thị ' + rows.length + '/' + all.length + ' bài · trạng thái Nháp, Đã xuất bản, Lưu trữ đều mở lại được.';

    body.querySelectorAll('[data-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.dataset.id;
        const act = btn.dataset.act;
        if (act === 'edit') openEdit(id);
        else changeStatus(id, act);
      });
    });
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fillTopics(rows) {
    const select = el('ls-topic');
    const topics = Array.from(new Set(rows.map((r) => r.topic).filter(Boolean)));
    if (select.dataset.topics === topics.join('|')) return;
    select.dataset.topics = topics.join('|');
    select.innerHTML = '<option value="all">Mọi chủ đề</option>'
      + topics.map((t) => '<option value="' + escapeHtml(t) + '">' + escapeHtml(t) + '</option>').join('');
    if (!topics.includes(topicFilter)) topicFilter = 'all';
    select.value = topicFilter;
  }

  /* ---------- hành động trạng thái ---------- */

  function commitLesson(write, message) {
    try {
      GLStore.transaction(write);
    } catch {
      el('list-error').querySelector('.state-title').textContent = 'Chưa lưu được bài giảng';
      el('list-error').querySelector('.state-text').textContent =
        'Kiểm tra dung lượng và quyền lưu dữ liệu của trình duyệt rồi thử lại.';
      showPageState('error');
      GLShell.toast('Lưu thất bại. Dữ liệu bài giảng chưa thay đổi.', 'err');
      return false;
    }
    render();
    el('list-success').querySelector('.state-text').textContent = message;
    window.GLPageState.flash('success');
    GLShell.toast(message);
    return true;
  }

  // Sinh viên đọc trạng thái từ lessons. Bổ sung bản tóm tắt nếu kho cũ chỉ có lessonsFull.
  function updateLesson(id, changes) {
    const full = GLStore.find('lessonsFull', id);
    if (full && !GLStore.find('lessons', id)) {
      const { title, topic, summary, minutes, status, authorId, outline } = full;
      GLStore.create('lessons', { id, title, topic, summary, minutes, status, authorId, outline });
    }
    const patch = { ...changes, updatedAt: new Date().toISOString() };
    for (const collection of ['lessonsFull', 'lessons']) {
      if (!GLStore.find(collection, id)) continue;
      if (patch.status === 'Lưu trữ') {
        GLStore.archive(collection, id, { updatedAt: patch.updatedAt });
      } else {
        GLStore.update(collection, id, patch);
      }
    }
  }

  function changeStatus(id, action) {
    const row = findLesson(id);
    if (!row) return;
    let status;
    let message;
    if (action === 'archive') {
      if (!window.confirm('Lưu trữ bài giảng “' + row.title + '”? Sinh viên sẽ không thấy bài này. Bạn có thể khôi phục về Nháp.')) return;
      status = 'Lưu trữ';
      message = 'Đã lưu trữ “' + row.title + '”. Bạn có thể khôi phục bài trong mục Lưu trữ.';
    } else if (action === 'restore') {
      status = 'Nháp';
      message = 'Đã khôi phục “' + row.title + '” về Nháp.';
    } else {
      status = row.status === 'Đã xuất bản' ? 'Nháp' : 'Đã xuất bản';
      message = status === 'Nháp' ? 'Đã ngừng xuất bản “' + row.title + '”.' : 'Đã xuất bản “' + row.title + '”.';
    }
    const saved = commitLesson(() => updateLesson(id, { status }), message);
    if (saved && editingId === id) closeForm();
  }

  function findLesson(id) {
    return lessonsAll().find((row) => row.id === id);
  }

  /* ---------- form ---------- */

  function openCreate() {
    editingId = null;
    el('h-form').textContent = 'Tạo bài giảng';
    el('form-hint').textContent = 'Chọn Nháp để lưu riêng hoặc Đã xuất bản để sinh viên đọc bài.';
    el('f-title').value = '';
    el('f-topic').value = 'Ô nhiễm không khí';
    el('f-minutes').value = '10';
    el('f-status').value = 'Nháp';
    el('f-summary').value = '';
    el('f-outline').value = '';
    showForm();
  }

  function openEdit(id) {
    const row = findLesson(id);
    if (!row) {
      GLShell.toast('Không tìm thấy bài giảng cần sửa.', 'err');
      return;
    }
    editingId = id;
    el('h-form').textContent = 'Sửa bài giảng';
    el('form-hint').textContent = 'Đang sửa “' + row.title + '”.';
    el('f-title').value = row.title || '';
    if (row.topic && !Array.from(el('f-topic').options).some((o) => o.value === row.topic)) {
      el('f-topic').add(new Option(row.topic, row.topic));
    }
    el('f-topic').value = row.topic || '';
    el('f-minutes').value = row.minutes != null ? String(row.minutes) : '10';
    el('f-status').value = row.status === 'Đã xuất bản' ? 'Đã xuất bản' : 'Nháp';
    el('f-summary').value = row.summary || '';
    el('f-outline').value = (row.outline || []).join('\n');
    showForm();
  }

  const fields = ['title', 'topic', 'minutes', 'status', 'summary'];

  function showForm() {
    fields.forEach((name) => GLShell.fieldError(el('f-' + name), el('e-' + name), ''));
    el('form-panel').hidden = false;
    el('form-status').textContent = '';
    el('f-title').focus();
    el('form-panel').scrollIntoView({ block: 'nearest' });
  }

  function closeForm() {
    el('form-panel').hidden = true;
    editingId = null;
  }

  function titleKey(value) {
    return value.trim().normalize('NFC').replace(/\s+/g, ' ').toLowerCase();
  }

  function validate(payload) {
    const errors = {};
    const key = titleKey(payload.title);
    if (!key) errors.title = 'Tiêu đề không được để trống.';
    else if (key.length < 5 || !/\p{L}/u.test(key)) {
      errors.title = 'Nhập ít nhất 5 ký tự, trong đó có chữ cái.';
    } else if (lessonsAll().some((row) => row.id !== editingId && titleKey(row.title || '') === key)) {
      errors.title = 'Tiêu đề này đã có trong danh sách. Hãy chọn tiêu đề khác.';
    }
    if (!payload.topic.trim()) errors.topic = 'Chọn chủ đề bài giảng.';
    const minutes = el('f-minutes');
    if (!minutes.value) errors.minutes = 'Nhập thời lượng dự kiến.';
    else if (!Number.isInteger(payload.minutes) || payload.minutes < Number(minutes.min) || payload.minutes > Number(minutes.max)) {
      errors.minutes = 'Thời lượng phải là số nguyên từ 1 đến 120 phút.';
    }
    if (!['Nháp', 'Đã xuất bản'].includes(payload.status)) errors.status = 'Chọn trạng thái bài giảng.';
    if (payload.summary.length > 180) errors.summary = 'Tóm tắt không được quá 180 ký tự.';
    fields.forEach((name) => GLShell.fieldError(el('f-' + name), el('e-' + name), errors[name] || ''));
    const first = fields.find((name) => errors[name]);
    if (first) el('f-' + first).focus();
    return !first;
  }

  function save(event) {
    event.preventDefault();
    const payload = {
      title: el('f-title').value.trim(),
      topic: el('f-topic').value,
      minutes: Number(el('f-minutes').value),
      status: el('f-status').value,
      summary: el('f-summary').value.trim(),
      outline: el('f-outline').value.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    if (editingId && !findLesson(editingId)) {
      el('form-status').textContent = 'Không tìm thấy bài giảng cần sửa. Hãy nạp lại danh sách.';
      return;
    }
    if (!validate(payload)) {
      el('form-status').textContent = 'Vui lòng sửa các trường có lỗi ở trên.';
      return;
    }
    const message = editingId ? 'Đã cập nhật' : 'Đã tạo';
    const saved = commitLesson(() => {
      if (editingId) {
        updateLesson(editingId, payload);
      } else {
        const user = GLShell.user();
        const lesson = { ...payload, authorId: user && user.id, updatedAt: new Date().toISOString() };
        const created = GLStore.create('lessonsFull', { ...lesson, body: [], quiz: [] });
        GLStore.create('lessons', { id: created.id, ...lesson });
      }
    }, message + ' “' + payload.title + '” (' + payload.status.toLowerCase() + ').');
    if (saved) closeForm();
    else el('form-status').textContent = 'Chưa lưu được. Vui lòng thử lại.';
  }

  /* ---------- bộ lọc ---------- */

  function syncTabs() {
    document.querySelectorAll('[data-filter]').forEach(function (btn) {
      const on = btn.dataset.filter === filter;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
  }

  function clearFilters() {
    filter = 'all';
    term = '';
    topicFilter = 'all';
    el('ls-search').value = '';
    el('ls-topic').value = 'all';
    syncTabs();
    render();
    GLShell.toast('Đã xoá bộ lọc.');
  }

  document.querySelectorAll('[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      filter = btn.dataset.filter;
      syncTabs();
      render();
    });
  });

  el('ls-search').addEventListener('input', function () {
    term = this.value.trim().toLowerCase();
    render();
  });

  el('ls-topic').addEventListener('change', function () {
    topicFilter = this.value;
    render();
  });

  el('ls-clear').addEventListener('click', clearFilters);
  el('new-lesson').addEventListener('click', openCreate);
  el('form-panel').addEventListener('submit', save);
  el('cancel-form').addEventListener('click', closeForm);
  fields.forEach((name) => {
    el('f-' + name).addEventListener('input', function () {
      GLShell.fieldError(this, el('e-' + name), '');
      el('form-status').textContent = '';
    });
  });

  /* ---------- khởi động với 4 trạng thái ---------- */

  const controls = document.querySelectorAll('#new-lesson, #ls-search, #ls-topic, #ls-clear, [data-filter]');

  function boot() {
    controls.forEach((control) => { control.disabled = true; });
    showPageState('loading');
    GLShell.skeleton(el('list-state').querySelector('.skeleton-slot'), 4);

    if (!window.GLStore) {
      showPageState('error');
      el('list-summary').textContent = 'Không đọc được dữ liệu: tầng GLStore chưa nạp xong.';
      return;
    }
    GLStore.load({ strict: true })
      .then(function (db) {
        if (!db || !Array.isArray(db.lessons) || !Array.isArray(db.lessonsFull)) {
          throw new Error('Thiếu danh sách bài giảng');
        }
        controls.forEach((control) => { control.disabled = false; });
        render();
      })
      .catch(function () {
        el('list-error').querySelector('.state-title').textContent = 'Không tải được danh sách bài giảng';
        el('list-error').querySelector('.state-text').textContent = 'Kiểm tra kết nối và quyền lưu dữ liệu của trình duyệt rồi thử lại.';
        el('list-summary').textContent = 'Không đọc được dữ liệu bài giảng.';
        showPageState('error');
      });
  }

  GLShell.init({ role: 'teacher', active: 'teacher-lesson-manage' });
  boot();
})();
