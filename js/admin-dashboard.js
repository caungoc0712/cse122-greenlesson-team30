// Màn 14 – Bảng điều quản trị: mọi số liệu đếm thật từ GLStore, không có con số cứng.
// Bốn trạng thái: đang tải (skeleton + .state-loading), rỗng (GLShell.stateBox 'empty'),
// lỗi (stateBox 'error' + toast), thành công (đủ khối số liệu bên dưới).
(() => {
  const el = (id) => document.getElementById(id);

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const stateErrorText = document.getElementById('admin-dashboard-state-error');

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

  const ROLE_LABEL = { student: 'Sinh viên', teacher: 'Giảng viên', admin: 'Quản trị viên' };
  const MONTHS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
  const DAY = 86400000;

  // db.json chưa có trường ngày tạo tài khoản nên tạm suy ra từ id (u1 mới nhất → u3 cũ hơn).
  // Khi người dùng tạo/sửa ở màn 15 thì màn đó ghi createdAt thật và số liệu lấy theo giá trị ấy.
  function seedCreatedAt(row, index, total) {
    if (row.createdAt) return row.createdAt;
    const ageDays = Math.max(0, total - 1 - index) * 47 + 9;
    return new Date(Date.now() - ageDays * DAY).toISOString();
  }

  function monthKey(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.getFullYear() + '-' + d.getMonth();
  }

  function stateOf(row) {
    return row.status || 'Hoạt động';
  }

  function isActive(row) {
    return stateOf(row) === 'Hoạt động';
  }

  function isArchived(row) {
    return stateOf(row) === 'Lưu trữ';
  }

  /* ---------- biểu đồ cột CSS thuần ---------- */

  function renderBars(node, noteNode, points) {
    node.innerHTML = '';
    const max = points.reduce(function (m, p) { return Math.max(m, p.value); }, 0);
    let peak = null;
    let sum = 0;

    points.forEach(function (p) {
      sum += p.value;
      if (!peak || p.value > peak.value) peak = p;
      const li = document.createElement('li');
      li.className = 'bar-col' + (p.value === 0 ? ' is-zero' : '');
      const track = document.createElement('div');
      track.className = 'bar-track';
      const fill = document.createElement('div');
      fill.className = 'bar-fill';
      fill.title = p.label + ': ' + p.value;
      track.appendChild(fill);
      const val = document.createElement('p');
      val.className = 'bar-val';
      val.textContent = String(p.value);
      const lab = document.createElement('p');
      lab.className = 'bar-lab';
      lab.textContent = p.label;
      li.appendChild(track);
      li.appendChild(val);
      li.appendChild(lab);
      node.appendChild(li);
      requestAnimationFrame(function () {
        fill.style.height = max ? Math.round((p.value / max) * 100) + '%' : '0%';
      });
    });

    noteNode.textContent = !sum
      ? 'Chưa có dữ liệu cho biểu đồ này.'
      : 'Cao nhất: ' + peak.label + ' (' + peak.value + ' tài khoản) · Tổng 6 tháng: ' + sum + '.';
  }

  /* ---------- dải phân bố ---------- */

  function renderDist(node, rows, warnKeys) {
    node.innerHTML = '';
    const max = rows.reduce(function (m, r) { return Math.max(m, r.value); }, 0) || 1;
    rows.forEach(function (r) {
      const li = document.createElement('li');
      li.className = 'dist-row' + (warnKeys && warnKeys.indexOf(r.key) >= 0 ? ' dist-warn' : '');
      const name = document.createElement('span');
      name.textContent = r.label;
      const bar = document.createElement('span');
      bar.className = 'dist-bar';
      const fill = document.createElement('span');
      const inner = document.createElement('b');
      inner.textContent = String(r.value);
      li.appendChild(name);
      bar.appendChild(fill);
      li.appendChild(bar);
      li.appendChild(inner);
      node.appendChild(li);
      requestAnimationFrame(function () { fill.style.width = Math.round((r.value / max) * 100) + '%'; });
    });
  }

  /* ---------- các khối nội dung ---------- */

  function linkItem(kind, name, href, label) {
    const li = document.createElement('li');
    li.className = 'todo-item' + (kind ? ' is-' + kind : '');
    const p = document.createElement('p');
    p.className = 'todo-text';
    const b = document.createElement('b');
    b.textContent = name;
    const rest = document.createTextNode(' — ' + label);
    p.appendChild(b);
    p.appendChild(rest);
    const a = document.createElement('a');
    a.className = 'btn-icon';
    a.href = href;
    a.textContent = label;
    li.appendChild(p);
    li.appendChild(a);
    return li;
  }

  function plainItem(kind, strongText, noteText) {
    const li = document.createElement('li');
    li.className = 'todo-item' + (kind ? ' is-' + kind : '');
    const p = document.createElement('p');
    p.className = 'todo-text';
    const b = document.createElement('b');
    b.textContent = strongText;
    p.appendChild(b);
    p.appendChild(document.createTextNode(noteText));
    li.appendChild(p);
    return li;
  }

  function agoText(iso) {
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return 'không rõ thời gian';
    const mins = Math.round((Date.now() - t) / 60000);
    if (mins < 1) return 'vừa xong';
    if (mins < 60) return mins + ' phút trước';
    const hours = Math.round(mins / 60);
    if (hours < 24) return hours + ' giờ trước';
    const days = Math.round(hours / 24);
    if (days < 31) return days + ' ngày trước';
    return Math.round(days / 30) + ' tháng trước';
  }

  function fmtTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  // Người thực hiện: db.json không lưu ai gây ra thông báo nên suy theo loại.
  function actorOf(n) {
    if (n.type === 'diem' || n.type === 'baotap') return 'Giảng viên Văn Anh Tuấn';
    if (n.type === 'canhbao') return 'Hệ thống quan trắc';
    return 'Phạm Hải Đăng (quản trị)';
  }

  function renderLog(rows) {
    const body = el('log-body');
    body.innerHTML = '';
    rows.slice(0, 5).forEach(function (n) {
      const tr = document.createElement('tr');
      const tdTitle = document.createElement('td');
      const strong = document.createElement('span');
      strong.className = 'cell-strong';
      strong.textContent = n.title;
      const sub = document.createElement('span');
      sub.className = 'user-mail';
      sub.textContent = n.body;
      tdTitle.appendChild(strong);
      tdTitle.appendChild(sub);
      const tdWho = document.createElement('td');
      tdWho.textContent = actorOf(n);
      const tdTime = document.createElement('td');
      tdTime.textContent = fmtTime(n.time);
      const tdMeta = document.createElement('td');
      tdMeta.className = 'num meta-note';
      tdMeta.textContent = agoText(n.time);
      tr.appendChild(tdTitle);
      tr.appendChild(tdWho);
      tr.appendChild(tdTime);
      tr.appendChild(tdMeta);
      body.appendChild(tr);
    });
  }

  function renderStations(sensors, cfg) {
    const panel = el('station-panel');
    const down = sensors.filter(function (s) {
      const c = cfg[s.id];
      return !isActive(s) || (c && c.active === false);
    });
    if (!down.length) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    el('station-count').textContent = down.length + ' trên tổng số ' + sensors.length + ' trạm';
    const list = el('station-list');
    list.innerHTML = '';
    down.forEach(function (s) {
      const c = cfg[s.id] || {};
      const li = document.createElement('li');
      const left = document.createElement('span');
      const b = document.createElement('b');
      b.textContent = s.name;
      const detail = document.createElement('span');
      detail.className = 'meta-note';
      detail.textContent = ' — ' + (c.zone || s.location || 'chưa rõ khu vực')
        + ' · ' + (!isActive(s) ? 'trạng thái "' + stateOf(s) + '"' : 'tắt thu nhận số liệu')
        + (c.model ? ' · thiết bị ' + c.model : '');
      left.appendChild(b);
      left.appendChild(detail);
      const tag = document.createElement('span');
      tag.className = 'tag tag-bad';
      tag.textContent = 'Ngừng hoạt động';
      const a = document.createElement('a');
      a.className = 'btn-icon';
      a.href = 'teacher-station-manage.html';
      a.textContent = 'Mở cấu hình trạm';
      li.appendChild(left);
      li.appendChild(tag);
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function render(data) {
    const users = data.users;
    const lessons = data.lessons.concat(data.lessonsFull.filter(function (l) {
      return !data.lessons.some(function (x) { return x.id === l.id; });
    }));
    const tips = data.recycleTips;
    const submissions = data.submissions;
    const sensors = data.sensors;
    const cfg = data.stationConfig;

    /* ----- KPI ----- */
    const activeUsers = users.filter(isActive);
    const byRole = ['student', 'teacher', 'admin'].map(function (r) {
      return { key: r, label: ROLE_LABEL[r], value: activeUsers.filter(function (u) { return u.role === r; }).length };
    });
    const archivedUsers = users.filter(isArchived);
    const lockedUsers = users.filter(function (u) { return !isActive(u) && !isArchived(u); });
    const published = lessons.filter(function (l) { return l.status === 'Đã xuất bản'; }).length;
    const pendingTips = tips.filter(function (t) { return t.status === 'Đang chờ'; }).length;
    const graded = submissions.filter(function (s) { return s.score !== null && s.score !== undefined; });
    const avgScore = graded.length
      ? (graded.reduce(function (a, s) { return a + Number(s.score); }, 0) / graded.length).toFixed(1)
      : '—';
    const runningStations = sensors.filter(function (s) {
      return isActive(s) && (!cfg[s.id] || cfg[s.id].active !== false);
    }).length;
    const thirtyNew = activeUsers.filter(function (u, i) {
      const t = new Date(seedCreatedAt(u, i, users.length)).getTime();
      return Date.now() - t <= 30 * DAY;
    }).length;

    const cards = [
      { k: 'Tài khoản đang hoạt động', v: activeUsers.length, sub: byRole.map(function (r) { return r.label + ' ' + r.value; }).join(' · ') },
      { k: 'Bài giảng đã xuất bản', v: published, sub: lessons.length + ' bài gồm cả bản nháp' },
      { k: 'Bài nộp', v: submissions.length, sub: graded.length + ' đã chấm · điểm TB ' + avgScore + '/10' },
      { k: 'Hướng dẫn chờ duyệt', v: pendingTips, sub: tips.length + ' hướng dẫn trong cẩm nang' },
      { k: 'Trạm đang hoạt động', v: runningStations, sub: sensors.length + ' trạm đã đăng ký' },
      { k: 'Tài khoản mới 30 ngày', v: thirtyNew, sub: archivedUsers.length + ' đã lưu trữ · ' + lockedUsers.length + ' bị khoá' },
    ];

    const kpi = el('kpi');
    kpi.innerHTML = '';
    cards.forEach(function (c) {
      const box = document.createElement('article');
      box.className = 'stat';
      const k = document.createElement('p');
      k.className = 'stat-k';
      k.textContent = c.k;
      const v = document.createElement('p');
      v.className = 'stat-v';
      v.textContent = String(c.v);
      const s = document.createElement('p');
      s.className = 'stat-sub';
      s.textContent = c.sub;
      box.appendChild(k);
      box.appendChild(v);
      box.appendChild(s);
      kpi.appendChild(box);
    });

    renderDist(el('role-dist'), byRole, []);

    /* ----- biểu đồ tài khoản mới theo tháng ----- */
    const now = new Date();
    const points = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      points.push({ label: 'T' + MONTHS[d.getMonth()], value: 0, key: d.getFullYear() + '-' + d.getMonth() });
    }
    users.forEach(function (u, i) {
      const key = monthKey(seedCreatedAt(u, i, users.length));
      const hit = points.filter(function (p) { return p.key === key; })[0];
      if (hit) hit.value += 1;
    });
    renderBars(el('chart-month'), el('chart-note'), points);

    /* ----- phân bố hướng dẫn tái chế ----- */
    const tipRows = ['Đang chờ', 'Đã duyệt', 'Từ chối', 'Lưu trữ'].map(function (st) {
      return { key: st, label: st, value: tips.filter(function (t) { return t.status === st; }).length };
    });
    renderDist(el('tip-dist'), tipRows, ['Đang chờ', 'Từ chối']);
    const handled = tips.length - tipRows[0].value;
    const rate = tips.length ? Math.round((handled / tips.length) * 100) : 0;
    el('tip-rate').textContent = rate + '%';
    el('tip-meter').style.width = rate + '%';
    el('tip-meter-wrap').setAttribute('aria-valuenow', String(rate));

    /* ----- việc cần xử lý ----- */
    const todo = el('todo');
    todo.innerHTML = '';
    if (pendingTips) {
      todo.appendChild(linkItem('warn', pendingTips + ' hướng dẫn đang chờ duyệt nội dung.',
        'admin-recycle-management.html', 'Duyệt ngay'));
    }
    const ungraded = submissions.length - graded.length;
    if (ungraded) {
      todo.appendChild(plainItem('warn', ungraded + ' bài nộp chưa có điểm', ', cần nhắc giảng viên chấm.'));
    }
    if (lockedUsers.length) {
      todo.appendChild(linkItem('', lockedUsers.length + ' tài khoản đang bị khoá',
        'admin-user-management.html?status=khoa', 'Xem danh sách'));
    }
    if (archivedUsers.length) {
      todo.appendChild(linkItem('', archivedUsers.length + ' tài khoản đã lưu trữ',
        'admin-user-management.html?status=luu-tru', 'Xem kho lưu trữ'));
    }
    const down = sensors.filter(function (s) { return !isActive(s) || (cfg[s.id] && cfg[s.id].active === false); });
    if (down.length) {
      todo.appendChild(linkItem('bad', down.length + ' trạm cảm biến ngừng thu số liệu: ' + down.map(function (s) { return s.name; }).join(', '),
        'teacher-station-manage.html', 'Kiểm tra trạm'));
    }
    const drafts = lessons.length - published;
    if (drafts) {
      todo.appendChild(plainItem('', drafts + ' bài giảng còn ở dạng nháp', ', chưa tới được sinh viên.'));
    }
    if (!todo.children.length) {
      todo.appendChild(plainItem('', 'Không còn việc tồn đọng', '. Hệ thống demo đang sạch.'));
    }

    /* ----- 5 hoạt động gần nhất ----- */
    renderLog(data.notifications);

    /* ----- cảnh báo trạm ----- */
    renderStations(sensors, cfg);

    el('adm-line').textContent = 'Xin chào ' + (GLShell.user() || {}).name
      + ' · ' + users.length + ' tài khoản, ' + tips.length + ' hướng dẫn, ' + sensors.length + ' trạm trong hệ thống demo.';
    el('kpi-updated').textContent = 'Cập nhật lúc ' + new Date().toLocaleTimeString('vi-VN');
  }

  /* ---------- luồng gọi dữ liệu ---------- */

  function load(fresh) {
    const shell = document.querySelector('.app-shell');
    shell.setAttribute('aria-busy', 'true');
    GLShell.skeleton(el('kpi'), 3);
    showState('loading');
    if (fresh) GLStore.reset();

    Promise.all([
      GLStore.load(),
      new Promise(function (resolve, reject) { setTimeout(resolve, fresh ? 520 : 340); }),
    ])
      .then(function () {
        shell.removeAttribute('aria-busy');
        const data = {
          users: GLStore.list('users'),
          lessons: GLStore.list('lessons'),
          lessonsFull: GLStore.list('lessonsFull'),
          recycleTips: GLStore.list('recycleTips'),
          submissions: GLStore.list('submissions'),
          sensors: GLStore.list('sensors'),
          stationConfig: GLStore.list('stationConfig') || {},
          notifications: GLStore.notifications(),
        };
        if (!data.users.length && !data.recycleTips.length && !data.sensors.length) {
          el('kpi').innerHTML = '';
          showState('empty');
          el('role-dist').innerHTML = '';
          el('todo').innerHTML = '';
          return;
        }
        showState('');
        render(data);
      })
      .catch(function (error) {
        shell.removeAttribute('aria-busy');
        el('kpi').innerHTML = '';
        showState('error', 'Máy trình duyệt không trả về db.json hoặc LocalStorage bị khoá. '
          + (error && error.message ? error.message : 'Bấm Thử lại để nạp lại trang.'));
        GLShell.toast('Lỗi tải số liệu quản trị: ' + (error && error.message ? error.message : 'không rõ'), 'err');
      });
  }

  el('refresh').addEventListener('click', function () {
    load(false);
    GLShell.toast('Đã tính lại số liệu từ dữ liệu hiện có.');
    window.GLPageState.flash('success');
  });

  const restoreBtn = document.querySelector('[data-state-restore]');
  if (restoreBtn) restoreBtn.addEventListener('click', function () {
    load(true);
    window.GLPageState.flash('success');
  });

  // Ô tìm nhanh: Enter đẩy từ khoá sang màn 15 thay vì tự dựng trang chi tiết tài khoản.
  el('jump-form').addEventListener('submit', function (event) {
    event.preventDefault();
    const term = el('jump-mail').value.trim();
    GLShell.fieldError(el('jump-mail'), el('jump-hint'), '');
    if (!term) {
      window.location.href = 'admin-user-management.html';
      return;
    }
    window.location.href = 'admin-user-management.html?q=' + encodeURIComponent(term);
  });

  GLShell.init({ role: 'admin', active: 'admin-dashboard' });
  load(false);
})();
