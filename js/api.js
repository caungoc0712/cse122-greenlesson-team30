const GreenLessonAPI = (() => {
  const REMOTE_BASE = 'http://localhost:3000';
  const CACHE_KEY = 'greenlesson-db-v1';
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
      const res = await fetch('assets/data/db.json', { cache: 'no-store' });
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

  async function collection(name) {
    if (!mode) mode = (await probeRemote()) ? 'remote' : 'local';
    if (mode === 'remote') {
      const res = await fetch(REMOTE_BASE + '/' + name);
      if (!res.ok) throw new Error('Máy chủ dữ liệu trả lỗi');
      return res.json();
    }
    const db = await loadLocalDb();
    return db[name] || [];
  }

  async function getNews() {
    const data = await Promise.all([collection('sensors'), collection('readings')]);
    const sensors = data[0];
    const readings = data[1];
    const latestBySensor = new Map();
    for (const reading of readings) {
      const current = latestBySensor.get(reading.sensorId);
      if (!current || new Date(reading.recordedAt) > new Date(current.recordedAt)) {
        latestBySensor.set(reading.sensorId, reading);
      }
    }
    return sensors
      .map((sensor) => {
        const reading = latestBySensor.get(sensor.id);
        if (!reading) return null;
        return {
          sensor: sensor.name,
          location: sensor.location,
          aqi: reading.aqi,
          pm25: reading.pm25,
          cod: reading.cod,
          recordedAt: reading.recordedAt,
          level: classifyAqi(reading.aqi),
        };
      })
      .filter(Boolean)
      .sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt));
  }

  async function getTips() {
    const tips = await collection('recycleTips');
    return tips.filter((tip) => tip.status === 'Đã duyệt');
  }

  return { getNews, getTips, classifyAqi };
})();

window.GreenLessonAPI = GreenLessonAPI;
