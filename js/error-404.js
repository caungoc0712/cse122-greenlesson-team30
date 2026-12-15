// Màn 24 – 404: chỉ ra đường dẫn hỏng và tìm trong danh mục màn thật của hệ thống.
(() => {
  const el = (id) => document.getElementById(id);

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const stateHost = document.querySelector('[data-state-host]');
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const stateErrorText = el('e404-state-error');
  const stateSuccessTitle = el('e404-success-title');

  function showState(kind, detail) {
    stateBoxes.forEach(function (box) {
      box.hidden = box.getAttribute('data-page-state') !== (DEMO_PIN || kind);
    });
    if (stateHost) stateHost.hidden = Boolean(kind);
    if (kind === 'error' && stateErrorText && detail) stateErrorText.textContent = detail;
    if (kind === 'success' && stateSuccessTitle && detail) stateSuccessTitle.textContent = detail;
  }

  window.GLPageState = {
    show: showState,
    clear: function () { showState(''); },
    flash: function (kind, detail) {
      showState(kind, detail);
      setTimeout(function () { showState(''); }, 2500);
    },
  };

  stateBoxes.forEach(function (box) {
    const retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', function () { window.location.reload(); });
  });

  const demoState = new URLSearchParams(window.location.search).get('state');
  if (demoState && stateBoxes.some(function (box) { return box.getAttribute('data-page-state') === demoState; })) {
    showState(demoState);
  }

  const GUEST = [
    ['Trang chủ · Tổng quan khoá học', '../index.html', 'lộ trình mô hình bản tin cẩm nang'],
    ['Bản tin chất lượng không khí', 'visitor-air-quality-news.html', 'aqi news tin tức không khí'],
    ['Cẩm nang tái chế', 'visitor-recycle-guide.html', 'tái chế rác phân loại'],
    ['Trò chơi phân loại rác', 'visitor-recycle-game.html', 'game chơi rác'],
    ['Chặng 1 · Không khí', 'visitor-track-air-quality.html', 'lộ trình track'],
    ['Chặng 2 · Nước', 'visitor-track-water.html', 'lộ trình track'],
    ['Chặng 3 · Chất thải', 'visitor-track-recycle.html', 'lộ trình track'],
    ['Chặng 4 · Khí hậu', 'visitor-track-climate.html', 'lộ trình track'],
    ['Đăng nhập', 'login.html', 'login đăng nhập'],
    ['Đăng ký', 'register.html', 'register đăng ký'],
    ['Quên mật khẩu', 'forgot-password.html', 'password mật khẩu'],
    ['Danh mục màn demo', 'demo-hub.html', 'demo hub danh sách'],
  ];

  const ROLE_NAMES = { student: 'Sinh viên', teacher: 'Giảng viên', admin: 'Quản trị viên' };

  // Trả về { rows, error }: lỗi ở đây là lúc không đọc được menu vai trò từ shell.js.
  function catalog() {
    const rows = GUEST.slice();
    const menus = window.GLShell && window.GLShell.menus;
    if (!menus) {
      return { rows: rows, error: 'Menu của shell.js chưa nạp nên hệ thống chỉ liệt kê được nhóm trang khách. Bấm Thử lại để tải lại trang.' };
    }
    try {
      ['student', 'teacher', 'admin', 'shared'].forEach(function (role) {
        (menus[role] || []).forEach(function (row) {
          rows.push([row[1] + ' · ' + ROLE_NAMES[role], row[2], row[1] + ' ' + role]);
        });
      });
    } catch (error) {
      return { rows: rows, error: 'Danh mục menu bị lỗi khi đọc: ' + (error && error.message ? error.message : 'lỗi không xác định') + '.' };
    }
    return { rows: rows, error: '' };
  }

  function draw(list) {
    const box = el('results');
    box.textContent = '';
    list.forEach(function (row) {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = row[1];
      link.textContent = row[0];
      li.appendChild(link);
      box.appendChild(li);
    });
  }

  function renderIdle(all) {
    const box = el('search-state');
    box.className = 'state';
    box.innerHTML = '<p class="state-title">Gợi ý nhanh</p><p class="state-text">Những trang hay được mở gần đây.</p>';
    stateSuccessTitle.textContent = 'Tìm thấy các trang khớp với từ khoá';
    showState('');
    draw(all.slice(0, 6));
  }

  el('bad-path').textContent = decodeURIComponent(window.location.pathname)
    + (window.location.search || '')
    + (window.location.hash || '');

  let all = [];

  function buildCatalog() {
    showState('loading');
    setTimeout(function () {
      const built = catalog();
      all = built.rows;
      if (built.error) {
        showState('error', built.error);
        draw([]);
        return;
      }
      renderIdle(all);
    }, 260);
  }

  buildCatalog();

  let searchTimer = null;

  el('find').addEventListener('input', function () {
    const term = this.value.trim().toLowerCase();
    const box = el('search-state');
    if (searchTimer) clearTimeout(searchTimer);
    if (term.length < 2) {
      renderIdle(all);
      return;
    }
    showState('loading');
    searchTimer = setTimeout(function () {
      const hits = all.filter(function (row) {
        return (row[0] + ' ' + row[2]).toLowerCase().indexOf(term) >= 0;
      });
      box.className = 'state';
      box.innerHTML = hits.length
        ? '<p class="state-title">' + hits.length + ' trang khớp với “' + term + '”</p>'
        : '<p class="state-title">Không có trang nào khớp với “' + term + '”</p><p class="state-text">Thử từ khoá khác, hoặc về trang chủ.</p>';
      if (!all.length) {
        showState('error', 'Danh mục trang đang rỗng nên không có gì để so khớp — nhiều khả năng dữ liệu menu chưa nạp xong.');
        draw([]);
        return;
      }
      if (!hits.length) {
        showState('empty');
        draw([]);
        return;
      }
      showState('success', hits.length + ' trang khớp với “' + term + '”');
      draw(hits);
    }, 260);
  });

  el('back').addEventListener('click', function () {
    if (window.history.length > 1) window.history.back();
    else window.location.href = '../index.html';
  });
})();
