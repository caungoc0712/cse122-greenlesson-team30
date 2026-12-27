// Chạy bằng node --test tests/test_teacher_store.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const seed = require('../assets/data/db.json');

function setup() {
  const saved = new Map();
  const storage = {
    getItem(key) { return saved.get(key) || null; },
    setItem(key, value) { saved.set(key, value); },
  };
  const context = {
    localStorage: storage,
    fetch: async () => ({ ok: true, json: async () => structuredClone(seed) }),
  };
  context.window = context;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/store.js'), 'utf8'), context);
  return { context, storage, store: context.GLStore };
}

test('Lỗi tải dữ liệu cho phép nạp lại mà không ghi kho rỗng', async () => {
  const { store, context, storage } = setup();
  const fetchSeed = context.fetch;
  context.fetch = async () => ({ ok: false });
  await assert.rejects(store.load({ strict: true }));
  assert.equal(storage.getItem(store.DB_KEY), null);
  context.fetch = fetchSeed;
  await store.load({ strict: true });
  assert.equal(store.list('sensors').length, seed.sensors.length);
});

test('Lưu trữ giữ nội dung bài, trạm cũ thiếu trạng thái và toàn bộ lịch sử đo', async () => {
  const { store, storage } = setup();
  await store.load();
  const lesson = store.find('lessonsFull', 'l1');
  const readings = JSON.stringify(store.list('readings'));
  const sensor = { ...store.find('sensors', 's1') };
  delete sensor.status;
  store.replace('sensors', [sensor]);
  const writes = [];
  storage.setItem = (key, value) => writes.push(JSON.parse(value));
  store.transaction(() => {
    store.archive('lessons', lesson.id);
    store.archive('lessonsFull', lesson.id);
    store.archive('sensors', sensor.id);
  });
  assert.equal(writes.length, 1);
  for (const key of ['lessons', 'lessonsFull']) {
    assert.equal(writes[0][key].find((item) => item.id === lesson.id).status, 'Lưu trữ');
  }
  assert.deepEqual(writes[0].lessonsFull.find((item) => item.id === lesson.id).body, Array.from(lesson.body));
  assert.equal(writes[0].sensors[0].status, 'Lưu trữ');
  assert.equal(JSON.stringify(writes[0].readings), readings);
});

test('Hết dung lượng thì hoàn tác cả trạm lẫn cấu hình, cho phép lưu lại', async () => {
  const { store, storage } = setup();
  await store.load();
  const before = storage.getItem(store.DB_KEY);
  const save = storage.setItem;
  storage.setItem = () => { throw new Error('quota'); };
  const write = () => {
    store.archive('sensors', 's1');
    store.replace('stationConfig', { ...store.list('stationConfig'), s1: { active: false } });
  };
  assert.throws(() => store.transaction(write), /quota/);
  assert.equal(storage.getItem(store.DB_KEY), before);
  assert.equal(store.find('sensors', 's1').status, 'Hoạt động');
  assert.equal(store.list('stationConfig').s1.active, true);
  storage.setItem = save;
  store.transaction(write);
  const after = JSON.parse(storage.getItem(store.DB_KEY));
  assert.equal(after.sensors.find((s) => s.id === 's1').status, 'Lưu trữ');
  assert.equal(after.stationConfig.s1.active, false);
});
