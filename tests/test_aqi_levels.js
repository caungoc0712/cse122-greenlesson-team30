// Chạy từ thư mục gốc bằng node --test tests/test_aqi_levels.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const db = require('../assets/data/db.json');

function loadApp() {
  const context = {
    URL,
    document: { currentScript: { src: pathToFileURL(path.join(root, 'js/api.js')).href } },
    GLStore: { load() {}, list(name) { return db[name]; } },
  };
  context.window = context;
  for (const file of ['js/api.js', 'js/modules/api-compat.js', 'js/modules/aqi.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
  }
  return context;
}

test('Trang chủ và dashboard dùng chung sáu mức AQI tại các giá trị biên', () => {
  const { GreenLessonAPI: api, GreenLessonAqi: aqi } = loadApp();
  const bands = [
    [0, 50, 'Tốt'], [51, 100, 'Trung bình'], [101, 150, 'Kém'],
    [151, 200, 'Xấu'], [201, 300, 'Rất xấu'], [301, 500, 'Nguy hại'],
  ];
  assert.equal(api.AQI_LEVELS, aqi.LEVELS);
  assert.equal(aqi.LEVELS.length, bands.length);
  for (const [min, max, label] of bands) {
    for (const value of [min, max]) {
      const level = api.classifyAqi(value);
      assert.equal(level.label, label);
      assert.equal(aqi.classify(value), level);
      assert.equal(aqi.rangeLabel(level), min + '–' + max);
    }
  }
  for (const invalid of [null, '', '  ', false, -1, NaN, Infinity]) {
    assert.equal(api.classifyAqi(invalid).key, 'unknown');
    assert.equal(aqi.classify(invalid), null);
  }
});

test('Bản tin có đủ sáu mức, trạm trống và cảnh báo theo thời điểm đo mới nhất', async () => {
  const { GreenLessonAPI: api } = loadApp();
  const rows = await api.getStationReadings();
  const levels = new Set(rows.map((row) => row.level.key));
  assert.deepEqual(levels, new Set(api.AQI_LEVELS.map((level) => level.key)));
  const stations = await api.getStations();
  assert.ok(stations.some((station) => station.status === 'Hoạt động' && !station.latest));
  for (const station of stations) {
    const latest = rows.filter((row) => row.sensorId === station.id).at(-1);
    if (latest) assert.equal(station.latest.level, api.classifyAqi(latest.aqi));
  }
});
