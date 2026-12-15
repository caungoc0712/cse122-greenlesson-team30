// Màn 20 – Hồ sơ cá nhân: hồ sơ, ảnh đại diện, đổi mật khẩu, hoạt động gần đây.
(() => {
  const { read, save, keys, toast, fieldError, initials } = GLShell;
  const el = (id) => document.getElementById(id);

  const FALLBACK = { name: 'Phạm Hải Đăng', email: '2551261000@e.tlu.edu.vn', role: 'admin', mssv: '2551261000' };
  const user = GLShell.user() || FALLBACK;

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const stateErrorText = document.getElementById('profile-state-error');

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

  function current() {
    return Object.assign({}, user, read(keys.PROFILE_KEY, {}));
  }

  function render() {
    const p = current();
    el('pi-name').value = p.name || '';
    el('pi-mail').value = p.email || '';
    el('pi-mssv').value = p.mssv || user.mssv || '2551261000';
    el('pi-phone').value = p.phone || '';
    el('pi-class').value = p.cls || 'CSE122 – Nhóm 30';
    el('pi-bio').value = p.bio || '';
    el('bio-count').textContent = String((p.bio || '').length);
    setAvatar(p);
    el('role-chip').textContent = (GLShell.roleLabel[p.role] || 'Thành viên') + ' · ' + (p.status || 'Hoạt động');
    if (p.savedAt) el('saved-at').textContent = 'Lưu lúc ' + new Date(p.savedAt).toLocaleString('vi-VN');
  }

  function setAvatar(p) {
    const box = el('avatar');
    if (p.photo) {
      box.innerHTML = '<img alt="Ảnh đại diện của ' + p.name + '" src="' + p.photo + '" />';
    } else {
      box.textContent = initials(p.name);
    }
  }

  /* ---------- lưu thông tin ---------- */
  el('form-info').addEventListener('submit', function (event) {
    event.preventDefault();
    const name = el('pi-name');
    const phone = el('pi-phone');
    const value = name.value.trim();
    let ok = fieldError(name, el('err-name'), !value ? 'Nhập họ và tên.' : (/\d/.test(value) ? 'Họ tên không chứa chữ số.' : ''));
    const pv = phone.value.trim();
    ok = fieldError(phone, el('err-phone'), pv && !/^0\d{9}$/.test(pv.replace(/\s/g, '')) ? 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.' : '') && ok;
    if (!ok) {
      toast('Chưa lưu được — kiểm tra các trường gạch đỏ.', 'err');
      showState('error', 'Chưa lưu được — kiểm tra các trường gạch đỏ.');
      (name.getAttribute('aria-invalid') ? name : phone).focus();
      return;
    }
    const p = read(keys.PROFILE_KEY, {});
    p.name = value;
    p.phone = pv;
    p.cls = el('pi-class').value.trim();
    p.bio = el('pi-bio').value.trim();
    p.mssv = el('pi-mssv').value;
    p.savedAt = new Date().toISOString();
    save(keys.PROFILE_KEY, p);
    save(keys.SESSION_KEY, Object.assign({}, user, { name: value }));
    document.querySelectorAll('.who').forEach(function (node) { node.textContent = value; });
    el('saved-at').textContent = 'Lưu lúc ' + new Date(p.savedAt).toLocaleString('vi-VN');
    toast('Đã lưu hồ sơ trên máy bạn.');
    window.GLPageState.flash('success');
  });

  /* ---------- ảnh đại diện ---------- */
  el('avatar-file').addEventListener('change', function () {
    const file = this.files && this.files[0];
    if (!file) {
      fieldError(this, el('avatar-error'), '');
      return;
    }
    const wrongType = ['image/png', 'image/jpeg', 'image/gif'].indexOf(file.type) < 0;
    const tooBig = file.size > 2 * 1024 * 1024;
    const message = wrongType ? 'Chỉ nhận JPG, PNG hoặc GIF.' : (tooBig ? 'Ảnh lớn hơn 2 MB (' + (file.size / 1048576).toFixed(1) + ' MB).' : '');
    if (!fieldError(this, el('avatar-error'), message)) {
      this.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = function () {
      const p = read(keys.PROFILE_KEY, {});
      p.photo = reader.result;
      save(keys.PROFILE_KEY, p);
      setAvatar(Object.assign({}, current(), p));
      toast('Đã đổi ảnh đại diện.');
    };
    reader.readAsDataURL(file);
  });

  /* ---------- giới thiệu ngắn ---------- */
  el('pi-bio').addEventListener('input', function () {
    el('bio-count').textContent = String(this.value.length);
  });

  /* ---------- đổi mật khẩu ---------- */
  document.querySelectorAll('.toggle-pass').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const input = el(btn.dataset.for);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Ẩn' : 'Hiện';
      btn.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    });
  });

  el('pw-new').addEventListener('input', function () {
    const value = this.value;
    const raw = (value.length >= 6 ? 1 : 0)
      + (value.length >= 10 ? 1 : 0)
      + (/[a-z]/.test(value) && /[A-Z]/.test(value) ? 1 : 0)
      + (/\d/.test(value) || /[^0-9A-Za-z]/.test(value) ? 1 : 0);
    const score = value === '' ? 0 : Math.max(1, raw);
    const bar = el('bar');
    const label = ['Rất yếu', 'Rất yếu', 'Yếu', 'Trung bình', 'Mạnh'][score];
    bar.style.width = (value ? [0, 22, 45, 72, 100][score] : 0) + '%';
    bar.style.background = ['#b91c1c', '#b91c1c', '#dc2626', '#d97706', '#15803d'][score];
    el('pw-note').textContent = value ? 'Độ mạnh: ' + label : 'Tối thiểu 6 ký tự, nên có chữ hoa và số.';
  });

  el('form-pass').addEventListener('submit', function (event) {
    event.preventDefault();
    let ok = fieldError(el('pw-old'), el('err-old'), el('pw-old').value ? '' : 'Nhập mật khẩu hiện tại.');
    const same = el('pw-re').value === el('pw-new').value;
    ok = fieldError(el('pw-re'), el('err-re'), same && el('pw-new').value.length >= 6 ? '' : 'Mật khẩu mới cần ≥ 6 ký tự và nhập lại phải khớp.') && ok;
    if (!ok) {
      toast('Đổi mật khẩu thất bại — xem thông báo đỏ.', 'err');
      return;
    }
    this.reset();
    el('bar').style.width = '0%';
    el('pw-note').textContent = 'Tối thiểu 6 ký tự, nên có chữ hoa và số.';
    document.querySelectorAll('.toggle-pass').forEach(function (btn) {
      el(btn.dataset.for).type = 'password';
      btn.textContent = 'Hiện';
    });
    toast('Đổi mật khẩu thành công (demo — mật khẩu không được lưu).');
  });

  /* ---------- nạp lại dữ liệu mẫu ---------- */
  el('reset-demo').addEventListener('click', function () {
    localStorage.removeItem(keys.PROFILE_KEY);
    render();
    toast('Đã nạp lại thông tin mẫu.');
  });

  /* ---------- hoạt động gần đây ---------- */
  function renderActivity() {
    const box = el('activity');
    const notes = GLStore.notifications().slice(0, 4);
    if (!notes.length) {
      box.innerHTML = '';
      showState('empty');
      return;
    }
    showState('');
    box.innerHTML = notes.map(function (n) {
      return '<div class="meter-row"><span><b>' + n.title + '</b><br><span class="meta-note">'
        + new Date(n.time).toLocaleDateString('vi-VN') + '</span></span><span class="tag">' + n.type + '</span></div>';
    }).join('');
  }

  GLShell.init({ role: 'shared', active: 'profile' });
  render();
  showState('loading');
  GLStore.load()
    .then(() => {
      showState('');
      renderActivity();
    })
    .catch(() => showState('error', 'Không đọc được kho dữ liệu demo trên máy này.'));
})();
