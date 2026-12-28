// Stepper làm bài tập cho màn student-exercise-do: điều hướng bước, validate từng ô (tối thiểu + tối đa
// ký tự), lưu nháp qua config.onSave (GLStore) kèm bản sao LocalStorage, nộp bài qua GreenLessonAPI
// và khung kết quả (điểm / nhận xét / lời giải từng bước).
const GreenLessonStepper = (() => {
  const DRAFT_KEY = 'greenlesson-exercise-draft-v1';
  const STATUS_LABELS = {
    'Nháp': 'Nháp',
    'Đang chờ': 'Đang chờ chấm',
    'Chờ chấm': 'Đang chờ chấm',
    'Đã chấm': 'Đã chấm',
    'Bị trả lại': 'Bị trả lại · làm lại',
  };

  function readDrafts() {
    try {
      return JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}') || {};
    } catch (error) {
      return {};
    }
  }

  function writeDrafts(drafts) {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
      return true;
    } catch (error) {
      return false;
    }
  }

  function draftSlot(userId, exerciseId) {
    return String(userId || 'guest') + ':' + String(exerciseId);
  }

  function statusChip(kind) {
    const map = {
      'Nháp': 'badge badge-tb',
      'Đang chờ': 'badge badge-kem',
      'Chờ chấm': 'badge badge-kem',
      'Đã chấm': 'badge badge-tot',
      'Bị trả lại': 'badge badge-xau',
    };
    return map[kind] || 'badge';
  }

  function start(config) {
    const exercise = config.exercise;
    const el = (id) => document.getElementById(id);
    const rail = el('stepper-rail');
    const panels = el('stepper-panels');
    const prevBtn = el('step-prev');
    const nextBtn = el('step-next');
    const saveBtn = el('step-save');
    const submitBtn = el('step-submit');
    const message = el('stepper-message');
    const statusSlot = el('submission-status');
    const resultBox = el('result-panel');
    const steps = (exercise.steps || []).slice();
    if (!rail || !panels || !steps.length) return null;

    let index = 0;
    let locked = false;
    let resubmit = false;
    const closed = Boolean(config.closed);
    // Ô trả lời quá dài sẽ làm phình kho demo và vượt giới hạn biểu mẫu đã thống nhất.
    const MAX_CHARS = Number(config.maxChars) || 2000;
    const answers = {};

    function slotKey() {
      return draftSlot(config.userId, exercise.id);
    }

    function setMessage(text, kind) {
      if (!message) return;
      message.textContent = text || '';
      message.className = 'form-message' + (kind ? ' is-' + kind : '');
      message.hidden = !text;
    }

    function renderRail() {
      rail.textContent = '';
      steps.forEach((step, i) => {
        const li = document.createElement('li');
        li.className = 'stepper-item' + (i === index ? ' is-current' : '') + (answers[step.id] ? ' is-done' : '');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'stepper-dot';
        button.textContent = String(i + 1);
        button.setAttribute('aria-current', String(i === index));
        button.setAttribute('aria-label', 'Bước ' + (i + 1) + ': ' + step.title + (answers[step.id] ? ' · đã có nội dung' : ' · chưa làm'));
        button.addEventListener('click', () => {
          setMessage('');
          index = i;
          render();
        });
        const label = document.createElement('span');
        label.className = 'stepper-label';
        label.textContent = step.title;
        li.append(button, label);
        rail.appendChild(li);
      });
    }

    function renderPanels() {
      panels.textContent = '';
      steps.forEach((step, i) => {
        const panel = document.createElement('div');
        panel.className = 'step-panel' + (i === index ? ' is-active' : '');
        panel.hidden = i !== index;
        panel.id = 'panel-' + step.id;
        const heading = document.createElement('h3');
        heading.className = 'step-title';
        heading.textContent = 'Bước ' + (i + 1) + ' · ' + step.title;
        const prompt = document.createElement('p');
        prompt.className = 'step-prompt';
        prompt.textContent = step.prompt || '';
        const label = document.createElement('label');
        label.className = 'field-label';
        label.setAttribute('for', 'answer-' + step.id);
        label.textContent = 'Câu trả lời của bạn';
        const area = document.createElement('textarea');
        area.id = 'answer-' + step.id;
        area.className = 'step-answer';
        area.rows = 5;
        area.disabled = locked;
        area.value = answers[step.id] || '';
        area.setAttribute('aria-describedby', 'hint-' + step.id + ' count-' + step.id);
        const count = document.createElement('p');
        count.className = 'step-count';
        count.id = 'count-' + step.id;
        const hint = document.createElement('p');
        hint.className = 'step-hint';
        hint.id = 'hint-' + step.id;
        hint.textContent = step.hint ? 'Gợi ý: ' + step.hint : '';
        area.addEventListener('input', () => {
          answers[step.id] = area.value;
          updateCount(step, area);
          railSync();
          const problem = fieldProblem(step, area.value);
          if (problem) setMessage(problem, 'error');
          else if (message && message.classList.contains('is-error') && message.textContent.indexOf('vượt ' + MAX_CHARS) >= 0) setMessage('');
        });
        panel.append(heading, prompt, label, area, count, hint);
        panels.appendChild(panel);
        updateCount(step, area);
      });
    }

    function updateCount(step, area) {
      const count = document.getElementById('count-' + step.id);
      if (!count || !area) return;
      const len = String(area.value || '').trim().length;
      const min = step.minChars || 20;
      if (len > MAX_CHARS) {
        count.textContent = len + ' / tối đa ' + MAX_CHARS + ' ký tự — rút gọn trước khi lưu';
        count.classList.add('is-short');
        return;
      }
      count.textContent = len + ' / tối thiểu ' + min + ' ký tự';
      count.classList.toggle('is-short', len < min);
    }

    // Kiểm tra ngay khi gõ: ô quá dài thì báo tại chỗ, không chờ bấm Nộp bài.
    function fieldProblem(step, value) {
      const text = String(value === null || value === undefined ? '' : value);
      if (text.length > MAX_CHARS) {
        return 'Bước ' + (steps.findIndex((row) => row.id === step.id) + 1) + ' vượt ' + MAX_CHARS +
          ' ký tự (đang ' + text.length + '), rút gọn lại rồi mới lưu được.';
      }
      return '';
    }

    function railSync() {
      Array.from(rail.children).forEach((li, i) => {
        li.classList.toggle('is-done', Boolean(String(answers[steps[i].id] || '').trim()));
      });
    }

    function renderActions() {
      if (prevBtn) {
        prevBtn.disabled = index === 0;
      }
      if (nextBtn) {
        nextBtn.disabled = index === steps.length - 1;
        nextBtn.textContent = index === steps.length - 1 ? 'Bước cuối' : 'Tiếp theo →';
      }
      if (saveBtn) saveBtn.disabled = locked;
      if (submitBtn) {
        submitBtn.disabled = locked || closed;
        submitBtn.textContent = (locked && closed) ? 'Bài đã đóng'
          : (locked ? 'Đã nộp bài' : (closed ? 'Bài đã đóng' : (resubmit ? 'Nộp lại' : 'Nộp bài')));
      }
    }

    function render() {
      renderRail();
      renderPanels();
      renderActions();
    }

    function stepAt(i) {
      return panels.children[i];
    }

    function validateStep(i) {
      const step = steps[i];
      const value = String(answers[step.id] || '').trim();
      const min = step.minChars || 20;
      const problem = fieldProblem(step, answers[step.id]);
      if (problem) {
        setMessage(problem, 'error');
        const area = document.getElementById('answer-' + step.id);
        if (area) area.focus();
        return false;
      }
      if (value.length < min) {
        setMessage('Bước ' + (i + 1) + ' cần ít nhất ' + min + ' ký tự (hiện có ' + value.length + ').', 'error');
        const area = document.getElementById('answer-' + step.id);
        if (area) area.focus();
        return false;
      }
      return true;
    }

    function renderStatus(kind) {
      if (!statusSlot) return;
      statusSlot.textContent = '';
      const badge = document.createElement('span');
      badge.className = statusChip(kind);
      badge.textContent = (closed && kind === 'Bị trả lại') ? 'Bị trả lại · đã đóng' : (STATUS_LABELS[kind] || kind || 'Nháp');
      statusSlot.appendChild(badge);
    }

    function renderResult(submission) {
      if (!resultBox) return;
      resultBox.hidden = false;
      resultBox.textContent = '';
      const title = document.createElement('h3');
      title.className = 'result-title';
      const state = submission && submission.status ? submission.status : 'Nháp';
      if (state === 'Đã chấm') {
        title.textContent = 'Điểm: ' + submission.score + '/10';
        const feedback = document.createElement('p');
        feedback.className = 'result-text';
        feedback.textContent = 'Nhận xét của giảng viên: ' + (submission.feedback || 'Không có nhận xét thêm.');
        resultBox.append(title, feedback, renderSolution());
      } else if (state === 'Bị trả lại') {
        title.textContent = 'Bài bị trả lại';
        const feedback = document.createElement('p');
        feedback.className = 'result-text';
        feedback.textContent = 'Nhận xét: ' + (submission.feedback || 'Cần bổ sung.') +
          (closed ? ' Bài tập đã đóng nên không nộp lại được.' : ' Hãy sửa các bước bên trên rồi nộp lại.');
        resultBox.append(title, feedback);
      } else if (state === 'Đang chờ' || state === 'Chờ chấm') {
        title.textContent = 'Đã nộp · đang chờ giảng viên chấm';
        const note = document.createElement('p');
        note.className = 'result-text';
        note.textContent = 'Bài của bạn ở trạng thái "' + STATUS_LABELS[state] + '". Giảng viên có thể trả lại nếu cần bổ sung.';
        resultBox.append(title, note, renderRubric());
      } else {
        resultBox.hidden = true;
      }
    }

    function renderRubric() {
      if (!exercise.rubric || !exercise.rubric.length) return null;
      const wrap = document.createElement('div');
      wrap.className = 'rubric';
      const heading = document.createElement('p');
      heading.className = 'widget-title';
      heading.textContent = 'Tiêu chí chấm';
      const list = document.createElement('ul');
      exercise.rubric.forEach((item) => list.appendChild(Object.assign(document.createElement('li'), { textContent: item })));
      wrap.append(heading, list);
      return wrap;
    }

    function renderSolution() {
      const stepsSolved = exercise.solutionSteps || [];
      if (!stepsSolved.length) return null;
      const details = document.createElement('details');
      details.className = 'solution';
      const summary = document.createElement('summary');
      summary.textContent = 'Xem lời giải từng bước 1 → ' + stepsSolved.length;
      const list = document.createElement('ol');
      list.className = 'solution-list';
      stepsSolved.forEach((item) => list.appendChild(Object.assign(document.createElement('li'), { textContent: item })));
      details.append(summary, list);
      return details;
    }

    function filled() {
      return Object.keys(answers).filter((key) => String(answers[key] || '').trim()).length;
    }

    // Mốc 3: nháp lưu qua config.onSave (GreenLessonAPI.saveDraft -> GLStore) để màn 4/7 đọc lại được;
    // LocalStorage vẫn được ghi song song làm bản sao khi trình duyệt chặn kho hoặc chưa kịp ghi.
    async function saveDraft(showMessage) {
      const drafts = readDrafts();
      drafts[slotKey()] = { answers: answers, savedAt: new Date().toISOString(), step: index };
      const local = writeDrafts(drafts);
      renderStatus('Nháp');
      if (typeof config.onSave !== 'function') {
        if (showMessage) {
          setMessage(local ? 'Đã lưu nháp trên máy bạn (' + new Date().toLocaleTimeString('vi-VN') + ').'
            : 'Trình duyệt chặn bộ nhớ nên nháp chỉ giữ trong phiên hiện tại.', local ? 'success' : 'error');
        }
        return local;
      }
      try {
        const row = await config.onSave(answers, index);
        if (showMessage) {
          setMessage('Đã lưu nháp vào kho demo lúc ' + new Date().toLocaleTimeString('vi-VN') + ' (' +
            filled() + '/' + steps.length + ' ô có nội dung, ' + chars() + ' ký tự).', 'success');
        }
        return row;
      } catch (error) {
        if (showMessage) {
          setMessage(error && error.message ? error.message : 'Không lưu được nháp vào kho demo.', 'error');
        }
        return null;
      }
    }

    function chars() {
      return Object.keys(answers).reduce((sum, key) => sum + String(answers[key] || '').trim().length, 0);
    }

    // Nộp xong là nháp hết giá trị: GreenLessonAPI.submitExercise xoá bản ghi trong kho demo,
    // còn ở đây xoá bản sao LocalStorage để lần sau vào bài không khôi phục nội dung đã nộp.
    function clearLocalDraft() {
      const drafts = readDrafts();
      if (drafts[slotKey()]) {
        delete drafts[slotKey()];
        writeDrafts(drafts);
      }
    }

    function restore() {
      if (config.submission && config.submission.answers) {
        Object.assign(answers, config.submission.answers);
        if (config.submission.status === 'Đã chấm' || config.submission.status === 'Đang chờ' || config.submission.status === 'Chờ chấm') {
          locked = true;
        }
        resubmit = config.submission.status === 'Bị trả lại';
        renderStatus(config.submission.status);
        renderResult(config.submission);
        if (closed) locked = true;
        setMessage(
          closed
            ? 'Bài tập đã đóng nên không nộp lại được. Bạn vẫn xem nội dung đã gửi và nhận xét của giảng viên.'
            : (locked
              ? 'Bài đã nộp nên nội dung đang bị khóa. Nộp lại sẽ ghi đè bản trước.'
              : 'Bản nộp bị trả lại: sửa các bước rồi bấm "Nộp lại".'),
          'success'
        );
        return;
      }
      if (closed) {
        locked = true;
        renderStatus('Đã đóng');
        setMessage('Bài tập đã đóng nên không còn nhận bản nộp mới.', 'error');
        return;
      }
      const stored = config.draft && config.draft.answers
        ? { answers: config.draft.answers, savedAt: config.draft.updatedAt || config.draft.savedAt, step: config.draft.step, fromStore: true }
        : readDrafts()[slotKey()];
      if (stored && stored.answers) {
        Object.assign(answers, stored.answers);
        index = Math.min(steps.length - 1, stored.step || 0);
        renderStatus('Nháp');
        setMessage('Đã khôi phục bản nháp ' + (stored.fromStore ? 'trong kho demo' : 'trên máy bạn') +
          ' lưu lúc ' + new Date(stored.savedAt).toLocaleString('vi-VN') + '.', 'success');
      } else {
        renderStatus('Nháp');
      }
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (index === 0) return;
        setMessage('');
        index -= 1;
        render();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (!validateStep(index)) return;
        if (index < steps.length - 1) index += 1;
        render();
        saveDraft(false);
      });
    }
    if (saveBtn) saveBtn.addEventListener('click', () => saveDraft(true));

    if (submitBtn) {
      submitBtn.addEventListener('click', async () => {
        setMessage('');
        for (let i = 0; i < steps.length; i += 1) {
          if (!validateStep(i)) {
            index = i;
            render();
            return;
          }
        }
        submitBtn.disabled = true;
        submitBtn.setAttribute('aria-busy', 'true');
        submitBtn.textContent = 'Đang nộp…';
        try {
          const saved = await config.onSubmit(answers);
          locked = true;
          clearLocalDraft();
          render();
          renderStatus((saved && saved.status) || 'Đang chờ');
          renderResult(saved || { status: 'Đang chờ' });
          setMessage('Nộp bài lúc ' + new Date().toLocaleTimeString('vi-VN') + '. Trạng thái: Đang chờ chấm.', 'success');
        } catch (error) {
          submitBtn.disabled = false;
          submitBtn.removeAttribute('aria-busy');
          submitBtn.textContent = 'Nộp bài';
          setMessage(error && error.message ? error.message : 'Không nộp được bài, thử lại sau.', 'error');
        }
      });
    }

    restore();
    render();
    return {
      getAnswers: () => answers,
      filled: filled,
      goto(i) {
        index = Math.max(0, Math.min(steps.length - 1, i));
        render();
      },
      panel: stepAt,
      save: () => saveDraft(true),
      // Nạp nội dung một bản nháp đã lưu vào các ô (màn 7 dùng cho nút "Mở lại").
      load(next, at) {
        Object.keys(answers).forEach((key) => { delete answers[key]; });
        Object.assign(answers, next || {});
        index = Math.max(0, Math.min(steps.length - 1, Number(at) || 0));
        render();
      },
      unlock() {
        locked = false;
        render();
      },
    };
  }

  return { start, DRAFT_KEY };
})();

window.GreenLessonStepper = GreenLessonStepper;
