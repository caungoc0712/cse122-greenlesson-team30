// Khung ứng dụng chung cho các màn sau khi đăng nhập: header, menu tài khoản, sidebar theo vai trò.
// Trang tải dữ liệu thật qua js/store.js; trang tĩnh (403, 404) gọi init với requireRole = null.
const GLShell = (() => {
  const SESSION_KEY = 'greenlesson-session';
  const PROFILE_KEY = 'greenlesson-profile-v1';
  const SETTINGS_KEY = 'greenlesson-settings-v1';
  // Nguon mac dinh duy nhat: man Cai dat hien dung gia tri nay, cac man khac doc qua GLShell.settings().
  const DEFAULT_SETTINGS = {
    theme: 'sang', font: 'co-ban', motion: false, threshold: '100',
    notify: { grade: true, aqi: true, weekly: false }, share: true, board: true,
  };
  const IN_PAGES = window.location.pathname.indexOf('/pages/') >= 0;
  const ROOT = IN_PAGES ? '../' : '';

  const ROLE_LABEL = { student: 'Sinh viên', teacher: 'Giảng viên', admin: 'Quản trị viên' };

  const MENUS = {
    student: [
      ['student-dashboard', 'Bảng điều', 'student-dashboard.html'],
      ['student-lesson-view', 'Bài giảng', 'student-lesson-view.html'],
      ['student-sensor-dashboard', 'Cảm biến', 'student-sensor-dashboard.html'],
      ['student-exercise-do', 'Bài tập', 'student-exercise-do.html'],
      ['student-recycle-sim', 'Mô phỏng tái chế', 'student-recycle-sim.html'],
      ['student-flashcards', 'Thẻ ghi nhớ', 'student-flashcards.html'],
    ],
    teacher: [
      ['teacher-dashboard', 'Bảng điều', 'teacher-dashboard.html'],
      ['teacher-lesson-manage', 'Bài giảng', 'teacher-lesson-manage.html'],
      ['teacher-exercise-build', 'Tạo bài tập', 'teacher-exercise-build.html'],
      ['teacher-grading', 'Chấm bài', 'teacher-grading.html'],
      ['teacher-station-manage', 'Trạm cảm biến', 'teacher-station-manage.html'],
    ],
    admin: [
      ['admin-dashboard', 'Bảng điều', 'admin-dashboard.html'],
      ['admin-user-management', 'Tài khoản', 'admin-user-management.html'],
      ['admin-recycle-management', 'Duyệt tái chế', 'admin-recycle-management.html'],
    ],
    shared: [
      ['profile', 'Hồ sơ cá nhân', 'profile.html'],
      ['settings', 'Cài đặt', 'settings.html'],
      ['notifications', 'Thông báo', 'notifications.html'],
    ],
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function user() {
    return read(SESSION_KEY, null);
  }

  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    const last = parts[parts.length - 1] || '?';
    return (last[0] + (parts.length > 1 ? parts[0][0] : '')).toUpperCase();
  }

  const LEAF = '<span class="brand-mark" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" focusable="false"><path d="M5 19c0-8 5.5-13 14-14-1 8.5-5.5 14-14 14Z" fill="currentColor" opacity=".9"/><path d="M5 19c3-6 7-9.5 12-11" fill="none" stroke="#14532d" stroke-width="1.6" stroke-linecap="round"/></svg></span>';
  const CARET = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  function menuGroup(label, rows, active) {
    const links = rows.map(function (row) {
      const on = row[0] === active ? ' is-active" aria-current="page' : '';
      return '<a class="menu-item' + on + '" href="' + ROOT + 'pages/' + row[2] + '">' + row[1] + '</a>';
    }).join('');
    return '<p class="menu-group">' + label + '</p>' + links;
  }

  function accountMenu(active) {
    const u = user();
    if (!u) return '<a class="btn btn-primary btn-sm" href="' + ROOT + 'pages/login.html">Đăng nhập</a>';
    const own = MENUS[u.role] || [];
    const items = own.length
      ? menuGroup('Khu của ' + (ROLE_LABEL[u.role] || 'thành viên').toLowerCase(), own, active) +
        '<div class="menu-sep"></div>' + menuGroup('Tài khoản', MENUS.shared, active)
      : menuGroup('Tài khoản', MENUS.shared, active);
    return (
      '<div class="menu" data-menu>' +
        '<button class="menu-btn" type="button" data-menu-btn aria-expanded="false" aria-controls="account-menu" aria-label="Mở menu tài khoản">' +
          '<span class="avatar" aria-hidden="true">' + initials(u.name) + '</span>' +
          '<span class="who">' + u.name + '</span>' + CARET +
        '</button>' +
        '<div class="menu-panel" id="account-menu" role="group" aria-label="Menu tài khoản">' +
          '<div class="menu-top"><b>' + u.name + '</b><span>' + u.email + '</span>' +
            '<span class="menu-role">' + (ROLE_LABEL[u.role] || 'Thành viên') + '</span></div>' +
          items +
          '<div class="menu-sep"></div>' +
          '<button class="menu-item" type="button" data-logout>Đăng xuất</button>' +
        '</div>' +
      '</div>'
    );
  }

  function topNav(role) {
    if (role === 'guest') {
      return [
        ['Trang chủ', ROOT + 'index.html'],
        ['Bản tin AQI', ROOT + 'pages/visitor-air-quality-news.html'],
        ['Cẩm nang tái chế', ROOT + 'pages/visitor-recycle-guide.html'],
        ['Trò chơi', ROOT + 'pages/visitor-recycle-game.html'],
      ];
    }
    const head = [
      ['Trang chủ', ROOT + 'index.html'],
      ['Lộ trình', ROOT + 'index.html#lo-trinh'],
    ];
    return head.concat((MENUS[role] || MENUS.shared).slice(0, 4).map(function (row) {
      return [row[1], ROOT + 'pages/' + row[2]];
    }));
  }

  function renderHeader(opts) {
    const mount = document.getElementById('app-header');
    if (!mount) return;
    const links = topNav(opts.role).map(function (row) {
      return '<li><a href="' + row[1] + '">' + row[0] + '</a></li>';
    }).join('');
    mount.className = 'site-header app-header';
    mount.innerHTML =
      '<div class="container header-inner">' +
        '<a class="brand" href="' + ROOT + 'index.html">' + LEAF + '<span class="brand-text">GreenLesson</span></a>' +
        '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="main-nav" aria-label="Mở menu">' +
          '<span class="nav-toggle-bar"></span><span class="nav-toggle-bar"></span><span class="nav-toggle-bar"></span>' +
        '</button>' +
        '<nav class="main-nav" id="main-nav" aria-label="Điều hướng chính"><ul>' + links + '</ul></nav>' +
        '<div class="header-actions">' + accountMenu(opts.active) + '</div>' +
      '</div>';

    const toggle = mount.querySelector('.nav-toggle');
    const nav = mount.querySelector('.main-nav');
    toggle.addEventListener('click', function () {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
    });
    bindMenu(mount);
  }

  function bindMenu(scope) {
    const menu = scope.querySelector('[data-menu]');
    if (!menu) return;
    const btn = menu.querySelector('[data-menu-btn]');
    function close() {
      menu.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
    }
    btn.addEventListener('click', function (event) {
      event.stopPropagation();
      const open = menu.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function (event) {
      if (!menu.contains(event.target)) close();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        close();
        btn.focus();
      }
    });
    const logout = menu.querySelector('[data-logout]');
    if (logout) {
      logout.addEventListener('click', function () {
        localStorage.removeItem(SESSION_KEY);
        toast('Đã đăng xuất.');
        setTimeout(function () { window.location.href = ROOT + 'index.html'; }, 500);
      });
    }
  }

  function renderSidebar(opts) {
    const mount = document.getElementById('app-side');
    if (!mount) return;
    const rows = (MENUS[opts.role] || []).map(function (row) {
      const on = row[0] === opts.active ? ' is-active" aria-current="page' : '';
      return '<a class="side-link' + on + '" href="' + ROOT + 'pages/' + row[2] + '">' + row[1] + '</a>';
    }).join('');
    const extra = (MENUS.shared || []).map(function (row) {
      const on = row[0] === opts.active ? ' is-active" aria-current="page' : '';
      return '<a class="side-link' + on + '" href="' + ROOT + 'pages/' + row[2] + '">' + row[1] + '</a>';
    }).join('');
    mount.className = 'app-side';
    mount.innerHTML =
      '<p class="side-title">' + (ROLE_LABEL[opts.role] || 'Tài khoản') + '</p>' +
      '<nav aria-label="Chức năng ' + (ROLE_LABEL[opts.role] || 'chung') + '">' + rows + '</nav>' +
      (opts.role === 'shared' ? '' : '<div class="side-sep"></div><nav aria-label="Tài khoản">' + extra + '</nav>') +
      '<div class="side-sep"></div>' +
      '<a class="side-link" href="' + ROOT + 'index.html">Về trang chủ</a>';
  }

  function settings() {
    const saved = read(SETTINGS_KEY, {});
    const out = Object.assign({}, DEFAULT_SETTINGS, saved);
    out.notify = Object.assign({}, DEFAULT_SETTINGS.notify, saved.notify || {});
    return out;
  }

  function applySettings() {
    const s = settings();
    if (s.theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    if (s.font && s.font !== 'co-ban') document.documentElement.setAttribute('data-font', s.font);
    // css/app.css:854 chi khop [data-motion="off"] — thieu dong nay thi thiet lap chi chay tren man Cai dat.
    if (s.motion) document.documentElement.setAttribute('data-motion', 'off');
  }

  // Màn chỉ dành cho một vai trò: chưa đăng nhập thì về login, sai vai trò thì sang 403.
  // role = "shared" nghĩa là bất kỳ ai đã đăng nhập đều xem được.
  function guard(role) {
    const u = user();
    if (!u) {
      window.location.href = ROOT + 'pages/login.html?next=' + encodeURIComponent(window.location.pathname.split('/').pop());
      return false;
    }
    if (role && role !== 'shared' && u.role !== role && u.role !== 'admin') {
      const here = window.location.pathname.split('/').pop();
      window.location.href = ROOT + 'pages/403.html?from=' + encodeURIComponent(here) + '&need=' + encodeURIComponent(role);
      return false;
    }
    return true;
  }

  function init(opts) {
    applySettings();
    if (opts.require !== false && opts.role && opts.role !== 'guest' && !guard(opts.role)) return;
    renderHeader(opts);
    renderSidebar(opts);
    renderFooter();
    const profile = read(PROFILE_KEY, {});
    if (profile.name) {
      document.querySelectorAll('.who').forEach(function (n) { n.textContent = profile.name; });
    }
  }

  function renderFooter() {
    const mount = document.getElementById('app-footer');
    if (!mount) return;
    mount.className = 'site-footer app-footer';
    mount.innerHTML =
      '<div class="container footer-bottom"><p>© ' + new Date().getFullYear() + ' GreenLesson · Nhóm 30 · CSE122 · Dữ liệu demo</p></div>';
  }

  /* ---------- trạng thái hiển thị ---------- */
  function toast(message, kind) {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    const item = document.createElement('p');
    item.className = 'toast' + (kind ? ' toast-' + kind : '');
    item.textContent = message;
    stack.appendChild(item);
    setTimeout(function () { item.remove(); }, 3400);
  }

  function fieldError(input, box, message) {
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      box.textContent = message;
    } else {
      input.removeAttribute('aria-invalid');
      box.textContent = '';
    }
    return !message;
  }

  function skeleton(node, rows) {
    const n = typeof rows === 'number' ? rows : 3;
    node.innerHTML = '<div class="skeleton-card">' + Array.from({ length: n }, function () {
      return '<div class="sk sk-line"></div><div class="sk sk-line sk-w60"></div>';
    }).join('') + '</div>';
    node.setAttribute('aria-busy', 'true');
  }

  function stateBox(node, kind, title, text, action) {
    node.className = 'state state-' + kind;
    node.innerHTML =
      '<p class="state-title">' + title + '</p>' +
      (text ? '<p class="state-text">' + text + '</p>' : '') +
      (action ? '<button class="btn btn-ghost btn-sm" type="button" data-state-action>' + action.label + '</button>' : '');
    if (action) node.querySelector('[data-state-action]').addEventListener('click', action.onClick);
  }

  return {
    init: init,
    user: user,
    read: read,
    save: function (key, value) { localStorage.setItem(key, JSON.stringify(value)); },
    keys: { SESSION_KEY: SESSION_KEY, PROFILE_KEY: PROFILE_KEY, SETTINGS_KEY: SETTINGS_KEY },
    root: ROOT,
    roleLabel: ROLE_LABEL,
    initials: initials,
    accountMenu: accountMenu,
    bindMenu: bindMenu,
    applySettings: applySettings,
    settings: settings,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    toast: toast,
    fieldError: fieldError,
    skeleton: skeleton,
    stateBox: stateBox,
    menus: MENUS,
  };
})();

window.GLShell = GLShell;
