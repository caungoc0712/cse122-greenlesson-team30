const GreenLessonAPI = (() => {
  const REMOTE_BASE = 'http://localhost:3000';
  const CACHE_KEY = 'greenlesson-db-v1';
  const LOCAL_USERS_KEY = 'greenlesson-registered-users';
  // Bản ghi tạo/cập nhật khi chạy tĩnh (không có json-server) — xem README.
  const LOCAL_ROWS_KEY = 'greenlesson-local-rows-v1';
  const LOCAL_PATCH_KEY = 'greenlesson-local-patches-v1';
  const SITE_ROOT = (() => {
    const script = document.currentScript;
    if (script && script.src) return new URL('..', script.src).href;
    return new URL(location.pathname.replace(/\/pages\/[^/]*$/, '/'), location.origin).href;
  })();
  const DB_URL = new URL('assets/data/db.json', SITE_ROOT).href;
  const AQI_LEVELS = [
    [50, 'Tốt', 'tot'],
    [100, 'Trung bình', 'tb'],
    [150, 'Kém', 'kem'],
    [200, 'Xấu', 'xau'],
    [Infinity, 'Nguy hại', 'nguyhai'],
  ];

  let mode = null;
  let localDb = null;

  function classifyAqi(value) {
    const n = Number(value);
    for (const level of AQI_LEVELS) {
      if (n <= level[0]) return { label: level[1], key: level[2] };
    }
    return { label: 'Không xác định', key: 'tb' };
  }

  function readStore(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || '{}') || {};
    } catch (error) {
      return {};
    }
  }

  function saveStore(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      // Trình duyệt chặn localStorage: dữ liệu vẫn dùng được trong phiên hiện tại.
      return false;
    }
  }

  async function probeRemote() {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 700);
      const res = await fetch(REMOTE_BASE + '/sensors', { signal: controller.signal });
      clearTimeout(timer);
      return res.ok;
    } catch (error) {
      return false;
    }
  }

  async function loadLocalDb() {
    if (localDb) return localDb;
    try {
      const res = await fetch(DB_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('Không đọc được db.json');
      const db = await res.json();
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(db));
      } catch (storageError) {
        // Dữ liệu vẫn dùng được khi trình duyệt chặn localStorage.
      }
      localDb = db;
      return db;
    } catch (error) {
      let raw = null;
      try {
        raw = localStorage.getItem(CACHE_KEY);
      } catch (storageError) {
        // Không có bộ nhớ đệm khả dụng.
      }
      if (raw) {
        localDb = JSON.parse(raw);
        return localDb;
      }
      throw error;
    }
  }

  // Gộp bản ghi do người dùng tạo/sửa trên máy (json-server không chạy).
  function applyLocalWrites(name, rows) {
    const created = readStore(LOCAL_ROWS_KEY)[name] || [];
    const patches = readStore(LOCAL_PATCH_KEY)[name] || {};
    const patch = (row) => (patches[row.id] ? Object.assign({}, row, patches[row.id]) : row);
    const known = new Set(rows.map((row) => row.id));
    const merged = rows.map(patch);
    return merged.concat(created.filter((row) => !known.has(row.id)).map(patch));
  }

  async function collection(name) {
    if (!mode) mode = (await probeRemote()) ? 'remote' : 'local';
    if (mode === 'remote') {
      const res = await fetch(REMOTE_BASE + '/' + name);
      if (!res.ok) throw new Error('Máy chủ dữ liệu trả lỗi');
      return applyLocalWrites(name, await res.json());
    }
    const db = await loadLocalDb();
    return applyLocalWrites(name, db[name] || []);
  }

  async function postItem(name, item) {
    if (!mode) mode = (await probeRemote()) ? 'remote' : 'local';
    if (mode === 'remote') {
      const res = await fetch(REMOTE_BASE + '/' + name, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
      if (!res.ok) throw new Error('Máy chủ không nhận dữ liệu mới.');
      return res.json();
    }
    const created = readStore(LOCAL_ROWS_KEY);
    created[name] = created[name] || [];
    created[name].push(item);
    saveStore(LOCAL_ROWS_KEY, created);
    try {
      const db = await loadLocalDb();
      db[name] = (db[name] || []).concat([item]);
    } catch (error) {
      // Đã lưu ở LOCAL_ROWS_KEY nên lần tải trang sau vẫn thấy bản ghi.
    }
    return item;
  }

  async function patchItem(name, id, patch) {
    if (!mode) mode = (await probeRemote()) ? 'remote' : 'local';
    if (mode === 'remote') {
      const res = await fetch(REMOTE_BASE + '/' + name + '/' + id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error('Máy chủ không cập nhật được bản ghi.');
      return res.json();
    }
    const patches = readStore(LOCAL_PATCH_KEY);
    patches[name] = patches[name] || {};
    patches[name][id] = Object.assign({}, patches[name][id], patch);
    saveStore(LOCAL_PATCH_KEY, patches);
    try {
      const db = await loadLocalDb();
      db[name] = (db[name] || []).map((row) => (row.id === id ? Object.assign({}, row, patch) : row));
    } catch (error) {
      // Đã ghi bộ đệm PATCH ở máy người dùng.
    }
    return Object.assign({ id: id }, patch);
  }

  /* --------------------------------- Cảm biến --------------------------------- */

  // Một bản ghi luôn có cả time (đề cương) và recordedAt (tương thích js/main.js).
  function normalizeReading(reading, sensor) {
    const stamp = reading.time || reading.recordedAt;
    return {
      id: reading.id,
      sensorId: reading.sensorId,
      sensor: sensor ? sensor.name : reading.sensorId,
      location: sensor ? sensor.location : '',
      area: sensor ? sensor.area || 'Chưa rõ' : 'Chưa rõ',
      time: stamp,
      recordedAt: stamp,
      aqi: Number(reading.aqi),
      pm25: reading.pm25 === null || reading.pm25 === undefined ? null : Number(reading.pm25),
      cod: reading.cod === null || reading.cod === undefined ? null : Number(reading.cod),
      level: classifyAqi(reading.aqi),
    };
  }

  async function getStations() {
    const data = await Promise.all([collection('sensors'), collection('readings')]);
    const readings = data[1];
    return data[0].map((sensor) => {
      const rows = readings
        .filter((reading) => reading.sensorId === sensor.id)
        .sort((a, b) => new Date(a.time || a.recordedAt) - new Date(b.time || b.recordedAt));
      const latest = rows.length ? normalizeReading(rows[rows.length - 1], sensor) : null;
      return {
        id: sensor.id,
        name: sensor.name,
        location: sensor.location,
        area: sensor.area || 'Chưa rõ',
        params: sensor.params || ['AQI'],
        status: sensor.status,
        count: rows.length,
        latest: latest,
      };
    });
  }

  async function getAreas() {
    const sensors = await collection('sensors');
    const areas = new Set(sensors.map((sensor) => sensor.area || 'Chưa rõ'));
    return Array.from(areas).sort();
  }

  // Lọc theo trạm, khu vực và khoảng thời gian (mặc định: toàn bộ chuỗi).
  async function getReadings(options) {
    const opts = options || {};
    const data = await Promise.all([collection('sensors'), collection('readings')]);
    const byId = new Map(data[0].map((sensor) => [sensor.id, sensor]));
    let rows = data[1].map((reading) => normalizeReading(reading, byId.get(reading.sensorId)));
    if (opts.sensorId && opts.sensorId !== 'all') {
      rows = rows.filter((row) => row.sensorId === opts.sensorId);
    }
    if (opts.area && opts.area !== 'all') {
      rows = rows.filter((row) => row.area === opts.area);
    }
    if (opts.from) {
      const from = new Date(opts.from).getTime();
      rows = rows.filter((row) => new Date(row.time).getTime() >= from);
    }
    if (opts.to) {
      const to = new Date(opts.to).getTime();
      rows = rows.filter((row) => new Date(row.time).getTime() <= to);
    }
    rows.sort((a, b) => new Date(a.time) - new Date(b.time));
    if (opts.order === 'desc') rows.reverse();
    if (opts.limit) rows = rows.slice(0, opts.limit);
    return rows;
  }

  const READING_RULES = {
    aqi: { min: 0, max: 500, label: 'AQI' },
    pm25: { min: 0, max: 500, label: 'PM2.5' },
    cod: { min: 0, max: 200, label: 'COD' },
  };

  // Kiểm tra dữ liệu nhập: bắt buộc AQI, khoảng 0–500, chỉ số khác không âm.
  function validateReading(payload) {
    const errors = {};
    const stationId = String(payload.sensorId || '');
    if (!stationId) errors.sensorId = 'Chọn trạm đo.';
    const time = String(payload.time || '');
    if (!time || Number.isNaN(new Date(time).getTime())) errors.time = 'Thời gian đo không hợp lệ.';
    for (const field of Object.keys(READING_RULES)) {
      const rule = READING_RULES[field];
      const raw = payload[field];
      if (raw === '' || raw === null || raw === undefined) {
        if (field === 'aqi') errors[field] = rule.label + ' là bắt buộc.';
        continue;
      }
      const value = Number(raw);
      if (!Number.isFinite(value)) errors[field] = rule.label + ' phải là số.';
      else if (value < rule.min) errors[field] = rule.label + ' cần ≥ ' + rule.min + '.';
      else if (value > rule.max) errors[field] = rule.label + ' cần ≤ ' + rule.max + '.';
    }
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  async function createReading(payload) {
    const check = validateReading(payload);
    if (!check.ok) {
      const error = new Error('Dữ liệu đầu vào chưa hợp lệ.');
      error.fields = check.errors;
      throw error;
    }
    const item = {
      id: 'r' + Date.now(),
      sensorId: String(payload.sensorId),
      time: new Date(payload.time).toISOString(),
      aqi: Number(payload.aqi),
      pm25: payload.pm25 === '' || payload.pm25 === null || payload.pm25 === undefined ? null : Number(payload.pm25),
      cod: payload.cod === '' || payload.cod === null || payload.cod === undefined ? null : Number(payload.cod),
      createdBy: payload.createdBy || null,
    };
    const saved = await postItem('readings', item);
    const sensors = await collection('sensors');
    const sensor = sensors.find((row) => row.id === item.sensorId) || {
      id: item.sensorId,
      name: payload.sensorName || item.sensorId,
      location: payload.sensorLocation || '',
      area: payload.sensorArea || 'Chưa rõ',
    };
    return normalizeReading(saved, sensor);
  }

  async function updateReading(id, patch) {
    const clean = {};
    if (patch.aqi !== undefined) clean.aqi = Number(patch.aqi);
    if (patch.pm25 !== undefined) clean.pm25 = Number(patch.pm25);
    if (patch.cod !== undefined) clean.cod = Number(patch.cod);
    if (patch.time !== undefined) clean.time = patch.time;
    const saved = await patchItem('readings', id, clean);
    const stations = await getStations();
    const station = stations.find((item) => item.id === (patch.sensorId || saved.sensorId)) || null;
    return normalizeReading(Object.assign({ sensorId: station ? station.id : null }, patch, saved), station);
  }

  /* -------------------------------- Bản tin --------------------------------- */

  // Mặc định giữ nguyên hành vi cũ: mỗi trạm một bản tin mới nhất.
  async function getNews(options) {
    const opts = options || {};
    const rows = await getReadings({
      sensorId: opts.sensorId,
      area: opts.area,
      from: opts.from,
      to: opts.to,
      order: 'desc',
    });
    let items = rows;
    if (!opts.history) {
      const seen = new Set();
      items = rows.filter((row) => {
        if (seen.has(row.sensorId)) return false;
        seen.add(row.sensorId);
        return true;
      });
    }
    if (opts.level && opts.level !== 'all') items = items.filter((row) => row.level.key === opts.level);
    return items.map((row) => ({
      id: row.id,
      sensorId: row.sensorId,
      sensor: row.sensor,
      location: row.location,
      area: row.area,
      aqi: row.aqi,
      pm25: row.pm25,
      cod: row.cod,
      time: row.time,
      recordedAt: row.recordedAt,
      level: row.level,
    }));
  }

  /* -------------------------------- Cẩm nang --------------------------------- */

  async function getTips() {
    const tips = await collection('recycleTips');
    return tips
      .filter((tip) => tip.status === 'Đã duyệt')
      .map((tip) => Object.assign({}, tip, { steps: tipSteps(tip) }));
  }

  // db.json đã có steps; nếu chỉ có chuỗi "A → B" thì tách thành bước đơn giản.
  function tipSteps(tip) {
    if (Array.isArray(tip.steps) && tip.steps.length) return tip.steps;
    return String(tip.process || '')
      .split('→')
      .map((label) => ({ label: label.trim(), detail: '' }))
      .filter((step) => step.label);
  }

  /* -------------------------------- Bài giảng -------------------------------- */

  async function getLessons(options) {
    const opts = options || {};
    const lessons = await collection('lessons');
    return lessons
      .filter((lesson) => (opts.includeDrafts ? true : lesson.status === 'Đã xuất bản'))
      .map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        topic: lesson.topic,
        summary: lesson.summary,
        status: lesson.status,
        minutes: lesson.minutes || null,
        updatedAt: lesson.updatedAt || null,
        sections: (lesson.content || []).length,
        hasQuiz: Array.isArray(lesson.quiz) && lesson.quiz.length > 0,
      }));
  }

  async function getLesson(id) {
    const lessons = await collection('lessons');
    const lesson = lessons.find((item) => item.id === String(id));
    if (!lesson) throw new Error('Không tìm thấy bài giảng ' + id);
    return Object.assign({}, lesson, { sections: lesson.content || [] });
  }

  /* -------------------------------- Bài tập --------------------------------- */

  async function getExercises(options) {
    const opts = options || {};
    const exercises = await collection('exercises');
    return exercises.filter((exercise) => (opts.includeClosed ? true : exercise.status === 'Đang mở'));
  }

  async function getExercise(id) {
    const exercises = await collection('exercises');
    const exercise = exercises.find((item) => item.id === String(id));
    if (!exercise) throw new Error('Không tìm thấy bài tập ' + id);
    return exercise;
  }

  async function getSubmissions(userId) {
    const submissions = await collection('submissions');
    if (!userId) return submissions;
    return submissions.filter((item) => item.userId === userId);
  }

  async function getSubmission(userId, exerciseId) {
    const submissions = await getSubmissions(userId);
    return submissions.find((item) => item.exerciseId === String(exerciseId)) || null;
  }

  async function submitExercise(payload) {
    const answers = payload.answers || {};
    const missing = Object.keys(answers).filter((key) => !String(answers[key]).trim());
    if (missing.length) {
      const error = new Error('Còn bước chưa có nội dung.');
      error.fields = missing;
      throw error;
    }
    const existing = await getSubmission(payload.userId, payload.exerciseId);
    const data = {
      userId: payload.userId,
      exerciseId: String(payload.exerciseId),
      answers: answers,
      status: 'Đang chờ',
      score: null,
      feedback: null,
      submittedAt: new Date().toISOString(),
    };
    if (existing) return patchItem('submissions', existing.id, data);
    return postItem('submissions', Object.assign({ id: 'sub' + Date.now() }, data));
  }

  /* ------------------------------ Mô phỏng SV1 ------------------------------ */

  async function getSimSetup() {
    const data = await Promise.all([collection('simBins'), collection('simItems')]);
    if (!data[0].length || !data[1].length) throw new Error('Thiếu dữ liệu mô phỏng tái chế.');
    return { bins: data[0], items: data[1] };
  }

  /* ------------------------------- Tài khoản -------------------------------- */

  function readLocalUsers() {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
    } catch (error) {
      return [];
    }
  }

  async function allUsers() {
    const users = await collection('users');
    const extra = readLocalUsers();
    if (!extra.length) return users;
    const emails = new Set(users.map((item) => String(item.email).toLowerCase()));
    return users.concat(extra.filter((item) => !emails.has(String(item.email).toLowerCase())));
  }

  async function login(email, password) {
    const users = await allUsers();
    const target = String(email || '').trim().toLowerCase();
    const user = users.find((item) => String(item.email).toLowerCase() === target);
    if (!user) throw new Error('Không tìm thấy tài khoản với email này.');
    if (user.status !== 'Hoạt động') throw new Error('Tài khoản đang bị vô hiệu hóa. Liên hệ quản trị viên.');
    if (String(password || '').length < 6) throw new Error('Mật khẩu cần ít nhất 6 ký tự.');
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  }

  async function register(payload) {
    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim().toLowerCase();
    const users = await allUsers();
    if (users.some((item) => String(item.email).toLowerCase() === email)) {
      throw new Error('Email này đã có tài khoản. Hãy đăng nhập hoặc dùng email khác.');
    }
    const user = {
      id: 'u' + Date.now(),
      role: 'student',
      name: name,
      email: email,
      status: 'Hoạt động',
      createdAt: new Date().toISOString(),
    };
    if (mode === 'remote') {
      const res = await fetch(REMOTE_BASE + '/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user),
      });
      if (!res.ok) throw new Error('Máy chủ không lưu được tài khoản mới.');
      return res.json();
    }
    const extra = readLocalUsers();
    extra.push(user);
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(extra));
    return user;
  }

  // Xóa toàn bộ dữ liệu người dùng tạo trên máy (dùng cho nút "Khôi phục dữ liệu mẫu").
  function resetLocalData() {
    [LOCAL_ROWS_KEY, LOCAL_PATCH_KEY, 'greenlesson-exercise-draft-v1', 'greenlesson-lesson-done-v1',
      'greenlesson-recycle-sim-v1'].forEach((key) => {
      try {
        localStorage.removeItem(key);
      } catch (error) {
        // Bỏ qua khi trình duyệt chặn localStorage.
      }
    });
    localDb = null;
  }

  return {
    AQI_LEVELS,
    classifyAqi,
    getNews,
    getAreas,
    getStations,
    getReadings,
    createReading,
    updateReading,
    validateReading,
    getTips,
    getLessons,
    getLesson,
    getExercises,
    getExercise,
    getSubmissions,
    getSubmission,
    submitExercise,
    getSimSetup,
    login,
    register,
    resetLocalData,
  };
})();

window.GreenLessonAPI = GreenLessonAPI;
