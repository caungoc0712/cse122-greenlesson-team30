const GreenLessonAssistant = (() => {
  const SUGGESTIONS = [
    'AQI hôm nay thế nào?',
    'PM2.5 là gì?',
    'Pin thải bỏ ở đâu?',
    'Đăng ký tài khoản thế nào?',
  ];

  function normalize(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[.,!?;:()"']/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function hasPhrase(text, keyword) {
    return (' ' + text + ' ').indexOf(' ' + keyword + ' ') !== -1;
  }

  async function latestReadings() {
    const items = await window.GreenLessonAPI.getNews();
    if (!items.length) {
      return ['Hiện chưa có số liệu từ trạm cảm biến nào.'];
    }
    const lines = ['Số liệu mới nhất từ các trạm cảm biến:'];
    items.slice(0, 3).forEach((item) => {
      lines.push(
        '- ' + item.sensor + ' (' + item.location + '): AQI ' + item.aqi +
        ' – ' + item.level.label + ', PM2.5 ' + item.pm25 + ' µg/m³.'
      );
    });
    lines.push('Bạn xem đầy đủ ở mục “Bản tin ô nhiễm” trên trang chủ.');
    return lines;
  }

  const INTENTS = [
    {
      keywords: ['hom nay', 'aqi hom nay', 'chi so hom nay', 'so lieu', 'cac tram', 'tram do', 'aqi hien tai'],
      answer: async () => {
        try {
          return await latestReadings();
        } catch (error) {
          return ['Chưa tải được dữ liệu trạm. Hãy mở trang bằng Live Server hoặc chạy json-server ở cổng 3000 rồi thử lại.'];
        }
      },
    },
    {
      keywords: ['aqi la gi', 'aqi', 'nguong', 'chi so chat luong khong khi', 'phan hang'],
      answer: () => [
        'AQI (Air Quality Index) là chỉ số tổng hợp mức độ ô nhiễm không khí. Trang GreenLesson phân hạng theo 5 mức:',
        '- 0–50: Tốt, an toàn cho mọi người.',
        '- 51–100: Trung bình, nhóm nhạy cảm nên hạn chế vận động mạnh ngoài trời lâu.',
        '- 101–150: Kém, nhóm nhạy cảm giảm hoạt động ngoài trời.',
        '- 151–200: Xấu, mọi người nên đeo khẩu trang khi ra ngoài.',
        '- Từ 201: Nguy hại, hạn chế ra ngoài và bật lọc không khí.',
        'Số liệu trên trang là dữ liệu cảm biến mô phỏng phục vụ học tập, không phải quan trắc chính thức.',
      ],
    },
    {
      keywords: ['pm2 5', 'pm25', 'bui min', 'bui'],
      answer: () => [
        'PM2.5 là các hạt bụi mịn có đường kính nhỏ hơn 2,5 micromet, nhỏ hơn khoảng 30 lần sợi tóc.',
        '- Nguồn chính: giao thông, đốt rơm rạ, khói bếp, hoạt động công nghiệp.',
        '- Tác động: hạt mịn đi sâu vào phổi, làm tăng nguy cơ bệnh hô hấp và tim mạch.',
        'Khi AQI cao, nên đeo khẩu trang lọc bụi, hạn chế đốt ngoài trời và dùng máy lọc không khí trong nhà.',
      ],
    },
    {
      keywords: ['cod', 'bod', 'nuoc thai', 'oxy hoa hoc'],
      answer: () => [
        'COD (nhu cầu oxy hóa học) đo lượng chất hữu cơ dễ bị oxy hóa trong nước, đơn vị mg/L. COD càng cao thì nước càng ô nhiễm.',
        'BOD tương tự nhưng đo lượng oxy vi sinh vật dùng để phân hủy chất hữu cơ.',
        'Trong đồ án, COD hiển thị cạnh AQI và PM2.5 để minh họa chất lượng nước tại khu vực có nhà máy xả thải.',
      ],
    },
    {
      keywords: ['pin', 'ac quy', 'acquy', 'battery'],
      answer: () => [
        'Pin, ắc quy thuộc nhóm rác nguy hại: không bỏ vào thùng rác thường vì chứa kim loại nặng và hóa chất độc.',
        '- Giữ riêng, dán kín hai đầu cực để tránh chập.',
        '- Mang tới điểm thu gom pin, cửa hàng điện máy hoặc chương trình thu hồi của địa phương.',
      ],
    },
    {
      keywords: ['huu co', 'thuc an', 'rau cu', 'com thua', 'compost', 'la cay'],
      answer: () => [
        'Rác hữu cơ gồm rau củ, cơm thừa, lá cây, bã trà, vỏ trứng… nên bỏ vào thùng hữu cơ.',
        'Có thể ủ compost để làm phân bón, giảm lượng rác đưa đi chôn lấp và giảm phát thải khí methane.',
      ],
    },
    {
      keywords: ['thuy tinh', 'chai lo', 'lo thuy tinh'],
      answer: () => [
        'Chai lọ thủy tinh rửa sạch rồi bỏ vào thùng tái chế. Thủy tinh có thể tái chế nhiều lần mà gần như không giảm chất lượng.',
        'Thủy tinh vỡ cần gói kỹ bằng giấy báo, ghi chú “thủy tinh vỡ” để người thu gom an toàn.',
      ],
    },
    {
      keywords: ['giay', 'carton', 'bia cung'],
      answer: () => [
        'Giấy báo, tạp chí, thùng carton sạch: gấp gọn và bỏ vào thùng tái chế.',
        'Giấy dính dầu mỡ, khăn giấy đã dùng không tái chế được, nên bỏ vào thùng rác còn lại.',
      ],
    },
    {
      keywords: ['nilon', 'tui nilon', 'tui nhua'],
      answer: () => [
        'Túi nilon mềm khó tái chế và dễ trôi ra môi trường, nên hạn chế dùng và mang túi vải khi đi chợ.',
        'Túi còn sạch có thể gom riêng, tái sử dụng hoặc mang tới điểm thu gom túi nilon nếu địa phương có.',
      ],
    },
    {
      keywords: ['nhua', 'chai pet', 'chai nhua', 'hop nhua'],
      answer: () => [
        'Chai nhựa PET, hộp nhựa sạch: đổ hết nước, rửa sơ, bỏ vào thùng tái chế.',
        'Nhựa dùng một lần và đồ nhựa bẩn nên bỏ vào thùng rác còn lại để tránh làm hỏng lô tái chế.',
      ],
    },
    {
      keywords: ['tai che', 'phan loai', 'rac', 'thung rac'],
      answer: () => [
        'Quy tắc chung: chia rác thành 3 nhóm chính.',
        '- Tái chế: giấy sạch, chai nhựa, lon kim loại, thủy tinh.',
        '- Hữu cơ: rau củ, thức ăn thừa, lá cây để ủ compost.',
        '- Còn lại và nguy hại: đồ bẩn không tái chế được; pin, ắc quy, bóng đèn, thuốc hết hạn phải mang tới điểm thu gom riêng.',
        'Bạn có thể hỏi cụ thể hơn, ví dụ “pin bỏ ở đâu” hoặc “chai nhựa phân loại thế nào”.',
      ],
    },
    {
      keywords: ['dang ky', 'tao tai khoan', 'register', 'tai khoan moi'],
      answer: () => [
        'Trên trang Đăng nhập, bấm “Đăng ký ngay” hoặc mở trang Đăng ký.',
        '- Điền họ tên, email, mật khẩu ít nhất 6 ký tự gồm cả chữ và số, nhập lại mật khẩu.',
        '- Hệ thống kiểm tra email trùng, hiển thị độ mạnh mật khẩu và báo lỗi ngay dưới từng ô.',
        'Tài khoản mới có vai trò Sinh viên, lưu cục bộ trong trình duyệt (demo).',
      ],
    },
    {
      keywords: ['dang nhap', 'login', 'mat khau', 'tai khoan mau'],
      answer: () => [
        'Bạn đăng nhập bằng email và mật khẩu ít nhất 6 ký tự. Tài khoản mẫu: 2551261000@e.tlu.edu.vn.',
        'Tài khoản bị vô hiệu hóa sẽ được báo rõ khi đăng nhập. Đây là đăng nhập giả lập phục vụ đồ án, không xác thực bảo mật thật.',
        'Nếu chưa có tài khoản, bấm “Đăng ký ngay” ở cuối trang đăng nhập.',
      ],
    },
    {
      keywords: ['mo hinh', '3d', 'thanh truot', 'kich ban', 'mo phong'],
      answer: () => [
        'Mô hình môi trường tương tác ở giữa trang chủ gồm 4 điểm bấm: nhà máy, trạm đo, dòng sông, rừng cây.',
        '- Kéo thanh trượt “Công suất nhà máy”, “Lưu lượng xe”, “Độ che phủ rừng” để thấy AQI ước tính thay đổi.',
        '- Ba kịch bản Hài hòa – Ô nhiễm – Giải pháp đặt sẵn các mức tham khảo.',
        'AQI ở đây tính theo công thức đơn giản để minh họa, không phải số liệu quan trắc.',
      ],
    },
    {
      keywords: ['huong dan', 'su dung', 'trang web', 'chuc nang', 'co gi'],
      answer: () => [
        'Trang chủ hiện có: Lộ trình 4 chặng, mô hình môi trường tương tác, bản tin ô nhiễm lọc theo mức AQI, cẩm nang tái chế.',
        'Trang Đăng nhập và Đăng ký tài khoản đã hoạt động; các màn hình sinh viên, giảng viên, quản trị viên sẽ hoàn thiện ở các mốc tiếp theo của đồ án.',
      ],
    },
    {
      keywords: ['greenlesson', 'nhom 30', 'do an', 'cse122', 'gioi thieu'],
      answer: () => [
        'GreenLesson là đồ án môn CSE122 của nhóm 30, gồm 3 sinh viên.',
        'Mục tiêu: hỗ trợ dạy và học Khoa học môi trường bằng bản tin chỉ số ô nhiễm, mô hình tương tác, mô phỏng tái chế và bài tập tình huống.',
      ],
    },
    {
      keywords: ['cam on', 'thank', 'thanks', 'hay qua'],
      answer: () => ['Rất vui được giúp bạn! Bạn cứ hỏi tiếp về AQI, PM2.5, COD, phân loại rác hoặc tài khoản nhé.'],
    },
    {
      keywords: ['tam biet', 'bye', 'hen gap'],
      answer: () => ['Hẹn gặp lại! Chúc bạn học tốt môn Khoa học môi trường.'],
    },
    {
      keywords: ['xin chao', 'chao', 'hello', 'alo'],
      answer: () => ['Xin chào! Mình là trợ lý GreenLesson. Bạn có thể hỏi về AQI, PM2.5, COD, cách phân loại rác hoặc cách dùng trang web.'],
    },
  ];

  const FALLBACK = [
    'Mình chưa có câu trả lời cho câu hỏi này.',
    'Bạn thử hỏi về: AQI hôm nay, PM2.5, COD, phân loại rác (pin, nhựa, giấy, thủy tinh), hoặc cách đăng ký tài khoản nhé.',
  ];

  function findIntent(question) {
    const text = normalize(question);
    for (const intent of INTENTS) {
      for (const keyword of intent.keywords) {
        if (hasPhrase(text, keyword)) return intent;
      }
    }
    return null;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function build() {
    const root = element('div', 'assistant');
    root.id = 'assistant';
    root.innerHTML =
      '<button class="assistant-toggle" id="assistant-toggle" type="button" aria-expanded="false" aria-controls="assistant-panel">' +
        '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M12 3C7 3 3.5 6.1 3.5 10c0 2.2 1.2 4.1 3.1 5.4-.1 1.3-.6 2.6-1.5 3.7 1.8-.2 3.3-.9 4.5-1.9.8.2 1.6.3 2.4.3 5 0 8.5-3.1 8.5-7.5S17 3 12 3Z" fill="currentColor"/>' +
          '<circle cx="8.5" cy="10" r="1.1" fill="#fff"/><circle cx="12" cy="10" r="1.1" fill="#fff"/><circle cx="15.5" cy="10" r="1.1" fill="#fff"/>' +
        '</svg>' +
        '<span class="assistant-toggle-label">Hỏi trợ lý</span>' +
      '</button>' +
      '<section class="assistant-panel" id="assistant-panel" aria-labelledby="assistant-title" hidden>' +
        '<header class="assistant-head">' +
          '<div>' +
            '<p class="assistant-title" id="assistant-title">Trợ lý GreenLesson</p>' +
            '<p class="assistant-sub">Trả lời theo bộ quy tắc · dữ liệu trạm</p>' +
          '</div>' +
          '<button class="assistant-close" id="assistant-close" type="button" aria-label="Đóng trợ lý">×</button>' +
        '</header>' +
        '<div class="assistant-log" id="assistant-log" role="log" aria-live="polite" aria-label="Hội thoại với trợ lý"></div>' +
        '<div class="assistant-suggest" id="assistant-suggest" role="group" aria-label="Câu hỏi gợi ý"></div>' +
        '<form class="assistant-form" id="assistant-form">' +
          '<label class="assistant-label" for="assistant-input">Câu hỏi của bạn</label>' +
          '<input id="assistant-input" type="text" maxlength="200" autocomplete="off" placeholder="Ví dụ: AQI hôm nay thế nào?" />' +
          '<button class="assistant-send" id="assistant-send" type="submit">Gửi</button>' +
        '</form>' +
        '<p class="assistant-note">Trợ lý mô phỏng bằng JavaScript, không gọi dịch vụ AI bên ngoài.</p>' +
      '</section>';
    document.body.append(root);

    const log = root.querySelector('#assistant-log');
    const suggest = root.querySelector('#assistant-suggest');
    const form = root.querySelector('#assistant-form');
    const input = root.querySelector('#assistant-input');
    const sendButton = root.querySelector('#assistant-send');
    const toggle = root.querySelector('#assistant-toggle');
    const panel = root.querySelector('#assistant-panel');
    const close = root.querySelector('#assistant-close');
    let busy = false;

    function appendUser(text) {
      const msg = element('div', 'assistant-msg is-user');
      msg.append(element('p', null, text));
      log.append(msg);
      log.scrollTop = log.scrollHeight;
    }

    function appendBot(lines) {
      const msg = element('div', 'assistant-msg is-bot');
      const list = [];
      for (const line of lines) {
        if (line.indexOf('- ') === 0) {
          list.push(line.slice(2));
          continue;
        }
        if (list.length) {
          const ul = element('ul');
          list.forEach((item) => ul.append(element('li', null, item)));
          msg.append(ul);
          list.length = 0;
        }
        msg.append(element('p', null, line));
      }
      if (list.length) {
        const ul = element('ul');
        list.forEach((item) => ul.append(element('li', null, item)));
        msg.append(ul);
      }
      log.append(msg);
      log.scrollTop = log.scrollHeight;
    }

    function appendTyping() {
      const typing = element('div', 'assistant-typing', 'Đang soạn…');
      log.append(typing);
      log.scrollTop = log.scrollHeight;
      return typing;
    }

    async function send(raw) {
      const question = String(raw || '').trim();
      if (!question || busy) return;
      busy = true;
      sendButton.disabled = true;
      appendUser(question);
      input.value = '';
      const typing = appendTyping();
      const intent = findIntent(question);
      let lines;
      try {
        lines = intent ? await intent.answer() : FALLBACK;
      } catch (error) {
        lines = ['Có lỗi khi tra cứu. Bạn thử lại sau ít phút nhé.'];
      }
      typing.remove();
      appendBot(lines);
      busy = false;
      sendButton.disabled = false;
      input.focus();
    }

    SUGGESTIONS.forEach((text) => {
      const chip = element('button', 'assistant-chip', text);
      chip.type = 'button';
      chip.addEventListener('click', () => send(text));
      suggest.append(chip);
    });

    function open() {
      panel.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      input.focus();
    }

    function closePanel() {
      panel.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
    }

    toggle.addEventListener('click', () => {
      if (panel.hidden) open();
      else closePanel();
    });
    close.addEventListener('click', closePanel);
    panel.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closePanel();
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      send(input.value);
    });

    appendBot([
      'Xin chào! Mình là trợ lý GreenLesson.',
      'Bạn có thể hỏi về AQI, PM2.5, COD, cách phân loại rác hoặc cách đăng ký tài khoản.',
    ]);
  }

  document.addEventListener('DOMContentLoaded', build);
})();