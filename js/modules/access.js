// Kiểm tra vai trò cho các màn sinh viên của SV1 (tạm thời).
// SV3 là chủ trách js/guard.js; khi module đó sẵn sàng thì thay bằng GreenLessonGuard ở đây,
// các trang chỉ cần giữ nguyên data-roles.
const GreenLessonAccess = (() => {
  const ROLE_LABELS = { student: 'Sinh viên', teacher: 'Giảng viên', admin: 'Quản trị viên' };

  function current() {
    if (window.GreenLessonSession && window.GreenLessonSession.current) return window.GreenLessonSession.current();
    try {
      return JSON.parse(localStorage.getItem('greenlesson-session') || 'null');
    } catch (error) {
      return null;
    }
  }

  function gate(options) {
    const opts = options || {};
    const mount = document.getElementById(opts.mount || 'access-gate');
    const content = document.getElementById(opts.content || 'page-content');
    if (content) content.hidden = true;
    if (!mount) return;
    mount.hidden = false;
    mount.textContent = '';
    const box = document.createElement('div');
    box.className = 'state state--locked';
    const title = document.createElement('p');
    title.className = 'state-title';
    title.textContent = opts.title || 'Khu vực dành riêng cho sinh viên';
    const text = document.createElement('p');
    text.className = 'state-text';
    text.textContent = opts.message || 'Bạn cần đăng nhập bằng tài khoản sinh viên để xem tiến độ học, bài tập và số liệu cảm biến.';
    const back = encodeURIComponent(opts.returnTo || location.pathname.split('/').pop());
    const login = document.createElement('a');
    login.className = 'btn btn-primary btn-sm';
    login.href = 'login.html?next=' + back;
    login.textContent = 'Đăng nhập sinh viên';
    const home = document.createElement('a');
    home.className = 'btn btn-ghost btn-sm';
    home.href = '../index.html';
    home.textContent = 'Về trang khách';
    box.append(title, text, login, home);
    mount.appendChild(box);
  }

  function badge(user) {
    const slot = document.getElementById('role-badge');
    if (!slot || !user) return;
    slot.textContent = 'Vai trò: ' + (ROLE_LABELS[user.role] || user.role);
    slot.hidden = false;
  }

  // Trả về user nếu được phép, ngược lại dựng màn hình chặn và trả null.
  function require(options) {
    const opts = options || {};
    const roles = opts.roles || ['student'];
    const user = current();
    // Nhánh demo: khung ứng dụng + guard vai trò do js/shell.js lo (GLShell.init gọi ở đầu script trang).
    // Module giữ nguyên hành vi cho các trang chưa chuyển sang shell.
    if (window.GLShell && typeof window.GLShell.init === 'function') {
      const mount = document.getElementById(opts.mount || 'access-gate');
      if (mount) mount.hidden = true;
      const content = document.getElementById(opts.content || 'page-content');
      if (content) content.hidden = false;
      // GLShell.user() đọc trực tiếp khoá phiên nên luôn có sau khi shell kiểm tra vai trò.
      const session = (window.GLShell.user && window.GLShell.user()) || user;
      badge(session);
      return session;
    }
    if (!user) {
      gate(Object.assign({}, opts, { title: 'Bạn chưa đăng nhập', message: 'Đăng nhập bằng tài khoản sinh viên để mở khu vực học tập.' }));
      return null;
    }
    if (roles.indexOf(user.role) === -1) {
      gate(Object.assign({}, opts, {
        title: 'Tài khoản này không có quyền vào khu vực sinh viên',
        message: 'Đang đăng nhập với vai trò ' + (ROLE_LABELS[user.role] || user.role) + '. Hãy dùng tài khoản sinh viên (ví dụ sv1@e.tlu.edu.vn).',
      }));
      return null;
    }
    const mount = document.getElementById(opts.mount || 'access-gate');
    if (mount) mount.hidden = true;
    const content = document.getElementById(opts.content || 'page-content');
    if (content) content.hidden = false;
    badge(user);
    return user;
  }

  return { current, require, badge, ROLE_LABELS };
})();

window.GreenLessonAccess = GreenLessonAccess;
