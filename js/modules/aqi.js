const GreenLessonAqi = (() => {
  const { AQI_LEVELS: LEVELS, classifyAqi, rangeLabel } = window.GreenLessonAPI;
  const WARN_FROM = LEVELS.find((band) => band.key === 'kem').min; // Ngưỡng bắt đầu phát cảnh báo trên dashboard sinh viên.

  function classify(value) {
    const level = classifyAqi(value);
    return level.key === 'unknown' ? null : level;
  }

  function byKey(key) {
    return LEVELS.find((level) => level.key === key) || null;
  }

  function tipFor(valueOrKey) {
    const level = typeof valueOrKey === 'string' ? byKey(valueOrKey) : classify(valueOrKey);
    return level ? level.tip : 'Chưa xác định được mức AQI.';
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
