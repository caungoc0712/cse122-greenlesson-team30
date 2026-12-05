// Màn 23 – 403: nói rõ đang thiếu vai trò gì và cho đường ra theo đúng tài khoản hiện tại.
(() => {
  const el = (id) => document.getElementById(id);
  const NEED_KEY = { student: 'student-dashboard', teacher: 'teacher-dashboard', admin: 'admin-dashboard' };
  const params = new URLSearchParams(window.location.search);
  const user = GLShell.user();
  const need = params.get('need');

  el('req-id').textContent = 'GL-' + Math.random().toString(36).slice(2, 8).toUpperCase()
    + (params.get('from') ? ' · từ ' + params.get('from') : '');

  if (!user) {
    el('who-title').textContent = 'Bạn chưa đăng nhập';
    el('who-text').textContent = 'Mục này chỉ dành cho ' + (GLShell.roleLabel[need] || 'thành viên') + '. Hãy đăng nhập để tiếp tục.';
    el('dash-btn').hidden = true;
    return;
  }

  const label = GLShell.roleLabel[user.role] || 'Thành viên';
  el('who-title').textContent = 'Đang đăng nhập: ' + user.name + ' (' + label + ')';
  el('who-text').textContent = need
    ? 'Trang này yêu cầu vai trò ' + GLShell.roleLabel[need] + '. Tài khoản của bạn không có quyền đó.'
    : 'Tài khoản của bạn không đủ quyền cho mục vừa mở.';

  const target = NEED_KEY[user.role];
  const row = target ? GLShell.menus[user.role].filter(function (item) { return item[0] === target; })[0] : null;
  if (row) {
    el('dash-btn').href = row[2];
  } else {
    el('dash-btn').hidden = true;
  }
})();
