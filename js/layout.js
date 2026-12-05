const GreenLessonLayout = (() => {
  const SESSION_KEY = 'greenlesson-session';

  const NAV_ITEMS = [
    ['Lộ trình', '#lo-trinh'],
    ['Mô hình', '#mo-hinh'],
    ['Bản tin', '#ban-tin'],
    ['Cẩm nang', '#cam-nang'],
    ['Trò chơi', '#tro-choi'],
  ];

  const LEAF_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 19c0-8 5.5-13 14-14-1 8.5-5.5 14-14 14Z" fill="currentColor" opacity=".9"/><path d="M5 19c3-6 7-9.5 12-11" fill="none" stroke="#14532d" stroke-width="1.6" stroke-linecap="round"/></svg>';

  function readSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    } catch (error) {
      return null;
    }
  }

  function renderHeader() {
    const header = document.getElementById('site-header');
    if (!header) return;
    const links = NAV_ITEMS.map((item) => '<li><a href="' + item[1] + '">' + item[0] + '</a></li>').join('');
    const session = readSession();
    const hasShell = typeof window.GLShell !== 'undefined';
    const actions = hasShell
      ? window.GLShell.accountMenu(null)
      : session
        ? '<span class="header-user">Chào, ' + session.name + '</span>' +
          '<button class="btn btn-ghost btn-sm" id="logout-btn" type="button">Đăng xuất</button>'
        : '<a class="btn btn-primary btn-sm" href="pages/login.html">Đăng nhập</a>';
    header.innerHTML =
      '<div class="container header-inner">' +
        '<a class="brand" href="index.html" aria-label="GreenLesson – về trang chủ">' +
          '<span class="brand-mark" aria-hidden="true">' + LEAF_ICON + '</span>' +
          '<span class="brand-text">GreenLesson</span>' +
        '</a>' +
        '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="main-nav" aria-label="Mở menu">' +
          '<span class="nav-toggle-bar" aria-hidden="true"></span>' +
          '<span class="nav-toggle-bar" aria-hidden="true"></span>' +
          '<span class="nav-toggle-bar" aria-hidden="true"></span>' +
        '</button>' +
        '<nav class="main-nav" id="main-nav" aria-label="Điều hướng chính">' +
          '<ul>' + links + '</ul>' +
        '</nav>' +
        '<div class="header-actions">' +
          actions +
        '</div>' +
      '</div>';

    const toggle = header.querySelector('.nav-toggle');
    const nav = header.querySelector('.main-nav');
    const logout = header.querySelector('#logout-btn');
    if (hasShell) {
      window.GLShell.applySettings();
      window.GLShell.bindMenu(header);
    }
    if (logout) {
      logout.addEventListener('click', () => {
        localStorage.removeItem(SESSION_KEY);
        renderHeader();
      });
    }
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function renderFooter() {
    const footer = document.getElementById('site-footer');
    if (!footer) return;
    const year = new Date().getFullYear();
    footer.innerHTML =
      '<div class="container footer-inner">' +
        '<div class="footer-brand">' +
          '<p class="footer-name">GreenLesson</p>' +
          '<p class="footer-desc">Hệ thống hỗ trợ giảng dạy và học tập môn Khoa học môi trường.</p>' +
        '</div>' +
        '<div class="footer-col">' +
          '<p class="footer-heading">Khám phá</p>' +
          '<ul>' +
            '<li><a href="#lo-trinh">Lộ trình 4 chặng</a></li>' +
            '<li><a href="#mo-hinh">Mô hình môi trường</a></li>' +
            '<li><a href="#ban-tin">Bản tin ô nhiễm</a></li>' +
            '<li><a href="#cam-nang">Cẩm nang tái chế</a></li>' +
            '<li><a href="#tro-choi">Trò chơi phân loại rác</a></li>' +
          '</ul>' +
        '</div>' +
        '<div class="footer-col">' +
          '<p class="footer-heading">Dự án</p>' +
          '<ul>' +
            '<li><a href="https://github.com/caungoc0712/cse122-greenlesson-team30" rel="noopener">GitHub nhóm 30</a></li>' +
            '<li>CSE122 – Công nghệ web</li>' +
            '<li>Học kỳ 2026–2027</li>' +
          '</ul>' +
        '</div>' +
      '</div>' +
      '<div class="container footer-bottom">' +
        '<p>© ' + year + ' GreenLesson · Nhóm 30 · TLU</p>' +
      '</div>';
  }

  function initScrollSpy() {
    const header = document.getElementById('site-header');
    let ticking = false;

    function update() {
      ticking = false;
      // Vạch kích hoạt nằm thấp hơn điểm đáp của link (scroll-padding-top 92px) nên bấm menu là tô sáng ngay.
      const offset = (header ? header.offsetHeight : 0) + 48;
      const links = [...document.querySelectorAll('.main-nav a[href^="#"]')]
        .map((link) => [document.getElementById(link.getAttribute('href').slice(1)), link])
        .filter((entry) => entry[0]);
      if (!links.length) return;

      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 6;
      let current = null;
      links.forEach(([section, link]) => {
        if (section.getBoundingClientRect().top - offset <= 0) current = link;
      });
      if (atBottom) current = links[links.length - 1][1];

      links.forEach(([, link]) => {
        link.classList.remove('is-active');
        link.removeAttribute('aria-current');
      });
      if (current) {
        current.classList.add('is-active');
        current.setAttribute('aria-current', 'true');
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderHeader();
    renderFooter();
    initScrollSpy();
  });

  return { renderHeader, renderFooter };
})();
