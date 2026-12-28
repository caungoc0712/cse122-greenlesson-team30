// Trang trung tâm demo (không tính vào 24 màn bắt buộc).
// - Đăng nhập nhanh: ghi đúng định dạng phiên mà js/login.js đang dùng cho khoá 'greenlesson-session',
//   tức { id, name, email, role } + loggedInAt (login.js: {...user, loggedInAt}),
//   trong đó user = GreenLessonAPI.login() trả về { id, name, email, role } lấy từ bảng users.
// - Danh mục 24 màn: theo docs/screen-list.md, kiểm tra tệp thật bằng fetch HEAD.
const GLDemoHub = (() => {
  const SESSION_KEY = 'greenlesson-session';
  const DEMO_PASSWORD = 'demo1234'; // Mật khẩu mô phỏng; api.js chỉ cần dài >= 6 ký tự.

  // Bảng users khớp assets/data/db.json (u1 admin, u2 teacher, u3 student).
  const ACCOUNTS = [
    {
      id: 'u3', name: 'Nguyễn Tuấn Việt', email: 'sv1@e.tlu.edu.vn', role: 'student',
      owner: 'SV1 · màn khách + sinh viên',
      note: 'Mở được 5 màn sinh viên, cẩm nang, bản tin.',
    },
    {
      id: 'u2', name: 'Nguyễn Văn Anh Tuấn', email: 'sv2@e.tlu.edu.vn', role: 'teacher',
      owner: 'SV2 · màn giảng viên',
      note: 'Vào khu giảng viên; xem màn sinh viên sẽ bị 403.',
    },
    {
      id: 'u1', name: 'Phạm Hải Đăng', email: '2551261000@e.tlu.edu.vn', role: 'admin',
      owner: 'SV3 · màn quản trị + 8 màn dùng chung',
      note: 'Quản trị xem được mọi khu vực. Trang login.html không hiện nút admin — gõ đúng email này vào form thì chip "Quản trị viên" tự xuất hiện.',
    },
  ];

  const GROUPS = [
    {
      key: 'guest', title: 'Khách', count: 3, owner: 'SV1',
      note: 'Không cần đăng nhập.',
      screens: [
        { no: '01', name: 'Trang chủ / Course Overview', file: '../index.html' },
        { no: '02', name: 'Air Quality News', file: 'visitor-air-quality-news.html' },
        { no: '03', name: 'Recycle Guide', file: 'visitor-recycle-guide.html' },
      ],
    },
    {
      key: 'student', title: 'Sinh viên', count: 5, owner: 'SV1',
      note: 'Cần tài khoản vai trò student.',
      screens: [
        { no: '04', name: 'Student Dashboard', file: 'student-dashboard.html' },
        { no: '05', name: 'Lesson View', file: 'student-lesson-view.html' },
        { no: '06', name: 'Sensor Dashboard (điểm nhấn)', file: 'student-sensor-dashboard.html' },
        { no: '07', name: 'Exercise Do (stepper)', file: 'student-exercise-do.html' },
        { no: '08', name: 'Recycle Sim (điểm nhấn)', file: 'student-recycle-sim.html' },
      ],
    },
    {
      key: 'teacher', title: 'Giảng viên', count: 5, owner: 'SV2',
      note: 'Cần tài khoản vai trò teacher.',
      screens: [
        { no: '09', name: 'Teacher Dashboard', file: 'teacher-dashboard.html' },
        { no: '10', name: 'Lesson Manage', file: 'teacher-lesson-manage.html' },
        { no: '11', name: 'Station Manage', file: 'teacher-station-manage.html' },
        { no: '12', name: 'Exercise Build', file: 'teacher-exercise-build.html' },
        { no: '13', name: 'Grading', file: 'teacher-grading.html' },
      ],
    },
    {
      key: 'admin', title: 'Quản trị viên', count: 3, owner: 'SV3',
      note: 'Cần tài khoản vai trò admin.',
      screens: [
        { no: '14', name: 'Admin Dashboard', file: 'admin-dashboard.html' },
        { no: '15', name: 'User Management', file: 'admin-user-management.html' },
        { no: '16', name: 'Recycle Management', file: 'admin-recycle-management.html' },
      ],
    },
    {
      key: 'shared', title: 'Dùng chung', count: 8, owner: 'SV3',
      note: 'Bất kỳ ai đã đăng nhập cũng xem được.',
      screens: [
        { no: '17', name: 'Đăng nhập', file: 'login.html' },
        { no: '18', name: 'Đăng ký', file: 'register.html' },
        { no: '19', name: 'Quên mật khẩu', file: 'forgot-password.html' },
        { no: '20', name: 'Hồ sơ cá nhân', file: 'profile.html' },
        { no: '21', name: 'Cài đặt', file: 'settings.html' },
        { no: '22', name: 'Thông báo', file: 'notifications.html' },
        { no: '23', name: 'Không đủ quyền (403)', file: '403.html' },
        { no: '24', name: 'Không tìm thấy (404)', file: '404.html' },
      ],
    },
  ];

  // Màn bổ trợ ngoài con số 24 (mục 1A của docs/screen-list.md).
  const EXTRA = {
    key: 'extra', title: 'Màn bổ trợ ngoài 24 màn', count: 6, owner: 'SV1 · SV3',
    note: '4 trang chặng học + trò chơi phân loại rác, cùng khối chatbot; thẻ ghi nhớ thêm ở Mốc 3.',
    screens: [
      { no: '1a', name: 'Chặng 1 · Ô nhiễm không khí', file: 'visitor-track-air-quality.html' },
      { no: '1b', name: 'Chặng 2 · Nước và sinh thái', file: 'visitor-track-water.html' },
      { no: '1c', name: 'Chặng 3 · Biến đổi khí hậu', file: 'visitor-track-climate.html' },
      { no: '1d', name: 'Chặng 4 · Tái chế và giải pháp', file: 'visitor-track-recycle.html' },
      { no: '1e', name: 'Trò chơi phân loại rác', file: 'visitor-recycle-game.html' },
      { no: '8a', name: 'Thẻ ghi nhớ (flashcards)', file: 'student-flashcards.html', owner: 'SV1' },
    ],
  };

  const tabsBox = document.getElementById('role-tabs');
  const groupsBox = document.getElementById('screen-groups');
  const countBox = document.getElementById('screen-count');
  const quickBox = document.getElementById('quick-logins');
  const sessionNow = document.getElementById('session-now');
  const loginError = document.getElementById('login-error');
  const reloadBtn = document.getElementById('reload-status');
  const ROLE_LABEL = { student: 'Sinh viên', teacher: 'Giảng viên', admin: 'Quản trị viên' };
  let activeTab = 'all';

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const stateErrorText = document.getElementById('hub-state-error');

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
    const all = box.querySelector('[data-state-all]');
    if (all) all.addEventListener('click', function () {
      activeTab = 'all';
      renderGroups();
    });
  });

  const demoState = new URLSearchParams(window.location.search).get('state');
  if (demoState && stateBoxes.some((box) => box.getAttribute('data-page-state') === demoState)) {
    showState(demoState);
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  /* ---------- phiên đăng nhập ---------- */

  function currentSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    } catch (error) {
      return null;
    }
  }

  // Định dạng giống hệt login.js sau khi GreenLessonAPI.login() thành công:
  // localStorage['greenlesson-session'] = JSON.stringify({ id, name, email, role, loggedInAt }).
  function signIn(account) {
    const session = {
      id: account.id,
      name: account.name,
      email: account.email,
      role: account.role,
      loggedInAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return session;
    } catch (error) {
      if (loginError) loginError.textContent = 'Trình duyệt chặn LocalStorage nên không ghi được phiên.';
      return null;
    }
  }

  function signOut() {
    localStorage.removeItem(SESSION_KEY);
  }

  function renderSessionNote() {
    const session = currentSession();
    if (!sessionNow) return;
    sessionNow.textContent = session
      ? 'Đang đăng nhập: ' + session.name + ' · ' + (ROLE_LABEL[session.role] || session.role)
      : 'Chưa đăng nhập (khách)';
  }

  // Trang trung tam khong guard vai tro, van truyen role de sidebar doi theo vai tro vua chon.
  function initShell() {
    const session = currentSession();
    window.GLShell.init({ require: false, role: session ? session.role : 'guest', active: 'demo-hub' });
  }

  function renderQuickLogins() {
    if (!quickBox) return;
    quickBox.textContent = '';
    const session = currentSession();
    ACCOUNTS.forEach(function (account) {
      const card = el('article', 'quick-card' + (session && session.id === account.id ? ' is-current' : ''));
      card.append(el('p', 'quick-id', ROLE_LABEL[account.role] + ' · ' + account.name));
      card.append(el('p', 'quick-mail', account.email + ' · mật khẩu demo ' + DEMO_PASSWORD));
      card.append(el('p', 'quick-owner', account.owner + ' — ' + account.note));
      const actions = el('p', 'quick-actions');
      const enter = el('button', 'btn btn-primary btn-sm', 'Đăng nhập');
      enter.type = 'button';
      enter.addEventListener('click', function () {
        if (loginError) loginError.textContent = '';
        signIn(account);
        // Ở lại trang để header/sidebar đổi theo vai trò rồi mới mở màn khác.
        initShell();
        renderQuickLogins();
        renderSessionNote();
        renderGroups();
        window.GLShell.toast('Đã đăng nhập nhanh: ' + account.name + ' (' + ROLE_LABEL[account.role] + ').');
      });
      const openFirst = el('a', 'btn btn-ghost btn-sm', 'Mở màn đầu khu');
      const group = GROUPS.filter(function (row) { return row.key === account.role; })[0];
      if (group) openFirst.href = group.screens[0].file;
      else openFirst.href = 'profile.html';
      openFirst.addEventListener('click', function () { signIn(account); });
      actions.append(enter, openFirst);
      card.appendChild(actions);
      quickBox.appendChild(card);
    });

    const guestCard = el('article', 'quick-card' + (session ? '' : ' is-current'));
    guestCard.append(el('p', 'quick-id', 'Đang xuất / khách'));
    guestCard.append(el('p', 'quick-mail', 'Xoá khoá greenlesson-session khỏi máy này'));
    guestCard.append(el('p', 'quick-owner', 'Dùng để test trạng thái chưa đăng nhập, redirect ra login.html và màn 403.'));
    const guestActions = el('p', 'quick-actions');
    const out = el('button', 'btn btn-ghost btn-sm', 'Đăng xuất / về khách');
    out.type = 'button';
    out.addEventListener('click', function () {
      signOut();
      initShell();
      renderQuickLogins();
      renderSessionNote();
      renderGroups();
      window.GLShell.toast('Đã xoá phiên. Các màn nghiệp vụ sẽ yêu cầu đăng nhập.');
    });
    guestActions.append(out);
    guestCard.appendChild(guestActions);
    quickBox.appendChild(guestCard);
  }

  /* ---------- danh mục màn ---------- */

  const statusCache = {};

  function probe(file) {
    if (statusCache[file]) return Promise.resolve(statusCache[file]);
    const pending = fetch(file, { method: 'HEAD', cache: 'no-store' })
      .then(function (res) { return res.ok ? 'ready' : 'missing'; })
      .catch(function () { return 'unknown'; });
    statusCache[file] = pending;
    // screenCard/syncCounts so sánh trực tiếp với chuỗi 'ready'/'missing' nên phải ghi ket qua thay cho Promise.
    pending.then(function (state) {
      if (statusCache[file] === pending) statusCache[file] = state;
    });
    return pending;
  }

  function allGroups() {
    return GROUPS.concat([EXTRA]);
  }

  function visibleGroups() {
    const session = currentSession();
    const role = session ? session.role : 'guest';
    if (activeTab !== 'mine') return activeTab === 'all' ? allGroups() : allGroups().filter(function (g) { return g.key === activeTab; });
    return allGroups().filter(function (group) {
      if (group.key === 'shared' || group.key === 'extra') return true;
      if (role === 'admin') return true;
      if (role === 'guest') return group.key === 'guest';
      return group.key === role;
    });
  }

  function screenCard(screen) {
    const cached = statusCache[screen.file];
    // 'unknown' = fetch HEAD bi server tinh chan (khong ho tro HEAD) -> khong duoc suy la chua dung.
    const state = cached === 'ready' || cached === 'missing' || cached === 'unknown' ? cached : null;
    const wrap = state === 'missing' ? el('article', 'screen-card is-missing') : el('a', 'screen-card');
    wrap.href = screen.file;

    const top = el('div', 'screen-top');
    top.append(el('span', 'screen-no', 'Màn ' + screen.no));
    const tag = state === 'missing'
      ? el('span', 'tag tag-bad', 'chưa dựng')
      : state === 'unknown'
        ? el('span', 'tag tag-off', 'không kiểm tra được')
        : state === null
          ? el('span', 'tag tag-off', 'đang kiểm tra…')
          : el('span', 'tag', 'sẵn sàng');
    top.appendChild(tag);
    wrap.append(top, el('h4', 'screen-title', screen.name));
    wrap.append(el('p', 'screen-file', screen.file.replace('../', '')));
    const foot = el('div', 'screen-foot');
    foot.append(el('span', 'screen-owner', screen.owner || ''));
    foot.append(el('span', null, state === 'missing' ? 'mở để xem thử ›' : 'mở tab mới ›'));
    wrap.appendChild(foot);
    wrap.target = '_blank';
    return wrap;
  }

  let rerenderGuard = true;

  function renderGroups() {
    if (!groupsBox) return;
    groupsBox.textContent = '';
    const pending = [];
    const shown = visibleGroups();
    if (!shown.length) {
      showState('empty');
      syncCounts();
      renderTabs();
      return;
    }
    shown.forEach(function (group) {
      const section = el('section', 'hub-group');
      const head = el('div', 'hub-group-head');
      head.append(el('h3', null, group.title), el('span', 'tag', group.count + ' màn'), el('span', 'screen-owner', group.owner));
      section.appendChild(head);
      section.append(el('p', 'hub-group-note', group.note));
      const list = el('ul', 'screen-grid');
      group.screens.forEach(function (screen) {
        screen.owner = screen.owner || group.owner;
        const li = el('li');
        li.appendChild(screenCard(screen));
        list.appendChild(li);
        if (!statusCache[screen.file] && pending.indexOf(screen.file) === -1) pending.push(screen.file);
      });
      section.appendChild(list);
      groupsBox.appendChild(section);
    });
    syncCounts();
    renderTabs();
    // Vẽ lại sau khi fetch HEAD trả về, tối đa một lần mỗi lượt để tránh lặp vô hạn.
    if (pending.length) {
      showState('loading');
      Promise.all(pending.map(probe)).then(function () {
        if (rerenderGuard) {
          rerenderGuard = false;
          renderGroups();
        }
      });
      return;
    }
    const flat = [];
    shown.forEach(function (group) { group.screens.forEach(function (s) { flat.push(s); }); });
    const missing = flat.filter(function (s) { return statusCache[s.file] === 'missing'; }).length;
    if (missing) {
      showState('error', missing + '/' + flat.length + ' màn trong danh mục không tìm thấy tệp. Mở trang này qua máy chủ tĩnh (npm run dev hoặc python -m http.server) thay vì file:// rồi bấm Thử lại.');
    } else {
      showState(flat.length === 24 ? 'success' : '');
    }
  }

  function syncCounts() {
    if (!countBox) return;
    const screens = [];
    GROUPS.forEach(function (group) { group.screens.forEach(function (s) { screens.push(s); }); });
    const ready = screens.filter(function (s) { return statusCache[s.file] === 'ready'; }).length;
    const missing = screens.filter(function (s) { return statusCache[s.file] === 'missing'; }).length;
    const checked = ready + missing;
    countBox.textContent = '24 màn bắt buộc · ' + (checked
      ? ready + ' đã có tệp' + (missing ? ' · ' + missing + ' chưa dựng' : '')
      : 'đang kiểm tra tệp…');
  }

  function renderTabs() {
    if (!tabsBox) return;
    tabsBox.textContent = '';
    const session = currentSession();
    const opts = [['all', 'Tất cả'], ['guest', 'Khách'], ['student', 'Sinh viên'], ['teacher', 'Giảng viên'], ['admin', 'Quản trị'], ['shared', 'Dùng chung'], ['extra', 'Bổ trợ']];
    if (session) opts.push(['mine', 'Theo vai trò tôi']);
    opts.forEach(function (opt) {
      const btn = el('button', 'tab-btn' + (activeTab === opt[0] ? ' is-active' : ''), opt[1]);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(activeTab === opt[0]));
      btn.addEventListener('click', function () {
        activeTab = opt[0];
        renderGroups();
      });
      tabsBox.appendChild(btn);
    });
  }

  if (reloadBtn) {
    reloadBtn.addEventListener('click', function () {
      Object.keys(statusCache).forEach(function (key) { delete statusCache[key]; });
      rerenderGuard = true;
      renderGroups();
      window.GLShell.toast('Đang kiểm tra lại tệp của từng màn.');
    });
  }

  // Trang trung tâm: không guard vai trò để xem được cả khi chưa đăng nhập.
  initShell();
  renderQuickLogins();
  renderSessionNote();
  renderGroups();
  return { accounts: ACCOUNTS, groups: GROUPS };
})();

window.GLDemoHub = GLDemoHub;
