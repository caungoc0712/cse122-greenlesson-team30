// Một đánh giá hiện hành cho mỗi câu trả lời. Kho riêng để đổi cuộc trò chuyện
// hoặc nạp lại dữ liệu mẫu không làm mất số liệu dùng trong báo cáo.
const GreenLessonChatFeedback = (() => {
  const STORAGE_KEY = 'greenlesson-chat-feedback-v1';
  const DECISIONS = { accepted: 'Hữu ích', edited: 'Đã sửa', rejected: 'Từ chối' };
  const SOURCES = { local: 'GreenLesson', live: 'CAMS', unknown: 'Chưa rõ' };
  const MAX_LENGTH = 1200;

  function readFeedback() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const rows = JSON.parse(raw);
    // Giữ đánh giá cũ khi nguồn trả lời không còn trong phiên bản hiện tại.
    if (Array.isArray(rows)) {
      for (const row of rows) {
        if (row && typeof row.source === 'string' && !Object.hasOwn(SOURCES, row.source)) row.source = 'unknown';
      }
    }
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row.answerId !== 'string'
      || !Object.hasOwn(DECISIONS, row.decision) || !Object.hasOwn(SOURCES, row.source)
      || (row.decision === 'edited' && typeof row.correction !== 'string'))) {
      throw new Error('Kho phản hồi không hợp lệ.');
    }
    return rows;
  }

  function correctionError(original, value) {
    if (!value) return 'Nhập nội dung sửa trước khi lưu.';
    if (value.length > MAX_LENGTH) return 'Bản sửa tối đa 1.200 ký tự.';
    if (value === original.trim()) return 'Hãy sửa nội dung hoặc chọn Từ chối.';
    return '';
  }

  function saveFeedback(message, decision, draft = '') {
    if (typeof message.answerId !== 'string' || !message.answerId || typeof message.text !== 'string'
      || !Object.hasOwn(SOURCES, message.source) || !Object.hasOwn(DECISIONS, decision)) {
      throw new Error('Thiếu thông tin đánh giá.');
    }
    const correction = decision === 'edited' ? draft.trim() : '';
    const error = decision === 'edited' && correctionError(message.text, correction);
    if (error) throw new Error(error);
    const row = {
      answerId: message.answerId,
      source: message.source,
      decision,
      originalAnswer: message.text,
      correction,
      savedAt: new Date().toISOString(),
    };
    const rows = readFeedback().filter((item) => item.answerId !== row.answerId);
    rows.push(row);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
    return rows;
  }

  function countBySource(records) {
    const counts = new Map();
    for (const { source, decision } of records) {
      if (!counts.has(source)) counts.set(source, { accepted: 0, edited: 0, rejected: 0 });
      counts.get(source)[decision]++;
    }
    return counts;
  }

  function node(tag, text, className) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text != null) item.textContent = text;
    return item;
  }

  function button(text, onClick) {
    const btn = node('button', text, 'chatbot-feedback-btn');
    btn.type = 'button';
    btn.addEventListener('click', onClick);
    return btn;
  }

  function init(stats) {
    let records;
    try {
      records = readFeedback();
    } catch {
      // Vẫn cho phép trò chuyện và thử lưu lại nếu bộ nhớ bị chặn.
      records = [];
    }

    function renderStats() {
      stats.hidden = !records.length;
      const summary = node('summary', 'Phản hồi trên máy này · ' + records.length);
      const table = node('table');
      table.setAttribute('aria-label', 'Số câu trả lời đã đánh giá theo nguồn');
      const head = table.createTHead().insertRow();
      for (const label of ['Nguồn', ...Object.values(DECISIONS)]) head.append(node('th', label));
      const body = table.createTBody();
      const totals = countBySource(records);
      for (const [source, title] of Object.entries(SOURCES)) {
        const counts = totals.get(source);
        if (!counts) continue;
        const tr = body.insertRow();
        tr.append(node('th', title));
        for (const choice of Object.keys(DECISIONS)) {
          tr.append(node('td', counts[choice]));
        }
      }
      stats.replaceChildren(summary, table, node('small', 'Mỗi câu trả lời chỉ tính một lần theo đánh giá mới nhất.'));
    }

    function attach(bubble, message) {
      const box = node('div', null, 'chatbot-feedback');
      const status = node('p', null, 'chatbot-feedback-status');
      status.setAttribute('role', 'status');
      status.id = 'feedback-status-' + message.answerId;
      bubble.append(box);

      function showActions(focus = false) {
        const saved = records.find((record) => record.answerId === message.answerId);
        const actions = node('div', null, 'chatbot-feedback-actions');
        status.textContent = '';
        status.classList.remove('is-error');
        box.replaceChildren(actions, status);
        if (saved && saved.decision === 'edited') {
          const details = node('details', null, 'chatbot-correction');
          details.append(node('summary', 'Xem bản sửa'), node('p', saved.correction));
          box.prepend(details);
        }
        if (saved) {
          actions.append(node('span', 'Đã lưu: ' + DECISIONS[saved.decision]), button('Đổi đánh giá', () => {
            showChoices(actions);
          }));
        } else {
          showChoices(actions, focus);
        }
        if (focus && saved) actions.querySelector('button').focus({ preventScroll: true });
      }

      function showChoices(actions, focus = true) {
        actions.setAttribute('role', 'group');
        actions.setAttribute('aria-label', 'Đánh giá câu trả lời · ' + SOURCES[message.source]);
        const accept = button('Hữu ích', () => commit('accepted'));
        actions.replaceChildren(accept, button('Chưa đúng', openEditor));
        if (focus) accept.focus({ preventScroll: true });
      }

      function commit(decision, correction) {
        try {
          records = saveFeedback(message, decision, correction);
        } catch {
          status.classList.add('is-error');
          status.textContent = 'Chưa lưu được phản hồi. Kiểm tra quyền và dung lượng lưu trữ của trình duyệt rồi thử lại.';
          return;
        }
        showActions(true);
        renderStats();
        status.textContent = 'Phản hồi đã lưu trên trình duyệt này.';
      }

      function openEditor() {
        const saved = records.find((record) => record.answerId === message.answerId);
        const editor = node('form', null, 'chatbot-feedback-editor');
        const label = node('label', 'Sửa câu trả lời');
        const field = node('textarea');
        field.rows = 4;
        field.setAttribute('aria-describedby', status.id);
        field.maxLength = MAX_LENGTH;
        field.value = saved?.correction || message.text;
        label.append(field);
        const actions = node('div', null, 'chatbot-feedback-actions');
        const submit = node('button', 'Lưu bản sửa', 'chatbot-feedback-btn is-primary');
        submit.type = 'submit';
        actions.append(submit, button('Từ chối', () => commit('rejected')), button('Hủy', () => showActions(true)));
        editor.append(label, node('small', 'Từ chối sẽ bỏ phần sửa. Phản hồi chỉ lưu trên trình duyệt này.'), actions);
        editor.addEventListener('submit', (event) => {
          event.preventDefault();
          const value = field.value.trim();
          const error = correctionError(message.text, value);
          if (error) {
            status.classList.add('is-error');
            status.textContent = error;
            field.setAttribute('aria-invalid', 'true');
            field.focus();
            return;
          }
          commit('edited', value);
        });
        field.addEventListener('input', () => {
          field.removeAttribute('aria-invalid');
          status.textContent = '';
        });
        editor.addEventListener('keydown', (event) => {
          if (event.key !== 'Escape') return;
          event.stopPropagation();
          showActions(true);
        });
        status.textContent = '';
        box.replaceChildren(editor, status);
        field.focus({ preventScroll: true });
        editor.scrollIntoView({ block: 'nearest' });
      }

      showActions();
    }

    renderStats();
    return { attach };
  }

  return { init, readFeedback, saveFeedback, countBySource };
})();
