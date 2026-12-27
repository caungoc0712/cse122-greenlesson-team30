// Mô phỏng phân loại rác 3 thùng cho màn student-recycle-sim: kéo–thả + bấm chọn, phản hồi đúng/sai,
// tiến trình, điểm, tổng kết và làm lại. Dữ liệu thùng/món rác lấy qua GreenLessonAPI (simBins, simItems).
const GreenLessonSim = (() => {
  const STORE_KEY = 'greenlesson-recycle-sim-v1';
  const POINTS_OK = 10;
  const POINTS_MISS = 4;
  const ICONS = {
    organic: '<path d="M8 30c0-11 7.5-18 24-19-1 12-8 19-24 19Z" fill="currentColor" opacity=".85"/><path d="M8 30c4-8 9-13 16-15" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>',
    recycle: '<path d="M20 5l6 10h-5v6h-2v-6h-5l6-10Z" fill="currentColor"/><path d="M9 29l4.5-9 5 3-1 1.8 2.6 1.6 1-1.8 5 3L21 34H13l-4-5Z" fill="currentColor" opacity=".75"/>',
    hazard: '<path d="M20 6l14 25H6L20 6Z" fill="currentColor" opacity=".85"/><path d="M20 15v9" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="20" cy="27.5" r="1.8" fill="#fff"/>',
  };

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function readBest() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    } catch (error) {
      return null;
    }
  }

  function writeBest(value) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(value));
    } catch (error) {
      // Bộ nhớ bị chặn: kết quả vẫn hiển thị trên màn hình.
    }
  }

  function start(config) {
    const bins = config.bins || [];
    const pool = config.items || [];
    const roundSize = Math.min(config.roundSize || 8, pool.length);
    const nodes = {
      tray: document.getElementById('sim-tray'),
      bins: document.getElementById('sim-bins'),
      feedback: document.getElementById('sim-feedback'),
      progress: document.getElementById('sim-progress-fill'),
      step: document.getElementById('sim-step'),
      score: document.getElementById('sim-score'),
      accuracy: document.getElementById('sim-accuracy'),
      summary: document.getElementById('sim-summary'),
      status: document.getElementById('sim-status'),
      restart: document.getElementById('sim-restart'),
      cancel: document.getElementById('sim-cancel'),
      best: document.getElementById('sim-best'),
    };
    if (!nodes.tray || !nodes.bins || !bins.length || !pool.length) return null;

    let queue = [];
    let current = null;
    let picked = null;
    let score = 0;
    let attempts = 0;
    let correctCount = 0;
    let mistakes = [];
    let running = false;

    function binById(id) {
      return bins.find((bin) => bin.id === id) || null;
    }

    function say(text, tone) {
      if (!nodes.feedback) return;
      nodes.feedback.textContent = '';
      if (!text) return;
      const title = document.createElement('p');
      title.className = 'feedback-title' + (tone === 'error' ? ' is-error' : '');
      title.textContent = text.title;
      const detail = document.createElement('p');
      detail.className = 'feedback-detail';
      detail.textContent = text.detail || '';
      nodes.feedback.append(title, detail);
    }

    function status(text) {
      if (nodes.status) nodes.status.textContent = text;
    }

    function hud() {
      if (nodes.step) nodes.step.textContent = 'Bước ' + Math.min(attempts + 1, roundSize) + '/' + roundSize;
      if (nodes.score) nodes.score.textContent = String(score);
      if (nodes.accuracy) nodes.accuracy.textContent = attempts ? Math.round((correctCount / attempts) * 100) + '%' : '—';
      if (nodes.progress) nodes.progress.style.width = Math.round((correctCount / roundSize) * 100) + '%';
    }

    function renderBest() {
      if (!nodes.best) return;
      const best = readBest();
      nodes.best.textContent = best ? 'Điểm tốt nhất trên máy này: ' + best.score + '/100' : 'Chưa có kết quả nào trên máy này';
    }

    function buildBins() {
      nodes.bins.textContent = '';
      bins.forEach((bin) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'bin bin-' + (bin.tone || bin.id);
        button.dataset.bin = bin.id;
        button.setAttribute('aria-label', 'Thùng ' + bin.name);
        const icon = document.createElement('span');
        icon.className = 'bin-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.innerHTML = '<svg viewBox="0 0 40 40" width="34" height="34" focusable="false">' + (ICONS[bin.tone] || ICONS.recycle) + '</svg>';
        const name = document.createElement('span');
        name.className = 'bin-name';
        name.textContent = bin.name;
        const hint = document.createElement('span');
        hint.className = 'bin-hint';
        hint.textContent = bin.hint || '';
        button.append(icon, name, hint);
        button.addEventListener('click', () => place(bin.id));
        button.addEventListener('dragover', (event) => {
          event.preventDefault();
          button.classList.add('is-over');
        });
        button.addEventListener('dragleave', () => button.classList.remove('is-over'));
        button.addEventListener('drop', (event) => {
          event.preventDefault();
          button.classList.remove('is-over');
          const id = event.dataTransfer.getData('text/plain');
          select(id);
          place(bin.id);
        });
        nodes.bins.appendChild(button);
      });
    }

    function renderTray() {
      nodes.tray.textContent = '';
      queue.forEach((item) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'trash-item' + (picked === item.id ? ' is-picked' : '');
        card.dataset.id = item.id;
        card.draggable = true;
        card.setAttribute('aria-pressed', String(picked === item.id));
        card.setAttribute('aria-label', item.name + '. Bấm để chọn rồi chọn thùng, hoặc kéo thả vào thùng.');
        const name = document.createElement('span');
        name.className = 'trash-name';
        name.textContent = item.name;
        const hint = document.createElement('span');
        hint.className = 'trash-hint';
        hint.textContent = picked === item.id ? 'Đang chọn · bấm vào thùng' : 'Kéo hoặc bấm';
        card.append(name, hint);
        card.addEventListener('click', () => {
          picked = picked === item.id ? null : item.id;
          renderTray();
          if (picked) status('Đã chọn "' + item.name + '". Chọn thùng phù hợp.');
        });
        card.addEventListener('dragstart', (event) => {
          event.dataTransfer.setData('text/plain', item.id);
          event.dataTransfer.effectAllowed = 'move';
          picked = item.id;
          card.classList.add('is-dragging');
        });
        card.addEventListener('dragend', () => card.classList.remove('is-dragging'));
        nodes.tray.appendChild(card);
      });
      if (!queue.length && running) {
        const done = document.createElement('p');
        done.className = 'trash-hint';
        done.textContent = 'Hết khay rác — xem tổng kết bên dưới.';
        nodes.tray.appendChild(done);
      }
    }

    function select(id) {
      picked = id || null;
    }

    function place(binId) {
      if (!running) {
        status('Bắt đầu mô phỏng để nhận khay rác.');
        return;
      }
      const target = picked || (queue[0] && queue[0].id);
      const item = queue.find((row) => row.id === target);
      if (!item) return;
      attempts += 1;
      const bin = binById(binId);
      if (item.bin === binId) {
        score += POINTS_OK;
        correctCount += 1;
        queue = queue.filter((row) => row.id !== item.id);
        picked = null;
        say({ title: 'Chính xác · ' + item.name + ' → ' + (bin ? bin.name : binId), detail: item.why || '' }, 'ok');
      } else {
        score = Math.max(0, score - POINTS_MISS);
        mistakes.push({ name: item.name, chosen: bin ? bin.name : binId, right: (binById(item.bin) || {}).name || item.bin });
        const card = nodes.tray.querySelector('[data-id="' + item.id + '"]');
        if (card) {
          card.classList.add('is-shake');
          setTimeout(() => card.classList.remove('is-shake'), 420);
        }
        say({
          title: 'Chưa đúng · ' + item.name + ' thuộc thùng ' + ((binById(item.bin) || {}).name || item.bin),
          detail: item.why || 'Hãy thử lại với thùng đúng.',
        }, 'error');
      }
      hud();
      renderTray();
      if (!queue.length) finish();
    }

    function finish() {
      running = false;
      const best = readBest();
      if (!best || score > best.score) writeBest({ score: score, at: new Date().toISOString(), round: roundSize });
      renderBest();
      status('Hoàn thành mô phỏng.');
      if (!nodes.summary) return;
      nodes.summary.hidden = false;
      nodes.summary.textContent = '';
      const title = document.createElement('p');
      title.className = 'state-title';
      title.textContent = 'Tổng kết: ' + score + ' điểm · đúng ' + correctCount + '/' + roundSize + ' món · ' +
        attempts + ' lượt thả · chính xác ' + (attempts ? Math.round((correctCount / attempts) * 100) : 0) + '%';
      nodes.summary.appendChild(title);
      if (mistakes.length) {
        const list = document.createElement('ul');
        list.className = 'sim-mistakes';
        mistakes.forEach((miss) => {
          const li = document.createElement('li');
          li.textContent = miss.name + ': chọn "' + miss.chosen + '", đúng là "' + miss.right + '".';
          list.appendChild(li);
        });
        const caption = document.createElement('p');
        caption.className = 'widget-title';
        caption.textContent = 'Các món cần xem lại';
        nodes.summary.append(caption, list);
      } else {
        const note = document.createElement('p');
        note.className = 'state-text';
        note.textContent = 'Không có lỗi nào — bạn phân loại đúng cả ' + roundSize + ' món.';
        nodes.summary.appendChild(note);
      }
      // Mốc 3: module chơi không tự đụng kho dữ liệu, trang đăng ký onFinish để lưu kết quả
      // qua GreenLessonAPI.saveSimResult (có kiểm tra hợp lệ + giới hạn quyền ở tầng dữ liệu).
      if (typeof config.onFinish === 'function') {
        try {
          config.onFinish({
            score: score,
            correct: correctCount,
            attempts: attempts,
            roundSize: roundSize,
            mistakes: mistakes.slice(),
          });
        } catch (error) {
          status('Vòng chơi đã kết thúc nhưng không lưu được kết quả: ' + (error && error.message ? error.message : 'lỗi không rõ.'));
        }
      }
    }

    function reset(message) {
      running = false;
      queue = [];
      picked = null;
      score = 0;
      attempts = 0;
      correctCount = 0;
      mistakes = [];
      if (nodes.summary) {
        nodes.summary.hidden = true;
        nodes.summary.textContent = '';
      }
      say('');
      nodes.tray.textContent = '';
      hud();
      if (nodes.progress) nodes.progress.style.width = '0%';
      status(message || 'Bấm "Bắt đầu mô phỏng" để nhận khay rác.');
    }

    function begin() {
      reset();
      running = true;
      queue = shuffle(pool).slice(0, roundSize);
      if (nodes.summary) nodes.summary.hidden = true;
      renderTray();
      hud();
      status('Vòng mô phỏng mới: ' + roundSize + ' món rác, 3 thùng phân loại.');
    }

    if (nodes.restart) nodes.restart.addEventListener('click', begin);
    if (nodes.cancel) nodes.cancel.addEventListener('click', () => reset('Đã hủy lượt chơi. Bấm "Bắt đầu mô phỏng" để chơi lại.'));
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !running) return;
      reset('Đã hủy lượt chơi bằng phím Esc.');
    });

    buildBins();
    renderBest();
    reset();
    hud();
    return { begin: begin, reset: reset, state: () => ({ score: score, correct: correctCount, attempts: attempts }) };
  }

  return { start, STORE_KEY };
})();

window.GreenLessonSim = GreenLessonSim;
