// Trò chơi phân loại rác – kéo thả 4 thùng, tính điểm, đếm giờ, bảng xếp hạng LocalStorage.
const GreenLessonRecycleGame = (() => {
  const BOARD_KEY = 'greenlesson-recycle-game-board-v1';
  const ROUND_SECONDS = 60;
  const TRAY_SIZE = 4;
  const POINTS_RIGHT = 10;
  const POINTS_WRONG = 4;
  const TIME_PENALTY = 3;

  const BINS = {
    organic: 'Rác hữu cơ',
    recycle: 'Rác tái chế',
    residual: 'Rác còn lại',
    hazard: 'Chất thải nguy hại',
  };

  const ITEMS = [
    { id: 'vo-chuoi', name: 'Vỏ chuối', bin: 'organic', why: 'Xác thực phẩm phân hủy được thành compost.' },
    { id: 'com-thua', name: 'Cơm thừa', bin: 'organic', why: 'Thức ăn thừa thuộc rác hữu cơ, ủ được thành phân.' },
    { id: 'la-cay', name: 'Lá cây khô', bin: 'organic', why: 'Sinh khối thực vật phân hủy tự nhiên.' },
    { id: 'vo-trung', name: 'Vỏ trứng', bin: 'organic', why: 'Vỏ trứng nghiền vào compost vẫn tốt.' },
    { id: 'ba-ca-phe', name: 'Bã cà phê', bin: 'organic', why: 'Bã hữu cơ, ủ phân hoặc hút mùi.' },
    { id: 'vo-dua-hau', name: 'Vỏ dưa hấu', bin: 'organic', why: 'Vỏ quả nhiều nước, phân hủy nhanh.' },
    { id: 'thit-thua', name: 'Thừa thịt nấu chín', bin: 'organic', why: 'Thực phẩm chín vẫn ủ được, cần gom kín mùi.' },
    { id: 'nuoc-tra', name: 'Nước trà thừa', bin: 'organic', why: 'Chắt bỏ nước rồi mới gom bã trà, tránh làm ẩm rác khô.' },

    { id: 'chai-pet', name: 'Chai nhựa PET', bin: 'recycle', why: 'PET tái chế thành hạt nhựa, cần tráng và ép dẹp.' },
    { id: 'hop-giay', name: 'Hộp carton', bin: 'recycle', why: 'Giấy carton tái chế được nhiều lần nếu sạch, khô.' },
    { id: 'bao-cu', name: 'Báo cũ', bin: 'recycle', why: 'Giấy in tái chế được, tránh dính dầu mỡ.' },
    { id: 'lon-nhom', name: 'Lon nhôm', bin: 'recycle', why: 'Nhôm tái chế vòng lặp gần như vô hạn.' },
    { id: 'chai-thuy-tinh', name: 'Chai thủy tinh', bin: 'recycle', why: 'Thủy tinh nấu lại được, cần tách nắp.' },
    { id: 'lop-xe', name: 'Lốp xe cũ', bin: 'residual', why: 'Lốp cao su lưu hoá không bỏ vào thùng tái chế dân dụng.' },
    { id: 'sach-vu', name: 'Sách giáo khoa cũ', bin: 'recycle', why: 'Giấy bìa và ruột sách tái chế được hoặc quyên góp.' },
    { id: 'vo-tom-cua', name: 'Vỏ tôm, cua', bin: 'organic', why: 'Vỏ giáp xác là rác hữu cơ, ủ được sau khi nghiền.' },

    { id: 'khan-giay', name: 'Khăn giấy đã dùng', bin: 'residual', why: 'Giấy bẩn, ẩm lẫn xơ không tái chế được.' },
    { id: 'nilon-ban', name: 'Túi nilon dính dầu', bin: 'residual', why: 'Nilon bẩn không đủ điều kiện tái chế.' },
    { id: 'op-xop', name: 'Hộp xốp dùng một lần', bin: 'residual', why: 'Xốp PS nhẹ, lẫn tạp chất, hiếm nơi nhận tái chế.' },
    { id: 'keo-cao-su', name: 'Kẹo cao su', bin: 'residual', why: 'Hỗn hợp polymer không phân hủy, không tái chế.' },
    { id: 'dau-loc-thuoc-la', name: 'Đầu lọc thuốc lá', bin: 'residual', why: 'Màng cellulose acetate lẫn hóa chất, xếp rác còn lại.' },
    { id: 'but-bi-het', name: 'Bút bi hết mực', bin: 'residual', why: 'Nhựa nhiều loại ghép lại, khó tách để tái chế.' },

    { id: 'pin-tieu', name: 'Pin tiểu đã hết', bin: 'hazard', why: 'Chứa kim loại nặng, phải gom riêng.' },
    { id: 'ac-quy', name: 'Ắc quy cũ', bin: 'hazard', why: 'Chì và axít — chất thải nguy hại.' },
    { id: 'den-huynh-quang', name: 'Bóng đèn huỳnh quang', bin: 'hazard', why: 'Có hơi thủy ngân, vỡ ra rất độc.' },
    { id: 'lon-xit-son', name: 'Lon xịt sơn', bin: 'hazard', why: 'Bình áp suất chứa dung môi dễ cháy.' },
    { id: 'thuoc-het-han', name: 'Thuốc hết hạn', bin: 'hazard', why: 'Hoạt chất cần xử lý như chất thải nguy hại.' },
    { id: 'bao-bao-thuoc-sau', name: 'Bao bì thuốc trừ sâu', bin: 'hazard', why: 'Vỏ chứa hóa chất bảo vệ thực vật.' },
    { id: 'dau-thai', name: 'Dầu ăn thải', bin: 'hazard', why: 'Đổ xuống cống gây ô nhiễm nguồn nước, cần gom riêng.' },
    { id: 'kim-tiem', name: 'Kim tiêm y tế', bin: 'hazard', why: 'Vật sắc nhọn chứa mầm bệnh, bắt buộc vật dụng chuyên dụng.' },
  ];

  const state = {
    running: false,
    paused: false,
    score: 0,
    correct: 0,
    wrong: 0,
    combo: 0,
    bestCombo: 0,
    timeLeft: ROUND_SECONDS,
    picked: null,
    queue: [],
    tray: [],
    ticker: null,
  };

  const $ = (id) => document.getElementById(id);

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const stateErrorText = document.getElementById('game-state-error');
  let storageBlocked = false;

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

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function loadBoard() {
    try {
      const raw = JSON.parse(localStorage.getItem(BOARD_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (error) {
      storageBlocked = true;
      return [];
    }
  }

  function saveBoard(rows) {
    try {
      localStorage.setItem(BOARD_KEY, JSON.stringify(rows.slice(0, 10)));
    } catch (error) {
      showState('error', 'Trình duyệt chặn LocalStorage nên lượt chơi vừa kết thúc không lưu được vào bảng xếp hạng.');
      return;
    }
    renderBoard();
    renderBestChip();
    window.GLPageState.flash('success');
  }

  function nextItem() {
    if (!state.queue.length) state.queue = shuffle(ITEMS.map((item) => item.id));
    return state.queue.shift();
  }

  function refillTray() {
    while (state.tray.length < TRAY_SIZE && state.running) state.tray.push(nextItem());
  }

  function renderHud() {
    $('hud-score').textContent = state.score;
    $('hud-time').textContent = Math.max(state.timeLeft, 0);
    $('hud-combo').textContent = state.combo;
    $('hud-count').textContent = state.correct + ' / ' + state.wrong;
    $('game-timer-fill').style.width = (Math.max(state.timeLeft, 0) / ROUND_SECONDS) * 100 + '%';
    $('game-timer-fill').classList.toggle('is-low', state.timeLeft <= 10);
  }

  function say(text, kind) {
    const box = $('game-feedback');
    box.textContent = '';
    const strong = document.createElement('p');
    strong.className = 'feedback-title' + (kind ? ' is-' + kind : '');
    strong.textContent = text.title || '';
    box.appendChild(strong);
    if (text.detail) {
      const detail = document.createElement('p');
      detail.className = 'feedback-detail';
      detail.textContent = text.detail;
      box.appendChild(detail);
    }
    if (text.tip) {
      const tip = document.createElement('p');
      tip.className = 'feedback-tip';
      tip.textContent = 'Thùng đúng: ' + BINS[text.tip];
      box.appendChild(tip);
    }
  }

  function renderTray() {
    const tray = $('game-tray');
    // Vẽ lại khay làm mất phần tử đang nhận focus, nên ghi lại id để trả focus về thẻ mới.
    const focused = document.activeElement;
    const keepFocus = focused && focused.classList && focused.classList.contains('trash-item') ? focused.dataset.id : null;
    tray.textContent = '';
    state.tray.forEach((id) => {
      const item = ITEMS.find((entry) => entry.id === id);
      const node = document.createElement('div');
      node.className = 'trash-item';
      node.draggable = true;
      node.tabIndex = 0;
      node.setAttribute('role', 'button');
      node.dataset.id = item.id;
      node.setAttribute('aria-label', item.name + ' — bấm để chọn rồi chọn thùng, hoặc kéo thả');
      if (state.picked === item.id) node.classList.add('is-picked');
      const name = document.createElement('span');
      name.className = 'trash-name';
      name.textContent = item.name;
      const hint = document.createElement('span');
      hint.className = 'trash-hint';
      hint.textContent = state.picked === item.id ? 'Đang chọn · bấm vào thùng' : 'Kéo hoặc bấm';
      node.append(name, hint);
      node.addEventListener('click', () => pick(item.id));
      node.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          pick(item.id);
        }
      });
      node.addEventListener('dragstart', (event) => {
        if (!state.running) {
          event.preventDefault();
          return;
        }
        state.picked = item.id;
        event.dataTransfer.setData('text/plain', item.id);
        event.dataTransfer.effectAllowed = 'move';
        node.classList.add('is-dragging');
        markTargets();
      });
      node.addEventListener('dragend', () => node.classList.remove('is-dragging'));
      tray.appendChild(node);
    });
    if (keepFocus) {
      const again = tray.querySelector('.trash-item[data-id="' + keepFocus + '"]');
      if (again) again.focus();
    }
  }

  function markTargets() {
    document.querySelectorAll('#game-bins .bin').forEach((bin) => {
      bin.classList.toggle('is-target', Boolean(state.picked) && state.running);
    });
  }

  function pick(id) {
    if (!state.running) {
      say({ title: 'Vòng chơi chưa bắt đầu', detail: 'Bấm “Bắt đầu vòng chơi” để nhận rác.' });
      return;
    }
    state.picked = state.picked === id ? null : id;
    renderTray();
    markTargets();
  }

  function place(id, binKey) {
    if (!state.running) return;
    const item = ITEMS.find((entry) => entry.id === id);
    if (!item) return;
    let shakeId = null;
    if (item.bin === binKey) {
      const bonus = Math.min(state.combo, 5) * 2;
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      state.score += POINTS_RIGHT + bonus;
      state.correct += 1;
      state.tray = state.tray.filter((entry) => entry !== id);
      state.picked = null;
      say({
        title: 'Đúng! +' + (POINTS_RIGHT + bonus) + ' điểm' + (bonus ? ' (gồm ' + bonus + ' điểm chuỗi)' : ''),
        detail: item.why,
      });
      refillTray();
    } else {
      state.combo = 0;
      state.wrong += 1;
      state.score = Math.max(0, state.score - POINTS_WRONG);
      state.timeLeft -= TIME_PENALTY;
      state.picked = null;
      say({
        title: 'Chưa đúng · −' + POINTS_WRONG + ' điểm, −' + TIME_PENALTY + ' giây',
        detail: item.name + ': ' + item.why,
        tip: item.bin,
      });
      shakeId = id;
    }
    renderTray();
    if (shakeId) {
      const node = document.querySelector('.trash-item[data-id="' + shakeId + '"]');
      if (node) {
        node.classList.add('is-shake');
        node.addEventListener('animationend', () => node.classList.remove('is-shake'), { once: true });
      }
    }
    markTargets();
    renderHud();
    if (state.timeLeft <= 0) finish();
  }

  function start() {
    stopTicker();
    Object.assign(state, {
      running: true,
      paused: false,
      score: 0,
      correct: 0,
      wrong: 0,
      combo: 0,
      bestCombo: 0,
      timeLeft: ROUND_SECONDS,
      picked: null,
      queue: shuffle(ITEMS.map((item) => item.id)),
      tray: [],
    });
    $('game-result').hidden = true;
    $('game-start').disabled = true;
    $('game-pause').disabled = false;
    $('game-reset').disabled = false;
    $('game-pause').textContent = 'Tạm dừng';
    $('game-status').textContent = 'Còn ' + ROUND_SECONDS + ' giây — chọn thùng cho từng món rác.';
    $('game-feedback').textContent = '';
    refillTray();
    renderTray();
    renderHud();
    markTargets();
    state.ticker = window.setInterval(tick, 1000);
  }

  function tick() {
    if (state.paused) return;
    state.timeLeft -= 1;
    renderHud();
    if (state.timeLeft <= 0) finish();
  }

  function stopTicker() {
    if (state.ticker) window.clearInterval(state.ticker);
    state.ticker = null;
  }

  function togglePause() {
    if (!state.running) return;
    state.paused = !state.paused;
    $('game-pause').textContent = state.paused ? 'Tiếp tục' : 'Tạm dừng';
    $('game-status').textContent = state.paused
      ? 'Đang tạm dừng — thời gian không chạy.'
      : 'Còn ' + state.timeLeft + ' giây — chọn thùng cho từng món rác.';
    document.querySelectorAll('#game-bins .bin').forEach((bin) => bin.classList.toggle('is-target', !state.paused && Boolean(state.picked)));
  }

  function accuracy() {
    const total = state.correct + state.wrong;
    return total ? Math.round((state.correct / total) * 100) : 0;
  }

  function rank(score, acc) {
    if (score >= 200 && acc >= 90) return 'Xuất sắc — phân loại như người làm môi trường chuyên nghiệp';
    if (score >= 140) return 'Rất tốt — còn vài món cần xem lại';
    if (score >= 80) return 'Khá — nắm được nhóm chính';
    if (score >= 30) return 'Trung bình — nên đọc lại nhóm nguy hại';
    return 'Cần luyện thêm — bắt đầu từ rác hữu cơ và tái chế';
  }

  function finish() {
    stopTicker();
    state.running = false;
    state.picked = null;
    state.tray = [];
    renderTray();
    markTargets();
    $('game-start').disabled = false;
    $('game-pause').disabled = true;
    $('game-status').textContent = 'Hết giờ! Vòng chơi đã kết thúc.';
    renderResult();
  }

  function renderResult() {
    const box = $('game-result');
    const acc = accuracy();
    box.textContent = '';
    const head = document.createElement('p');
    head.className = 'result-score';
    head.textContent = state.score + ' điểm';
    const note = document.createElement('p');
    note.className = 'result-rank';
    note.textContent = rank(state.score, acc);
    const stats = document.createElement('ul');
    stats.className = 'result-stats';
    [
      ['Đúng', state.correct + ' món'],
      ['Sai', state.wrong + ' món'],
      ['Chính xác', acc + '%'],
      ['Chuỗi dài nhất', state.bestCombo],
    ].forEach((pair) => {
      const li = document.createElement('li');
      const label = document.createElement('span');
      label.textContent = pair[0];
      const value = document.createElement('strong');
      value.textContent = pair[1];
      li.append(label, value);
      stats.appendChild(li);
    });
    const form = document.createElement('div');
    form.className = 'result-save';
    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'result-name';
    input.maxLength = 28;
    input.placeholder = 'Tên hiển thị trên bảng xếp hạng';
    const session = window.GreenLessonSession ? window.GreenLessonSession.current() : null;
    input.value = session ? session.name : '';
    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'btn btn-primary btn-sm';
    save.textContent = 'Lưu vào bảng xếp hạng';
    const msg = document.createElement('p');
    msg.className = 'result-msg';
    msg.hidden = true;
    save.addEventListener('click', () => {
      const name = input.value.trim();
      if (name.length < 2) {
        msg.hidden = false;
        msg.textContent = 'Nhập tên dài ít nhất 2 ký tự để lưu điểm.';
        input.focus();
        return;
      }
      const rows = loadBoard();
      const entry = {
        name: name,
        score: state.score,
        correct: state.correct,
        wrong: state.wrong,
        accuracy: acc,
        at: new Date().toISOString(),
      };
      rows.push(entry);
      rows.sort((a, b) => b.score - a.score || b.accuracy - a.accuracy);
      const position = rows.indexOf(entry) + 1;
      saveBoard(rows);
      msg.hidden = false;
      msg.textContent = position <= 10
        ? 'Đã lưu ở vị trí #' + position + ' của bảng xếp hạng.'
        : 'Điểm chưa vào top 10 trên máy này — thử lại để tăng chuỗi.';
      save.disabled = true;
      input.disabled = true;
    });
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'btn btn-ghost btn-sm';
    again.textContent = 'Chơi lại';
    again.addEventListener('click', start);
    form.append(input, save, again, msg);
    box.append(head, note, stats, form);
    box.hidden = false;
    box.scrollIntoView({ block: 'nearest' });
  }

  function renderBoard() {
    const rows = loadBoard();
    const body = $('board-body');
    if (!body) return;
    body.textContent = '';
    rows.forEach((row, i) => {
      const tr = document.createElement('tr');
      if (i < 3) tr.className = 'is-medal medal-' + (i + 1);
      const cells = [
        String(i + 1),
        row.name,
        String(row.score),
        row.correct + '/' + (row.correct + row.wrong),
        row.accuracy + '%',
        new Date(row.at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
      ];
      cells.forEach((text, ci) => {
        const td = document.createElement(ci === 0 ? 'th' : 'td');
        if (ci === 0) {
          td.scope = 'row';
          td.className = 'board-rank';
        }
        td.textContent = text;
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    $('board-table').hidden = rows.length === 0;
    $('board-empty').hidden = rows.length > 0;
    if (storageBlocked) showState('error', 'Trình duyệt chặn LocalStorage nên điểm chơi không lưu lại được sau khi tải trang.');
    else showState(rows.length ? '' : 'empty');
  }

  function renderBestChip() {
    const rows = loadBoard();
    const chip = $('game-best-chip');
    const home = $('recycle-game-best');
    if (chip) {
      chip.textContent = rows.length
        ? 'Điểm cao nhất của bạn: ' + rows[0].score + ' · ' + rows.length + ' lượt đã lưu'
        : 'Chưa có điểm nào — chơi thử 60 giây';
    }
    if (home) {
      home.textContent = rows.length ? 'Kỷ lục trên máy này: ' + rows[0].score + ' điểm' : 'Kỷ lục: chưa có — bạn sẽ là người đầu tiên';
    }
  }

  function renderGuide() {
    const list = $('game-guide');
    if (!list) return;
    Object.keys(BINS).forEach((key) => {
      const li = document.createElement('li');
      li.className = 'guide-item guide-' + key;
      const label = document.createElement('strong');
      label.textContent = BINS[key];
      const sample = ITEMS.filter((item) => item.bin === key).slice(0, 3).map((item) => item.name).join(', ');
      const value = document.createElement('span');
      value.textContent = sample;
      li.append(label, value);
      list.appendChild(li);
    });
  }

  function bindBins() {
    document.querySelectorAll('#game-bins .bin').forEach((bin) => {
      const key = bin.dataset.bin;
      bin.addEventListener('click', () => {
        if (!state.running) return;
        if (!state.picked) {
          say({ title: 'Chọn món rác trước', detail: 'Bấm vào một thẻ rác trên khay, sau đó bấm thùng.' });
          return;
        }
        place(state.picked, key);
      });
      bin.addEventListener('dragover', (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        bin.classList.add('is-over');
      });
      bin.addEventListener('dragleave', () => bin.classList.remove('is-over'));
      bin.addEventListener('drop', (event) => {
        event.preventDefault();
        bin.classList.remove('is-over');
        const id = event.dataTransfer.getData('text/plain') || state.picked;
        if (id) place(id, key);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    showState('loading');
    renderGuide();
    renderBoard();
    renderBestChip();
    if (!$('game-tray')) return;
    renderHud();
    bindBins();
    $('game-start').addEventListener('click', start);
    $('game-pause').addEventListener('click', togglePause);
    $('game-reset').addEventListener('click', () => {
      start();
    });
    $('board-clear').addEventListener('click', () => {
      if (!window.confirm('Xoá toàn bộ bảng xếp hạng trên máy này?')) return;
      localStorage.removeItem(BOARD_KEY);
      renderBoard();
      renderBestChip();
    });
  });

  return { board: loadBoard, best: () => (loadBoard()[0] || {}).score || 0 };
})();

window.GreenLessonRecycleGame = GreenLessonRecycleGame;
