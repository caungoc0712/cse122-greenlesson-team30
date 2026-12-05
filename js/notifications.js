// Màn 22 – Thông báo: lọc theo loại, tìm kiếm, đánh dấu đã đọc, xoá.
(() => {
  const el = (id) => document.getElementById(id);
  const TYPE_LABEL = { diem: 'Điểm', canhbao: 'Cảnh báo AQI', baotap: 'Bài tập', hethong: 'Hệ thống' };
  let filter = 'all';
  let term = '';

  function visible() {
    return GLStore.notifications().filter(function (n) {
      const okType = filter === 'all' ? true : (filter === 'unread' ? !n.read : n.type === filter);
      const okTerm = !term || (n.title + ' ' + n.body).toLowerCase().indexOf(term) >= 0;
      return okType && okTerm;
    });
  }

  function ago(iso) {
    const diff = Date.now() - new Date(iso).getTime();
    const hours = Math.round(diff / 3600000);
    if (hours < 1) return 'vài phút trước';
    if (hours < 24) return hours + ' giờ trước';
    return Math.round(hours / 24) + ' ngày trước';
  }

  function render() {
    const rows = visible();
    const box = el('nf-list');
    const unread = GLStore.notifications().filter(function (n) { return !n.read; }).length;
    el('unread-line').textContent = unread ? unread + ' mục chưa đọc.' : 'Không còn mục chưa đọc.';

    if (!rows.length) {
      const cleared = GLStore.notifications().length === 0;
      if (cleared) {
        GLShell.stateBox(box, 'empty', 'Hộp thư đang trống',
          'Bạn đã xoá hết mục. Nạp lại 5 thông báo mẫu để xem tiếp các trạng thái.',
          { label: 'Nạp lại 5 mục mẫu', onClick: function () { GLStore.restoreNotifications(); render(); } });
        return;
      }
      GLShell.stateBox(box, 'empty', 'Không có thông báo nào',
        filter === 'unread' ? 'Bạn đã đọc hết. Thử lọc “Tất cả” để xem mục cũ.' : 'Đổi bộ lọc hoặc thử từ khoá khác.',
        { label: 'Xem tất cả', onClick: function () { filter = 'all'; term = ''; el('nf-search').value = ''; syncTabs(); render(); } });
      return;
    }

    box.innerHTML = rows.map(function (n) {
      return '<article class="notif' + (n.read ? '' : ' is-unread') + '" data-id="' + n.id + '">'
        + '<span class="notif-dot" aria-hidden="true"></span>'
        + '<div class="notif-main">'
        + '<p class="notif-title">' + n.title + '</p>'
        + '<p class="notif-body">' + n.body + '</p>'
        + '<p class="meta-note">' + (TYPE_LABEL[n.type] || n.type) + ' · ' + ago(n.time) + '</p>'
        + '</div>'
        + '<div class="row-actions">'
        + (n.read ? '' : '<button class="btn-icon" type="button" data-act="read">Đã đọc</button>')
        + '<a class="btn-icon" href="' + GLShell.root + 'pages/' + n.link + '">Mở</a>'
        + '<button class="btn-icon btn-danger" type="button" data-act="del">Xoá</button>'
        + '</div></article>';
    }).join('');

    box.querySelectorAll('.notif').forEach(function (card) {
      card.addEventListener('click', function () {
        GLStore.markRead(card.dataset.id);
        render();
      });
      card.querySelectorAll('[data-act]').forEach(function (btn) {
        btn.addEventListener('click', function (event) {
          event.stopPropagation();
          if (btn.dataset.act === 'del') {
            GLStore.remove('notifications', card.dataset.id);
            GLShell.toast('Đã xoá thông báo khỏi hộp thư demo.');
          } else {
            GLStore.markRead(card.dataset.id);
          }
          render();
        });
      });
    });
  }

  function syncTabs() {
    document.querySelectorAll('[data-filter]').forEach(function (btn) {
      const on = btn.dataset.filter === filter;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
  }

  document.querySelectorAll('[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      filter = btn.dataset.filter;
      syncTabs();
      render();
    });
  });

  el('nf-search').addEventListener('input', function () {
    term = this.value.trim().toLowerCase();
    render();
  });

  el('read-all').addEventListener('click', function () {
    GLStore.notifications().forEach(function (n) { if (!n.read) GLStore.markRead(n.id); });
    GLShell.toast('Đã đánh dấu toàn bộ là đã đọc.');
    render();
  });

  el('clear-read').addEventListener('click', function () {
    const done = GLStore.notifications().filter(function (n) { return n.read; });
    done.forEach(function (n) { GLStore.remove('notifications', n.id); });
    GLShell.toast(done.length ? 'Đã dọn ' + done.length + ' mục đã đọc.' : 'Chưa có mục đã đọc nào để dọn.');
    render();
  });

  GLShell.init({ role: 'shared', active: 'notifications' });
  GLStore.load().then(render);
})();
