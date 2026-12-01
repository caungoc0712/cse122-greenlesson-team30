const GreenLessonHome = (() => {
  const TIME_FORMAT = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
  const FEASIBILITY_CLASS = { 'Cao': 'badge-tot', 'Trung bình': 'badge-tb', 'Thấp': 'badge-xau' };
  const AQI_TIPS = {
    tot: 'AQI 0–50 · Không khí tốt, an toàn cho mọi người.',
    tb: 'AQI 51–100 · Chấp nhận được, nhóm nhạy cảm nên hạn chế vận động mạnh ngoài trời lâu.',
    kem: 'AQI 101–150 · Kém, nhóm nhạy cảm nên giảm hoạt động ngoài trời.',
    xau: 'AQI 151–200 · Xấu, mọi người nên đeo khẩu trang khi ra ngoài.',
    nguyhai: 'AQI 201 trở lên · Nguy hại, hạn chế ra ngoài và bật lọc không khí.',
  };
  const LEVEL_LABELS = { tot: 'Tốt', tb: 'Trung bình', kem: 'Kém', xau: 'Xấu', nguyhai: 'Nguy hại' };
  let newsItems = [];
  let newsLevel = 'all';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function formatTime(iso) {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '' : TIME_FORMAT.format(date);
  }

  function showLoading(container, count) {
    container.replaceChildren();
    container.setAttribute('aria-busy', 'true');
    for (let i = 0; i < count; i++) {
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

  function renderNews(items, container) {
    container.replaceChildren();
    container.setAttribute('aria-busy', 'false');
    for (const item of items) {
      const card = element('article', 'news-card');
      card.dataset.level = item.level.key;
      const top = element('div', 'news-top');
      const ident = element('div', 'news-ident');
      ident.append(element('h3', 'news-sensor', item.sensor), element('p', 'news-location', item.location));
      const badge = element('span', 'badge badge-' + item.level.key, item.level.label);
      badge.tabIndex = 0;
      badge.setAttribute('role', 'note');
      badge.dataset.tip = AQI_TIPS[item.level.key] || '';
      badge.setAttribute('aria-label', item.level.label + '. ' + (AQI_TIPS[item.level.key] || ''));
      top.append(ident, badge);

      const value = element('div', 'news-value');
      value.append(element('strong', 'aqi-value', String(item.aqi)), element('span', 'aqi-unit', 'AQI'));

      const metrics = element('ul', 'news-metrics');
      const pm = element('li');
      pm.append('PM2.5 ', element('strong', null, String(item.pm25) + ' µg/m³'));
      const cod = element('li');
      cod.append('COD ', element('strong', null, String(item.cod) + ' mg/L'));
      metrics.append(pm, cod);

      card.append(top, value, metrics, element('p', 'news-time', 'Cập nhật ' + formatTime(item.recordedAt)));
      container.append(card);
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
      showState(list, 'Không có trạm ở mức ' + label, 'Chọn "Tất cả" để xem mọi trạm hoặc đổi bộ lọc khác.');
      return;
    }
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

  async function loadNews() {
    const list = document.getElementById('news-list');
    if (!list) return;
    showLoading(list, 3);
    try {
      newsItems = await window.GreenLessonAPI.getNews();
      if (!newsItems.length) {
        showState(list, 'Chưa có số liệu', 'Hiện chưa có dữ liệu từ trạm cảm biến nào.');
        return;
      }
      filterNews(newsLevel);
    } catch (error) {
      showState(
        list,
        'Không tải được dữ liệu',
        'Hãy mở trang bằng Live Server (địa chỉ http) hoặc chạy json-server ở cổng 3000.',
        { label: 'Thử lại', onClick: loadNews },
      );
    }
  }

  async function loadTips() {
    const list = document.getElementById('tips-list');
    if (!list) return;
    showLoading(list, 3);
    try {
      const items = await window.GreenLessonAPI.getTips();
      if (!items.length) {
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
    loadNews();
    loadTips();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
