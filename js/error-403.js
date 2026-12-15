// Màn 23 – 403: nói rõ đang thiếu vai trò gì và cho đường ra theo đúng tài khoản hiện tại.
(() => {
  const el = (id) => document.getElementById(id);
  const NEED_KEY = { student: 'student-dashboard', teacher: 'teacher-dashboard', admin: 'admin-dashboard' };
  // Tài khoản mẫu trong assets/data/db.json — đủ quyền cho từng vai trò để demo màn 403.
  const DEMO_ACCOUNT = { name: 'Nguyễn Tuấn Việt', email: 'sv1@e.tlu.edu.vn', role: 'student' };
  const params = new URLSearchParams(window.location.search);
  const need = params.get('need');

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const whoBox = el('who-box');
  const successTitle = el('e403-success-title');
  const successText = el('e403-success-text');

  function showState(kind) {
    stateBoxes.forEach(function (box) {
      box.hidden = box.getAttribute('data-page-state') !== (DEMO_PIN || kind);
    });
  }

  window.GLPageState = {
    show: function (kind, detail) {
      whoBox.hidden = kind !== 'error';
      if (kind === 'success' && successTitle && detail) successTitle.textContent = detail;
      showState(kind);
    },
    clear: function () {
      whoBox.hidden = false;
      showState('');
    },
    flash: function (kind, detail) {
      window.GLPageState.show(kind, detail);
      setTimeout(function () { window.GLPageState.clear(); }, 2500);
    },
  };

  stateBoxes.forEach(function (box) {
    const retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', function () { window.location.reload(); });
  });

  const demoState = new URLSearchParams(window.location.search).get('state');
  const hasKind = stateBoxes.some(function (box) { return box.getAttribute('data-page-state') === demoState; });
  if (demoState && hasKind) {
    whoBox.hidden = demoState !== 'error';
    showState(demoState);
  }

  el('req-id').textContent = 'GL-' + Math.random().toString(36).slice(2, 8).toUpperCase()
    + (params.get('from') ? ' · từ ' + params.get('from') : '');

  function readSession() {
    try {
      const raw = localStorage.getItem(GLShell.keys.SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return undefined;
    }
  }

  function fillDashLink(user) {
    const target = NEED_KEY[user.role];
    const menus = GLShell.menus || {};
    const row = target && menus[user.role]
      ? menus[user.role].filter(function (item) { return item[0] === target; })[0]
      : null;
    if (row) {
      el('dash-btn').href = row[2];
    } else {
      el('dash-btn').hidden = true;
    }
  }

  function describe(user) {
    const label = GLShell.roleLabel[user.role] || 'Thành viên';
    el('who-title').textContent = 'Đang đăng nhập: ' + user.name + ' (' + label + ')';
    el('who-text').textContent = need
      ? 'Trang này yêu cầu vai trò ' + (GLShell.roleLabel[need] || 'khác') + '. Tài khoản của bạn không có quyền đó.'
      : 'Tài khoản của bạn không đủ quyền cho mục vừa mở.';
    fillDashLink(user);
  }

  function boot() {
    whoBox.hidden = true;
    showState('loading');
    setTimeout(function () {
      const user = readSession();
      if (user === undefined) {
        whoBox.hidden = false;
        el('who-title').textContent = 'Không đọc được phiên đăng nhập';
        el('who-text').textContent = 'Trình duyệt chặn bộ nhớ cục bộ nên hệ thống không kiểm tra được bạn là ai. Bỏ chặn rồi bấm Thử lại.';
        el('dash-btn').hidden = true;
        window.GLPageState.show('error');
        return;
      }
      if (!user) {
        whoBox.hidden = false;
        el('who-title').textContent = 'Bạn chưa đăng nhập';
        el('who-text').textContent = 'Mục này chỉ dành cho ' + (GLShell.roleLabel[need] || 'thành viên') + '. Hãy đăng nhập để tiếp tục.';
        el('dash-btn').hidden = true;
        window.GLPageState.show('empty');
        return;
      }
      whoBox.hidden = false;
      describe(user);
      window.GLPageState.clear();
    }, 260);
  }

  // Nút đổi tài khoản: tái sử dụng đúng phiên mẫu mà js/login.html ghi khi đăng nhập bằng tài khoản demo.
  el('switch-role').addEventListener('click', function () {
    whoBox.hidden = true;
    showState('loading');
    setTimeout(function () {
      try {
        localStorage.setItem(GLShell.keys.SESSION_KEY, JSON.stringify(DEMO_ACCOUNT));
      } catch (error) {
        whoBox.hidden = false;
        el('who-title').textContent = 'Không đổi được tài khoản';
        el('who-text').textContent = 'Bộ nhớ cục bộ bị chặn nên hệ thống không ghi được phiên mới. Hãy dùng liên kết "Đăng nhập bằng tài khoản khác" ở trên.';
        window.GLPageState.show('error');
        return;
      }
      describe(DEMO_ACCOUNT);
      if (need === DEMO_ACCOUNT.role) {
        successText.textContent = 'Vai trò ' + (GLShell.roleLabel[DEMO_ACCOUNT.role] || 'Thành viên')
          + ' vừa được áp dụng khớp với yêu cầu của mục bạn định mở. Bấm "Tới bảng điều của tôi" để vào thẳng màn đó.';
        window.GLPageState.flash('success', 'Tài khoản ' + DEMO_ACCOUNT.name + ' đã đủ quyền mở mục này');
      } else {
        window.GLPageState.clear();
      }
    }, 260);
  });

  boot();
})();
