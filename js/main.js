const GreenLessonHome = (() => {
  const REFRESH_INTERVAL_MS = 15 * 60 * 1000;
  const TIME_FORMAT = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const HOURLY_TIME_FORMAT = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
  });
  const HOURLY_DATE_FORMAT = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
  });
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const NUMBER_FORMAT = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
  const FEASIBILITY_CLASS = { 'Cao': 'badge-tot', 'Trung bình': 'badge-tb', 'Thấp': 'badge-xau' };
  const AQI_TIPS = {
    tot: 'US AQI 0–50 · Không khí tốt.',
    tb: 'US AQI 51–100 · Trung bình; nhóm nhạy cảm nên thận trọng khi vận động lâu ngoài trời.',
    kem: 'US AQI 101–150 · Không tốt cho nhóm nhạy cảm.',
    xau: 'US AQI 151–200 · Không tốt; mọi người nên giảm hoạt động ngoài trời kéo dài.',
    ratxau: 'US AQI 201–300 · Rất không tốt; nên hạn chế ra ngoài.',
    nguyhai: 'US AQI từ 301 · Nguy hại; tránh hoạt động ngoài trời nếu có thể.',
  };
  const LEVEL_LABELS = {
    tot: 'Tốt',
    tb: 'Trung bình',
    kem: 'Không tốt cho nhóm nhạy cảm',
    xau: 'Không tốt',
    ratxau: 'Rất không tốt',
    nguyhai: 'Nguy hại',
  };
  let newsItems = [];
  let newsMeta = null;
  let newsLevel = 'all';
  let newsLoading = false;
  let lastNewsLoad = 0;
  let newsRefreshTimer = null;
  let hourlyCityId = '';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function svgElement(tag, attributes = {}, text) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, String(value)));
    if (text != null) node.textContent = text;
    return node;
  }

  function formatTime(iso) {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? 'không rõ thời gian' : TIME_FORMAT.format(date);
  }

  function formatMetric(value) {
    return Number.isFinite(Number(value)) ? NUMBER_FORMAT.format(Number(value)) : '—';
  }

  function rankingScope(meta) {
    const rawCoverage = Number(meta && meta.coverageCount);
    const rawValid = Number(meta && meta.validCityCount);
    const rawDisplay = Number(meta && meta.displayCount);
    const coverageCount = Number.isInteger(rawCoverage) && rawCoverage > 0 ? rawCoverage : 30;
    const validCityCount = Number.isInteger(rawValid) && rawValid >= 0
      ? Math.min(rawValid, coverageCount)
      : coverageCount;
    const displayCount = Number.isInteger(rawDisplay) && rawDisplay > 0
      ? Math.min(rawDisplay, newsItems.length)
      : Math.min(5, newsItems.length);
    return { coverageCount, validCityCount, displayCount };
  }

  function showLoading(container, count) {
    container.replaceChildren();
    container.setAttribute('aria-busy', 'true');
    for (let i = 0; i < count; i += 1) {
      const card = element('div', 'skeleton-card');
      card.append(
        element('div', 'sk sk-line sk-w60'),
        element('div', 'sk sk-line sk-w30'),
        element('div', 'sk sk-block'),
      );
      container.append(card);
    }
  }

  function showState(container, title, message, action) {
    container.replaceChildren();
    container.setAttribute('aria-busy', 'false');
    const box = element('div', 'state');
    box.append(element('p', 'state-title', title), element('p', 'state-text', message));
    if (action) {
      const button = element('button', 'btn btn-ghost btn-sm', action.label);
      button.type = 'button';
      button.addEventListener('click', action.onClick);
      box.append(button);
    }
    container.append(box);
  }

  function appendMetric(list, label, value, unit) {
    if (value == null || value === '' || typeof value === 'boolean' || !Number.isFinite(Number(value))) return;
    const item = element('li');
    item.append(label + ' ', element('strong', null, formatMetric(value) + ' ' + unit));
    list.append(item);
  }

  function renderNews(items, container) {
    container.replaceChildren();
    container.setAttribute('aria-busy', 'false');
    for (const item of items) {
      const card = element('article', 'news-card' + (newsMeta && newsMeta.isStale ? ' is-stale' : ''));
      card.dataset.level = item.level.key;
      const top = element('div', 'news-top');
      const ident = element('div', 'news-ident');
      const heading = element('div', 'news-heading');
      const providedRank = Number(item.rank);
      const rank = Number.isInteger(providedRank) && providedRank > 0
        ? providedRank
        : newsItems.indexOf(item) + 1;
      const rankBadge = element('span', 'news-rank', '#' + rank);
      rankBadge.dataset.rank = String(rank);
      rankBadge.setAttribute('aria-label', 'Hạng ' + rank);
      heading.append(rankBadge, element('h3', 'news-sensor', item.sensor));
      ident.append(heading, element('p', 'news-location', item.location));
      const badge = element('span', 'badge badge-' + item.level.key, item.level.label);
      badge.tabIndex = 0;
      badge.setAttribute('role', 'note');
      badge.dataset.tip = AQI_TIPS[item.level.key] || '';
      badge.setAttribute('aria-label', item.level.label + '. ' + (AQI_TIPS[item.level.key] || ''));
      top.append(ident, badge);

      const value = element('div', 'news-value');
      value.append(
        element('strong', 'aqi-value', String(item.aqi)),
        element('span', 'aqi-unit', newsMeta && newsMeta.standard ? newsMeta.standard : 'AQI'),
      );

      const metrics = element('ul', 'news-metrics');
      appendMetric(metrics, 'PM2.5', item.pm25, 'µg/m³');
      appendMetric(metrics, 'PM10', item.pm10, 'µg/m³');
      appendMetric(metrics, 'NO₂', item.no2, 'µg/m³');

      const timeLabel = newsMeta && newsMeta.isFallback ? 'Bản ghi mẫu ' : 'Thời điểm mô hình ';
      card.append(top, value, metrics, element('p', 'news-time', timeLabel + formatTime(item.recordedAt)));
      container.append(card);
    }
  }

  function hourlyPeriodLabel(period) {
    if (period === 'past') return 'Mốc trước';
    if (period === 'current') return 'Hiện tại';
    return 'Dự báo';
  }

  function showHourlyState(message) {
    const state = document.getElementById('hourly-state');
    const content = document.getElementById('hourly-content');
    if (state) {
      state.hidden = false;
      state.textContent = message;
    }
    if (content) content.hidden = true;
  }

  function appendHourlyLine(svg, points, indexes, xForIndex, yForValue, className) {
    let segment = [];
    const flush = () => {
      if (segment.length > 1) {
        svg.append(svgElement('polyline', {
          class: className,
          points: segment.join(' '),
        }));
      }
      segment = [];
    };
    for (const index of indexes) {
      const point = points[index];
      if (!point || point.aqi == null) {
        flush();
        continue;
      }
      segment.push(xForIndex(index) + ',' + yForValue(point.aqi));
    }
    flush();
  }

  function renderHourlyChart(item) {
    const svg = document.getElementById('hourly-chart');
    if (!svg) return;
    const points = item.hourly;
    const values = points.filter((point) => point.aqi != null).map((point) => point.aqi);
    const observedMax = Math.max(item.aqi, ...values);
    const yMax = observedMax <= 100
      ? 100
      : observedMax <= 200
        ? 200
        : observedMax <= 300
          ? 300
          : observedMax <= 500
            ? 500
            : Math.ceil(observedMax / 100) * 100;
    const width = 1040;
    const height = 320;
    const margin = { top: 24, right: 24, bottom: 64, left: 54 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const xForIndex = (index) => margin.left + (index / (points.length - 1)) * plotWidth;
    const yForValue = (value) => margin.top + (1 - Math.min(value, yMax) / yMax) * plotHeight;

    svg.replaceChildren();
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('aria-labelledby', 'hourly-chart-title hourly-chart-desc');
    svg.append(
      svgElement('title', { id: 'hourly-chart-title' }, 'Biểu đồ US AQI theo giờ tại ' + item.sensor),
      svgElement(
        'desc',
        { id: 'hourly-chart-desc' },
        'Biểu đồ gồm 12 giờ trước, giờ hiện tại và 12 giờ dự báo. Bảng số liệu chi tiết nằm ngay bên dưới biểu đồ.',
      ),
    );

    const bands = [
      [0, 50, 'tot'],
      [50, 100, 'tb'],
      [100, 150, 'kem'],
      [150, 200, 'xau'],
      [200, 300, 'ratxau'],
      [300, yMax, 'nguyhai'],
    ];
    bands.forEach(([from, to, key]) => {
      if (from >= yMax || to <= from) return;
      const upper = Math.min(to, yMax);
      svg.append(svgElement('rect', {
        class: 'hourly-band hourly-band-' + key,
        x: margin.left,
        y: yForValue(upper),
        width: plotWidth,
        height: yForValue(from) - yForValue(upper),
        'aria-hidden': 'true',
      }));
    });

    const ticks = [0, 50, 100, 150, 200, 300, 500]
      .filter((value) => value <= yMax);
    if (!ticks.includes(yMax)) ticks.push(yMax);
    ticks.forEach((value) => {
      const y = yForValue(value);
      svg.append(
        svgElement('line', {
          class: 'hourly-grid-line',
          x1: margin.left,
          x2: width - margin.right,
          y1: y,
          y2: y,
          'aria-hidden': 'true',
        }),
        svgElement('text', {
          class: 'hourly-axis-label hourly-axis-y',
          x: margin.left - 10,
          y: y + 4,
          'text-anchor': 'end',
        }, String(value)),
      );
    });

    const currentIndex = points.findIndex((point) => point.period === 'current');
    if (currentIndex >= 0) {
      const currentX = xForIndex(currentIndex);
      svg.append(
        svgElement('line', {
          class: 'hourly-current-line',
          x1: currentX,
          x2: currentX,
          y1: margin.top,
          y2: height - margin.bottom,
          'aria-hidden': 'true',
        }),
        svgElement('text', {
          class: 'hourly-current-label',
          x: currentX,
          y: margin.top + 14,
          'text-anchor': 'middle',
        }, 'Hiện tại'),
      );
    }

    const pastIndexes = points.map((_point, index) => index).filter((index) => index <= currentIndex);
    const forecastIndexes = points.map((_point, index) => index).filter((index) => index >= currentIndex);
    appendHourlyLine(svg, points, pastIndexes, xForIndex, yForValue, 'hourly-line is-past');
    appendHourlyLine(svg, points, forecastIndexes, xForIndex, yForValue, 'hourly-line is-forecast');

    points.forEach((point, index) => {
      if (point.aqi != null) {
        const level = window.GreenLessonAPI.classifyAqi(point.aqi);
        const circle = svgElement('circle', {
          class: 'hourly-point is-' + point.period,
          cx: xForIndex(index),
          cy: yForValue(point.aqi),
          r: point.period === 'current' ? 6 : 4,
        });
        circle.append(svgElement(
          'title',
          {},
          formatTime(point.recordedAt) + ': ' + point.aqi + ' US AQI · ' + level.label,
        ));
        svg.append(circle);
      }
      if (index % 3 === 0 || index === points.length - 1) {
        const date = new Date(point.recordedAt);
        svg.append(
          svgElement('text', {
            class: 'hourly-axis-label hourly-axis-x',
            x: xForIndex(index),
            y: height - margin.bottom + 24,
            'text-anchor': 'middle',
          }, HOURLY_TIME_FORMAT.format(date)),
          svgElement('text', {
            class: 'hourly-axis-date',
            x: xForIndex(index),
            y: height - margin.bottom + 44,
            'text-anchor': 'middle',
          }, HOURLY_DATE_FORMAT.format(date)),
        );
      }
    });
  }

  function renderHourlyTable(item) {
    const body = document.getElementById('hourly-table-body');
    const caption = document.getElementById('hourly-table-caption');
    if (!body || !caption) return;
    body.replaceChildren();
    caption.textContent = 'US AQI theo giờ tại ' + item.sensor + ', giờ Việt Nam';
    item.hourly.forEach((point) => {
      const row = element('tr', point.period === 'current' ? 'is-current' : '');
      const timeCell = element('td');
      const time = element('time', null, formatTime(point.recordedAt));
      time.dateTime = point.recordedAt;
      timeCell.append(time);
      const periodCell = element('td', 'hourly-period hourly-period-' + point.period, hourlyPeriodLabel(point.period));
      const valueCell = element('td');
      const levelCell = element('td');
      if (point.aqi == null) {
        valueCell.textContent = '—';
        levelCell.textContent = 'Chưa có số liệu';
      } else {
        const level = window.GreenLessonAPI.classifyAqi(point.aqi);
        valueCell.append(element('strong', null, String(point.aqi)));
        levelCell.append(element('span', 'badge badge-' + level.key, level.label));
      }
      row.append(timeCell, periodCell, valueCell, levelCell);
      body.append(row);
    });
  }

  function renderHourlyView() {
    const select = document.getElementById('hourly-city');
    const state = document.getElementById('hourly-state');
    const content = document.getElementById('hourly-content');
    const summary = document.getElementById('hourly-summary');
    if (!select || !state || !content || !summary) return;
    if (!newsItems.length) {
      select.disabled = true;
      select.replaceChildren(element('option', null, 'Chưa có thành phố'));
      showHourlyState('Chưa có dữ liệu thành phố để hiển thị theo giờ.');
      return;
    }

    const preferredId = hourlyCityId || select.value;
    select.replaceChildren();
    newsItems.forEach((item) => {
      const option = element('option', null, '#' + item.rank + ' · ' + item.sensor + ' — AQI ' + item.aqi);
      option.value = item.id;
      select.append(option);
    });
    const selected = newsItems.find((item) => item.id === preferredId) || newsItems[0];
    hourlyCityId = selected.id;
    select.value = selected.id;
    select.disabled = false;

    if (!Array.isArray(selected.hourly) || !selected.hourly.length) {
      showHourlyState('Chưa có chuỗi AQI theo giờ cho ' + selected.sensor + '. Hãy kiểm tra lại khi có kết nối trực tuyến.');
      return;
    }

    const forecastValues = selected.hourly.filter(
      (point) => point.period === 'forecast' && point.aqi != null,
    );
    const forecastPeak = forecastValues.reduce(
      (highest, point) => !highest || point.aqi > highest.aqi ? point : highest,
      null,
    );
    summary.textContent = selected.sensor + ' · hiện tại ' + selected.aqi + ' US AQI ('
      + selected.level.label + ')' + (forecastPeak
        ? ' · cao nhất trong 12 giờ tới ' + forecastPeak.aqi + ' lúc '
          + HOURLY_TIME_FORMAT.format(new Date(forecastPeak.recordedAt))
        : ' · chưa có đủ số liệu dự báo 12 giờ tới');
    state.hidden = true;
    content.hidden = false;
    renderHourlyChart(selected);
    renderHourlyTable(selected);
  }

  function bindHourlyView() {
    const select = document.getElementById('hourly-city');
    if (!select) return;
    select.addEventListener('change', () => {
      hourlyCityId = select.value;
      renderHourlyView();
    });
  }

  function attributionLink(label, href) {
    const link = element('a', null, label);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function renderNewsMeta(meta) {
    const status = document.getElementById('news-status');
    const statusText = document.getElementById('news-status-text');
    const source = document.getElementById('news-source');
    if (!status || !statusText || !source) return;
    const scope = rankingScope(meta);

    status.className = 'news-status';
    if (meta.isFallback) {
      status.classList.add('is-demo');
      statusText.textContent = 'Dữ liệu mẫu · phạm vi ' + scope.validCityCount + '/' + scope.coverageCount + ' đô thị';
    } else if (meta.isStale) {
      status.classList.add('is-stale');
      statusText.textContent = 'Dữ liệu lưu gần nhất · ' + scope.validCityCount + '/' + scope.coverageCount + ' đô thị hợp lệ';
    } else {
      status.classList.add('is-live');
      statusText.textContent = 'Đã xếp hạng ' + scope.displayCount + ' thành phố · ' + scope.validCityCount + '/' + scope.coverageCount + ' đô thị hợp lệ';
    }

    source.replaceChildren();
    if (meta.source === 'Open-Meteo') {
      source.append(
        'Xếp hạng chọn ',
        String(scope.displayCount),
        ' thành phố có US AQI cao nhất trong ',
        String(scope.validCityCount),
        ' đô thị có dữ liệu hợp lệ trên ',
        String(scope.coverageCount),
        ' đô thị tham chiếu; nếu bằng điểm, thứ tự được xác định theo tên thành phố. Kết quả không đại diện cho toàn bộ mọi thành phố Việt Nam. Dữ liệu mô hình khu vực ',
        attributionLink('CAMS Global', 'https://ads.atmosphere.copernicus.eu/datasets/cams-global-atmospheric-composition-forecasts?tab=overview'),
        ' qua ',
        attributionLink('Open-Meteo', 'https://open-meteo.com/en/docs/air-quality-api'),
        ' · ',
        attributionLink('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'),
        '. Độ phân giải khoảng 45 km; mô hình phát hành dự báo mới khoảng 12 giờ/lần. Đây không phải phép đo tại trạm mặt đất. ',
      );
      if (meta.warning) source.append(meta.warning);
      return;
    }
    source.textContent = 'Phạm vi ' + scope.validCityCount + '/' + scope.coverageCount
      + ' đô thị tham chiếu. ' + (meta.warning || 'Đang hiển thị dữ liệu minh họa cục bộ.');
  }

  function setNewsLoading(loading) {
    const refresh = document.getElementById('news-refresh');
    const status = document.getElementById('news-status');
    const statusText = document.getElementById('news-status-text');
    if (refresh) {
      refresh.disabled = loading;
      refresh.classList.toggle('is-loading', loading);
      refresh.textContent = loading ? 'Đang kiểm tra…' : 'Kiểm tra lại';
    }
    if (loading && !newsItems.length && status && statusText) {
      status.className = 'news-status is-loading';
      statusText.textContent = 'Đang kết nối nguồn dữ liệu…';
    }
  }

  function renderTips(items, container) {
    container.replaceChildren();
    container.setAttribute('aria-busy', 'false');
    for (const tip of items) {
      const card = element('article', 'tip-card');
      const head = element('div', 'tip-head');
      head.append(
        element('h3', 'tip-title', tip.wasteType),
        element('span', 'badge ' + (FEASIBILITY_CLASS[tip.feasibility] || 'badge-tb'), 'Khả thi: ' + tip.feasibility),
      );
      card.append(
        head,
        element('p', 'tip-process', tip.process),
        element('p', 'tip-summary', tip.summary),
      );
      container.append(card);
    }
  }

  function filterNews(level) {
    newsLevel = level;
    const list = document.getElementById('news-list');
    const visible = level === 'all' ? newsItems : newsItems.filter((item) => item.level.key === level);
    document.querySelectorAll('#news-filter .chip').forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.level === level));
    });
    if (!visible.length) {
      const label = (LEVEL_LABELS[level] || '').toLowerCase();
      if (window.GLPageState) window.GLPageState.show('empty');
      showState(list, 'Không có thành phố ở mức ' + label, 'Chọn "Tất cả" để xem đủ top 5 hoặc đổi bộ lọc khác.');
      return;
    }
    if (window.GLPageState) window.GLPageState.clear();
    renderNews(visible, list);
  }

  function bindFilter() {
    const bar = document.getElementById('news-filter');
    if (!bar) return;
    bar.addEventListener('click', (event) => {
      const chip = event.target.closest('.chip');
      if (!chip) return;
      filterNews(chip.dataset.level);
    });
  }

  /* ----- bốn màn trạng thái của trang (xem docs/screen-list.md, mục trạng thái) ----- */
  var stateHost = document.querySelector('[data-state-host]');
  var stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  var DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';


  function showState(kind) {
    stateBoxes.forEach(function (box) {
      box.hidden = box.getAttribute('data-page-state') !== (DEMO_PIN || kind);
    });
    if (stateHost) stateHost.hidden = Boolean(kind);
  }

  window.GLPageState = {
    show: showState,
    clear: function () { showState(''); },
    flash: function (kind) {
      showState(kind);
      setTimeout(showState.bind(null, ''), 2500);
    },
  };

  stateBoxes.forEach(bindStateRetry);

  function bindStateRetry(box) {
    var retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', function () { window.location.reload(); });
  }

  var demoState = new URLSearchParams(window.location.search).get('state');
  if (demoState && stateBoxes.some(function (b) { return b.getAttribute('data-page-state') === demoState; })) {
    showState(demoState);
  }

  async function loadNews(options = {}) {
    const list = document.getElementById('news-list');
    if (!list || newsLoading) return;
    if (newsRefreshTimer) window.clearTimeout(newsRefreshTimer);
    newsLoading = true;
    if (window.GLPageState) window.GLPageState.show('loading');
    if (!newsItems.length) showLoading(list, 5);
    setNewsLoading(true);
    try {
      const payload = await window.GreenLessonAPI.getAirQuality({ force: options.force === true });
      newsItems = payload.items;
      newsMeta = payload.meta;
      if (!newsItems.length) {
        if (window.GLPageState) window.GLPageState.show('empty');
        showState(list, 'Chưa có số liệu', 'Nguồn hiện chưa trả dữ liệu hợp lệ để xếp hạng thành phố.');
        showHourlyState('Nguồn hiện chưa trả chuỗi AQI theo giờ hợp lệ.');
        return;
      }
      filterNews(newsLevel);
      renderNewsMeta(newsMeta);
      renderHourlyView();
      lastNewsLoad = Date.now();
      if (window.GLPageState) window.GLPageState.flash('success');
    } catch (error) {
      if (newsItems.length && newsMeta) {
        newsMeta = {
          ...newsMeta,
          isStale: true,
          warning: 'Lần kiểm tra mới nhất thất bại; đang giữ dữ liệu đã tải trước đó.',
          refreshAfterSeconds: 60,
        };
        filterNews(newsLevel);
        renderNewsMeta(newsMeta);
      } else {
        if (window.GLPageState) window.GLPageState.show('error');
        showState(
          list,
          'Không tải được dữ liệu',
          'Không thể kết nối nguồn trực tuyến hoặc dữ liệu dự phòng.',
          { label: 'Thử lại', onClick: () => loadNews({ force: true }) },
        );
        showHourlyState('Không tải được chuỗi AQI theo giờ. Hãy thử kiểm tra lại kết nối.');
      }
    } finally {
      newsLoading = false;
      setNewsLoading(false);
      scheduleNewsRefresh(newsMeta ? newsMeta.refreshAfterSeconds : 60);
    }
  }

  function scheduleNewsRefresh(seconds) {
    if (newsRefreshTimer) window.clearTimeout(newsRefreshTimer);
    const safeSeconds = Math.min(30 * 60, Math.max(60, Number(seconds) || 60));
    newsRefreshTimer = window.setTimeout(() => {
      if (document.visibilityState === 'visible' && navigator.onLine !== false) {
        loadNews({ force: true });
        return;
      }
      scheduleNewsRefresh(60);
    }, safeSeconds * 1000);
  }

  function bindNewsRefresh() {
    const refresh = document.getElementById('news-refresh');
    if (refresh) refresh.addEventListener('click', () => loadNews({ force: true }));

    document.addEventListener('visibilitychange', () => {
      if (
        document.visibilityState === 'visible'
        && navigator.onLine !== false
        && Date.now() - lastNewsLoad >= REFRESH_INTERVAL_MS
      ) {
        loadNews({ force: true });
      }
    });
    window.addEventListener('online', () => loadNews({ force: true }));
    window.addEventListener('offline', () => {
      if (!newsMeta || !newsItems.length) return;
      newsMeta = {
        ...newsMeta,
        isStale: true,
        warning: 'Thiết bị đang ngoại tuyến; đang giữ dữ liệu đã tải trước đó.',
        refreshAfterSeconds: 60,
      };
      filterNews(newsLevel);
      renderNewsMeta(newsMeta);
      scheduleNewsRefresh(60);
    });
  }

  async function loadTips() {
    const list = document.getElementById('tips-list');
    if (!list) return;
    showLoading(list, 3);
    try {
      const items = await window.GreenLessonAPI.getTips();
      if (!items.length) {
        // Khối cẩm nang nằm ngoài vùng dữ liệu chính của trang nên dựng trạng thái trực tiếp.
        showState(list, 'Chưa có cẩm nang', 'Quản trị viên chưa duyệt hướng dẫn tái chế nào.');
        return;
      }
      renderTips(items, list);
    } catch (error) {
      showState(list, 'Không tải được cẩm nang', 'Kiểm tra kết nối dữ liệu rồi thử lại.', {
        label: 'Thử lại',
        onClick: loadTips,
      });
    }
  }

  function init() {
    bindFilter();
    bindNewsRefresh();
    bindHourlyView();
    // bindStateRetry(box) da duoc goi qua stateBoxes.forEach o tren; goi khong tham so tai day lam
    // box undefined, TypeError nan va loadNews()/loadTips() khong chay -> #news-list va #tips-list rong.
    loadNews();
    loadTips();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
