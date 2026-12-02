// Đồng bộ trạng thái đăng nhập cho header tĩnh của các trang con (pages/*.html).
// Trang chủ dùng js/layout.js; trang con không nạp layout.js vì nó ghim đường dẫn gốc.
const GreenLessonSession = (() => {
  const SESSION_KEY = 'greenlesson-session';

  function current() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    } catch (error) {
      return null;
    }
  }

  function apply() {
    const slot = document.getElementById('header-auth');
    if (!slot) return;
    slot.textContent = '';
    const user = current();
    if (!user) {
      const link = document.createElement('a');
      link.className = 'btn btn-primary btn-sm';
      link.href = 'login.html';
      link.textContent = 'Đăng nhập';
      slot.appendChild(link);
      return;
    }
    const greeting = document.createElement('span');
    greeting.className = 'header-user';
    greeting.textContent = 'Chào, ' + user.name;
    const logout = document.createElement('button');
    logout.className = 'btn btn-ghost btn-sm';
    logout.type = 'button';
    logout.textContent = 'Đăng xuất';
    logout.addEventListener('click', () => {
      localStorage.removeItem(SESSION_KEY);
      apply();
    });
    slot.append(greeting, logout);
  }

  document.addEventListener('DOMContentLoaded', apply);

  return { current, apply };
})();

window.GreenLessonSession = GreenLessonSession;
