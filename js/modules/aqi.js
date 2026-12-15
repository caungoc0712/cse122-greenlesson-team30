// Ngưỡng AQI dùng chung cho màn 2 (bản tin), màn 4 (banner cảnh báo) và màn 6 (biểu đồ Canvas).
// SV2 là chủ trách dữ liệu/AQI; khi js/guard.js + module AQI chính thức của SV3/SV2 xong thì gộp về một chỗ.
const GreenLessonAqi = (() => {
  const LEVELS = [
    {
      key: 'tot', label: 'Tốt', min: 0, max: 50, color: '#16a34a',
      tip: 'AQI 0–50: không khí sạch, an toàn cho mọi hoạt động ngoài trời.',
    },
    {
      key: 'tb', label: 'Trung bình', min: 51, max: 100, color: '#eab308',
      tip: 'AQI 51–100: chấp nhận được; người nhạy cảm nên theo dõi khi hoạt động kéo dài.',
    },
    {
      key: 'kem', label: 'Kém', min: 101, max: 150, color: '#f97316',
      tip: 'AQI 101–150: nhóm nhạy cảm bị ảnh hưởng, nên rút ngắn thời gian ngoài trời.',
    },
    {
      key: 'xau', label: 'Xấu', min: 151, max: 200, color: '#dc2626',
      tip: 'AQI 151–200: cả cộng đồng bị ảnh hưởng, nên đeo khẩu trang đạt chuẩn.',
    },
    {
      key: 'nguyhai', label: 'Nguy hại', min: 201, max: 500, color: '#7c3aed',
      tip: 'AQI 201 trở lên: tránh hoạt động ngoài trời, đóng cửa và dùng máy lọc khí.',
    },
  ];

  const WARN_FROM = 101; // Ngưỡng bắt đầu phát cảnh báo trên dashboard sinh viên.

  function classify(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    return LEVELS.find((level) => n <= level.max) || LEVELS[LEVELS.length - 1];
  }

  function byKey(key) {
    return LEVELS.find((level) => level.key === key) || null;
  }

  function tipFor(valueOrKey) {
    const level = typeof valueOrKey === 'string' ? byKey(valueOrKey) : classify(valueOrKey);
    return level ? level.tip : 'Chưa xác định được mức AQI.';
  }

  function rangeLabel(level) {
    return level.max === 500 ? '201–500' : level.min + '–' + level.max;
  }

  // "03/12 18:00" — dùng cho bảng số liệu, tooltip biểu đồ, danh sách bản tin.
  function formatTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    const pad = (n) => String(n).padStart(2, '0');
    return pad(date.getDate()) + '/' + pad(date.getMonth() + 1) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  function formatDay(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    const pad = (n) => String(n).padStart(2, '0');
    return pad(date.getDate()) + '/' + pad(date.getMonth() + 1);
  }

  return { LEVELS, WARN_FROM, classify, byKey, tipFor, rangeLabel, formatTime, formatDay };
})();

window.GreenLessonAqi = GreenLessonAqi;
