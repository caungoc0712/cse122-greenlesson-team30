// Cầu nối tạm cho 7 màn SV1 trên nhánh demo.
// Lý do: js/api.js của nhánh demo (bản có Open-Meteo + chatbot) chỉ export
// { getAirQuality, getNews, getTips, classifyAqi, login, register }, trong khi các màn
// SV1 (student-dashboard / sensor / lesson / exercise / sim, visitor news / guide) gọi
// getStations, getReadings, createReading, updateReading, validateReading, getAreas,
// getLessons, getLesson, getExercises, getExercise, getSubmissions, submitExercise,
// getSimSetup, resetLocalData — những hàm chỉ tồn tại ở js/api.js nhánh
// origin/feature/sv1-student-screens. Vì không được sửa js/api.js nên module này bổ sung
// phần còn thiếu vào window.GreenLessonAPI (không ghi đè hàm đã có), đọc/ghi qua GLStore
// (assets/data/db.json -> LocalStorage). Khi API SV1 được merge thật thì xoá file này.
const GreenLessonApiCompat = (() => {
  const api = window.GreenLessonAPI || {};
  const store = window.GLStore;

  if (!store) {
    api.getStations = api.getReadings = function () {
      return Promise.reject(new Error('Thiếu js/store.js để chạy dữ liệu demo.'));
    };
    window.GreenLessonAPI = api;
    return null;
  }

  const LEVELS = [
    [50, 'Tốt', 'tot'],
    [100, 'Trung bình', 'tb'],
    [150, 'Không tốt cho nhóm nhạy cảm', 'kem'],
    [200, 'Không tốt', 'xau'],
    [300, 'Rất không tốt', 'ratxau'],
    [Infinity, 'Nguy hại', 'nguyhai'],
  ];

  // Bảng màu/tên rút gọn khớp css/style.css (.badge-tot/.badge-kem/...) dùng cho bản tin SV1.
  const BANDS = [
    { max: 50, label: 'Tốt', key: 'tot' },
    { max: 100, label: 'Trung bình', key: 'tb' },
    { max: 150, label: 'Kém', key: 'kem' },
    { max: 200, label: 'Xấu', key: 'xau' },
    { max: 500, label: 'Nguy hại', key: 'nguyhai' },
  ];

  function classify(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return { label: 'Không xác định', key: 'tb' };
    return LEVELS.filter((row) => n <= row[0]).map((row) => ({ label: row[1], key: row[2] }))[0]
      || { label: 'Nguy hại', key: 'nguyhai' };
  }

  function bandOf(value) {
    const n = Number(value) || 0;
    return BANDS.filter((band) => n <= band.max)[0] || BANDS[BANDS.length - 1];
  }

  function num(value) {
    if (value === '' || value === null || value === undefined) return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function delay(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms || 120); });
  }

  // db.json lưu rubric/lời giải dạng chuỗi ngắn; stepper.js và exercise-page.js mong đợi mảng.
  function toList(value) {
    if (Array.isArray(value)) return value;
    const text = String(value || '').trim();
    if (!text) return [];
    return text.split(/[·\n]/).map(function (part) { return part.trim(); }).filter(Boolean);
  }

  async function db() {
    await store.load();
    return store;
  }

  /* ---------- trạm + số liệu (màn 4, 6, 2) ---------- */

  // db.json của nhánh demo chỉ có id/name/location/status -> bổ sung vùng tham khảo để màn lọc khu vực chạy được.
  const SENSOR_META = {
    s1: { area: 'Nội thành', zone: 'Nội thành', params: ['AQI', 'PM2.5', 'COD'] },
    s2: { area: 'Cảng biển', zone: 'Cảng', params: ['AQI', 'PM2.5'] },
    s3: { area: 'Ven biển', zone: 'Ven biển', params: ['AQI', 'PM2.5'] },
    s4: { area: 'Nội thành', zone: 'Nội thành', params: ['AQI', 'PM2.5', 'COD'] },
    s5: { area: 'Nông thôn', zone: 'Nông thôn', params: ['AQI', 'COD'] },
  };

  // Bài tập trong db.json chưa có hạn nộp nên tạm tính theo mốc demo để màn 4/7 hiển thị danh sách sắp hạn.
  const FALLBACK_DUE = ['2026-12-12T23:59:00+07:00', '2026-12-20T23:59:00+07:00'];

  async function getStations() {
    const s = await db();
    const readings = s.list('readings');
    return s.list('sensors').map(function (sensor) {
      const meta = SENSOR_META[sensor.id] || {};
      const mine = readings.filter(function (r) { return r.sensorId === sensor.id; });
      const latest = mine.length ? mine[mine.length - 1] : null;
      return {
        id: sensor.id,
        name: sensor.name,
        location: sensor.location,
        area: sensor.area || sensor.zone || meta.area || 'Nội thành',
        params: sensor.params || meta.params || ['AQI', 'PM2.5'],
        status: sensor.status || 'Hoạt động',
        count: mine.length,
        latest: latest ? { aqi: latest.aqi, time: latest.time || latest.recordedAt } : null,
      };
    });
  }

  async function getAreas() {
    const rows = await getStations();
    return Array.from(new Set(rows.map(function (row) { return row.area; }))).sort();
  }

  async function getReadings(options) {
    const opts = options || {};
    const s = await db();
    const stations = await getStations();
    const byId = {};
    stations.forEach(function (item) { byId[item.id] = item; });
    const rows = s.list('readings').map(function (row) {
      const station = byId[row.sensorId] || { name: 'Trạm ẩn', area: '—', location: 'Việt Nam' };
      const level = bandOf(row.aqi);
      return {
        id: row.id,
        sensorId: row.sensorId,
        sensor: station.name,
        location: station.location,
        area: station.area,
        time: row.time || row.recordedAt,
        aqi: num(row.aqi) === null ? 0 : Math.round(num(row.aqi)),
        pm25: num(row.pm25),
        cod: num(row.cod),
        level: level,
        source: row.source || 'demo',
      };
    });
    rows.sort(function (a, b) { return new Date(a.time) - new Date(b.time); });
    return opts.order === 'desc' ? rows.slice().reverse() : rows;
  }

  function validateReading(payload) {
    const data = payload || {};
    const errors = {};
    if (!data.sensorId) errors.sensorId = 'Chọn trạm đo.';
    if (!data.time) errors.time = 'Chọn thời gian đo.';
    const aqi = num(data.aqi);
    if (aqi === null || aqi < 0 || aqi > 500) errors.aqi = 'AQI phải trong khoảng 0–500.';
    const pm = num(data.pm25);
    if (data.pm25 !== '' && data.pm25 != null && (pm === null || pm < 0)) errors.pm25 = 'PM2.5 không âm.';
    const cod = num(data.cod);
    if (data.cod !== '' && data.cod != null && (cod === null || cod < 0 || cod > 200)) errors.cod = 'COD từ 0 đến 200 mg/L.';
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  // Siết quyền ngay ở tầng dữ liệu: dựng lại form bằng DevTools hay gọi thẳng API vẫn không ghi được.
  function assertReadingWriter() {
    const session = window.GLShell && window.GLShell.user ? window.GLShell.user() : null;
    if (!session) throw new Error('Chưa đăng nhập nên không lưu được số liệu.');
    if (session.role !== 'teacher' && session.role !== 'admin') {
      throw new Error('Chỉ giảng viên hoặc quản trị viên được nhập số liệu cảm biến.');
    }
  }

  async function createReading(payload) {
    assertReadingWriter();
    const check = validateReading(payload);
    if (!check.ok) throw new Error('Dữ liệu chưa hợp lệ.');
    const s = await db();
    const created = s.create('readings', {
      sensorId: payload.sensorId,
      time: new Date(payload.time).toISOString(),
      recordedAt: new Date(payload.time).toISOString(),
      aqi: Math.round(num(payload.aqi)),
      pm25: num(payload.pm25),
      cod: num(payload.cod),
      createdBy: payload.createdBy || 'u3',
      source: 'thủ công',
    });
    return (await getReadings()).filter(function (row) { return row.id === created.id; })[0];
  }

  async function updateReading(id, patch) {
    assertReadingWriter();
    const s = await db();
    const next = {
      aqi: Math.round(num(patch.aqi)),
      pm25: num(patch.pm25),
      cod: num(patch.cod),
      updatedAt: new Date().toISOString(),
    };
    if (patch.time) {
      next.time = new Date(patch.time).toISOString();
      next.recordedAt = next.time;
    }
    s.update('readings', id, next);
    return (await getReadings()).filter(function (row) { return row.id === id; })[0];
  }

  /* ---------- bài giảng (màn 4, 5) ---------- */

  function shapeLesson(lesson) {
    const body = lesson.body || [];
    const outline = lesson.outline || [];
    const sections = body.map(function (text, i) {
      return {
        id: (lesson.id || 'l') + '-' + (i + 1),
        heading: outline[i] || ('Mục ' + (i + 1)),
        body: text,
        list: [],
      };
    });
    return {
      id: lesson.id,
      title: lesson.title,
      topic: lesson.topic,
      minutes: lesson.minutes,
      status: lesson.status,
      summary: body[0] ? String(body[0]).slice(0, 150) + '…' : '',
      authorId: lesson.authorId || 'teacher-02',
      updatedAt: lesson.updatedAt || lesson.publishedAt || '2026-12-01T08:00:00+07:00',
      sections: sections,
      quiz: (lesson.quiz || []).map(function (q, i) {
        return {
          id: (lesson.id || 'l') + 'q' + (i + 1),
          question: q.q,
          options: q.options,
          correctIndex: q.answer,
          explanation: q.explain,
        };
      }),
    };
  }

  // js/api.js của SV1 quy ước: danh sách bài trả sections = số mục, chi tiết trả sections = mảng nội dung.
  async function getLessons() {
    const s = await db();
    return s.list('lessonsFull')
      .filter(function (l) { return l.status !== 'Nháp'; })
      .map(shapeLesson)
      .map(function (lesson) { return Object.assign({}, lesson, { sections: lesson.sections.length }); });
  }

  async function getLesson(id) {
    const s = await db();
    const row = s.list('lessonsFull').filter(function (l) { return l.id === id; })[0];
    if (row) return shapeLesson(row);
    const first = s.list('lessonsFull').filter(function (l) { return l.status !== 'Nháp'; })[0];
    if (first) return shapeLesson(first);
    throw new Error('Không tìm thấy bài giảng này.');
  }

  /* ---------- bài tập + bản nộp (màn 4, 7) ---------- */

  // js/modules/stepper.js đọc step.id / step.title / step.prompt / step.hint / step.minChars.
  function shapeSteps(exerciseId, steps) {
    return (steps || []).map(function (step, i) {
      return {
        id: step.id || step.key || (exerciseId + '-s' + (i + 1)),
        title: step.title || step.label || ('Bước ' + (i + 1)),
        prompt: step.prompt || step.detail || '',
        hint: step.hint || '',
        minChars: step.minChars || 20,
      };
    });
  }

  async function getExercises(options) {
    const opts = options || {};
    const s = await db();
    const open = s.list('exercises');
    const full = s.list('exercisesFull');
    const rows = open.map(function (row, index) {
      const extra = full.filter(function (item) { return item.id === row.id; })[0] || {};
      return {
        id: row.id,
        title: row.title,
        summary: row.summary || '',
        scenario: row.scenario || row.summary || '',
        dueAt: row.dueAt || row.due || FALLBACK_DUE[index % FALLBACK_DUE.length],
        status: row.status || 'Đang mở',
        rubric: toList(row.rubric || extra.rubric || []),
        steps: shapeSteps(row.id, extra.steps || row.steps || []),
        // js/modules/stepper.js đọc exercise.solutionSteps cho phần lời giải từng bước.
        solution: toList(extra.solution || row.solution || []),
        solutionSteps: toList(extra.solution || row.solution || []),
      };
    });
    return opts.includeClosed ? rows : rows.filter(function (row) { return row.status !== 'Đã đóng'; });
  }

  async function getExercise(id) {
    const rows = await getExercises({ includeClosed: true });
    const hit = rows.filter(function (row) { return row.id === id; })[0];
    if (hit) return hit;
    if (rows[0]) return rows[0];
    throw new Error('Chưa có bài tập nào đang mở.');
  }

  async function getSubmissions(userId) {
    const s = await db();
    return s.list('submissions').filter(function (row) { return !userId || row.userId === userId; });
  }

  async function getSubmission(userId, exerciseId) {
    const rows = await getSubmissions(userId);
    return rows.filter(function (row) { return row.exerciseId === exerciseId; })[0] || null;
  }

  // 'Chờ chấm' khớp với db.json và bộ lọc màn 12/09 của giảng viên (js/api.js nhánh SV1 ghi 'Đang chờ' nên bài nộp mới không hiện trong hàng đợi).
  async function submitExercise(payload) {
    const s = await db();
    const existing = await getSubmission(payload.userId, payload.exerciseId);
    const stamp = new Date().toISOString();
    if (existing) {
      return s.update('submissions', existing.id, {
        answers: payload.answers,
        status: 'Chờ chấm',
        submittedAt: stamp,
      });
    }
    return s.create('submissions', {
      userId: payload.userId,
      exerciseId: payload.exerciseId,
      answers: payload.answers,
      status: 'Chờ chấm',
      score: null,
      feedback: '',
      submittedAt: stamp,
    });
  }

  /* ---------- mô phỏng tái chế (màn 8) ---------- */

  async function getSimSetup() {
    const s = await db();
    const tips = s.list('recycleTips');
    const bins = [
      { id: 'organic', label: 'Hữu cơ', hint: 'Thức ăn thừa, lá cây, giấy vụn thực phẩm' },
      { id: 'recycle', label: 'Tái chế', hint: 'Nhựa PET, giấy sạch, kim loại, thủy tinh' },
      { id: 'hazard', label: 'Nguy hại', hint: 'Pin, bóng đèn, thuốc hết hạn, sơn' },
    ];
    const MAP = [
      [/hữu cơ|thực phẩm|cơm|rau|lá/i, 'organic'],
      [/nguy hại|pin|đèn|thuốc|sơn/i, 'hazard'],
    ];
    const items = tips.slice(0, 8).map(function (tip, i) {
      const name = tip.wasteType || tip.title || ('Món ' + (i + 1));
      let bin = 'recycle';
      MAP.forEach(function (rule) { if (rule[0].test(name)) bin = rule[1]; });
      return {
        id: 'sim-' + (tip.id || i + 1),
        label: name,
        bin: bin,
        why: tip.process || tip.summary || 'Phân loại theo thành phần và nơi xử lý cuối cùng.',
      };
    });
    return { bins: bins, items: items };
  }

  function resetLocalData() {
    try {
      localStorage.removeItem(store.DB_KEY);
      localStorage.removeItem('greenlesson-exercise-draft-v1');
      localStorage.removeItem('greenlesson-recycle-sim-v1');
    } catch (error) {
      // Bỏ qua khi trình duyệt chặn localStorage.
    }
    return store.reset();
  }

  const SHIM = {
    AQI_LEVELS: LEVELS,
    getAreas: getAreas,
    getStations: getStations,
    getReadings: getReadings,
    validateReading: validateReading,
    createReading: createReading,
    updateReading: updateReading,
    getLessons: getLessons,
    getLesson: getLesson,
    getExercises: getExercises,
    getExercise: getExercise,
    getSubmissions: getSubmissions,
    getSubmission: getSubmission,
    submitExercise: submitExercise,
    getSimSetup: getSimSetup,
    resetLocalData: resetLocalData,
    classifyAqi: api.classifyAqi || classify,
  };

  Object.keys(SHIM).forEach(function (key) {
    if (typeof api[key] !== 'function') api[key] = SHIM[key];
  });

  window.GreenLessonAPI = api;
  return { applied: Object.keys(SHIM) };
})();

window.GreenLessonApiCompat = GreenLessonApiCompat;
