// node --test tests/test_chat_feedback.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '../js/modules/chat-feedback.js'), 'utf8');
const key = 'greenlesson-chat-feedback-v1';
const reply = { answerId: 'a1', text: 'Câu trả lời gốc', source: 'local' };

function load(values = new Map()) {
  const localStorage = {
    getItem(name) { return values.get(name) ?? null; },
    setItem(name, value) { values.set(name, value); },
  };
  return vm.runInNewContext(script + '\nGreenLessonChatFeedback;', { localStorage });
}

test('Đổi đánh giá thay lượt cũ, giữ bản gốc và không sửa lịch sử chat', () => {
  const values = new Map([['greenlesson-chat-history-v1', 'lịch sử']]);
  const app = load(values);
  app.saveFeedback(reply, 'accepted');
  app.saveFeedback(reply, 'edited', '  Nội dung đã sửa  ');
  const rows = load(values).readFeedback();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].correction, 'Nội dung đã sửa');
  assert.equal(rows[0].originalAnswer, reply.text);
  assert.equal(values.get('greenlesson-chat-history-v1'), 'lịch sử');
  const [rejected] = app.saveFeedback(reply, 'rejected', 'Bản nháp bị bỏ');
  assert.equal(rejected.decision, 'rejected');
  assert.equal(rejected.correction, '');
});

test('Bản sửa trống, giữ nguyên hoặc vượt giới hạn đều không được ghi', () => {
  const values = new Map();
  const app = load(values);
  for (const text of ['   ', ' ' + reply.text + ' ', 'x'.repeat(1201)]) {
    assert.throws(() => app.saveFeedback(reply, 'edited', text));
  }
  assert.equal(values.has(key), false);
  assert.equal(app.saveFeedback(reply, 'edited', 'x'.repeat(1200)).length, 1);
});

test('Cùng văn bản ở các lượt khác nhau có mã riêng, thống kê đúng nguồn', () => {
  const app = load();
  app.saveFeedback(reply, 'rejected');
  app.saveFeedback({ ...reply, answerId: 'a2', source: 'unknown' }, 'accepted');
  app.saveFeedback({ ...reply, answerId: 'a3', source: 'live' }, 'edited', 'Số liệu sửa');
  app.saveFeedback(reply, 'accepted');
  const rows = app.readFeedback();
  const counts = app.countBySource(rows);
  assert.equal(rows.length, 3);
  assert.equal(counts.get('local').accepted, 1);
  assert.equal(counts.get('local').rejected, 0);
  assert.equal(counts.get('unknown').accepted, 1);
  assert.equal(counts.get('live').edited, 1);
});

test('Bộ nhớ lỗi hoặc đầy không làm mất đánh giá cũ', () => {
  for (const raw of ['{', '{}', '[null]', '[{"answerId":"a1","decision":"khác"}]']) {
    const values = new Map([[key, raw]]);
    assert.throws(() => load(values).saveFeedback(reply, 'accepted'));
    assert.equal(values.get(key), raw);
  }
  const values = new Map();
  const app = load(values);
  app.saveFeedback(reply, 'accepted');
  values.set = () => { throw new Error('quota'); };
  assert.throws(() => app.saveFeedback(reply, 'rejected'), /quota/);
  assert.equal(app.readFeedback()[0].decision, 'accepted');
});

test('Đọc được đánh giá của nguồn cũ và cho phép tiếp tục đánh giá', () => {
  const values = new Map();
  const app = load(values);
  const [row] = app.saveFeedback(reply, 'accepted');
  values.set(key, JSON.stringify([{ ...row, source: 'previous-provider' }]));
  const saved = app.saveFeedback({ ...reply, answerId: 'a2' }, 'rejected');
  assert.equal(saved.length, 2);
  assert.equal(saved[0].source, 'unknown');
  assert.equal(saved[0].decision, 'accepted');
});
