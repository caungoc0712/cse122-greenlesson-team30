// Các màn sinh viên và bản tin trạm dùng chung dữ liệu GLStore từ db.json.
// API dữ liệu thô trong js/api.js có kho lưu trữ riêng.
const GreenLessonApiCompat = (() => {
  const api = window.GreenLessonAPI || {};
  const store = window.GLStore;

  if (!store) {
    api.getStations = api.getStationReadings = function () {
      return Promise.reject(new Error('Thiếu js/store.js để chạy dữ liệu demo.'));
    };
    window.GreenLessonAPI = api;
    return null;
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
    s7: { area: 'Nội thành', zone: 'Nội thành' },
  };

  // Bài tập trong db.json chưa có hạn nộp nên tạm tính theo mốc demo để màn 4/7 hiển thị danh sách sắp hạn.
  const FALLBACK_DUE = ['2026-12-12T23:59:00+07:00', '2026-12-20T23:59:00+07:00'];

  function readingAqi(value) {
    const level = api.classifyAqi(value);
    return { aqi: level.key === 'unknown' ? null : Math.round(value), level };
  }

  async function getStations() {
    const s = await db();
    const readings = s.list('readings');
    const config = s.list('stationConfig') || {};
    return s.list('sensors').map(function (sensor) {
      const settings = config[sensor.id] || {};
      const meta = SENSOR_META[sensor.id] || {};
      const mine = readings.filter(function (r) { return r.sensorId === sensor.id; });
      const latest = mine.reduce(function (best, row) {
        if (!best || new Date(row.time || row.recordedAt) > new Date(best.time || best.recordedAt)) return row;
        return best;
      }, null);
      return {
        id: sensor.id,
        name: sensor.name,
        location: sensor.location,
        area: settings.zone || sensor.area || sensor.zone || meta.area || 'Nội thành',
        params: sensor.params || meta.params || ['AQI', 'PM2.5'],
        status: sensor.status || 'Hoạt động',
        active: sensor.status !== 'Lưu trữ' && settings.active !== false,
        count: mine.length,
        latest: latest ? { ...readingAqi(latest.aqi), time: latest.time || latest.recordedAt } : null,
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
    const rows = s.list('readings').filter(function (row) {
      return !opts.sensorId || row.sensorId === opts.sensorId;
    }).map(function (row) {
      const station = byId[row.sensorId] || { name: 'Trạm ẩn', area: '—', location: 'Việt Nam' };
      return {
        ...row,
        sensor: station.name,
        location: station.location,
        area: station.area,
        time: row.time || row.recordedAt,
        ...readingAqi(row.aqi),
        pm25: num(row.pm25),
        cod: num(row.cod),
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
    const body = lesson.body || toList(lesson.content);
    const outline = lesson.outline || [];
    const sections = body.map(function (text, i) {
      const hasAqiTable = lesson.id === 'l1' && i === 1;
      return {
        id: lesson.id + '-' + (i + 1),
        hasAqiTable,
        heading: outline[i] || ('Mục ' + (i + 1)),
        body: hasAqiTable ? 'Đối chiếu chỉ số với các khoảng dưới đây để đọc mức chất lượng không khí.' : text,
        list: [],
      };
    });
    return {
      id: lesson.id,
      title: lesson.title,
      topic: lesson.topic,
      minutes: lesson.minutes,
      status: lesson.status,
      summary: lesson.summary || (body[0] ? String(body[0]).slice(0, 150) + '…' : ''),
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

  // Lấy trạng thái xuất bản từ danh sách CRUD, bổ sung nội dung tương tác nếu có.
  async function getPublishedLessons() {
    const s = await db();
    return s.list('lessons')
      .filter(function (lesson) { return lesson.status === 'Đã xuất bản'; })
      .map(function (lesson) {
        return shapeLesson({ ...s.find('lessonsFull', lesson.id), ...lesson });
      });
  }

  /* ---------- bài tập + bản nộp (màn 4, 7) ---------- */

  // js/modules/stepper.js đọc step.id / step.title / step.prompt / step.hint / step.minChars.
  function shapeSteps(exerciseId, steps) {
    return (steps || []).map(function (step, i) {
      return {
        id: step.id || step.key || (exerciseId + '-s' + (i + 1)),
        title: step.title || step.label || ('Bước ' + (i + 1)),
        prompt: typeof step === 'string' ? step : step.prompt || step.detail || '',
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
        steps: shapeSteps(row.id, row.steps || extra.steps || []),
        // js/modules/stepper.js đọc exercise.solutionSteps cho phần lời giải từng bước.
        solution: toList(row.solutionSteps || extra.solution || row.solution || []),
        solutionSteps: toList(row.solutionSteps || extra.solution || row.solution || []),
      };
    });
    if (opts.status) return rows.filter(function (row) { return row.status === opts.status; });
    return opts.includeClosed ? rows : rows.filter(function (row) { return row.status !== 'Đã đóng'; });
  }

  async function getExercise(id) {
    const rows = await getExercises({ includeClosed: true });
    const hit = rows.filter(function (row) { return row.id === id; })[0];
    if (hit) return hit;
    if (rows[0]) return rows[0];
    throw new Error('Chưa có bài tập nào đang mở.');
  }

  async function getSubmissions(options) {
    const userId = options && typeof options === 'object' ? options.userId : options;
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
    getAreas: getAreas,
    getStations: getStations,
    validateReading: validateReading,
    getStationReadings: getReadings,
    createStationReading: createReading,
    updateReading: updateReading,
    getPublishedLessons,
    getExercises: getExercises,
    getExercise: getExercise,
    getSubmissions: getSubmissions,
    getSubmission: getSubmission,
    submitExercise: submitExercise,
    getSimSetup: getSimSetup,
    resetLocalData: resetLocalData,
  };

  Object.keys(SHIM).forEach(function (key) {
    if (typeof api[key] !== 'function') api[key] = SHIM[key];
  });

  window.GreenLessonAPI = api;
  return { applied: Object.keys(SHIM), shapeSteps };
})();

window.GreenLessonApiCompat = GreenLessonApiCompat;
