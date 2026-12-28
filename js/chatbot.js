const GreenLessonChatbot = (() => {
  const STORAGE_KEY = 'greenlesson-chat-history-v1';
  const MAX_HISTORY = 30;
  const MAX_INPUT_LENGTH = 300;
  const AI_HISTORY_LIMIT = 10;
  const AI_TIMEOUT = 25000;
  const CHAT_ENDPOINT = '/api/chat';
  const WELCOME_MESSAGE = {
    role: 'bot',
    text: 'Xin chào! Mình là Trợ lý Xanh. Mình có thể giúp bạn tìm hiểu AQI, PM2.5, COD, tái chế và cách sử dụng mô hình môi trường.',
  };
  const QUICK_QUESTIONS = [
    'AQI mới nhất',
    'AQI là gì?',
    'Xử lý pin cũ thế nào?',
    'Cách dùng mô hình?',
  ];
  const FALLBACK_RECYCLE = {
    nhua: 'Làm sạch → Phân loại → Tái chế hạt. Hãy súc rửa chai lọ trước khi bỏ vào thùng tái chế.',
    giay: 'Thu gom → Loại tạp chất → Nghiền bột. Hãy giữ giấy khô và gấp phẳng.',
    pin: 'Thu gom riêng → Xử lý chuyên dụng. Không bỏ pin hoặc ắc quy vào thùng rác sinh hoạt.',
    thuy_tinh: 'Rửa → Nghiền → Nấu chảy. Hãy bọc kỹ mảnh vỡ trước khi đem thu gom.',
    huu_co: 'Ủ compost → Phân bón. Hãy tách riêng rau củ và thức ăn thừa phù hợp để ủ.',
  };

  let root;
  let launcher;
  let panel;
  let messagesNode;
  let suggestionsNode;
  let form;
  let input;
  let sendButton;
  let statusNode;
  let noteNode;
  let feedback;
  const STATIC_SITE = location.protocol === 'file:' || location.hostname.endsWith('.github.io');
  let geminiConfigured;
  let isBusy = false;
  let activeRequest = 0;
  let activeController = null;
  let messages = loadHistory();

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function appendInline(parent, text) {
    const parts = String(text).split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
    parts.forEach((part) => {
      if (!part) return;
      if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) {
        const strong = document.createElement('strong');
        strong.textContent = part.slice(2, -2);
        parent.append(strong);
        return;
      }
      if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) {
        const em = document.createElement('em');
        em.textContent = part.slice(1, -1);
        parent.append(em);
        return;
      }
      parent.append(document.createTextNode(part));
    });
  }

  function appendFormattedText(parent, text) {
    let list = null;
    let listTag = '';
    String(text).split(/\r?\n/).forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line) {
        list = null;
        return;
      }
      const heading = /^#{1,6}\s+(.*)$/.exec(line);
      const ordered = /^\d+[.)]\s+(.*)$/.exec(line);
      const bullet = /^[-•*]\s+(.*)$/.exec(line);
      if (heading) {
        list = null;
        const title = document.createElement('p');
        title.className = 'chatbot-bubble-heading';
        appendInline(title, heading[1]);
        parent.append(title);
        return;
      }
      if (ordered || bullet) {
        const tag = ordered ? 'OL' : 'UL';
        if (!list || listTag !== tag) {
          list = document.createElement(tag.toLowerCase());
          list.className = 'chatbot-bubble-list';
          listTag = tag;
          parent.append(list);
        }
        const item = document.createElement('li');
        appendInline(item, ordered ? ordered[1] : bullet[1]);
        list.append(item);
        return;
      }
      list = null;
      const paragraph = document.createElement('p');
      appendInline(paragraph, line);
      parent.append(paragraph);
    });
  }

  function normalize(value) {
    return String(value)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function includesAny(text, terms) {
    return terms.some((term) => text.includes(term));
  }

  function includesPhrase(text, phrase) {
    return (' ' + text + ' ').includes(' ' + phrase + ' ');
  }

  function safeAction(action) {
    if (!action || typeof action.label !== 'string' || typeof action.href !== 'string') return null;
    if (!/^#[a-z0-9-]+$/i.test(action.href)) return null;
    return {
      label: action.label.slice(0, 60),
      href: action.href,
    };
  }

  function newAnswerId() {
    return window.crypto.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [WELCOME_MESSAGE];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [WELCOME_MESSAGE];
      const valid = parsed
        .filter((item) => item && (item.role === 'bot' || item.role === 'user') && typeof item.text === 'string')
        .slice(-MAX_HISTORY)
        .map((item, index, history) => {
          const message = { role: item.role, text: item.text.slice(0, 1200), action: safeAction(item.action) };
          // Tin cũ chưa có mã: chỉ nhận diện câu trả lời khi có câu hỏi liền trước.
          if (item.role === 'bot' && (item.answerId || history[index - 1]?.role === 'user') && !item.failed) {
            message.answerId = typeof item.answerId === 'string' && item.answerId ? item.answerId : newAnswerId();
            message.source = ['gemini', 'live', 'local'].includes(item.source) ? item.source : 'unknown';
          }
          if (item.failed) message.failed = true;
          return message;
        });
      return valid.length ? valid : [WELCOME_MESSAGE];
    } catch (error) {
      return [WELCOME_MESSAGE];
    }
  }

  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_HISTORY)));
    } catch (error) {
      // Chatbot vẫn hoạt động khi trình duyệt chặn localStorage.
    }
  }

  function createInterface() {
    root = element('div', 'chatbot-widget');
    root.id = 'greenlesson-chatbot';
    root.innerHTML =
      '<section class="chatbot-panel" id="chatbot-panel" role="dialog" aria-modal="false" aria-labelledby="chatbot-title" hidden>' +
        '<header class="chatbot-header">' +
          '<div class="chatbot-avatar" aria-hidden="true">' +
            '<svg viewBox="0 0 24 24" focusable="false"><path d="M5 19c0-8 5.5-13 14-14-1 8.5-5.5 14-14 14Z" fill="currentColor"/><path d="M5 19c3-6 7-9.5 12-11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
          '</div>' +
          '<div class="chatbot-heading">' +
            '<h2 id="chatbot-title">Trợ lý Xanh</h2>' +
            '<p class="chatbot-status" aria-live="polite">Đang kiểm tra Gemini...</p>' +
          '</div>' +
          '<div class="chatbot-header-actions">' +
            '<button class="chatbot-icon-button" type="button" data-chat-action="reset" aria-label="Bắt đầu cuộc trò chuyện mới" title="Cuộc trò chuyện mới">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12a8 8 0 1 0 2.34-5.66L4 8.68M4 4v4.68h4.68" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
            '</button>' +
            '<button class="chatbot-icon-button" type="button" data-chat-action="close" aria-label="Đóng Trợ lý Xanh">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
            '</button>' +
          '</div>' +
        '</header>' +
        '<div class="chatbot-messages" role="log" aria-live="polite" aria-relevant="additions" aria-label="Nội dung trò chuyện"></div>' +
        '<div class="chatbot-suggestions" aria-label="Câu hỏi gợi ý"></div>' +
        '<form class="chatbot-form">' +
          '<label class="chatbot-sr-only" for="chatbot-input">Nhập câu hỏi cho Trợ lý Xanh</label>' +
          '<input id="chatbot-input" type="text" maxlength="' + MAX_INPUT_LENGTH + '" autocomplete="off" enterkeyhint="send" placeholder="Hỏi về AQI, tái chế..." required />' +
          '<button class="chatbot-send" type="submit" aria-label="Gửi câu hỏi">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m4 4 17 8-17 8 3-8-3-8Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 12h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
          '</button>' +
        '</form>' +
        '<details class="chatbot-stats" hidden></details>' +
        '<p class="chatbot-note">Đang kiểm tra nguồn trả lời…</p>' +
      '</section>' +
      '<button class="chatbot-launcher" type="button" aria-expanded="false" aria-controls="chatbot-panel" aria-label="Mở Trợ lý Xanh">' +
        '<span class="chatbot-launcher-icon" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" focusable="false"><path d="M5.5 5.5h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3v-3H5.5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>' +
        '</span>' +
        '<span class="chatbot-launcher-label">Hỏi Trợ lý Xanh</span>' +
      '</button>';

    document.body.append(root);
    launcher = root.querySelector('.chatbot-launcher');
    panel = root.querySelector('.chatbot-panel');
    messagesNode = root.querySelector('.chatbot-messages');
    suggestionsNode = root.querySelector('.chatbot-suggestions');
    form = root.querySelector('.chatbot-form');
    input = root.querySelector('#chatbot-input');
    sendButton = root.querySelector('.chatbot-send');
    statusNode = root.querySelector('.chatbot-status');
    noteNode = root.querySelector('.chatbot-note');
    feedback = GreenLessonChatFeedback.init(root.querySelector('.chatbot-stats'));
  }

  function renderMessage(message) {
    const item = element('article', 'chatbot-message chatbot-message-' + message.role);
    const speaker = element(
      'span',
      'chatbot-sr-only',
      message.role === 'user' ? 'Bạn: ' : 'Trợ lý Xanh: ',
    );
    item.append(speaker);

    if (message.role === 'bot') {
      const avatar = element('span', 'chatbot-message-avatar');
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = 'G';
      item.append(avatar);
    }

    const bubble = element('div', 'chatbot-bubble');
    appendFormattedText(bubble, message.text);
    const action = safeAction(message.action);
    if (action) {
      const link = element('a', 'chatbot-message-link', action.label);
      link.href = action.href;
      link.addEventListener('click', (event) => navigateToSection(event, action.href));
      bubble.append(link);
    }
    if (message.answerId) feedback.attach(bubble, message);
    item.append(bubble);
    messagesNode.append(item);
  }

  function renderHistory() {
    messagesNode.replaceChildren();
    messages.forEach(renderMessage);
    scrollToLatest(false);
  }

  function renderSuggestions() {
    suggestionsNode.replaceChildren();
    QUICK_QUESTIONS.forEach((question) => {
      const button = element('button', 'chatbot-suggestion', question);
      button.type = 'button';
      button.addEventListener('click', () => submitMessage(question));
      suggestionsNode.append(button);
    });
  }

  function scrollToLatest(smooth = true) {
    const behavior = smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto';
    if (typeof messagesNode.scrollTo === 'function') {
      messagesNode.scrollTo({ top: messagesNode.scrollHeight, behavior });
    } else {
      messagesNode.scrollTop = messagesNode.scrollHeight;
    }
  }

  function addMessage(message) {
    const clean = {
      role: message.role === 'user' ? 'user' : 'bot',
      text: String(message.text).slice(0, 1200),
      action: safeAction(message.action),
    };
    if (message.failed) clean.failed = true;
    else if (clean.role === 'bot') {
      clean.answerId = newAnswerId();
      clean.source = message.source;
    }
    messages.push(clean);
    messages = messages.slice(-MAX_HISTORY);
    renderMessage(clean);
    const renderedMessages = messagesNode.querySelectorAll('.chatbot-message:not(.chatbot-typing)');
    if (renderedMessages.length > MAX_HISTORY) renderedMessages[0].remove();
    saveHistory();
    scrollToLatest();
  }

  function showTyping() {
    const item = element('div', 'chatbot-message chatbot-message-bot chatbot-typing');
    item.id = 'chatbot-typing';
    item.setAttribute('aria-label', 'Trợ lý Xanh đang soạn câu trả lời');
    const avatar = element('span', 'chatbot-message-avatar', 'G');
    avatar.setAttribute('aria-hidden', 'true');
    const bubble = element('div', 'chatbot-bubble');
    bubble.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 3; index += 1) bubble.append(element('span'));
    item.append(avatar, bubble);
    messagesNode.append(item);
    scrollToLatest();
  }

  function hideTyping() {
    const typing = document.getElementById('chatbot-typing');
    if (typing) typing.remove();
  }

  function setBusy(busy) {
    isBusy = busy;
    input.disabled = busy;
    sendButton.disabled = busy;
    suggestionsNode.querySelectorAll('button').forEach((button) => {
      button.disabled = busy;
    });
  }

  function setAssistantMode(mode) {
    if (!statusNode || !noteNode) return;
    if (mode === 'gemini') {
      statusNode.textContent = 'Gemini · dữ liệu GreenLesson';
      noteNode.textContent = 'Được hỗ trợ bởi Gemini. Hãy kiểm tra lại thông tin quan trọng.';
      return;
    }
    if (mode === 'live') {
      statusNode.textContent = 'CAMS · Open-Meteo';
      noteNode.textContent = 'Dữ liệu mô hình khu vực, không phải phép đo tại trạm mặt đất.';
      return;
    }
    statusNode.textContent = 'Chế độ dữ liệu GreenLesson';
    noteNode.textContent = 'Chatbot đang dùng nội dung hoặc dữ liệu dự phòng trên website.';
  }

  async function checkGeminiStatus() {
    if (STATIC_SITE) {
      geminiConfigured = false;
      setAssistantMode('local');
      return;
    }
    try {
      const response = await fetch('/api/health', {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const data = await response.json();
      geminiConfigured = Boolean(response.ok && data.geminiConfigured);
    } catch {
      geminiConfigured = false;
    }
    if (!activeRequest) setAssistantMode(geminiConfigured ? 'gemini' : 'local');
  }

  function closeMobileNavigation() {
    const navigation = document.querySelector('.main-nav.is-open');
    const toggle = document.querySelector('.nav-toggle');
    if (navigation) navigation.classList.remove('is-open');
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Mở menu');
    }
  }

  function navigateToSection(event, href) {
    event.preventDefault();
    const target = document.querySelector(href);
    closePanel(false);
    if (!target) {
      launcher.focus();
      return;
    }

    const hadTabIndex = target.hasAttribute('tabindex');
    if (!hadTabIndex) target.setAttribute('tabindex', '-1');
    try {
      window.history.pushState(null, '', href);
    } catch (error) {
      window.location.hash = href;
    }
    window.requestAnimationFrame(() => {
      target.focus({ preventScroll: true });
      target.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
      if (!hadTabIndex) {
        target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
      }
    });
  }

  function openPanel() {
    if (!panel.hidden) return;
    closeMobileNavigation();
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    launcher.setAttribute('aria-label', 'Đóng Trợ lý Xanh');
    root.classList.add('is-open');
    window.requestAnimationFrame(() => panel.classList.add('is-open'));
    window.setTimeout(() => {
      if (!panel.hidden && !input.disabled) input.focus();
    }, 40);
    scrollToLatest(false);
  }

  function closePanel(returnFocus = true) {
    if (panel.hidden) return;
    panel.classList.remove('is-open');
    panel.hidden = true;
    root.classList.remove('is-open');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-label', 'Mở Trợ lý Xanh');
    if (returnFocus) launcher.focus();
  }

  function resetConversation() {
    activeRequest += 1;
    if (activeController) activeController.abort();
    activeController = null;
    hideTyping();
    setBusy(false);
    messages = [WELCOME_MESSAGE];
    saveHistory();
    renderHistory();
    input.value = '';
    input.focus();
  }

  function formatDataTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(date);
  }

  async function latestSensorResponse(metric) {
    try {
      const payload = await window.GreenLessonAPI.getAirQuality();
      const items = payload.items;
      if (!items.length) throw new Error('Không có số liệu');
      const metricConfig = {
        aqi: {
          label: 'AQI',
          unit: '',
          available: (item) => Number.isFinite(Number(item.aqi)),
          value: (item) => item.aqi + ' (' + item.level.label + ')',
        },
        pm25: {
          label: 'PM2.5',
          unit: ' µg/m³',
          available: (item) => item.pm25 != null && Number.isFinite(Number(item.pm25)),
          value: (item) => item.pm25,
        },
        pm10: {
          label: 'PM10',
          unit: ' µg/m³',
          available: (item) => item.pm10 != null && Number.isFinite(Number(item.pm10)),
          value: (item) => item.pm10,
        },
        no2: {
          label: 'NO₂',
          unit: ' µg/m³',
          available: (item) => item.no2 != null && Number.isFinite(Number(item.no2)),
          value: (item) => item.no2,
        },
      }[metric];
      if (!metricConfig) throw new Error('Chỉ số không có trong bản tin không khí');
      const availableItems = items.filter(metricConfig.available);
      if (!availableItems.length) {
        return {
          text: 'Dữ liệu dự phòng hiện không có ' + metricConfig.label + '. Hãy thử kiểm tra lại khi kết nối mạng ổn định.',
          action: { label: 'Mở khu vực bản tin', href: '#ban-tin' },
          assistantMode: 'local',
        };
      }
      const times = availableItems.map((item) => formatDataTime(item.recordedAt));
      const sharedTime = times.every((time) => time === times[0]);
      const summary = availableItems.map((item, index) => {
        const time = sharedTime ? '' : ' lúc ' + formatDataTime(item.recordedAt);
        return '#' + (item.rank || index + 1) + ' ' + item.sensor + ': '
          + metricConfig.value(item) + metricConfig.unit + time;
      }).join(' · ');
      const timeNote = sharedTime
        ? ' cập nhật ' + times[0] + ' (giờ Việt Nam)'
        : ' theo thời điểm mới nhất của từng điểm';
      const sourceNote = payload.meta.isFallback
        ? 'Dữ liệu mẫu'
        : payload.meta.isStale
          ? 'Dữ liệu mô hình CAMS lưu gần nhất'
          : 'Dữ liệu mô hình CAMS qua Open-Meteo';
      const coverageCount = Number(payload.meta.coverageCount) || items.length;
      const rankingNote = metric === 'aqi'
        ? '5 thành phố có US AQI cao nhất trong ' + coverageCount + ' đô thị tham chiếu'
        : metricConfig.label + ' tại 5 thành phố đang dẫn đầu theo US AQI trong '
          + coverageCount + ' đô thị tham chiếu';
      return {
        text: sourceNote + ' · ' + rankingNote + timeNote + ': ' + summary
          + '. Đây là ước tính mô hình khu vực, không phải phép đo tại trạm mặt đất.',
        action: { label: 'Xem bản tin chi tiết', href: '#ban-tin' },
        assistantMode: payload.meta.isFallback ? 'local' : 'live',
      };
    } catch (error) {
      return {
        text: 'Mình chưa đọc được dữ liệu chất lượng không khí. Hãy mở trang qua máy chủ GreenLesson và thử lại; bản tin sẽ hiển thị trạng thái kết nối.',
        action: { label: 'Mở khu vực bản tin', href: '#ban-tin' },
        assistantMode: 'local',
      };
    }
  }

  function detectMaterial(question) {
    if (includesPhrase(question, 'thuy tinh')) return 'thuy_tinh';
    if (includesAny(question, ['nhua', 'plastic'])) return 'nhua';
    if (includesPhrase(question, 'pin') || includesPhrase(question, 'ac quy')) return 'pin';
    if (includesAny(question, ['huu co', 'thuc an thua', 'compost'])) return 'huu_co';
    if (includesAny(question, ['giay', 'bia carton', 'carton'])) return 'giay';
    return null;
  }

  async function recycleResponse(question) {
    const material = detectMaterial(question);
    try {
      const tips = await window.GreenLessonAPI.getTips();
      if (!tips.length) throw new Error('Không có cẩm nang');
      if (material) {
        const aliases = {
          pin: ['pin', 'ac quy'],
          nhua: ['nhua'],
          thuy_tinh: ['thuy tinh'],
          huu_co: ['huu co'],
          giay: ['giay'],
        };
        const tip = tips.find((item) => {
          const name = normalize(item.wasteType);
          return aliases[material].some((alias) => name.includes(alias));
        });
        if (tip) {
          return {
            text: tip.wasteType + ': ' + tip.process + '. ' + tip.summary,
            action: { label: 'Xem cẩm nang tái chế', href: '#cam-nang' },
          };
        }
      }
      return {
        text: 'Cẩm nang hiện có hướng dẫn đã duyệt cho ' + tips.map((tip) => tip.wasteType.toLowerCase()).join(', ') + '. Bạn muốn hỏi về loại nào?',
        action: { label: 'Xem toàn bộ cẩm nang', href: '#cam-nang' },
      };
    } catch (error) {
      if (material && FALLBACK_RECYCLE[material]) {
        return {
          text: FALLBACK_RECYCLE[material],
          action: { label: 'Mở cẩm nang tái chế', href: '#cam-nang' },
        };
      }
      return {
        text: 'Hãy phân loại rác tại nguồn, giữ vật liệu tái chế sạch và khô, đồng thời tách riêng pin hoặc rác nguy hại để chuyển đến điểm thu gom chuyên dụng.',
        action: { label: 'Mở cẩm nang tái chế', href: '#cam-nang' },
      };
    }
  }

  async function getResponse(rawQuestion) {
    const question = normalize(rawQuestion);
    const asksRanking = includesAny(question, ['cao nhat', 'lon nhat', 'top 5', 'xep hang', 'dan dau']);
    const asksCurrentAqi = asksRanking || includesAny(question, ['moi nhat', 'hien tai', 'bay gio', 'luc nay', 'hom nay', 'so lieu', 'tram', 'bao nhieu', 'xem aqi']);

    if (asksRanking && includesAny(question, ['aqi', 'o nhiem', 'khong khi', 'thanh pho'])) {
      return latestSensorResponse('aqi');
    }

    if (question.includes('aqi') && asksCurrentAqi) return latestSensorResponse('aqi');

    if (includesAny(question, ['pm2 5', 'pm 2 5', 'pm25', 'bui min']) && asksCurrentAqi) {
      return latestSensorResponse('pm25');
    }

    if (includesAny(question, ['pm10', 'pm 10']) && asksCurrentAqi) {
      return latestSensorResponse('pm10');
    }

    if (includesAny(question, ['no2', 'no 2', 'nitrogen dioxide', 'nito dioxit']) && asksCurrentAqi) {
      return latestSensorResponse('no2');
    }

    if (question.includes('aqi')) {
      return {
        text: 'AQI là chỉ số chất lượng không khí. GreenLesson chia số liệu US AQI thành 6 mức: '
          + window.GreenLessonAPI.AQI_LEVELS.map((level) =>
            window.GreenLessonAPI.rangeLabel(level) + ' ' + level.label
          ).join(', ') + '. Chỉ số càng cao, rủi ro sức khỏe càng lớn.',
        action: { label: 'Xem bản tin AQI', href: '#ban-tin' },
      };
    }

    if (includesAny(question, ['pm2 5', 'pm 2 5', 'pm25', 'bui min'])) {
      return {
        text: 'PM2.5 là các hạt bụi có đường kính không quá 2,5 µm, có thể đi sâu vào đường hô hấp. Khi US AQI từ mức Kém trở lên, nên giảm hoạt động ngoài trời kéo dài; nhóm nhạy cảm cần thận trọng hơn.',
        action: { label: 'Xem số liệu PM2.5', href: '#ban-tin' },
      };
    }

    if (includesAny(question, ['cod', 'nhu cau oxy hoa hoc', 'nuoc thai'])) {
      return {
        text: 'COD là nhu cầu oxy hóa học của nước, không phải chỉ số chất lượng không khí. COD cao thường gợi ý nước có nhiều chất ô nhiễm hữu cơ hơn. Bản tin trực tuyến hiện chỉ hiển thị AQI, PM2.5, PM10 và NO₂; COD vẫn thuộc mô hình học tập riêng.',
        action: { label: 'Thử mô hình môi trường', href: '#mo-hinh' },
      };
    }

    const material = detectMaterial(question);
    if (material || includesAny(question, ['tai che', 'rac', 'phan loai'])) return recycleResponse(question);

    if (includesAny(question, ['mo hinh', 'mo phong', 'thanh truot', 'kich ban'])) {
      return {
        text: 'Trong mô hình, hãy chọn kịch bản Hài hòa, Ô nhiễm hoặc Giải pháp; sau đó kéo ba thanh công suất nhà máy, lưu lượng xe và độ che phủ rừng. Bạn cũng có thể bấm các điểm + để xem giải thích.',
        action: { label: 'Mở mô hình', href: '#mo-hinh' },
      };
    }

    if (includesAny(question, ['lo trinh', 'hoc gi', 'bai hoc', 'noi dung hoc'])) {
      return {
        text: 'Lộ trình GreenLesson có 4 chặng: Ô nhiễm môi trường, Sinh thái, Biến đổi khí hậu, và Tái chế & giải pháp. Bạn có thể bắt đầu từ AQI và PM2.5 rồi thử mô hình tương tác.',
        action: { label: 'Xem lộ trình học', href: '#lo-trinh' },
      };
    }

    if (includesAny(question, ['bien doi khi hau', 'khi hau', 'nong len toan cau'])) {
      return {
        text: 'Biến đổi khí hậu là sự thay đổi dài hạn của nhiệt độ và kiểu thời tiết. Hành động thiết thực gồm tiết kiệm năng lượng, đi lại phát thải thấp, giảm lãng phí và bảo vệ hệ sinh thái.',
        action: { label: 'Xem lộ trình học', href: '#lo-trinh' },
      };
    }

    if (includesAny(question, ['he sinh thai', 'da dang sinh hoc', 'rung cay'])) {
      return {
        text: 'Hệ sinh thái là mạng lưới sinh vật và môi trường sống tương tác với nhau. Rừng giúp lưu trữ carbon, bảo vệ đất, điều hòa nước và duy trì đa dạng sinh học.',
        action: { label: 'Thử thay đổi độ che phủ rừng', href: '#mo-hinh' },
      };
    }

    if (includesAny(question, ['giam o nhiem', 'bao ve moi truong', 'song xanh', 'lam gi'])) {
      return {
        text: 'Bạn có thể bắt đầu với 3 việc: ưu tiên đi bộ, xe đạp hoặc phương tiện công cộng; tiết kiệm điện; và phân loại rác đúng cách. Các hành động nhỏ nhưng lặp lại mỗi ngày sẽ tạo tác động lớn hơn.',
        action: { label: 'Khám phá cẩm nang', href: '#cam-nang' },
      };
    }

    if (/^(xin chao|chao|hello|hi|alo)(\s|$)/.test(question)) {
      return {
        text: 'Chào bạn! Hôm nay bạn muốn tìm hiểu về AQI, tái chế hay mô hình môi trường?',
      };
    }

    if (includesAny(question, ['cam on', 'thank', 'tot qua', 'hay qua'])) {
      return {
        text: 'Rất vui khi giúp được bạn. Bạn có thể hỏi tiếp về AQI, PM2.5, COD, tái chế hoặc các phần trên GreenLesson.',
      };
    }

    if (includesAny(question, ['ban la ai', 'giup duoc gi', 'huong dan', 'tro ly xanh'])) {
      return {
        text: 'Mình là Trợ lý Xanh của GreenLesson. Khi máy chủ đã cấu hình, mình được Gemini hỗ trợ; các câu hỏi về AQI hiện tại được đọc từ bản tin mô hình CAMS qua Open-Meteo, còn nội dung dự phòng và cẩm nang nằm ngay trên website.',
      };
    }

    return {
      text: 'Mình chưa hiểu rõ câu hỏi này. Bạn thử hỏi ngắn gọn hơn, ví dụ: “AQI là gì?”, “Xử lý pin cũ thế nào?” hoặc “Cách dùng mô hình?”.',
    };
  }

  function delay(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function buildAIHistory() {
    const history = messages
      .filter((item) => item && (item.role === 'user' || item.role === 'bot') && typeof item.text === 'string')
      .slice(-AI_HISTORY_LIMIT)
      .map((item) => ({
        role: item.role === 'user' ? 'user' : 'model',
        text: item.text.slice(0, 1200),
      }));

    while (history.length && history[0].role !== 'user') history.shift();
    return history;
  }

  async function requestGemini(question, history, signal) {
    const response = await fetch(CHAT_ENDPOINT, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      credentials: 'same-origin',
      signal,
      body: JSON.stringify({ message: question, history }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || typeof data.reply !== 'string' || !data.reply.trim()) {
      const error = new Error(
        data && data.error && typeof data.error.message === 'string'
          ? data.error.message
          : 'Gemini không phản hồi.',
      );
      if (data && data.error && typeof data.error.code === 'string') error.code = data.error.code;
      throw error;
    }
    return { text: data.reply.trim().slice(0, 1200), assistantMode: 'gemini' };
  }

  async function submitMessage(value) {
    const question = String(value || '').trim().slice(0, MAX_INPUT_LENGTH);
    if (!question || isBusy) return;

    if (panel.hidden) openPanel();
    const history = buildAIHistory();
    addMessage({ role: 'user', text: question });
    input.value = '';
    setBusy(true);
    showTyping();
    const normalizedQuestion = normalize(question);
    const asksRanking = includesAny(normalizedQuestion, ['cao nhat', 'lon nhat', 'top 5', 'xep hang', 'dan dau']);
    const asksCurrentData = asksRanking || includesAny(normalizedQuestion, ['moi nhat', 'hien tai', 'bay gio', 'luc nay', 'hom nay', 'so lieu', 'tram', 'bao nhieu', 'xem aqi']);
    const airDataQuestion = (asksCurrentData && includesAny(
      normalizedQuestion,
      ['aqi', 'pm2 5', 'pm 2 5', 'pm25', 'bui min', 'pm10', 'pm 10', 'no2', 'no 2', 'nitrogen dioxide', 'nito dioxit'],
    )) || (asksRanking && includesAny(normalizedQuestion, ['o nhiem', 'khong khi', 'thanh pho']));
    const codDataQuestion = asksCurrentData && normalizedQuestion.includes('cod');
    const requestId = ++activeRequest;
    const controller = new AbortController();
    activeController = controller;
    const useGemini = !airDataQuestion && !codDataQuestion && geminiConfigured !== false;
    const timer = useGemini ? window.setTimeout(() => controller.abort(), AI_TIMEOUT) : null;

    try {
      const responsePromise = (useGemini
        ? requestGemini(question, history, controller.signal).catch((error) => {
          if (requestId !== activeRequest) throw error;
          return getResponse(question);
        })
        : getResponse(question)
      ).finally(() => {
        if (timer) window.clearTimeout(timer);
      });
      const typingDelay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 360;
      const results = await Promise.all([responsePromise, delay(typingDelay)]);
      if (requestId !== activeRequest) return;
      hideTyping();
      const reply = results[0];
      const source = reply.assistantMode || 'local';
      setAssistantMode(source);
      addMessage({ role: 'bot', text: reply.text, action: reply.action, source });
    } catch (error) {
      if (requestId !== activeRequest) return;
      hideTyping();
      addMessage({
        role: 'bot',
        failed: true,
        text: 'Mình gặp lỗi khi xử lý câu hỏi. Bạn vui lòng thử lại sau ít giây.',
      });
    } finally {
      if (activeController === controller) activeController = null;
      if (requestId === activeRequest) {
        setBusy(false);
        if (!panel.hidden && !panel.querySelector('.chatbot-feedback-editor :focus')) input.focus();
      }
    }
  }

  function bindEvents() {
    launcher.addEventListener('click', () => {
      if (panel.hidden) openPanel();
      else closePanel();
    });

    root.querySelector('[data-chat-action="close"]').addEventListener('click', () => closePanel());
    root.querySelector('[data-chat-action="reset"]').addEventListener('click', resetConversation);

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitMessage(input.value);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !panel.hidden) closePanel();
    });
  }

  function init() {
    if (document.getElementById('greenlesson-chatbot')) return;
    createInterface();
    renderHistory();
    if (messages.some((item) => item.answerId)) saveHistory();
    renderSuggestions();
    bindEvents();
    checkGeminiStatus();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return {
    open: openPanel,
    close: closePanel,
    ask: submitMessage,
  };
})();

window.GreenLessonChatbot = GreenLessonChatbot;
