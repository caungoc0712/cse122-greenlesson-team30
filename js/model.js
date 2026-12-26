/*
 * Mô hình mô phỏng chỉ số môi trường trên trang chủ GreenLesson.
 * Input  : N = công suất nhà máy, X = lưu lượng xe, R = độ che phủ rừng (cùng thang 0–100).
 * Output : AQI + mã màu theo VN_AQI (QĐ 1459/QĐ-TCMT), PM2.5 (µg/m³), COD theo QCVN 08:2023/BTNMT.
 */
const GreenLessonModel = (() => {
  // ---------- 1. Hằng số đầu vào / ngưỡng ----------
  const PRESETS = {
    balanced: { factory: 40, cars: 50, forest: 45 },
    polluted: { factory: 88, cars: 82, forest: 22 },
    solution: { factory: 32, cars: 42, forest: 78 },
  };
  const AQI_FLOOR = 0;      // Thang VN_AQI bắt đầu từ 0.
  const AQI_CEIL = 500;     // Thang VN_AQI chốt ở 500 (QĐ 1459/QĐ-TCMT).
  const COD_FLOOR = 0;      // COD không âm.
  const COD_CEIL = 60;      // Trần hiển thị cho nước hữu cơ bẩn nặng, trên ngưỡng D rất xa.
  const AQI_LIMIT = 100;    // Ngưỡng "an toàn" dùng riêng cho đồ thị rừng → AQI.
  const MAX_TERM = 90;      // 0,9 × 100: số hạng lớn nhất, làm mẫu chung cho 3 thanh phân tách.
  const FACTORY_CLASSES = ['factory-low', 'factory-mid', 'factory-high'];
  const CARS_CLASSES = ['cars-low', 'cars-mid', 'cars-high'];
  const FOREST_CLASSES = ['forest-low', 'forest-mid', 'forest-high'];
  const CURVE_W = 300;
  const CURVE_H = 132;
  const PAD_X = 12;
  const PAD_Y = 12;

  // ---------- 2. Bảng phân loại theo chuẩn ----------
  // VN_AQI, 6 mức: max là cận trên inclusive; range để in ra giao diện.
  const AQI_BANDS = [
    { key: 'tot', max: 50, label: 'Tốt', range: '0–50', color: '#16a34a',
      advice: 'không khí sạch, an toàn cho mọi hoạt động ngoài trời.' },
    { key: 'tb', max: 100, label: 'Trung bình', range: '51–100', color: '#eab308',
      advice: 'chấp nhận được; người nhạy cảm nên theo dõi khi hoạt động kéo dài ngoài trời.' },
    { key: 'kem', max: 150, label: 'Kém', range: '101–150', color: '#f97316',
      advice: 'nhóm nhạy cảm (trẻ em, người cao tuổi, bệnh hô hấp) nên rút ngắn thời gian ngoài trời.' },
    { key: 'xau', max: 200, label: 'Xấu', range: '151–200', color: '#dc2626',
      advice: 'cả cộng đồng bắt đầu bị ảnh hưởng; nên đeo khẩu trang đạt chuẩn khi ra ngoài.' },
    { key: 'ratxau', max: 300, label: 'Rất xấu', range: '201–300', color: '#7c3aed',
      advice: 'hạn chế ra ngoài, đóng cửa sổ và dùng máy lọc không khí.' },
    { key: 'nguyhai', max: Infinity, label: 'Nguy hại', range: '>300', color: '#7c2d12',
      advice: 'ở trong nhà, tránh mọi hoạt động ngoài trời và theo dõi sức khỏe.' },
  ];
  // COD theo Bảng 2/Bảng 3 QCVN 08:2023/BTNMT (sông và hồ cùng ngưỡng COD), diễn giải ở mục 2.1.
  const COD_BANDS = [
    { key: 'a', max: 10, label: 'Mức A', range: '≤ 10',
      advice: 'nước tốt, còn dùng cho cấp nước sinh hoạt, bơi lội sau khi xử lý phù hợp.' },
    { key: 'b', max: 15, label: 'Mức B', range: '10–15',
      advice: 'nước trung bình, dùng cho sản xuất công nghiệp và nông nghiệp sau khi xử lý.' },
    { key: 'c', max: 20, label: 'Mức C', range: '15–20',
      advice: 'nước xấu, oxy hòa tan giảm mạnh, chỉ còn dùng cho sản xuất công nghiệp sau xử lý.' },
    { key: 'd', max: Infinity, label: 'Mức D', range: '> 20',
      advice: 'nước rất xấu, thủy sinh bị đe dọa, chỉ phù hợp giao thông thủy và mục đích yêu cầu thấp.' },
  ];
  const LEVEL_KEYS = AQI_BANDS.map((band) => 'level-' + band.key);
  const BADGE_KEYS = AQI_BANDS.map((band) => 'badge-' + band.key);
  const COD_KEYS = COD_BANDS.map((band) => 'cod-' + band.key);

  const state = { factory: 40, cars: 50, forest: 45 };
  let activeSpot = null;
  // Trùng với giá trị khởi tạo của state và tab "Hài hòa" đã gán is-active sẵn trong index.html.
  let activePreset = 'balanced';

  // ---------- 3. Tiện ích số học / định dạng ----------
  /** Giữ một giá trị trong đoạn [min; max]. */
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  /** Làm tròn về 1 chữ số thập phân (giá trị số, chưa định dạng). */
  function round1(value) {
    return Math.round(value * 10) / 10;
  }

  /** Số thập phân kiểu Việt: dấu phẩy, luôn hiện 1 chữ số. */
  function dec1(value) {
    return value.toFixed(1).replace('.', ',');
  }

  /** Dấu trừ trong văn bản dùng minus (−) cho rõ, không dùng gạch nối. */
  function minus(value) {
    return String(value).replace('-', '−');
  }

  /** Tìm mức phân loại chứa giá trị: mức đầu tiên có max >= value. */
  function bandOf(bands, value) {
    return bands.find((band) => value <= band.max) || bands[bands.length - 1];
  }

  // ---------- 4. Logic mô phỏng ----------
  /** AQI thô (số thực, chưa kẹp): 15 + 0,9·N + 0,6·X − 0,4·R. */
  function aqiRaw(n, x, r) {
    return 15 + 0.9 * n + 0.6 * x - 0.4 * r;
  }

  /** Bụi mịn suy ra từ AQI — tính trên AQI số thực sau khi kẹp, chỉ làm tròn khi hiển thị. */
  function pm25FromAqi(aqi) {
    return 6 + 0.27 * aqi;
  }

  /** COD thô (số thực, chưa kẹp): 18 + 0,22·N + 0,08·X − 0,05·R. */
  function codRaw(n, x, r) {
    return 18 + 0.22 * n + 0.08 * x - 0.05 * r;
  }

  /** Chạy cả chuỗi raw → clamp → làm tròn → phân hạng; mọi hàm vẽ dùng kết quả này. */
  function compute() {
    const n = state.factory;
    const x = state.cars;
    const r = state.forest;
    const aqiRawValue = aqiRaw(n, x, r);
    const aqiValue = clamp(aqiRawValue, AQI_FLOOR, AQI_CEIL);
    const codRawValue = codRaw(n, x, r);
    const codValue = clamp(codRawValue, COD_FLOOR, COD_CEIL);
    const aqi = Math.round(aqiValue);
    const cod = round1(codValue);
    return {
      aqi,
      aqiValue,
      aqiRaw: aqiRawValue,
      aqiClamped: aqiRawValue !== aqiValue,
      pm25: round1(pm25FromAqi(aqiValue)),
      cod,
      codRaw: codRawValue,
      codClamped: codRawValue !== codValue,
      aqiBand: bandOf(AQI_BANDS, aqi),
      codBand: bandOf(COD_BANDS, cod),
    };
  }

  /** AQI hiển thị nếu chỉ thay độ che phủ rừng, giữ nguyên N và X — dùng cho đồ thị. */
  function aqiAtForest(forest) {
    return Math.round(clamp(aqiRaw(state.factory, state.cars, forest), AQI_FLOOR, AQI_CEIL));
  }

  /** Kết quả của một bộ (N; X; R) bất kỳ — thẻ kịch bản và bảng độ nhạy dùng chung đường này. */
  function outcome(n, x, r) {
    const aqi = Math.round(clamp(aqiRaw(n, x, r), AQI_FLOOR, AQI_CEIL));
    const cod = round1(clamp(codRaw(n, x, r), COD_FLOOR, COD_CEIL));
    return { aqi: aqi, cod: cod, aqiBand: bandOf(AQI_BANDS, aqi), codBand: bandOf(COD_BANDS, cod) };
  }

  const SCENARIO_LABEL = { balanced: 'Hài hòa', polluted: 'Ô nhiễm', solution: 'Giải pháp' };
  const SENS_STEP = 10;
  const SENS_INPUTS = [
    { key: 'factory', label: 'Công suất nhà máy' },
    { key: 'cars', label: 'Lưu lượng xe' },
    { key: 'forest', label: 'Độ che phủ rừng' },
  ];

  // ---------- 5. Vẽ ----------
  /** Gắn một class duy nhất trong nhóm class loại trừ lẫn nhau trên #scene-tilt. */
  function setSceneClass(list, next) {
    const tilt = document.getElementById('scene-tilt');
    list.forEach((name) => tilt.classList.remove(name));
    tilt.classList.add(next);
  }

  /** Chia 3 nấc thấp / giữa / cao cho khói, xe và cây. */
  function bucket(value, low, high) {
    if (value < low) return 'low';
    if (value < high) return 'mid';
    return 'high';
  }

  /** Khung cảnh đổi theo mức AQI và từng nguồn thải. */
  function renderScene() {
    const { aqiBand } = compute();
    const tilt = document.getElementById('scene-tilt');
    LEVEL_KEYS.forEach((key) => tilt.classList.remove(key));
    tilt.classList.add('level-' + aqiBand.key);
    setSceneClass(FACTORY_CLASSES, 'factory-' + bucket(state.factory, 35, 70));
    setSceneClass(CARS_CLASSES, 'cars-' + bucket(state.cars, 30, 65));
    setSceneClass(FOREST_CLASSES, 'forest-' + bucket(state.forest, 35, 65));
  }

  /** Bảng số to: AQI + nhãn màu, PM2.5, COD + mức QCVN, hai dòng khuyến nghị. */
  function renderReadout() {
    const m = compute();
    document.getElementById('model-aqi').textContent = String(m.aqi);
    document.getElementById('model-pm25').textContent = dec1(m.pm25) + ' µg/m³';
    document.getElementById('model-cod').textContent = dec1(m.cod) + ' mg/L';
    const badge = document.getElementById('model-badge');
    BADGE_KEYS.forEach((name) => badge.classList.remove(name));
    badge.classList.add('badge-' + m.aqiBand.key);
    badge.textContent = m.aqiBand.label;
    const codBand = document.getElementById('model-cod-band');
    COD_KEYS.forEach((name) => codBand.classList.remove(name));
    codBand.classList.add('cod-' + m.codBand.key);
    codBand.textContent = m.codBand.label;
    setText('model-advice', 'AQI ' + m.aqiBand.range + ' — ' + m.aqiBand.advice);
    setText('model-water-advice', 'COD ' + m.codBand.range + ' mg/L — ' + m.codBand.advice);
    markScale(m.aqiBand.key);
  }

  function renderOutputs() {
    document.getElementById('out-factory').textContent = state.factory + '%';
    document.getElementById('out-cars').textContent = state.cars + '%';
    document.getElementById('out-forest').textContent = state.forest + '%';
    document.getElementById('slider-factory').value = String(state.factory);
    document.getElementById('slider-cars').value = String(state.cars);
    document.getElementById('slider-forest').value = String(state.forest);
  }

  /** Vẽ một thanh so sánh độ lớn số hạng: độ rộng tỉ đối trên MAX_TERM, nhãn có dấu. */
  function setTermBar(barId, valId, points) {
    const bar = document.getElementById(barId);
    const val = document.getElementById(valId);
    if (!bar || !val) return;
    bar.style.width = Math.round((Math.abs(points) / MAX_TERM) * 100) + '%';
    val.textContent = points === 0 ? '0' : (points < 0 ? '−' : '+') + Math.round(Math.abs(points));
  }

  /** Ba số hạng của công thức AQI đặt cạnh nhau để thấy rừng chỉ bù được một phần. */
  function renderBreakdown() {
    setTermBar('bd-factory', 'bd-factory-val', 0.9 * state.factory);
    setTermBar('bd-cars', 'bd-cars-val', 0.6 * state.cars);
    setTermBar('bd-forest', 'bd-forest-val', -0.4 * state.forest);
  }

  /** Ghi text an toàn: phần tử có thể chưa tồn tại trên trang khác dùng chung tệp này. */
  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  /** In đúng phép tính đang chạy, có kèm bước kẹp và bước làm tròn. */
  function renderFormula() {
    const m = compute();
    setText('sub-n', 'N = ' + state.factory);
    setText('sub-x', 'X = ' + state.cars);
    setText('sub-r', 'R = ' + state.forest);
    setText('f-aqi-raw', minus(dec1(m.aqiRaw)));
    setText('f-aqi', m.aqiClamped
      ? m.aqi + ' (kẹp từ ' + minus(dec1(m.aqiRaw)) + ')'
      : String(m.aqi));
    setText('f-aqi-used', dec1(m.aqiValue));
    setText('f-pm', dec1(m.pm25));
    setText('f-cod-raw', dec1(m.codRaw));
    setText('f-cod', m.codClamped ? dec1(m.cod) + ' (kẹp từ ' + minus(dec1(m.codRaw)) + ')' : dec1(m.cod));
  }

  /** Dựng thang 6 mức VN_AQI một lần, không vẽ lại mỗi lần kéo thanh trượt. */
  function buildScale() {
    const list = document.getElementById('aqi-scale');
    if (!list || list.childElementCount) return;
    AQI_BANDS.forEach((band) => {
      const row = document.createElement('li');
      const dot = document.createElement('i');
      const label = document.createElement('span');
      const range = document.createElement('small');
      dot.style.background = band.color;
      label.textContent = band.label;
      range.textContent = band.range;
      row.append(dot, label, range);
      row.dataset.key = band.key;
      list.append(row);
    });
  }

  /** Tô đậm mức đang áp dụng trên thang VN_AQI. */
  function markScale(key) {
    const list = document.getElementById('aqi-scale');
    if (!list) return;
    Array.from(list.children).forEach((row) => {
      const active = row.dataset.key === key;
      row.classList.toggle('is-active', active);
      row.setAttribute('aria-current', active ? 'true' : 'false');
    });
  }

  /** Đồ thị AQI theo độ che phủ rừng + dòng kết luận "cần bao nhiêu % rừng". */
  function renderCurve() {
    const line = document.getElementById('curve-line');
    const dot = document.getElementById('curve-dot');
    const guide = document.getElementById('curve-guide');
    const needText = document.getElementById('curve-need');
    const capText = document.getElementById('curve-cap-text');
    if (!line || !dot || !needText || !capText) return;
    const series = [];
    for (let forest = 0; forest <= 100; forest += 4) series.push({ forest, aqi: aqiAtForest(forest) });
    const top = series.reduce((max, p) => Math.max(max, p.aqi), 0);
    const bottom = series.reduce((min, p) => Math.min(min, p.aqi), 999);
    const yMax = Math.max(top, AQI_LIMIT) + 10;
    const yMin = Math.max(0, Math.min(bottom, AQI_LIMIT) - 10);
    const px = (forest) => PAD_X + (forest / 100) * (CURVE_W - PAD_X * 2);
    const py = (aqi) => CURVE_H - PAD_Y - ((aqi - yMin) / (yMax - yMin || 1)) * (CURVE_H - PAD_Y * 2);
    line.setAttribute('points', series.map((p) => px(p.forest).toFixed(1) + ',' + py(p.aqi).toFixed(1)).join(' '));
    dot.setAttribute('cx', px(state.forest).toFixed(1));
    dot.setAttribute('cy', py(aqiAtForest(state.forest)).toFixed(1));
    if (guide) {
      const gy = py(AQI_LIMIT).toFixed(1);
      guide.setAttribute('y1', gy);
      guide.setAttribute('y2', gy);
      const label = document.getElementById('curve-guide-text');
      if (label) label.setAttribute('y', (Number(gy) - 4).toFixed(1));
    }
    // Rừng kéo AQI xuống 0,4 điểm/1% phủ nên cần (AQI_raw @ R=0 − 100) / 0,4 % rừng.
    const need = Math.ceil((aqiRaw(state.factory, state.cars, 0) - AQI_LIMIT) / 0.4);
    if (need <= 0) {
      needText.textContent = 'Đã dưới ' + AQI_LIMIT;
      capText.textContent = 'rồi — nhà máy và xe đang để thấp, trồng thêm rừng chỉ làm không khí tốt hơn.';
    } else if (need > 100) {
      needText.textContent = 'Rừng hết mức';
      capText.textContent = 'Phủ rừng 100% vẫn còn trên ' + AQI_LIMIT + ' — buộc phải giảm nhà máy hoặc xe.';
    } else {
      needText.textContent = need + '%';
      capText.textContent = 'độ che phủ rừng trở lên để AQI xuống dưới ' + AQI_LIMIT + '.';
    }
  }

  /** Nội dung popup cho từng điểm + trên mô hình, số lấy từ mô hình đang chạy. */
  function spotContent(name) {
    const m = compute();
    const factoryShare = Math.round((0.9 * state.factory) / (0.9 * state.factory + 0.6 * state.cars + 1) * 100);
    if (name === 'factory') {
      return [
        'Nhà máy và khí thải',
        'Nhà máy đóng góp khoảng ' + factoryShare + '% chỉ số AQI ước tính. Công suất hiện tại ' + state.factory + '%.',
        'AQI tổng: ' + m.aqi + ' · ' + m.aqiBand.label,
      ];
    }
    if (name === 'sensor') {
      return [
        'Trạm cảm biến',
        'Trạm đo AQI, PM2.5 và COD theo giờ, gửi số liệu lên hệ thống để phân hạng và cảnh báo.',
        'Đang đọc: AQI ' + m.aqi + ' · PM2.5 ' + dec1(m.pm25) + ' µg/m³',
      ];
    }
    if (name === 'river') {
      return [
        'Dòng sông',
        'Nước thải công nghiệp và sinh hoạt làm tăng nhu cầu oxy hóa (COD).',
        'COD ước tính: ' + dec1(m.cod) + ' mg/L — ' + m.codBand.label,
      ];
    }
    return [
      'Rừng và cây xanh',
      'Cây xanh hấp thụ bụi mịn, giảm nhiệt độ và giữ đất. Độ che phủ hiện tại ' + state.forest + '%.',
      'Giảm khoảng ' + Math.round(state.forest * 0.4) + ' điểm AQI so với để trống',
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

  /** Một lần kéo thanh trượt = vẽ lại toàn bộ bảng số, khung cảnh, công thức, đồ thị. */
  /** Dựng ba thẻ kịch bản một lần; số lấy từ outcome() nên không nhập tay. */
  function buildScenarios() {
    const row = document.getElementById('scenario-row');
    if (!row || row.childElementCount) return;
    Object.keys(PRESETS).forEach(function (key) {
      const p = PRESETS[key];
      const o = outcome(p.factory, p.cars, p.forest);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'scenario-card';
      card.dataset.preset = key;
      card.setAttribute('aria-pressed', 'false');
      const name = document.createElement('span');
      name.className = 'sc-name';
      name.textContent = SCENARIO_LABEL[key] || key;
      const aqi = document.createElement('strong');
      aqi.className = 'sc-aqi';
      aqi.textContent = String(o.aqi);
      const band = document.createElement('span');
      band.className = 'sc-band';
      band.textContent = o.aqiBand.label;
      band.style.background = o.aqiBand.color;
      const cod = document.createElement('span');
      cod.className = 'sc-cod';
      cod.textContent = 'COD ' + dec1(o.cod) + ' mg/L — ' + o.codBand.label;
      const mix = document.createElement('span');
      mix.className = 'sc-mix';
      mix.textContent = 'N ' + p.factory + ' · X ' + p.cars + ' · R ' + p.forest + ' %';
      const delta = document.createElement('span');
      delta.className = 'sc-delta';
      delta.dataset.delta = key;
      card.append(name, aqi, band, cod, mix, delta);
      card.addEventListener('click', function () { applyPreset(key); });
      row.append(card);
    });
  }

  /** So mỗi thẻ kịch bản với kết quả đang hiển thị, đổi liên tục khi kéo thanh trượt. */
  function renderScenarios() {
    const row = document.getElementById('scenario-row');
    if (!row) return;
    const now = compute().aqi;
    Array.from(row.querySelectorAll('.sc-delta')).forEach(function (cell) {
      const key = cell.dataset.delta;
      const p = PRESETS[key];
      if (!p) return;
      const diff = outcome(p.factory, p.cars, p.forest).aqi - now;
      cell.textContent = activePreset === key ? 'đang áp dụng trên mô hình'
        : (diff === 0 ? 'ngang mức hiện tại'
          : (diff > 0 ? 'cao hơn ' + diff : 'thấp hơn ' + (-diff)) + ' AQI so với hiện tại');
    });
  }

  /** Mỗi +10 % trên từng thanh trượt dịch AQI và COD bao nhiêu điểm. */
  function renderSensitivity() {
    const host = document.getElementById('sens-rows');
    if (!host) return;
    if (!host.childElementCount) {
      SENS_INPUTS.forEach(function (item) {
        const line = document.createElement('li');
        line.className = 'sens-row';
        const name = document.createElement('span');
        name.className = 'sens-name';
        name.textContent = item.label;
        const aqi = document.createElement('span');
        aqi.className = 'sens-val';
        aqi.dataset.sens = 'aqi-' + item.key;
        const cod = document.createElement('span');
        cod.className = 'sens-val';
        cod.dataset.sens = 'cod-' + item.key;
        line.append(name, aqi, cod);
        host.append(line);
      });
    }
    const base = outcome(state.factory, state.cars, state.forest);
    SENS_INPUTS.forEach(function (item) {
      const value = state[item.key];
      const step = Math.min(100, value + SENS_STEP) - value;
      const next = { factory: state.factory, cars: state.cars, forest: state.forest };
      next[item.key] = value + step;
      const after = outcome(next.factory, next.cars, next.forest);
      fillSens(host.querySelector('[data-sens="aqi-' + item.key + '"]'), 'AQI ',
        step === 0 ? null : after.aqi - base.aqi, step);
      fillSens(host.querySelector('[data-sens="cod-' + item.key + '"]'), 'COD ',
        step === 0 ? null : round1(after.cod - base.cod), step);
    });
  }

  function fillSens(cell, prefix, delta, step) {
    if (!cell) return;
    cell.classList.toggle('sens-up', delta !== null && delta > 0);
    cell.classList.toggle('sens-down', delta !== null && delta < 0);
    const shown = delta === null ? null
      : (delta === 0 ? '0,0' : (delta > 0 ? '+' : '−') + dec1(Math.abs(delta)));
    cell.textContent = shown === null
      ? prefix + 'đã ở 100 %'
      : prefix + shown + ' khi +' + step + ' %';
  }

  /** Đồng bộ trạng thái chọn giữa tab gọn ở cột phải và thẻ kịch bản ở hàng dưới. */
  function syncPresets() {
    document.querySelectorAll('.model-controls .tab').forEach(function (tab) {
      const active = tab.dataset.preset === activePreset;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.scenario-card').forEach(function (card) {
      const active = card.dataset.preset === activePreset;
      card.classList.toggle('is-active', active);
      card.setAttribute('aria-pressed', String(active));
    });
  }

  function applyPreset(key) {
    const preset = PRESETS[key];
    if (!preset) return;
    activePreset = key;
    Object.assign(state, preset);
    syncPresets();
    render();
  }

  function render() {
    renderOutputs();
    renderScene();
    renderReadout();
    renderBreakdown();
    renderFormula();
    renderCurve();
    renderScenarios();
    renderSensitivity();
    if (activeSpot) showSpot(activeSpot);
  }

  // ---------- 6. Xử lý tương tác ----------
  function bindSliders() {
    const map = { factory: 'slider-factory', cars: 'slider-cars', forest: 'slider-forest' };
    Object.keys(map).forEach((key) => {
      document.getElementById(map[key]).addEventListener('input', (event) => {
        state[key] = Number(event.target.value);
        activePreset = null;
        syncPresets();
        render();
      });
    });
  }

  function bindTabs() {
    Array.from(document.querySelectorAll('.model-controls .tab')).forEach(function (tab) {
      tab.addEventListener('click', function () { applyPreset(tab.dataset.preset); });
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
    buildScale();
    buildScenarios();
    // Thẻ đang chọn phải sáng ngay lần đầu mở trang, không đợi đến lúc bấm.
    syncPresets();
    bindSliders();
    bindTabs();
    bindHotspots();
    bindTilt();
    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
