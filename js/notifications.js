// Màn 22 – Thông báo: lọc theo loại, tìm kiếm, đánh dấu đã đọc, xoá.
(() => {
  const el = (id) => document.getElementById(id);
  const TYPE_LABEL = { diem: 'Điểm', canhbao: 'Cảnh báo AQI', baotap: 'Bài tập', hethong: 'Hệ thống' };
  let filter = 'all';
  let term = '';
  // Ba cong tac loai thong bao o man 21 map voi kieu du lieu; nguong AQI loc rieng canh bao.
  const MUTE_TYPE = { grade: 'diem', aqi: 'canhbao' };
  let hiddenBy = { notify: 0, threshold: 0 };

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const stateErrorText = document.getElementById('notifications-state-error');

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

  function mutedBy(n, prefs) {
    const off = Object.keys(MUTE_TYPE).filter(function (k) { return !prefs.notify[k] && MUTE_TYPE[k] === n.type; })[0];
    if (off) return 'notify';
    // Ban tin tuan la muc tong hop (digest: true) khong phai thong bao bai tap moi, nen khop voi congtac "Bao tuong hang tuan".
    if (n.digest && !prefs.notify.weekly) return 'notify';
    if (n.type === 'canhbao' && typeof n.aqi === 'number' && n.aqi <= Number(prefs.threshold)) return 'threshold';
    return '';
  }

  function visible() {
    const prefs = GLShell.settings();
    hiddenBy = { notify: 0, threshold: 0 };
    return GLStore.notifications().filter(function (n) {
      const m = mutedBy(n, prefs);
      if (m) { hiddenBy[m] += 1; return false; }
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
    const prefs = GLShell.settings();
    const hidden = hiddenBy.notify + hiddenBy.threshold;
    const why = hiddenBy.threshold && hiddenBy.notify
      ? 'công tắc Thông báo và ngưỡng AQI ' + prefs.threshold
      : (hiddenBy.threshold ? 'ngưỡng AQI ' + prefs.threshold : 'công tắc Thông báo');
    el('unread-line').textContent = (unread ? unread + ' mục chưa đọc.' : 'Không còn mục chưa đọc.')
      + (hidden ? ' ' + hidden + ' mục đang bị ẩn theo ' + why + '.' : '');

    if (!rows.length) {
      const cleared = GLStore.notifications().length === 0;
      if (cleared) {
        box.innerHTML = '';
        showState('empty');
        return;
      }
      showState('');
      if (hidden) {
        GLShell.stateBox(box, 'empty', 'Hộp thư trống vì cài đặt',
          'Cài đặt trên máy này đang tắt ' + hidden + ' mục'
            + (hiddenBy.threshold ? ', trong đó có cảnh báo AQI không vượt ngưỡng ' + prefs.threshold : '')
            + '. Bấm Mở Cài đặt để bật lại.',
          { label: 'Mở Cài đặt', onClick: function () { window.location.href = GLShell.root + 'pages/settings.html'; } });
        return;
      }
      GLShell.stateBox(box, 'empty', 'Không có thông báo nào',
        filter === 'unread' ? 'Bạn đã đọc hết. Thử lọc “Tất cả” để xem mục cũ.' : 'Đổi bộ lọc hoặc thử từ khoá khác.',
        { label: 'Xem tất cả', onClick: function () { filter = 'all'; term = ''; el('nf-search').value = ''; syncTabs(); render(); } });
      return;
    }

    showState('');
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
            window.GLPageState.flash('success');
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
    window.GLPageState.flash('success');
    render();
  });

  el('clear-read').addEventListener('click', function () {
    const done = GLStore.notifications().filter(function (n) { return n.read; });
    done.forEach(function (n) { GLStore.remove('notifications', n.id); });
    GLShell.toast(done.length ? 'Đã dọn ' + done.length + ' mục đã đọc.' : 'Chưa có mục đã đọc nào để dọn.');
    if (done.length) window.GLPageState.flash('success');
    render();
  });

  const restoreBtn = document.querySelector('[data-state-restore]');
  if (restoreBtn) restoreBtn.addEventListener('click', function () {
    GLStore.restoreNotifications();
    render();
    window.GLPageState.flash('success');
  });

  GLShell.init({ role: 'shared', active: 'notifications' });
  showState('loading');
  GLStore.load()
    .then(render)
    .catch(() => showState('error', 'Không đọc được kho thông báo demo trên máy này.'));
})();
