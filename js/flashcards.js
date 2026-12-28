// Màn 8a · pages/student-flashcards.html — bộ thẻ lật cho sinh viên.
// Mặt trước là tên khái niệm, mặt sau là định nghĩa kèm ngưỡng an toàn.
// Dữ liệu lấy thẳng từ window.GreenLessonTrackBank (js/modules/tracks.js: dải ngưỡng + 60 câu hỏi
// của 4 chặng) và bài giảng đã xuất bản trong GLStore — không chép số liệu sang tệp mới.
// Tiến độ học lưu ở collection 'flashcards' qua js/store.js, chỉ nằm trên máy đang dùng.
const GreenLessonFlashcards = (() => {
  const ui = window.GreenLessonUI;
  const store = window.GLStore;
  const access = window.GreenLessonAccess;
  const bank = window.GreenLessonTrackBank;
  // Khung ứng dụng + guard vai trò do js/shell.js lo (key menu: student-flashcards).
  if (window.GLShell) window.GLShell.init({ role: 'student', active: 'student-flashcards' });
  const user = access ? access.require({ roles: ['student'], returnTo: 'student-flashcards.html' }) : { id: 'u3', name: 'Sinh viên' };
  if (!user) return null;

  const COLLECTION = 'flashcards';
  const PILES = [
    { key: 'all', label: 'Tất cả' },
    { key: 'aqi', label: 'Ngưỡng AQI' },
    { key: 'lesson', label: 'Bài giảng' },
    { key: 't1', label: 'Chặng 1 · Không khí' },
    { key: 't2', label: 'Chặng 2 · Nước' },
    { key: 't3', label: 'Chặng 3 · Khí hậu' },
    { key: 't4', label: 'Chặng 4 · Tái chế' },
  ];

  const metaBox = document.getElementById('fc-meta');
  const statusBox = document.getElementById('fc-status');
  const pilesBox = document.getElementById('fc-piles');
  const cardHost = document.getElementById('fc-card');
  const flipBtn = document.getElementById('fc-flip');
  const prevBtn = document.getElementById('fc-prev');
  const nextBtn = document.getElementById('fc-next');
  const knownBtn = document.getElementById('fc-known');
  const againBtn = document.getElementById('fc-again');
  const shuffleBtn = document.getElementById('fc-shuffle');
  const restartBtn = document.getElementById('fc-restart');
  const meterFill = document.getElementById('fc-meter-fill');
  const countBox = document.getElementById('fc-count');
  const reviewBox = document.getElementById('fc-review');
  const errorText = document.querySelector('.state-error .state-text');

  let deck = [];
  let view = [];
  let index = 0;
  let pile = 'all';
  let flipped = false;
  let seen = {};
  let dom = null;

  /* ---------- dựng thẻ ---------- */

  const RANGE = /(\d{1,3}(?:[.,]\d+)?)\s*[–—-]\s*(\d{1,3}(?:[.,]\d+)?)/;

  // Ngưỡng in trên mặt sau chỉ lấy khi con số thật sự xuất hiện trong nội dung, không tự bịa.
  function thresholdOf(text) {
    const s = String(text || '');
    const span = s.match(RANGE);
    if (span) return span[1] + '–' + span[2];
    const over = s.match(/(?:trên|cao hơn|vượt|quá)\s+(\d{1,3})/i);
    if (over) return 'trên ' + over[1];
    const under = s.match(/(?:dưới|thấp hơn)\s+(\d{1,3})/i);
    if (under) return 'dưới ' + under[1];
    return '';
  }

  function bandCards() {
    const bands = (bank && bank.BANDS) || {};
    const api = window.GreenLessonAPI;
    const levels = (api && api.AQI_LEVELS) || [];
    // Nhánh dev tách nhãn/dải sang api.js (AQI_LEVELS + rangeLabel), tracks.js chỉ giữ impact/action/risk.
    // Ưu tiên nguồn đó; nếu chỉ có BANDS kiểu cũ (label + range nằm trong BANDS) thì vẫn dựng được thẻ.
    const keys = levels.length ? levels.map((level) => level.key) : Object.keys(bands);
    return keys.reduce((acc, key) => {
      const band = bands[key] || {};
      const level = levels.filter((row) => row.key === key)[0] || {};
      const label = level.label || band.label || key;
      const range = (api && api.rangeLabel && level.min !== undefined) ? api.rangeLabel(level) : (band.range || '');
      if (!band.impact && !range) return acc;
      acc.push({
        id: 'band-' + key,
        pile: 'aqi',
        term: 'AQI mức ' + label,
        definition: band.impact ? band.impact + ' Việc nên làm: ' + band.action : 'Dải AQI ' + range + '.',
        threshold: range || thresholdOf(band.impact),
        risk: band.risk,
        source: 'Thang AQI QCVN 05:2023/BTNMT · js/api.js + js/modules/tracks.js',
      });
      return acc;
    }, []);
  }

  function quizCards() {
    const quiz = (bank && bank.QUIZ) || {};
    const out = [];
    Object.keys(quiz).forEach((track) => {
      (quiz[track] || []).forEach((item, i) => {
        const answer = (item.options || [])[item.answer] || '';
        const back = answer + (item.why ? '. ' + item.why : '');
        out.push({
          id: 'q' + track + '-' + (i + 1),
          pile: 't' + track,
          term: item.q,
          definition: back,
          threshold: thresholdOf(back),
          source: 'Ngân hàng câu hỏi chặng ' + track,
        });
      });
    });
    return out;
  }

  // Mỗi mục outline ghép với đoạn thân tương ứng thành một thẻ khái niệm.
  function lessonCards() {
    const published = store.list('lessons').filter((row) => row.status === 'Đã xuất bản');
    const out = [];
    published.forEach((brief) => {
      const lesson = store.find('lessonsFull', brief.id) || brief;
      const outline = lesson.outline || [];
      const body = lesson.body || [];
      outline.forEach((heading, i) => {
        const text = body[i];
        if (!heading || !text) return;
        out.push({
          id: 'lesson-' + lesson.id + '-' + (i + 1),
          pile: 'lesson',
          term: heading,
          definition: String(text),
          threshold: thresholdOf(text),
          source: 'Bài giảng "' + lesson.title + '"',
        });
      });
    });
    return out;
  }

  function buildDeck() {
    return bandCards().concat(lessonCards(), quizCards());
  }

  function pileLabel(key) {
    const hit = PILES.filter((row) => row.key === key)[0];
    return hit ? hit.label : key;
  }

  function countOf(key) {
    if (key === 'all') return deck.length;
    return deck.filter((card) => card.pile === key).length;
  }

  /* ---------- tiến độ đã học (js/store.js) ---------- */

  function rowId() {
    return 'fc-' + user.id;
  }

  function readSeen() {
    const row = store.find(COLLECTION, rowId());
    return row && row.seen && typeof row.seen === 'object' ? row.seen : {};
  }

  function writeSeen() {
    const payload = { userId: user.id, seen: seen, total: deck.length, updatedAt: new Date().toISOString() };
    if (store.find(COLLECTION, rowId())) store.update(COLLECTION, rowId(), payload);
    else store.create(COLLECTION, Object.assign({ id: rowId() }, payload));
  }

  function mark(state) {
    const card = view[index];
    if (!card) return;
    if (seen[card.id] === state) delete seen[card.id];
    else seen[card.id] = state;
    writeSeen();
    paint();
  }

  /* ---------- hiển thị ---------- */

  function ensureCardDom() {
    if (dom) return;
    // Bỏ skeleton của ui.loading() trước khi gắn thẻ thật, nếu không thẻ lật bị chồng lên khung đang tải.
    ui.clear(cardHost);
    ui.busy(cardHost, false);
    const inner = ui.el('div', 'fc-inner');

    const front = ui.el('div', 'fc-face fc-front');
    const frontKicker = ui.el('p', 'fc-kicker');
    const frontTerm = ui.el('h3', 'fc-term');
    const frontHint = ui.el('p', 'fc-turn-hint', 'Bấm "Lật thẻ" để xem định nghĩa và ngưỡng an toàn.');
    front.append(frontKicker, frontTerm, frontHint);

    const back = ui.el('div', 'fc-face fc-back');
    const backKicker = ui.el('p', 'fc-kicker');
    const backDef = ui.el('p', 'fc-def');
    const backThreshold = ui.el('p', 'fc-threshold');
    const backRisk = ui.el('p', 'fc-risk');
    const backSource = ui.el('p', 'fc-source');
    back.append(backKicker, backDef, backThreshold, backRisk, backSource);

    inner.append(front, back);
    cardHost.appendChild(inner);
    dom = { front, back, frontKicker, frontTerm, backKicker, backDef, backThreshold, backRisk, backSource };
  }

  function syncMarks() {
    const card = view[index];
    const state = card ? seen[card.id] : '';
    if (knownBtn) knownBtn.setAttribute('aria-pressed', state === 'known' ? 'true' : 'false');
    if (againBtn) againBtn.setAttribute('aria-pressed', state === 'again' ? 'true' : 'false');
    if (prevBtn) prevBtn.disabled = index <= 0;
    if (nextBtn) nextBtn.disabled = index >= view.length - 1;
  }

  function updateProgress() {
    const total = view.length;
    const known = view.filter((card) => seen[card.id] === 'known').length;
    const percent = total ? Math.round((known / total) * 100) : 0;
    if (meterFill) meterFill.style.width = percent + '%';
    if (countBox) {
      countBox.textContent = known + '/' + total + ' thẻ đã thuộc' +
        (total === deck.length ? '' : ' · cả bộ ' + deck.length + ' thẻ');
    }
    if (statusBox) {
      statusBox.textContent = total
        ? 'Thẻ ' + (index + 1) + '/' + total + ' · bộ "' + pileLabel(pile) + '"' + (flipped ? ' · đang hiện mặt định nghĩa' : '')
        : 'Bộ này chưa có thẻ nào.';
    }
  }

  function renderReview() {
    if (!reviewBox) return;
    ui.clear(reviewBox);
    const misses = view.filter((card) => seen[card.id] === 'again');
    if (!misses.length) {
      reviewBox.appendChild(ui.el('li', 'fc-review-empty', 'Chưa có thẻ nào bị đánh dấu "Cần ôn lại" trong bộ này.'));
      return;
    }
    misses.forEach((card) => {
      const li = ui.el('li');
      const btn = ui.el('button', 'fc-review-item', card.term);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        const at = view.findIndex((row) => row.id === card.id);
        if (at >= 0) {
          index = at;
          flipped = false;
          paint();
          cardHost.focus();
        }
      });
      li.appendChild(btn);
      reviewBox.appendChild(li);
    });
  }

  function renderPiles() {
    if (!pilesBox) return;
    ui.clear(pilesBox);
    PILES.forEach((row) => {
      const chip = ui.el('button', 'chip', row.label + ' (' + countOf(row.key) + ')');
      chip.type = 'button';
      chip.setAttribute('aria-pressed', row.key === pile ? 'true' : 'false');
      chip.addEventListener('click', () => applyPile(row.key));
      pilesBox.appendChild(chip);
    });
  }

  function paint() {
    const card = view[index];
    if (!card) return;
    ensureCardDom();
    cardHost.classList.toggle('is-flipped', flipped);
    dom.front.setAttribute('aria-hidden', flipped ? 'true' : 'false');
    dom.back.setAttribute('aria-hidden', flipped ? 'false' : 'true');
    dom.frontKicker.textContent = pileLabel(card.pile) + ' · thẻ ' + (index + 1) + '/' + view.length;
    dom.frontTerm.textContent = card.term;
    dom.backKicker.textContent = 'Định nghĩa';
    dom.backDef.textContent = card.definition;
    dom.backThreshold.textContent = 'Ngưỡng an toàn: ' + card.threshold;
    dom.backThreshold.hidden = !card.threshold;
    dom.backRisk.textContent = card.risk ? 'Nhóm chịu rủi ro: ' + card.risk : '';
    dom.backRisk.hidden = !card.risk;
    dom.backSource.textContent = 'Nguồn: ' + card.source;
    if (flipBtn) {
      flipBtn.setAttribute('aria-expanded', flipped ? 'true' : 'false');
      flipBtn.textContent = flipped ? 'Xem lại khái niệm' : 'Lật thẻ';
    }
    syncMarks();
    updateProgress();
    renderReview();
  }

  function applyPile(key, keepFlip) {
    pile = key;
    view = key === 'all' ? deck.slice() : deck.filter((card) => card.pile === key);
    index = 0;
    flipped = keepFlip ? flipped : false;
    renderPiles();
    if (!view.length) {
      showState('empty');
      updateProgress();
      renderReview();
      return;
    }
    clearState();
    paint();
  }

  function shuffle() {
    for (let i = view.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const keep = view[i];
      view[i] = view[j];
      view[j] = keep;
    }
    index = 0;
    flipped = false;
    paint();
    flashState('success');
  }

  function restart() {
    if (!view.length) return;
    if (!window.confirm('Xóa tiến độ đã học của bộ "' + pileLabel(pile) + '" trên máy này?')) return;
    view.forEach((card) => { delete seen[card.id]; });
    writeSeen();
    index = 0;
    flipped = false;
    paint();
    flashState('success');
  }

  function go(step) {
    const next = index + step;
    if (next < 0 || next >= view.length) return;
    index = next;
    flipped = false;
    paint();
  }

  /* ---------- bốn màn trạng thái cấp trang ---------- */

  const stateHost = document.querySelector('[data-state-host]');
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const params = new URLSearchParams(window.location.search);
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(params.get('state')) >= 0 ? params.get('state') : '';

  function showState(kind) {
    stateBoxes.forEach((box) => {
      box.hidden = box.getAttribute('data-page-state') !== (DEMO_PIN || kind);
    });
    if (stateHost) stateHost.hidden = Boolean(DEMO_PIN || kind);
  }

  function clearState() { showState(''); }

  function flashState(kind) {
    showState(kind);
    setTimeout(() => showState(''), 2500);
  }

  function showError(message) {
    if (errorText && message) errorText.textContent = message;
    showState('error');
    if (cardHost) { ui.clear(cardHost); ui.busy(cardHost, false); }
    dom = null;
    if (statusBox) statusBox.textContent = 'Chưa mở được bộ thẻ.';
  }

  window.GLPageState = { show: showState, clear: clearState, flash: flashState };

  stateBoxes.forEach((box) => {
    const retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', () => window.location.reload());
  });

  /* ---------- nạp dữ liệu ---------- */

  function storageBlocked() {
    try {
      localStorage.setItem('greenlesson-probe', '1');
      localStorage.removeItem('greenlesson-probe');
      return false;
    } catch (error) {
      return true;
    }
  }

  async function load() {
    showState('loading');
    ui.loading(cardHost, 1);
    dom = null;
    if (meterFill) meterFill.style.width = '0%';
    try {
      if (!store) throw new Error('Thiếu js/store.js nên không đọc được bài giảng đã xuất bản.');
      if (!bank || !bank.QUIZ) throw new Error('Thiếu js/modules/tracks.js nên không đọc được ngân hàng 60 câu hỏi.');
      await store.load();
      deck = buildDeck();
      seen = readSeen();
      if (metaBox) {
        metaBox.textContent = deck.length + ' thẻ lật, rút từ ' + countOf('lesson') + ' mục bài giảng đã xuất bản, ' +
          countOf('aqi') + ' dải ngưỡng AQI và ' + (countOf('t1') + countOf('t2') + countOf('t3') + countOf('t4')) +
          ' câu hỏi của 4 chặng học.';
      }
      if (!deck.length) {
        applyPile('all');
        showState('empty');
        return;
      }
      applyPile('all');
      if (storageBlocked()) {
        if (statusBox) statusBox.textContent += ' · Trình duyệt chặn bộ nhớ cục bộ nên tiến độ chỉ giữ trong phiên này.';
      } else {
        flashState('success');
      }
    } catch (error) {
      showError(error && error.message ? error.message : 'Không dựng được thẻ ghi nhớ.');
    }
  }

  /* ---------- tương tác ---------- */

  if (flipBtn) flipBtn.addEventListener('click', () => { flipped = !flipped; paint(); });
  if (prevBtn) prevBtn.addEventListener('click', () => go(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => go(1));
  if (knownBtn) knownBtn.addEventListener('click', () => mark('known'));
  if (againBtn) againBtn.addEventListener('click', () => mark('again'));
  if (shuffleBtn) shuffleBtn.addEventListener('click', shuffle);
  if (restartBtn) restartBtn.addEventListener('click', restart);

  if (cardHost) {
    cardHost.addEventListener('click', () => { flipped = !flipped; paint(); });
    cardHost.addEventListener('keydown', (event) => {
      if (event.key === ' ' || event.key === 'Spacebar' || event.key === 'Enter') {
        event.preventDefault();
        flipped = !flipped;
        paint();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        go(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        go(1);
      } else if (event.key === '1') {
        mark('known');
      } else if (event.key === '2') {
        mark('again');
      }
    });
  }

  load();

  return { reload: load, deck: () => deck, piles: PILES };
})();

window.GreenLessonFlashcards = GreenLessonFlashcards;
