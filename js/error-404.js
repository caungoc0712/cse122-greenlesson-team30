// Màn 24 – 404: chỉ ra đường dẫn hỏng và tìm trong danh mục màn thật của hệ thống.
(() => {
  const el = (id) => document.getElementById(id);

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

  function catalog() {
    const rows = GUEST.slice();
    ['student', 'teacher', 'admin', 'shared'].forEach(function (role) {
      GLShell.menus[role].forEach(function (row) {
        rows.push([row[1] + ' · ' + ROLE_NAMES[role], row[2], row[1] + ' ' + role]);
      });
    });
    return rows;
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

  el('bad-path').textContent = decodeURIComponent(window.location.pathname)
    + (window.location.search || '')
    + (window.location.hash || '');

  const all = catalog();
  draw(all.slice(0, 6));

  el('find').addEventListener('input', function () {
    const term = this.value.trim().toLowerCase();
    const box = el('search-state');
    if (term.length < 2) {
      box.className = 'state';
      box.innerHTML = '<p class="state-title">Gợi ý nhanh</p><p class="state-text">Những trang hay được mở gần đây.</p>';
      draw(all.slice(0, 6));
      return;
    }
    const hits = all.filter(function (row) {
      return (row[0] + ' ' + row[2]).toLowerCase().indexOf(term) >= 0;
    });
    box.className = 'state' + (hits.length ? '' : ' state-error');
    box.innerHTML = hits.length
      ? '<p class="state-title">' + hits.length + ' trang khớp với “' + term + '”</p>'
      : '<p class="state-title">Không có trang nào khớp với “' + term + '”</p><p class="state-text">Thử từ khoá khác, hoặc về trang chủ.</p>';
    draw(hits.length ? hits : []);
  });

  el('back').addEventListener('click', function () {
    if (window.history.length > 1) window.history.back();
    else window.location.href = '../index.html';
  });
})();
