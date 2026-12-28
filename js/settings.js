// Màn 21 – Cài đặt: lưu vào LocalStorage và áp dụng ngay cho trang đang mở.
(() => {
  const { read, save, keys, toast } = GLShell;
  const el = (id) => document.getElementById(id);

  // Mac dinh nam o js/shell.js de moi man doc duoc; clone ngan state.notify ghi ngoi sang ban mac dinh.
  function cloneDefaults() {
    const d = GLShell.DEFAULT_SETTINGS;
    return Object.assign({}, d, { notify: Object.assign({}, d.notify) });
  }

  const DEFAULTS = cloneDefaults();

  let state = Object.assign({}, DEFAULTS);
  let storageBlocked = false;

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const stateHost = document.querySelector('[data-state-host]');
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const stateErrorText = el('st-state-error');
  const stateSuccessText = el('st-state-success');

  function showState(kind, detail) {
    stateBoxes.forEach(function (box) {
      box.hidden = box.getAttribute('data-page-state') !== (DEMO_PIN || kind);
    });
    if (stateHost) stateHost.hidden = Boolean(kind);
    if (kind === 'error' && stateErrorText && detail) stateErrorText.textContent = detail;
    if (kind === 'success' && stateSuccessText && detail) stateSuccessText.textContent = detail;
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

  // GLShell.read ăn sẵn try/catch nên tự kiểm tra bộ nhớ để phân biệt "chưa lưu" và "bị chặn".
  function canWriteStorage() {
    try {
      localStorage.setItem('greenlesson-probe', '1');
      localStorage.removeItem('greenlesson-probe');
      return true;
    } catch (error) {
      return false;
    }
  }

  function savedRaw() {
    if (!canWriteStorage()) {
      storageBlocked = true;
      return null;
    }
    try {
      return localStorage.getItem(keys.SETTINGS_KEY);
    } catch (error) {
      storageBlocked = true;
      return null;
    }
  }

  function apply(note) {
    if (!storageBlocked && !canWriteStorage()) storageBlocked = true;
    if (storageBlocked) {
      showState('error', 'Trình duyệt đang chặn bộ nhớ cục bộ nên thiết lập bạn vừa chọn không ghi lại được. Tắt chế độ ẩn danh hoặc cho phép lưu dữ liệu rồi thử lại.');
    } else {
      save(keys.SETTINGS_KEY, state);
    }
    const root = document.documentElement;
    if (state.theme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    if (state.font && state.font !== 'co-ban') root.setAttribute('data-font', state.font);
    else root.removeAttribute('data-font');
    if (state.motion) root.setAttribute('data-motion', 'off');
    else root.removeAttribute('data-motion');
    el('applied-at').textContent = 'Đã áp dụng lúc ' + new Date().toLocaleTimeString('vi-VN');
    if (note) toast(note);
  }

  function fill() {
    el('st-dark').checked = state.theme === 'dark';
    el('st-motion').checked = !!state.motion;
    el('st-font').value = state.font;
    el('st-threshold').value = state.threshold;
    el('st-grade').checked = !!state.notify.grade;
    el('st-aqi').checked = !!state.notify.aqi;
    el('st-weekly').checked = !!state.notify.weekly;
    el('st-share').checked = !!state.share;
    el('st-board').checked = !!state.board;
  }

  function bind(id, handler) {
    el(id).addEventListener('change', function () {
      handler(this);
      apply('Đã lưu cài đặt.');
      if (!storageBlocked) {
        window.GLPageState.flash('success', 'Nhóm thiết lập "' + groupLabel(id) + '" vừa được ghi vào bộ nhớ trình duyệt và sẽ còn nguyên khi bạn quay lại trang này.');
      }
    });
  }

  const GROUP_OF = {
    'st-dark': 'Giao diện', 'st-motion': 'Giao diện', 'st-font': 'Giao diện',
    'st-grade': 'Thông báo', 'st-aqi': 'Thông báo', 'st-threshold': 'Thông báo', 'st-weekly': 'Thông báo',
    'st-share': 'Quyền riêng tư', 'st-board': 'Quyền riêng tư',
  };

  function groupLabel(id) {
    return GROUP_OF[id] || 'Dữ liệu trên máy';
  }

  bind('st-dark', function (input) { state.theme = input.checked ? 'dark' : 'sang'; });
  bind('st-motion', function (input) { state.motion = input.checked; });
  bind('st-font', function (input) { state.font = input.value; });
  bind('st-threshold', function (input) { state.threshold = input.value; });
  bind('st-grade', function (input) { state.notify.grade = input.checked; });
  bind('st-aqi', function (input) { state.notify.aqi = input.checked; });
  bind('st-weekly', function (input) { state.notify.weekly = input.checked; });
  bind('st-share', function (input) { state.share = input.checked; });
  bind('st-board', function (input) { state.board = input.checked; });

  el('restore').addEventListener('click', function () {
    state = cloneDefaults();
    fill();
    apply('Đã trả về cài đặt mặc định.');
    if (!storageBlocked) {
      window.GLPageState.flash('success', 'Mọi nhóm thiết lập đã quay về giá trị mặc định của hệ thống và bản mặc định này vừa được lưu trên máy này.');
    }
  });

  /* ---------- dữ liệu trên máy ---------- */
  const TRACK_KEY = 'greenlesson-track-progress-v1';
  const BOARD_KEY = 'greenlesson-recycle-game-board-v1';
  // Tên khoá phải khớp js/store.js dòng 5 và js/api.js dòng 3-5, nếu thiếu nút xoá sẽ để sót bản ghi nghiệp vụ.
  const CHAT_FEEDBACK_KEY = 'greenlesson-chat-feedback-v1';
  const BUSINESS_KEYS = [
    CHAT_FEEDBACK_KEY,                // đánh giá và bản sửa câu trả lời của Trợ lý Xanh
    'greenlesson-chat-history-v1',    // lịch sử trò chuyện của Trợ lý Xanh
    'greenlesson-store-v1',           // bài giảng, trạm, số liệu, bài nộp, hướng dẫn tái chế do GLStore quản lý
    'greenlesson-db-v1',              // bản sao db.json mà js/api.js nạp xuống máy
    'greenlesson-air-quality-v1',     // kết quả quan trắc đã được đệm lại
    'greenlesson-registered-users',   // tài khoản tạo từ màn Đăng ký
  ];

  function summarise() {
    const profile = read(keys.PROFILE_KEY, {});
    const track = read(TRACK_KEY, {});
    const board = read(BOARD_KEY, []);
    const done = Object.keys(track).filter(function (k) { return track[k] && track[k].done; }).length;
    const feedback = read(CHAT_FEEDBACK_KEY, []);
    const feedbackCount = Array.isArray(feedback) ? feedback.length : 0;
    el('data-summary').textContent = 'Hồ sơ: ' + (profile.savedAt ? 'đã lưu' : 'chưa đổi')
      + ' · Tiến độ: ' + done + ' bài đã hoàn thành · Điểm trò chơi: ' + (Array.isArray(board) ? board.length : 0) + ' lượt chơi'
      + ' · Phản hồi Trợ lý Xanh: ' + feedbackCount + ' lượt.';
    return feedbackCount;
  }

  el('export').addEventListener('click', function () {
    const pack = {
      xuatLuc: new Date().toISOString(),
      taiKhoan: GLShell.user(),
      hoSo: read(keys.PROFILE_KEY, {}),
      caiDat: state,
      tienDo: read(TRACK_KEY, {}),
      bangDiem: read(BOARD_KEY, []),
    };
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'greenlesson-ho-so-demo.json';
    a.click();
    URL.revokeObjectURL(url);
    toast('Đã tải tệp greenlesson-ho-so-demo.json.');
  });

  el('wipe').addEventListener('click', function () {
    const box = el('wipe-error');
    if (this.dataset.armed !== '1') {
      this.dataset.armed = '1';
      box.textContent = 'Bấm lần nữa để xác nhận xoá hồ sơ, thiết lập, tiến độ, bảng điểm, lịch sử và phản hồi Trợ lý Xanh, mọi bản ghi nghiệp vụ bạn đã tạo và tài khoản tự đăng ký trên máy này.';
      return;
    }
    [keys.PROFILE_KEY, keys.SETTINGS_KEY, TRACK_KEY, BOARD_KEY].concat(BUSINESS_KEYS)
      .forEach(function (k) { localStorage.removeItem(k); });
    delete this.dataset.armed;
    box.textContent = '';
    state = cloneDefaults();
    fill();
    // Không gọi apply() ở đây vì apply() ghi lại chính bản thiết lập vừa xoá.
    summarise();
    toast('Đã xoá dữ liệu demo trên máy này.');
    window.GLPageState.flash('success', 'Đã xoá hồ sơ, thiết lập, tiến độ, bảng điểm, các bản ghi nghiệp vụ tự tạo và tài khoản đăng ký mới trên máy này; dữ liệu sẽ quay về bản mẫu khi mở lại từng màn. Phiên đăng nhập hiện tại vẫn giữ để bạn không bị đẩy về trang Đăng nhập giữa buổi demo.');
  });

  GLShell.init({ role: 'shared', active: 'settings' });

  // Màn hình khởi động: loading -> đọc cấu hình đã lưu -> empty nếu máy chưa thiết lập gì, error nếu bộ nhớ bị khoá.
  function boot() {
    showState('loading');
    setTimeout(function () {
      const raw = savedRaw();
      let stored = null;
      if (raw) {
        try {
          stored = JSON.parse(raw);
        } catch (error) {
          stored = null;
          showState('error', 'Tệp thiết lập lưu trên máy này bị hỏng nên hệ thống đang dùng giá trị mặc định. Bấm Thử lại để ghi đè bản sạch.');
          return;
        }
      }
      state = Object.assign({}, DEFAULTS, stored || {});
      state.notify = Object.assign({}, DEFAULTS.notify, state.notify || {});
      fill();
      const feedbackCount = summarise();
      if (storageBlocked) {
        showState('error', 'Trình duyệt chặn bộ nhớ cục bộ nên mọi thay đổi bạn thực hiện ở trang này sẽ mất khi đóng tab. Tắt chế độ ẩn danh rồi bấm Thử lại.');
        return;
      }
      if (!stored && !feedbackCount) {
        // Lần đầu dùng máy này: ghi bản mặc định để các lần sau đọc lại được đúng cấu hình đang hiển thị.
        save(keys.SETTINGS_KEY, state);
        showState('empty');
        return;
      }
      showState('');
    }, 260);
  }

  boot();
})();
