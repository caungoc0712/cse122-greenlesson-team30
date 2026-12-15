// Màn 15 – Quản lý tài khoản: CRUD qua GLStore, khoá/mở thay vì xoá, lưu trữ khôi phục được.
// Bốn trạng thái: đang tải (dòng bảng + skeleton), rỗng (stateBox 'empty' khi lọc không khớp),
// lỗi (stateBox 'error'), thành công (bảng render + toast từng thao tác).
(() => {
  const el = (id) => document.getElementById(id);

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const stateErrorText = document.getElementById('admin-users-state-error');

  function showState(kind, detail) {
    stateBoxes.forEach((box) => {
      box.hidden = box.getAttribute('data-page-state') !== (DEMO_PIN || kind);
    });
    if (kind === 'error' && stateErrorText && detail) stateErrorText.textContent = detail;
  }

  window.GLPageState = {
    show: showState,
    clear: () => showState(''),
    flash(kind, detail) {
      showState(kind, detail);
      setTimeout(() => showState(''), 4000);
    },
  };

  stateBoxes.forEach((box) => {
    const retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', () => window.location.reload());
  });

  const demoState = new URLSearchParams(window.location.search).get('state');
  if (demoState && stateBoxes.some((box) => box.getAttribute('data-page-state') === demoState)) {
    showState(demoState);
  }

  const ROLE_LABEL = { student: 'Sinh viên', teacher: 'Giảng viên', admin: 'Quản trị viên' };
  const DEFAULT_PERM = {
    student: 'Xem bảng điều, học bài giảng và nộp bài tập.',
    teacher: 'Soạn bài giảng, tạo bài tập, chấm bài, cấu hình trạm.',
    admin: 'Toàn quyền: quản lý tài khoản và duyệt nội dung.',
  };
  const TLU = /@e\.tlu\.edu\.vn$/;
  const GMAIL = /@gmail\.com$/;
  const DAY = 86400000;

  let term = '';
  let roleFilter = '';
  let statusFilter = '';
  let showArchived = false;
  let pickedId = null;
  let pickedPerm = '';

  /* ---------- trường dữ liệu demo còn thiếu ---------- */

  // db.json chỉ có id/name/email/role/status → tạm suy ngày tạo và lần hoạt động từ id
  // để bảng vẫn có cột "Hoạt động lần cuối". Mỗi thao tác quản trị sẽ ghi lastActive thật.
  function createdAt(row, index, total) {
    if (row.createdAt) return row.createdAt;
    return new Date(Date.now() - (Math.max(0, total - 1 - index) * 47 + 9) * DAY).toISOString();
  }

  function lastActive(row, index) {
    if (row.lastActive) return row.lastActive;
    return new Date(Date.now() - ((index % 9) * 2 + 1) * 3600000).toISOString();
  }

  function stateOf(row) {
    return row.status || 'Hoạt động';
  }

  function ago(iso) {
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return 'không rõ';
    const mins = Math.round((Date.now() - t) / 60000);
    if (mins < 1) return 'vừa xong';
    if (mins < 60) return mins + ' phút trước';
    const hours = Math.round(mins / 60);
    if (hours < 24) return hours + ' giờ trước';
    const days = Math.round(hours / 24);
    if (days < 31) return days + ' ngày trước';
    return new Date(iso).toLocaleDateString('vi-VN');
  }

  function tagClass(state) {
    if (state === 'Hoạt động') return 'tag';
    if (state === 'Vô hiệu hóa') return 'tag tag-warn';
    if (state === 'Lưu trữ') return 'tag tag-off';
    return 'tag tag-bad';
  }

  /* ---------- bộ lọc ---------- */

  function matches(row, total) {
    const hay = (row.name + ' ' + row.email).toLowerCase();
    if (term && hay.indexOf(term) < 0) return false;
    if (roleFilter && row.role !== roleFilter) return false;
    if (statusFilter && stateOf(row) !== statusFilter) return false;
    if (!showArchived && statusFilter !== 'Lưu trữ' && stateOf(row) === 'Lưu trữ') return false;
    return true;
  }

  function filtersOn() {
    return Boolean(term || roleFilter || statusFilter || showArchived);
  }

  function resetFilters() {
    term = '';
    roleFilter = '';
    statusFilter = '';
    showArchived = false;
    el('q').value = '';
    el('f-role-filter').value = '';
    el('f-status-filter').value = '';
    el('show-archived').checked = false;
    render();
    GLShell.toast('Đã xoá toàn bộ bộ lọc.');
  }

  /* ---------- lịch sử thao tác ---------- */

  function logOf(row) {
    return Array.isArray(row.log) ? row.log : [];
  }

  function pushLog(row, action, kind) {
    const entry = { at: new Date().toISOString(), by: (GLShell.user() || {}).name || 'Quản trị viên', action: action, kind: kind || '' };
    GLStore.update('users', row.id, { log: [entry].concat(logOf(row)).slice(0, 8) });
  }

  function renderDetail(users) {
    const panel = el('detail-panel');
    const row = users.filter(function (u) { return u.id === pickedId; })[0];
    if (!row) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    el('d-name').textContent = row.name;
    el('d-mail').textContent = row.email + ' · ' + (ROLE_LABEL[row.role] || row.role) + ' · ' + stateOf(row)
      + ' · tạo lúc ' + new Date(createdAt(row, 0, users.length)).toLocaleDateString('vi-VN');
    const list = el('d-log');
    list.innerHTML = '';
    const entries = logOf(row);
    if (!entries.length) {
      const li = document.createElement('li');
      li.className = 'log-item';
      const dot = document.createElement('span');
      dot.className = 'log-dot';
      const main = document.createElement('div');
      main.className = 'log-main';
      const p = document.createElement('p');
      p.textContent = 'Chưa có thao tác quản trị nào trong buổi demo này. Tài khoản lấy nguyên từ dữ liệu mẫu.';
      main.appendChild(p);
      li.appendChild(dot);
      li.appendChild(main);
      list.appendChild(li);
      return;
    }
    entries.forEach(function (e) {
      const li = document.createElement('li');
      li.className = 'log-item' + (e.kind ? ' is-' + e.kind : '');
      const dot = document.createElement('span');
      dot.className = 'log-dot';
      const main = document.createElement('div');
      main.className = 'log-main';
      const p = document.createElement('p');
      p.textContent = e.action;
      const time = document.createElement('p');
      time.className = 'log-time';
      time.textContent = e.by + ' · ' + new Date(e.at).toLocaleString('vi-VN');
      main.appendChild(p);
      main.appendChild(time);
      li.appendChild(dot);
      li.appendChild(main);
      list.appendChild(li);
    });
  }

  /* ---------- dựng bảng ---------- */

  function cellText(node, text, cls) {
    node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function buildRow(row, index, total) {
    const tr = document.createElement('tr');
    const state = stateOf(row);
    if (state === 'Lưu trữ') tr.className = 'is-archived';
    if (row.id === pickedId) tr.classList.add('is-picked');
    tr.dataset.pick = row.id;

    // Cột người dùng
    const tdUser = document.createElement('td');
    if (row.major) tdUser.setAttribute('title', 'Ngành học: ' + row.major);
    const wrap = document.createElement('div');
    wrap.className = 'user-cell';
    const av = document.createElement('span');
    av.className = 'avatar';
    av.setAttribute('aria-hidden', 'true');
    av.textContent = GLShell.initials(row.name);
    const textBox = document.createElement('div');
    const nm = document.createElement('span');
    nm.className = 'user-name';
    nm.textContent = row.name;
    const mail = document.createElement('span');
    mail.className = 'user-mail';
    mail.textContent = row.email;
    textBox.appendChild(nm);
    textBox.appendChild(mail);
    wrap.appendChild(av);
    wrap.appendChild(textBox);
    tdUser.appendChild(wrap);

    // Cột vai trò: đổi ngay tại chỗ
    const tdRole = document.createElement('td');
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', 'Đổi vai trò cho ' + row.name);
    ['student', 'teacher', 'admin'].forEach(function (r) {
      const opt = document.createElement('option');
      opt.value = r;
      opt.textContent = ROLE_LABEL[r];
      if (row.role === r) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', function () {
      const next = sel.value;
      const prev = row.role;
      if (next === prev) return;
      GLStore.update('users', row.id, { role: next, perms: DEFAULT_PERM[next], lastActive: new Date().toISOString() });
      pushLog(GLStore.find('users', row.id), 'Đổi vai trò: ' + (ROLE_LABEL[prev] || prev) + ' → ' + ROLE_LABEL[next]);
      GLShell.toast('Đã gán ' + row.name + ' làm ' + ROLE_LABEL[next] + '.');
      render();
    });
    tdRole.appendChild(sel);

    // Cột trạng thái
    const tdState = document.createElement('td');
    const tag = document.createElement('span');
    tag.className = tagClass(state);
    tag.textContent = state;
    tdState.appendChild(tag);

    // Cột hoạt động
    const tdLast = document.createElement('td');
    cellText(tdLast, ago(lastActive(row, index)), 'meta-note');
    tdLast.appendChild(document.createTextNode(' · tạo '));
    const created = document.createElement('span');
    created.textContent = new Date(createdAt(row, index, total)).toLocaleDateString('vi-VN');
    tdLast.appendChild(created);
    if (row.perms) tdLast.setAttribute('title', row.perms);

    // Cột thao tác
    const tdAct = document.createElement('td');
    const acts = document.createElement('div');
    acts.className = 'row-actions';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'btn-icon';
    if (state === 'Hoạt động') {
      toggle.textContent = 'Khoá';
      toggle.addEventListener('click', function () {
        GLStore.update('users', row.id, { status: 'Vô hiệu hóa', lastActive: new Date().toISOString() });
        pushLog(GLStore.find('users', row.id), 'Khoá đăng nhập', 'warn');
        GLShell.toast('Đã khoá ' + row.name + '. Người này không đăng nhập được tới khi mở lại.', 'warn');
        render();
      });
    } else if (state === 'Vô hiệu hóa') {
      toggle.textContent = 'Mở khoá';
      toggle.addEventListener('click', function () {
        GLStore.update('users', row.id, { status: 'Hoạt động', lastActive: new Date().toISOString() });
        pushLog(GLStore.find('users', row.id), 'Mở khoá đăng nhập');
        GLShell.toast('Đã mở khoá cho ' + row.name + '.');
        render();
      });
    } else {
      toggle.textContent = 'Khôi phục';
      toggle.addEventListener('click', function () {
        GLStore.update('users', row.id, { status: 'Hoạt động', lastActive: new Date().toISOString() });
        pushLog(GLStore.find('users', row.id), 'Khôi phục khỏi kho lưu trữ');
        GLShell.toast('Đã khôi phục ' + row.name + ' về trạng thái Hoạt động.');
        render();
      });
    }
    acts.appendChild(toggle);

    const pass = document.createElement('button');
    pass.type = 'button';
    pass.className = 'btn-icon';
    pass.setAttribute('aria-label', 'Đặt lại mật khẩu cho ' + row.name);
    pass.textContent = 'Đặt lại mật khẩu';
    pass.addEventListener('click', function () {
      if (pass.dataset.armed !== '1') {
        pass.dataset.armed = '1';
        pass.classList.add('confirm-arm');
        pass.textContent = 'Xác nhận gửi liên kết?';
        GLShell.toast('Bấm lại lần nữa để gửi liên kết đặt lại mật khẩu.', 'warn');
        setTimeout(function () {
          delete pass.dataset.armed;
          pass.classList.remove('confirm-arm');
          pass.textContent = 'Đặt lại mật khẩu';
        }, 5000);
        return;
      }
      delete pass.dataset.armed;
      pass.classList.remove('confirm-arm');
      pass.textContent = 'Đặt lại mật khẩu';
      pushLog(GLStore.find('users', row.id), 'Gửi liên kết đặt lại mật khẩu (demo)');
      GLShell.toast('Đã gửi liên kết đặt lại mật khẩu tới ' + row.email + ' (demo).');
    });
    acts.appendChild(pass);

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn-icon btn-danger';
    del.setAttribute('aria-label', state === 'Lưu trữ' ? 'Xoá hẳn tài khoản ' + row.name : 'Lưu trữ tài khoản ' + row.name);
    if (state === 'Lưu trữ') {
      del.textContent = 'Xoá hẳn';
      del.addEventListener('click', function () {
        GLStore.remove('users', row.id);
        if (pickedId === row.id) pickedId = null;
        GLShell.toast('Đã xoá hẳn ' + row.name + ' khỏi kho demo.');
        render();
      });
    } else {
      del.textContent = 'Lưu trữ';
      del.addEventListener('click', function () {
        GLStore.archive('users', row.id);
        pushLog(GLStore.find('users', row.id), 'Lưu trữ tài khoản (xoá mềm)', 'bad');
        GLShell.toast('Đã lưu trữ ' + row.name + '. Bật “Hiện tài khoản đã lưu trữ” để khôi phục.', 'warn');
        render();
      });
    }
    acts.appendChild(del);
    tdAct.appendChild(acts);

    tr.appendChild(tdUser);
    tr.appendChild(tdRole);
    tr.appendChild(tdState);
    tr.appendChild(tdLast);
    tr.appendChild(tdAct);
    tr.addEventListener('click', function (event) {
      if (event.target.closest('button, select, a')) return;
      pickedId = pickedId === row.id ? null : row.id;
      render();
    });
    return tr;
  }

  function emptyBox(body) {
    const box = document.createElement('td');
    box.colSpan = 5;
    body.innerHTML = '';
    body.appendChild(box);
    return box;
  }

  function render() {
    const users = GLStore.list('users');
    showState('');
    if (!users.length) {
      el('rows').innerHTML = '';
      showState('empty');
      el('usr-line').textContent = 'Hệ thống demo chưa có tài khoản nào.';
      el('count-line').textContent = '0 tài khoản.';
      el('detail-panel').hidden = true;
      return;
    }
    const body = el('rows');
    const shown = users.filter(function (u) { return matches(u, users.length); });

    el('usr-line').textContent = users.length + ' tài khoản trong hệ thống demo · '
      + users.filter(function (u) { return stateOf(u) === 'Hoạt động'; }).length + ' đang hoạt động.';
    el('count-line').textContent = shown.length
      ? 'Đang hiển thị ' + shown.length + '/' + users.length + (filtersOn() ? ' (có áp dụng bộ lọc).' : '.')
      : 'Không có tài khoản nào khớp bộ lọc.';

    if (!shown.length) {
      const cell = emptyBox(body);
      if (filtersOn()) {
        GLShell.stateBox(cell, 'empty', 'Không tìm thấy tài khoản phù hợp',
          'Thử rút ngắn từ khoá, chọn lại vai trò hoặc bỏ ẩn tài khoản đã lưu trữ.',
          { label: 'Xoá bộ lọc', onClick: resetFilters });
      } else {
        GLShell.stateBox(cell, 'empty', 'Chưa có tài khoản nào',
          'Kho người dùng trống. Tạo tài khoản đầu tiên để thử luồng quản trị.',
          { label: 'Tạo tài khoản', onClick: openCreate });
      }
      renderDetail(users);
      return;
    }

    body.innerHTML = '';
    shown.forEach(function (row) {
      body.appendChild(buildRow(row, users.indexOf(row), users.length));
    });
    renderDetail(users);
  }

  /* ---------- biểu mẫu tạo tài khoản ---------- */

  function openCreate() {
    el('create-panel').hidden = false;
    el('create-panel').scrollIntoView({ block: 'nearest' });
    el('c-name').focus();
  }

  function closeCreate() {
    el('create-form').reset();
    ['e-name', 'e-mail', 'e-role', 'e-status', 'e-major'].forEach(function (id) { el(id).textContent = ''; });
    ['f-name', 'f-mail', 'f-role', 'f-status', 'f-major'].forEach(function (id) { el(id).classList.remove('has-error'); });
    GLShell.fieldError(el('c-name'), el('e-name'), '');
    GLShell.fieldError(el('c-mail'), el('mail-hint'), '');
    GLShell.fieldError(el('c-role'), el('e-role'), '');
    GLShell.fieldError(el('c-status'), el('e-status'), '');
    GLShell.fieldError(el('c-major'), el('e-major'), '');
    pickedPerm = '';
    syncPerms();
    el('perm-line').textContent = 'Chưa chọn quyền hạn nào — hệ thống sẽ dùng mặc định theo vai trò.';
    el('create-panel').hidden = true;
  }

  function syncPerms() {
    document.querySelectorAll('[data-perm]').forEach(function (chip) {
      chip.setAttribute('aria-pressed', String(chip.dataset.perm === pickedPerm));
    });
  }

  document.querySelectorAll('[data-perm]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      pickedPerm = chip.dataset.perm === pickedPerm ? '' : chip.dataset.perm;
      syncPerms();
      el('perm-line').textContent = pickedPerm
        ? 'Quyền hạn gán trước: ' + pickedPerm
        : 'Chưa chọn quyền hạn nào — hệ thống sẽ dùng mặc định theo vai trò.';
    });
  });

  function markField(fieldId, inputId, errId, message) {
    const ok = GLShell.fieldError(el(inputId), el(errId), message);
    el(fieldId).classList.toggle('has-error', !ok);
    return ok;
  }

  el('create-form').addEventListener('submit', function (event) {
    event.preventDefault();
    const name = el('c-name').value.trim();
    const email = el('c-mail').value.trim().toLowerCase();
    const role = el('c-role').value;
    const status = el('c-status').value;
    const major = el('c-major').value.trim();
    const users = GLStore.list('users');

    let ok = true;
    ok = markField('f-name', 'c-name', 'e-name',
      !name ? 'Nhập họ và tên đầy đủ.'
        : /\d/.test(name) ? 'Tên không được chứa chữ số.'
          : name.length < 4 ? 'Tên quá ngắn, hãy viết đầy đủ họ và tên.'
            : '') && ok;
    ok = markField('f-mail', 'c-mail', 'e-mail',
      !email ? 'Nhập email để người dùng nhận thông báo.'
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Email không đúng định dạng.'
          : !(TLU.test(email) || GMAIL.test(email)) ? 'Chỉ nhận email @e.tlu.edu.vn của trường hoặc địa chỉ Gmail.'
            : users.some(function (u) { return u.email.toLowerCase() === email; }) ? 'Email này đã có trong hệ thống.'
              : '') && ok;
    ok = markField('f-role', 'c-role', 'e-role', !role ? 'Chọn một vai trò để cấp quyền.' : '') && ok;
    ok = markField('f-status', 'c-status', 'e-status',
      status !== 'Hoạt động' && status !== 'Vô hiệu hóa' ? 'Trạng thái không hợp lệ.' : '') && ok;
    ok = markField('f-major', 'c-major', 'e-major', major.length > 80 ? 'Ngành học tối đa 80 ký tự.' : '') && ok;

    if (!ok) {
      GLShell.toast('Biểu mẫu còn lỗi, xem thông báo đỏ dưới từng trường.', 'err');
      return;
    }

    const now = new Date().toISOString();
    const created = GLStore.create('users', {
      name: name,
      email: email,
      role: role,
      status: status,
      major: major || 'Khoa học môi trường',
      perms: pickedPerm || DEFAULT_PERM[role],
      createdAt: now,
      lastActive: now,
      log: [{ at: now, by: (GLShell.user() || {}).name || 'Quản trị viên', action: 'Tạo tài khoản mới qua trang quản trị', kind: '' }],
    });
    closeCreate();
    pickedId = created.id;
    render();
    GLShell.toast('Đã tạo tài khoản ' + created.name + ' (' + ROLE_LABEL[role] + ').');
    window.GLPageState.flash('success');
  });

  el('open-create').addEventListener('click', function () {
    if (el('create-panel').hidden) openCreate();
    else closeCreate();
  });
  el('cancel-create').addEventListener('click', closeCreate);
  el('close-detail').addEventListener('click', function () {
    pickedId = null;
    render();
  });

  el('q').addEventListener('input', function () {
    term = this.value.trim().toLowerCase();
    render();
  });
  el('f-role-filter').addEventListener('change', function () {
    roleFilter = this.value;
    render();
  });
  el('f-status-filter').addEventListener('change', function () {
    statusFilter = this.value;
    if (statusFilter === 'Lưu trữ') {
      showArchived = true;
      el('show-archived').checked = true;
    }
    render();
  });
  el('show-archived').addEventListener('change', function () {
    showArchived = this.checked;
    render();
  });
  el('clear-filter').addEventListener('click', resetFilters);

  el('reload').addEventListener('click', function () {
    start(true);
  });

  /* ---------- khởi động ---------- */

  function start(fresh) {
    const shell = document.querySelector('.app-shell');
    shell.setAttribute('aria-busy', 'true');
    showState('loading');
    el('rows').innerHTML = '<tr><td colspan="5"><div class="skeleton-card">'
      + '<div class="sk sk-line"></div><div class="sk sk-line sk-w60"></div>'
      + '<div class="sk sk-line"></div><div class="sk sk-line sk-w30"></div></div></td></tr>';
    if (fresh) GLStore.reset();
    GLStore.load()
      .then(function () {
        shell.removeAttribute('aria-busy');
        applyQuery();
        render();
        if (fresh) {
          GLShell.toast('Đã nạp lại bộ dữ liệu mẫu.');
          window.GLPageState.flash('success');
        }
      })
      .catch(function (error) {
        shell.removeAttribute('aria-busy');
        el('rows').innerHTML = '';
        showState('error', 'db.json không trả về hoặc LocalStorage bị chặn. '
          + (error && error.message ? error.message : 'Bấm Thử lại để nạp lại trang.'));
        GLShell.toast('Lỗi tải danh sách tài khoản.', 'err');
      });
  }

  const createBtn = document.querySelector('[data-state-new]');
  if (createBtn) createBtn.addEventListener('click', openCreate);

  // Nhận bộ lọc từ đường dẫn (?q=&role=&status=) để màn 14 nhảy sang.
  function applyQuery() {
    const params = new URLSearchParams(window.location.search);
    const q = (params.get('q') || '').trim().toLowerCase();
    const role = params.get('role') || '';
    const rawStatus = params.get('status') || '';
    if (q) {
      term = q;
      el('q').value = params.get('q');
    }
    if (ROLE_LABEL[role]) {
      roleFilter = role;
      el('f-role-filter').value = role;
    }
    if (rawStatus === 'khoa') {
      statusFilter = 'Vô hiệu hóa';
    } else if (rawStatus === 'luu-tru') {
      statusFilter = 'Lưu trữ';
      showArchived = true;
      el('show-archived').checked = true;
    } else if (['Hoạt động', 'Vô hiệu hóa', 'Lưu trữ'].indexOf(rawStatus) >= 0) {
      statusFilter = rawStatus;
    }
    if (statusFilter) el('f-status-filter').value = statusFilter;
  }

  GLShell.init({ role: 'admin', active: 'admin-user-management' });
  start(false);
})();
