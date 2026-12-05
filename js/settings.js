// Màn 21 – Cài đặt: lưu vào LocalStorage và áp dụng ngay cho trang đang mở.
(() => {
  const { read, save, keys, toast } = GLShell;
  const el = (id) => document.getElementById(id);

  const DEFAULTS = {
    theme: 'sang',
    font: 'co-ban',
    motion: false,
    threshold: '100',
    notify: { grade: true, aqi: true, weekly: false },
    share: true,
    board: true,
  };

  let state = Object.assign({}, DEFAULTS, read(keys.SETTINGS_KEY, {}));
  state.notify = Object.assign({}, DEFAULTS.notify, state.notify || {});

  function apply(note) {
    save(keys.SETTINGS_KEY, state);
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
    });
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
    state = Object.assign({}, DEFAULTS, { notify: Object.assign({}, DEFAULTS.notify) });
    fill();
    apply('Đã trả về cài đặt mặc định.');
  });

  /* ---------- dữ liệu trên máy ---------- */
  const TRACK_KEY = 'greenlesson-track-progress-v1';
  const BOARD_KEY = 'greenlesson-recycle-game-board-v1';

  function summarise() {
    const profile = read(keys.PROFILE_KEY, {});
    const track = read(TRACK_KEY, {});
    const board = read(BOARD_KEY, []);
    const done = Object.keys(track).filter(function (k) { return track[k] && track[k].done; }).length;
    el('data-summary').textContent = 'Hồ sơ: ' + (profile.savedAt ? 'đã lưu' : 'chưa đổi')
      + ' · Tiến độ: ' + done + ' bài đã hoàn thành · Điểm trò chơi: ' + (Array.isArray(board) ? board.length : 0) + ' lượt chơi.';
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
      box.textContent = 'Bấm lần nữa để xác nhận xoá hồ sơ, cài đặt, tiến độ và bảng điểm trên máy này.';
      return;
    }
    [keys.PROFILE_KEY, keys.SETTINGS_KEY, TRACK_KEY, BOARD_KEY].forEach(function (k) { localStorage.removeItem(k); });
    delete this.dataset.armed;
    box.textContent = '';
    state = Object.assign({}, DEFAULTS, { notify: Object.assign({}, DEFAULTS.notify) });
    fill();
    apply();
    summarise();
    toast('Đã xoá dữ liệu demo trên máy này.');
  });

  GLShell.init({ role: 'shared', active: 'settings' });
  fill();
  summarise();
})();
