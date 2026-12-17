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
    const merged = GLStore.list('lessonsFull').slice();
    GLStore.list('lessons').forEach(function (row) {
      if (!merged.some((full) => full.id === row.id)) merged.push(Object.assign({}, row));
    });
    return merged;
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

  function visible() {
    return lessonsAll().filter(function (row) {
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
      const previous = currentState;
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
    if (back) back.addEventListener('click', function () { window.location.href = window.location.pathname; });
  });

  /* ---------- bảng ---------- */

  function render() {
    const rows = visible();
    const all = lessonsAll();
    const body = el('ls-body');

    el('list-summary').textContent = all.length + ' bài giảng · '
      + all.filter((r) => r.status === 'Đã xuất bản').length + ' đã xuất bản · '
      + all.filter((r) => r.status === 'Lưu trữ').length + ' bản lưu trữ.';

    fillTopics(all);

    if (!rows.length) {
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
      return '<tr class="' + (archived ? 'is-archived' : '') + '">'
        + '<th scope="row">' + escapeHtml(row.title) + '</th>'
        + '<td>' + escapeHtml(row.topic || 'Chưa phân loại') + '</td>'
        + '<td class="num">' + (row.minutes ? row.minutes + ' phút' : '—') + '</td>'
        + '<td><span class="' + (TAG[row.status] || 'tag tag-off') + '">' + escapeHtml(row.status || 'Không rõ') + '</span></td>'
        + '<td>' + fmtDay(updatedAt(row)) + '</td>'
        + '<td><div class="row-actions">'
        + (archived
          ? '<button class="btn-icon" type="button" data-act="restore" data-id="' + row.id + '" aria-label="Khôi phục bài ' + escapeHtml(row.title) + '">Khôi phục</button>'
          : '<button class="btn-icon" type="button" data-act="edit" data-id="' + row.id + '" aria-label="Sửa bài ' + escapeHtml(row.title) + '">Sửa</button>'
            + '<button class="btn-icon" type="button" data-act="toggle" data-id="' + row.id + '">' + (published ? 'Ngừng xuất bản' : 'Xuất bản') + '</button>'
            + '<button class="btn-icon btn-danger" type="button" data-act="archive" data-id="' + row.id + '">Lưu trữ</button>')
        + '</div></td></tr>';
    }).join('');

    el('ls-foot').textContent = 'Hiển thị ' + rows.length + '/' + all.length + ' bài · trạng thái Nháp, Đã xuất bản, Lưu trữ đều mở lại được.';

    body.querySelectorAll('[data-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.dataset.id;
        const act = btn.dataset.act;
        if (act === 'edit') openEdit(id);
        else if (act === 'archive') doArchive(id);
        else if (act === 'restore') doRestore(id);
        else doToggle(id);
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

  function doToggle(id) {
    const row = findLesson(id);
    if (!row) return;
    const next = row.status === 'Đã xuất bản' ? 'Nháp' : 'Đã xuất bản';
    GLStore.update('lessonsFull', id, { status: next, updatedAt: new Date().toISOString() });
    if (!GLStore.find('lessonsFull', id)) GLStore.update('lessons', id, { status: next, updatedAt: new Date().toISOString() });
    GLShell.toast(next === 'Đã xuất bản' ? 'Đã xuất bản “' + row.title + '”.' : 'Đã ngừng xuất bản “' + row.title + '”.');
    render();
    window.GLPageState.flash('success');
  }

  function doArchive(id) {
    const row = findLesson(id);
    if (!row) return;
    GLStore.archive('lessonsFull', id);
    if (!GLStore.find('lessonsFull', id)) GLStore.archive('lessons', id);
    GLShell.toast('Đã lưu trữ “' + row.title + '” – vẫn khôi phục được.', 'warn');
    render();
    window.GLPageState.flash('success');
  }

  function doRestore(id) {
    const row = findLesson(id);
    if (!row) return;
    const target = GLStore.find('lessonsFull', id) ? 'lessonsFull' : 'lessons';
    GLStore.update(target, id, { status: 'Nháp', updatedAt: new Date().toISOString() });
    GLShell.toast('Đã khôi phục “' + row.title + '” về Nháp.');
    render();
    window.GLPageState.flash('success');
  }

  function findLesson(id) {
    return GLStore.find('lessonsFull', id) || GLStore.find('lessons', id);
  }

  /* ---------- form ---------- */

  function openCreate() {
    editingId = null;
    el('h-form').textContent = 'Tạo bài giảng';
    el('form-hint').textContent = 'Bài mới ở dạng Nháp cho tới khi bạn xuất bản.';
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
    if (!Array.from(el('f-topic').options).some((o) => o.value === row.topic)) {
      el('f-topic').insertAdjacentHTML('beforeend', '<option value="' + escapeHtml(row.topic) + '">' + escapeHtml(row.topic) + '</option>');
    }
    el('f-topic').value = row.topic || 'Ô nhiễm không khí';
    el('f-minutes').value = row.minutes != null ? String(row.minutes) : '10';
    el('f-status').value = row.status === 'Đã xuất bản' ? 'Đã xuất bản' : 'Nháp';
    el('f-summary').value = row.summary || '';
    el('f-outline').value = (row.outline || []).join('\n');
    showForm();
  }

  function showForm() {
    ['e-title', 'e-minutes', 'e-summary'].forEach((id) => { el(id).textContent = ''; });
    el('form-panel').hidden = false;
    el('form-status').textContent = '';
    el('f-title').focus();
    el('form-panel').scrollIntoView({ block: 'nearest' });
  }

  function validate() {
    const title = el('f-title').value.trim();
    const minutesRaw = el('f-minutes').value.trim();
    const summary = el('f-summary').value.trim();
    const okTitle = GLShell.fieldError(el('f-title'), el('e-title'),
      !title ? 'Tiêu đề không được để trống.'
        : /\d/.test(title) ? 'Tiêu đề không chứa chữ số, hãy viết bằng lời.'
        : title.length < 5 ? 'Tiêu đề nên dài ít nhất 5 ký tự.' : '');
    const minutes = Number(minutesRaw);
    const okMinutes = GLShell.fieldError(el('f-minutes'), el('e-minutes'),
      !minutesRaw ? 'Nhập thời lượng dự kiến.'
        : !Number.isFinite(minutes) || minutes <= 0 ? 'Thời lượng phải là số lớn hơn 0.'
        : minutes > 180 ? 'Một bài không nên dài quá 180 phút.' : '');
    const okSummary = GLShell.fieldError(el('f-summary'), el('e-summary'),
      summary.length > 180 ? 'Tóm tắt ngắn dưới 180 ký tự.' : '');
    return okTitle && okMinutes && okSummary;
  }

  function save() {
    if (!validate()) {
      GLShell.toast('Chưa lưu được: kiểm tra lại các trường gạch đỏ.', 'err');
      el('form-status').textContent = 'Vui lòng sửa lỗi in đỏ ở trên.';
      return;
    }
    const outline = el('f-outline').value.split('\n').map((s) => s.trim()).filter(Boolean);
    const payload = {
      title: el('f-title').value.trim(),
      topic: el('f-topic').value,
      minutes: Number(el('f-minutes').value),
      status: el('f-status').value,
      summary: el('f-summary').value.trim(),
      outline: outline,
      updatedAt: new Date().toISOString(),
    };
    if (editingId) {
      const target = GLStore.find('lessonsFull', editingId) ? 'lessonsFull' : 'lessons';
      GLStore.update(target, editingId, payload);
      const mirror = target === 'lessonsFull' ? 'lessons' : 'lessonsFull';
      if (GLStore.find(mirror, editingId)) GLStore.update(mirror, editingId, payload);
      el('form-status').textContent = 'Đã cập nhật lúc ' + new Date().toLocaleTimeString('vi-VN') + '.';
      GLShell.toast('Đã lưu thay đổi cho “' + payload.title + '”.');
    } else {
      const created = GLStore.create('lessonsFull', Object.assign({ body: [], quiz: [] }, payload));
      GLStore.create('lessons', {
        title: created.title, topic: payload.topic, summary: payload.summary, status: payload.status,
      });
      el('form-status').textContent = 'Đã tạo bài mới.';
      GLShell.toast('Đã tạo “' + payload.title + '” (' + payload.status.toLowerCase() + ').');
    }
    el('form-panel').hidden = true;
    editingId = null;
    render();
    window.GLPageState.flash('success');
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
  el('save-form').addEventListener('click', save);
  el('cancel-form').addEventListener('click', function () {
    el('form-panel').hidden = true;
    editingId = null;
  });
  el('f-title').addEventListener('input', function () {
    GLShell.fieldError(this, el('e-title'), '');
  });
  el('f-minutes').addEventListener('input', function () {
    GLShell.fieldError(this, el('e-minutes'), '');
  });

  /* ---------- khởi động với 4 trạng thái ---------- */

  function boot() {
    showPageState('loading');
    GLShell.skeleton(el('list-state').querySelector('.skeleton-slot'), 4);

    if (!window.GLStore) {
      showPageState('error');
      el('list-summary').textContent = 'Không đọc được dữ liệu: tầng GLStore chưa nạp xong.';
      return;
    }
    GLStore.load()
      .then(function (db) {
        if (!db || !Array.isArray(db.lessonsFull)) throw new Error('Thiếu danh sách lessonsFull');
        render();
      })
      .catch(function (error) {
        showPageState('error');
        el('list-summary').textContent = 'Không tải được danh sách bài giảng – '
          + (error && error.message ? error.message : 'lỗi không xác định') + '.';
      });
  }

  GLShell.init({ role: 'teacher', active: 'teacher-lesson-manage' });
  boot();
})();
