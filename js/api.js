const GreenLessonAPI = (() => {
  const REMOTE_BASE = 'http://localhost:3000';
  const CACHE_KEY = 'greenlesson-db-v1';
  const AIR_CACHE_KEY = 'greenlesson-air-quality-v1';
  const LOCAL_USERS_KEY = 'greenlesson-registered-users';
  const AIR_REFRESH_SECONDS = 15 * 60;
  const AIR_REQUEST_TIMEOUT = 9000;
  const AIR_MAX_AGE_MS = 48 * 60 * 60 * 1000;
  const AIR_MAX_FUTURE_MS = 2 * 60 * 60 * 1000;
  const AIR_TOP_CITY_COUNT = 5;
  const AIR_HOURLY_PAST_HOURS = 12;
  const AIR_HOURLY_FUTURE_HOURS = 12;
  const AIR_HOURLY_POINT_COUNT = AIR_HOURLY_PAST_HOURS + 1 + AIR_HOURLY_FUTURE_HOURS;
  const SITE_ROOT = (() => {
    const script = document.currentScript;
    if (script && script.src) return new URL('..', script.src).href;
    return new URL(location.pathname.replace(/\/pages\/[^/]*$/, '/'), location.origin).href;
  })();
  const DB_URL = new URL('assets/data/db.json', SITE_ROOT).href;
  const AIR_CITIES_URL = new URL('assets/data/air-quality-cities.json', SITE_ROOT).href;
  const AIR_API_URL = new URL('api/air-quality', SITE_ROOT).href;
  // Cùng một thang hiển thị cho dữ liệu trạm, mô hình và bản tin US AQI.
  const AQI_LEVELS = [
    {
      key: 'tot', label: 'Tốt', min: 0, max: 50, color: '#16a34a',
      tip: 'Không khí sạch, an toàn cho mọi hoạt động ngoài trời.',
    },
    {
      key: 'tb', label: 'Trung bình', min: 51, max: 100, color: '#eab308',
      tip: 'Chất lượng không khí chấp nhận được, người nhạy cảm nên theo dõi khi hoạt động kéo dài.',
    },
    {
      key: 'kem', label: 'Kém', min: 101, max: 150, color: '#f97316',
      tip: 'Nhóm nhạy cảm nên rút ngắn thời gian hoạt động ngoài trời.',
    },
    {
      key: 'xau', label: 'Xấu', min: 151, max: 200, color: '#dc2626',
      tip: 'Mọi người nên hạn chế hoạt động gắng sức ngoài trời.',
    },
    {
      key: 'ratxau', label: 'Rất xấu', min: 201, max: 300, color: '#7c3aed',
      tip: 'Hạn chế ra ngoài, nhóm nhạy cảm nên ở trong nhà.',
    },
    {
      key: 'nguyhai', label: 'Nguy hại', min: 301, max: 500, color: '#7f1d1d',
      tip: 'Tránh hoạt động ngoài trời, đóng cửa và dùng máy lọc khí.',
    },
  ].map((level) => ({ ...level, tip: 'AQI ' + rangeLabel(level) + ': ' + level.tip }));

  function rangeLabel(level) {
    return level.min + '–' + level.max;
  }

  let mode = null;
  let localDb = null;
  let airQualityCache = null;
  let airQualityCachedAt = 0;
  let airQualityRequest = null;
  let backendUnavailable = false;
  let airCityConfig = null;

  function classifyAqi(value) {
    const n = typeof value === 'string' ? Number(value.trim() || NaN) : value;
    if (!Number.isFinite(n) || n < 0) return { label: 'Không xác định', key: 'unknown' };
    const rounded = Math.round(n);
    // Nguồn trực tuyến có thể trả về AQI vượt trần 500.
    return AQI_LEVELS.find((level) => rounded <= level.max) || AQI_LEVELS[AQI_LEVELS.length - 1];
  }

  function finiteNumber(value, min, max) {
    if (value == null || value === '' || typeof value === 'boolean') return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= min && number <= max ? number : null;
  }

  function roundOne(value) {
    return Math.round(value * 10) / 10;
  }

  function normalizeHourlyPoints(points, recordedTime) {
    if (!Array.isArray(points) || points.length !== AIR_HOURLY_POINT_COUNT) return [];
    const currentHour = Math.floor(recordedTime / 3600000) * 3600000;
    const expectedStart = currentHour - AIR_HOURLY_PAST_HOURS * 3600000;
    const normalized = [];
    let validValueCount = 0;
    for (let index = 0; index < points.length; index += 1) {
      const point = points[index];
      if (!point || typeof point !== 'object') return [];
      const recordedAt = new Date(point.recordedAt);
      if (
        Number.isNaN(recordedAt.getTime())
        || recordedAt.getTime() !== expectedStart + index * 3600000
      ) return [];
      const aqi = point.aqi == null ? null : finiteNumber(point.aqi, 0, 1000);
      if (point.aqi != null && aqi == null) return [];
      if (aqi != null) validValueCount += 1;
      let period = 'forecast';
      if (index < AIR_HOURLY_PAST_HOURS) period = 'past';
      if (index === AIR_HOURLY_PAST_HOURS) period = 'current';
      normalized.push({
        recordedAt: recordedAt.toISOString(),
        aqi: aqi == null ? null : Math.round(aqi),
        period,
      });
    }
    return validValueCount ? normalized : [];
  }

  async function fetchJson(url, timeout = AIR_REQUEST_TIMEOUT) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        credentials: new URL(url, location.href).origin === location.origin ? 'same-origin' : 'omit',
        signal: controller.signal,
      });
      if (!response.ok) {
        const error = new Error('Nguồn dữ liệu trả lỗi ' + response.status);
        error.status = response.status;
        throw error;
      }
      const contentType = response.headers.get('Content-Type') || '';
      if (!contentType.toLowerCase().includes('application/json')) {
        const error = new Error('Nguồn dữ liệu không trả JSON');
        error.endpointUnavailable = true;
        throw error;
      }
      return await response.json();
    } finally {
      window.clearTimeout(timer);
    }
  }

  function normalizeAirItem(item, index) {
    if (!item || typeof item !== 'object') return null;
    const aqi = finiteNumber(item.aqi, 0, 1000);
    const pm25 = finiteNumber(item.pm25, 0, 5000);
    const pm10 = finiteNumber(item.pm10, 0, 5000);
    const no2 = finiteNumber(item.no2, 0, 5000);
    const recorded = new Date(item.recordedAt);
    const recordedTime = recorded.getTime();
    if (
      aqi == null
      || pm25 == null
      || pm10 == null
      || no2 == null
      || !item.recordedAt
      || Number.isNaN(recordedTime)
      || recordedTime < Date.now() - AIR_MAX_AGE_MS
      || recordedTime > Date.now() + AIR_MAX_FUTURE_MS
    ) return null;
    const roundedAqi = Math.round(aqi);
    return {
      id: String(item.id || 'air-' + index),
      sensor: String(item.sensor || item.city || 'Đô thị tham chiếu'),
      location: String(item.location || 'Việt Nam'),
      aqi: roundedAqi,
      pm25: roundOne(pm25),
      pm10: roundOne(pm10),
      no2: roundOne(no2),
      recordedAt: recorded.toISOString(),
      hourly: normalizeHourlyPoints(item.hourly, recordedTime),
      level: classifyAqi(roundedAqi),
    };
  }

  function rankAirItems(items) {
    if (items.length < AIR_TOP_CITY_COUNT) {
      throw new Error('Chưa đủ dữ liệu để xếp hạng 5 thành phố');
    }
    return items
      .slice()
      .sort((left, right) => {
        const aqiDifference = right.aqi - left.aqi;
        if (aqiDifference) return aqiDifference;
        const leftName = left.sensor.toLocaleLowerCase('vi').normalize('NFC');
        const rightName = right.sensor.toLocaleLowerCase('vi').normalize('NFC');
        return leftName < rightName ? -1 : leftName > rightName ? 1 : 0;
      })
      .slice(0, AIR_TOP_CITY_COUNT)
      .map((item, index) => ({ ...item, rank: index + 1 }));
  }

  function normalizeAirPayload(payload) {
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.items)) {
      throw new Error('Dữ liệu chất lượng không khí không hợp lệ');
    }
    const validItems = payload.items.map(normalizeAirItem).filter(Boolean);
    const items = rankAirItems(validItems);
    const sourceMeta = payload.meta && typeof payload.meta === 'object' ? payload.meta : {};
    const coverageCount = finiteNumber(sourceMeta.coverageCount, AIR_TOP_CITY_COUNT, 1000);
    const validCityCount = finiteNumber(sourceMeta.validCityCount, AIR_TOP_CITY_COUNT, 1000);
    return {
      items,
      meta: {
        source: String(sourceMeta.source || 'Open-Meteo'),
        provider: String(sourceMeta.provider || 'CAMS Global'),
        standard: String(sourceMeta.standard || 'US AQI'),
        modelled: sourceMeta.modelled !== false,
        isStale: Boolean(sourceMeta.isStale),
        isFallback: Boolean(sourceMeta.isFallback),
        fetchedAt: String(sourceMeta.fetchedAt || new Date().toISOString()),
        refreshAfterSeconds: Number(sourceMeta.refreshAfterSeconds) || AIR_REFRESH_SECONDS,
        coverageCount: coverageCount == null ? validItems.length : Math.round(coverageCount),
        validCityCount: validCityCount == null ? validItems.length : Math.round(validCityCount),
        displayCount: AIR_TOP_CITY_COUNT,
        rankingMetric: String(sourceMeta.rankingMetric || 'US AQI'),
        hourlyPastHours: AIR_HOURLY_PAST_HOURS,
        hourlyFutureHours: AIR_HOURLY_FUTURE_HOURS,
        hourlyPointCount: AIR_HOURLY_POINT_COUNT,
        coverageScope: String(sourceMeta.coverageScope || sourceMeta.scope || 'các đô thị tham chiếu tại Việt Nam'),
        warning: typeof sourceMeta.warning === 'string' ? sourceMeta.warning : '',
      },
    };
  }

  async function loadAirCityConfig() {
    if (airCityConfig) return airCityConfig;
    const payload = await fetchJson(AIR_CITIES_URL);
    const rawCities = payload && Array.isArray(payload.cities) ? payload.cities : [];
    const ids = new Set();
    const names = new Set();
    const coordinates = new Set();
    const cities = rawCities.map((item) => {
      if (!item || typeof item !== 'object') return null;
      const id = String(item.id || '').trim();
      const name = String(item.name || '').trim();
      const latitude = finiteNumber(item.latitude, 8, 24.5);
      const longitude = finiteNumber(item.longitude, 102, 110.5);
      const nameKey = name.toLocaleLowerCase('vi').normalize('NFC');
      const coordinateKey = String(latitude) + ',' + String(longitude);
      if (
        !id
        || !name
        || latitude == null
        || longitude == null
        || ids.has(id)
        || names.has(nameKey)
        || coordinates.has(coordinateKey)
      ) return null;
      ids.add(id);
      names.add(nameKey);
      coordinates.add(coordinateKey);
      return { id, name, latitude, longitude };
    }).filter(Boolean);
    if (cities.length < AIR_TOP_CITY_COUNT || cities.length !== rawCities.length) {
      throw new Error('Danh sách đô thị tham chiếu không hợp lệ');
    }
    airCityConfig = {
      scope: String(payload.scope || 'các đô thị tham chiếu tại Việt Nam'),
      cities,
    };
    return airCityConfig;
  }

  function buildOpenMeteoUrl(cities) {
    const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
    url.searchParams.set('latitude', cities.map((item) => item.latitude).join(','));
    url.searchParams.set('longitude', cities.map((item) => item.longitude).join(','));
    url.searchParams.set('current', 'us_aqi,pm2_5,pm10,nitrogen_dioxide');
    url.searchParams.set('hourly', 'us_aqi');
    url.searchParams.set('past_hours', String(AIR_HOURLY_PAST_HOURS));
    // Open-Meteo counts the current hour as the first forecast hour.
    url.searchParams.set('forecast_hours', String(AIR_HOURLY_FUTURE_HOURS + 1));
    url.searchParams.set('domains', 'cams_global');
    url.searchParams.set('timeformat', 'unixtime');
    url.searchParams.set('timezone', 'GMT');
    return url.href;
  }

  function parseOpenMeteoPayload(payload, config) {
    const rows = Array.isArray(payload) ? payload : [payload];
    if (rows.length !== config.cities.length) {
      throw new Error('Open-Meteo trả thiếu dữ liệu đô thị');
    }
    const validItems = config.cities.map((city, index) => {
      const row = rows[index];
      const current = row && row.current;
      const hourly = row && row.hourly;
      if (!current || typeof current !== 'object') return null;
      const epoch = finiteNumber(current.time, 0, 9999999999);
      const hourlyTimes = hourly && Array.isArray(hourly.time) ? hourly.time : [];
      const hourlyValues = hourly && Array.isArray(hourly.us_aqi) ? hourly.us_aqi : [];
      if (
        epoch == null
        || hourlyTimes.length !== AIR_HOURLY_POINT_COUNT
        || hourlyValues.length !== AIR_HOURLY_POINT_COUNT
      ) return null;
      const hourlyPoints = hourlyTimes.map((value, pointIndex) => {
        const pointEpoch = finiteNumber(value, 0, 9999999999);
        if (pointEpoch == null) return null;
        return {
          recordedAt: new Date(pointEpoch * 1000).toISOString(),
          aqi: hourlyValues[pointIndex],
        };
      });
      if (hourlyPoints.some((point) => point == null)) return null;
      const item = normalizeAirItem(
        {
          id: city.id,
          sensor: city.name,
          location: 'Việt Nam',
          aqi: current.us_aqi,
          pm25: current.pm2_5,
          pm10: current.pm10,
          no2: current.nitrogen_dioxide,
          recordedAt: new Date(epoch * 1000).toISOString(),
          hourly: hourlyPoints,
        },
        index,
      );
      return item && item.hourly.length === AIR_HOURLY_POINT_COUNT ? item : null;
    }).filter(Boolean);
    const items = rankAirItems(validItems);
    return {
      items,
      meta: {
        source: 'Open-Meteo',
        provider: 'CAMS Global',
        standard: 'US AQI',
        modelled: true,
        isStale: false,
        isFallback: false,
        fetchedAt: new Date().toISOString(),
        refreshAfterSeconds: AIR_REFRESH_SECONDS,
        coverageCount: config.cities.length,
        validCityCount: validItems.length,
        displayCount: AIR_TOP_CITY_COUNT,
        rankingMetric: 'US AQI',
        hourlyPastHours: AIR_HOURLY_PAST_HOURS,
        hourlyFutureHours: AIR_HOURLY_FUTURE_HOURS,
        hourlyPointCount: AIR_HOURLY_POINT_COUNT,
        coverageScope: config.scope,
        warning: '',
      },
    };
  }

  function storeAirQuality(payload) {
    try {
      localStorage.setItem(AIR_CACHE_KEY, JSON.stringify(payload));
    } catch (storageError) {
      // Dữ liệu vẫn dùng được khi trình duyệt chặn localStorage.
    }
  }

  function readStoredAirQuality() {
    try {
      const raw = localStorage.getItem(AIR_CACHE_KEY);
      if (!raw) return null;
      const stored = normalizeAirPayload(JSON.parse(raw));
      const fetchedAt = new Date(stored.meta.fetchedAt).getTime();
      if (
        Number.isNaN(fetchedAt)
        || fetchedAt < Date.now() - AIR_MAX_AGE_MS
        || fetchedAt > Date.now() + AIR_MAX_FUTURE_MS
      ) return null;
      stored.meta.isStale = true;
      stored.meta.warning = 'Không thể đồng bộ nguồn; đang dùng lần tải thành công gần nhất.';
      return stored;
    } catch (storageError) {
      return null;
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

  async function getSampleNews() {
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
    const items = sensors
      .map((sensor) => {
        const reading = latestBySensor.get(sensor.id);
        if (!reading) return null;
        return {
          id: sensor.id,
          sensor: sensor.name,
          location: sensor.location,
          aqi: reading.aqi,
          pm25: reading.pm25,
          pm10: null,
          no2: null,
          recordedAt: reading.recordedAt,
          hourly: [],
          level: classifyAqi(reading.aqi),
        };
      })
      .filter(Boolean);
    return rankAirItems(items);
  }

  async function fetchBackendAirQuality() {
    return normalizeAirPayload(await fetchJson(AIR_API_URL));
  }

  async function fetchDirectAirQuality() {
    const config = await loadAirCityConfig();
    return parseOpenMeteoPayload(await fetchJson(buildOpenMeteoUrl(config.cities)), config);
  }

  async function loadAirQuality() {
    let staleBackend = null;
    if (!backendUnavailable) {
      try {
        const backend = await fetchBackendAirQuality();
        if (!backend.meta.isStale) return backend;
        staleBackend = backend;
      } catch (backendError) {
        if (backendError.status === 404 || backendError.endpointUnavailable) {
          backendUnavailable = true;
        }
        // GitHub Pages không có backend; tiếp tục gọi trực tiếp nguồn công khai.
      }
    }

    try {
      return await fetchDirectAirQuality();
    } catch (directError) {
      if (staleBackend) return staleBackend;
      const stored = readStoredAirQuality();
      if (stored) return stored;
      const items = await getSampleNews();
      if (!items.length) throw directError;
      return {
        items,
        meta: {
          source: 'GreenLesson',
          provider: 'Dữ liệu mẫu cục bộ',
          standard: 'AQI minh họa',
          modelled: false,
          isStale: true,
          isFallback: true,
          fetchedAt: new Date().toISOString(),
          refreshAfterSeconds: 60,
          coverageCount: items.length,
          validCityCount: items.length,
          displayCount: AIR_TOP_CITY_COUNT,
          rankingMetric: 'AQI minh họa',
          hourlyPastHours: AIR_HOURLY_PAST_HOURS,
          hourlyFutureHours: AIR_HOURLY_FUTURE_HOURS,
          hourlyPointCount: AIR_HOURLY_POINT_COUNT,
          coverageScope: '5 đô thị trong dữ liệu mẫu cục bộ',
          warning: 'Không kết nối được nguồn trực tuyến; đây là dữ liệu mẫu, không phải số liệu hiện tại.',
        },
      };
    }
  }

  async function getAirQuality(options = {}) {
    const force = options.force === true;
    const cacheSeconds = airQualityCache && airQualityCache.meta.isStale ? 60 : AIR_REFRESH_SECONDS;
    if (!force && airQualityCache && Date.now() - airQualityCachedAt < cacheSeconds * 1000) {
      return airQualityCache;
    }
    if (airQualityRequest) return airQualityRequest;
    airQualityRequest = loadAirQuality()
      .then((payload) => {
        airQualityCache = payload;
        airQualityCachedAt = Date.now();
        if (!payload.meta.isFallback) storeAirQuality(payload);
        return payload;
      })
      .finally(() => {
        airQualityRequest = null;
      });
    return airQualityRequest;
  }

  async function getNews(options = {}) {
    return (await getAirQuality(options)).items;
  }

  async function getTips() {
    const tips = await collection('recycleTips');
    return tips.filter((tip) => tip.status === 'Đã duyệt');
  }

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
    let remote = [];
    try {
      const res = await fetch('https://6b328b2200e8d9460310d893.mockapi.io/api/v1/users');
      if (res.ok) remote = await res.json();
    } catch (error) {
      remote = [];
    }
    const merged = (Array.isArray(remote) ? remote : []).concat(users, extra);
    const seen = new Set();
    return merged.filter((item) => {
      const key = String((item && item.email) || '').toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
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
    fetch('https://6b328b2200e8d9460310d893.mockapi.io/api/v1/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(user) }).catch(() => {});
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(extra));
    return user;
  }

  return { getAirQuality, getNews, getTips, AQI_LEVELS, classifyAqi, rangeLabel, login, register, allUsers };
})();

window.GreenLessonAPI = GreenLessonAPI;
