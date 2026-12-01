const GreenLessonModel = (() => {
  const PRESETS = {
    balanced: { factory: 40, cars: 50, forest: 45 },
    polluted: { factory: 88, cars: 82, forest: 22 },
    solution: { factory: 32, cars: 42, forest: 78 },
  };
  const LEVEL_KEYS = ['tot', 'tb', 'kem', 'xau', 'nguyhai'];
  const BADGE_KEYS = ['badge-tot', 'badge-tb', 'badge-kem', 'badge-xau', 'badge-nguyhai'];
  const FACTORY_CLASSES = ['factory-low', 'factory-mid', 'factory-high'];
  const CARS_CLASSES = ['cars-low', 'cars-mid', 'cars-high'];
  const FOREST_CLASSES = ['forest-low', 'forest-mid', 'forest-high'];

  const state = { factory: 40, cars: 50, forest: 45 };
  let activeSpot = null;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function compute() {
    const aqi = Math.round(clamp(15 + 0.9 * state.factory + 0.6 * state.cars - 0.4 * state.forest, 10, 320));
    const pm25 = Math.round(6 + aqi * 0.27);
    const cod = Math.round(clamp(18 + 0.22 * state.factory + 0.08 * state.cars - 0.05 * state.forest, 5, 120));
    return { aqi, pm25, cod, level: window.GreenLessonAPI.classifyAqi(aqi) };
  }

  function setSceneClass(list, next) {
    const tilt = document.getElementById('scene-tilt');
    list.forEach((name) => tilt.classList.remove(name));
    tilt.classList.add(next);
  }

  function bucket(value, low, high) {
    if (value < low) return 'low';
    if (value < high) return 'mid';
    return 'high';
  }

  function renderScene() {
    const { level } = compute();
    const tilt = document.getElementById('scene-tilt');
    LEVEL_KEYS.forEach((key) => tilt.classList.remove('level-' + key));
    tilt.classList.add('level-' + level.key);
    setSceneClass(FACTORY_CLASSES, 'factory-' + bucket(state.factory, 35, 70));
    setSceneClass(CARS_CLASSES, 'cars-' + bucket(state.cars, 30, 65));
    setSceneClass(FOREST_CLASSES, 'forest-' + bucket(state.forest, 35, 65));
  }

  function renderReadout() {
    const { aqi, pm25, cod, level } = compute();
    document.getElementById('model-aqi').textContent = String(aqi);
    document.getElementById('model-pm25').textContent = pm25 + ' µg/m³';
    document.getElementById('model-cod').textContent = cod + ' mg/L';
    const badge = document.getElementById('model-badge');
    BADGE_KEYS.forEach((name) => badge.classList.remove(name));
    badge.classList.add('badge-' + level.key);
    badge.textContent = level.label;
  }

  function renderOutputs() {
    document.getElementById('out-factory').textContent = state.factory + '%';
    document.getElementById('out-cars').textContent = state.cars + '%';
    document.getElementById('out-forest').textContent = state.forest + '%';
    document.getElementById('slider-factory').value = String(state.factory);
    document.getElementById('slider-cars').value = String(state.cars);
    document.getElementById('slider-forest').value = String(state.forest);
  }

  function spotContent(name) {
    const { aqi, pm25, cod, level } = compute();
    const factoryShare = Math.round((0.9 * state.factory) / (0.9 * state.factory + 0.6 * state.cars + 1) * 100);
    if (name === 'factory') {
      return [
        'Nhà máy và khí thải',
        'Nhà máy đóng góp khoảng ' + factoryShare + '% chỉ số AQI ước tính. Công suất hiện tại ' + state.factory + '%.',
        'AQI tổng: ' + aqi + ' · ' + level.label,
      ];
    }
    if (name === 'sensor') {
      return [
        'Trạm cảm biến',
        'Trạm đo AQI, PM2.5 và COD theo giờ, gửi số liệu lên hệ thống để phân hạng và cảnh báo.',
        'Đang đọc: AQI ' + aqi + ' · PM2.5 ' + pm25 + ' µg/m³',
      ];
    }
    if (name === 'river') {
      return [
        'Dòng sông',
        'Nước thải công nghiệp và sinh hoạt làm tăng nhu cầu oxy hóa (COD).',
        'COD ước tính: ' + cod + ' mg/L',
      ];
    }
    return [
      'Rừng và cây xanh',
      'Cây xanh hấp thụ bụi mịn, giảm nhiệt độ và giữ đất. Độ che phủ hiện tại ' + state.forest + '%.',
      'Giảm khoảng ' + Math.round(state.forest * 0.4) + ' µg bụi mỗi ngày',
    ];
  }

  function showSpot(name) {
    activeSpot = name;
    const content = spotContent(name);
    document.getElementById('scene-info-title').textContent = content[0];
    document.getElementById('scene-info-text').textContent = content[1] + ' ' + content[2];
    document.querySelectorAll('.hotspot').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.spot === name);
    });
  }

  function resetSpot() {
    activeSpot = null;
    document.getElementById('scene-info-title').textContent = 'Chọn một điểm + trên mô hình';
    document.getElementById('scene-info-text').textContent = 'Mỗi điểm cho biết nguồn phát thải hoặc thành phần môi trường đang bị ảnh hưởng.';
    document.querySelectorAll('.hotspot').forEach((button) => button.classList.remove('is-active'));
  }

  function render() {
    renderOutputs();
    renderScene();
    renderReadout();
    if (activeSpot) showSpot(activeSpot);
  }

  function bindSliders() {
    const map = { factory: 'slider-factory', cars: 'slider-cars', forest: 'slider-forest' };
    Object.keys(map).forEach((key) => {
      document.getElementById(map[key]).addEventListener('input', (event) => {
        state[key] = Number(event.target.value);
        render();
      });
    });
  }

  function bindTabs() {
    const tabs = Array.from(document.querySelectorAll('.tab'));
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const preset = PRESETS[tab.dataset.preset];
        if (!preset) return;
        Object.assign(state, preset);
        tabs.forEach((item) => {
          const active = item === tab;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-selected', String(active));
        });
        render();
      });
    });
  }

  function bindHotspots() {
    document.querySelectorAll('.hotspot').forEach((button) => {
      button.addEventListener('click', () => {
        if (activeSpot === button.dataset.spot) {
          resetSpot();
          return;
        }
        showSpot(button.dataset.spot);
      });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && activeSpot) resetSpot();
    });
  }

  function bindTilt() {
    const stage = document.getElementById('scene-stage');
    const fine = window.matchMedia('(pointer: fine)').matches;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!stage || !fine || calm) return;
    stage.addEventListener('pointermove', (event) => {
      const rect = stage.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      stage.style.setProperty('--ry', (px * 7).toFixed(2) + 'deg');
      stage.style.setProperty('--rx', (-py * 5).toFixed(2) + 'deg');
    });
    stage.addEventListener('pointerleave', () => {
      stage.style.setProperty('--ry', '0deg');
      stage.style.setProperty('--rx', '0deg');
    });
  }

  function init() {
    if (!document.getElementById('model-scene')) return;
    bindSliders();
    bindTabs();
    bindHotspots();
    bindTilt();
    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
