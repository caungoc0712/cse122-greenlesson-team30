// Biểu đồ đường Canvas cho màn student-sensor-dashboard (điểm nhấn kỹ thuật của SV1).
// Có dải ngưỡng AQI, tooltip chuột + bàn phím, hỗ trợ devicePixelRatio và vẽ lại khi đổi kích thước.
const GreenLessonChart = (() => {
  const PAD = { left: 46, right: 14, top: 14, bottom: 30 };

  function create(config) {
    const canvas = config.canvas;
    const tooltip = config.tooltip || null;
    const aqi = window.GreenLessonAqi;
    if (!canvas || !canvas.getContext || !aqi) return null;

    const ctx = canvas.getContext('2d');
    let points = [];
    let active = -1;
    let rect = { width: 0, height: 0 };

    function setPoints(next) {
      points = (next || []).filter((p) => Number.isFinite(Number(p.aqi)));
      active = points.length ? points.length - 1 : -1;
      if (tooltip) tooltip.hidden = !points.length;
      draw();
    }

    function plotBox() {
      return {
        x: PAD.left,
        y: PAD.top,
        w: Math.max(40, rect.width - PAD.left - PAD.right),
        h: Math.max(40, rect.height - PAD.top - PAD.bottom),
      };
    }

    function yMax() {
      const top = points.reduce((max, p) => Math.max(max, Number(p.aqi)), 0);
      return Math.max(200, Math.ceil(top / 50) * 50);
    }

    function xAt(index) {
      const box = plotBox();
      if (points.length <= 1) return box.x + box.w / 2;
      return box.x + (box.w * index) / (points.length - 1);
    }

    function yAt(value) {
      const box = plotBox();
      return box.y + box.h - (box.h * Math.min(Number(value), yMax())) / yMax();
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const cssWidth = canvas.clientWidth || canvas.parentElement.clientWidth || 320;
      const cssHeight = canvas.clientHeight || 240;
      rect = { width: cssWidth, height: cssHeight };
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function drawBands(box) {
      const top = yMax();
      aqi.LEVELS.forEach((level) => {
        if (level.min >= top) return;
        const yTop = yAt(Math.min(level.max, top));
        const yBottom = yAt(level.min);
        const height = Math.max(1, yBottom - yTop);
        ctx.fillStyle = hexToRgba(level.color, 0.1);
        ctx.fillRect(box.x, yTop, box.w, height);
        ctx.strokeStyle = hexToRgba(level.color, 0.55);
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(box.x, yTop);
        ctx.lineTo(box.x + box.w, yTop);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = hexToRgba(level.color, 0.95);
        ctx.font = '600 10px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(aqi.rangeLabel(level) + ' · ' + level.label, box.x + box.w - 4, yTop + 11);
      });
    }

    function drawAxes(box) {
      const top = yMax();
      ctx.strokeStyle = '#d9e9df';
      ctx.lineWidth = 1;
      ctx.fillStyle = '#55685d';
      ctx.font = '600 10px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'right';
      for (let value = 0; value <= top; value += 50) {
        const y = yAt(value);
        ctx.beginPath();
        ctx.moveTo(box.x, y);
        ctx.lineTo(box.x + box.w, y);
        ctx.stroke();
        ctx.fillText(String(value), box.x - 8, y + 3);
      }
      ctx.textAlign = 'center';
      const step = Math.max(1, Math.ceil(points.length / 6));
      points.forEach((point, index) => {
        if (index % step && index !== points.length - 1) return;
        ctx.fillText(aqi.formatDay(point.time).replace(/^0/, ''), xAt(index), box.y + box.h + 18);
      });
    }

    function draw() {
      ctx.clearRect(0, 0, rect.width, rect.height);
      const box = plotBox();
      if (!points.length) {
        ctx.fillStyle = '#55685d';
        ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Trạm này chưa có số liệu trong khoảng đang lọc', box.x + box.w / 2, box.y + box.h / 2);
        return;
      }
      drawBands(box);
      drawAxes(box);

      const gradient = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
      gradient.addColorStop(0, 'rgba(22, 163, 74, 0.28)');
      gradient.addColorStop(1, 'rgba(22, 163, 74, 0)');
      ctx.beginPath();
      points.forEach((point, index) => {
        const x = xAt(index);
        const y = yAt(point.aqi);
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(xAt(points.length - 1), box.y + box.h);
      ctx.lineTo(xAt(0), box.y + box.h);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.beginPath();
      points.forEach((point, index) => {
        const x = xAt(index);
        const y = yAt(point.aqi);
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.stroke();

      points.forEach((point, index) => {
        const level = aqi.classify(point.aqi);
        const x = xAt(index);
        const y = yAt(point.aqi);
        ctx.beginPath();
        ctx.arc(x, y, index === active ? 5.5 : 3.4, 0, Math.PI * 2);
        ctx.fillStyle = level ? level.color : '#15803d';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      });

      if (active >= 0) {
        const x = xAt(active);
        ctx.strokeStyle = 'rgba(20, 83, 45, 0.35)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(x, box.y);
        ctx.lineTo(x, box.y + box.h);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      describe();
    }

    function describe() {
      if (!points.length) {
        canvas.setAttribute('aria-label', 'Biểu đồ AQI trống: chưa có số liệu cho bộ lọc hiện tại.');
        return;
      }
      const first = points[0];
      const last = points[points.length - 1];
      const peak = points.reduce((best, p) => (Number(p.aqi) > Number(best.aqi) ? p : best), points[0]);
      const trend = Number(last.aqi) > Number(first.aqi) ? 'tăng' : Number(last.aqi) < Number(first.aqi) ? 'giảm' : 'đi ngang';
      canvas.setAttribute(
        'aria-label',
        'Biểu đồ AQI ' + points.length + ' điểm đo, từ ' + aqi.formatTime(first.time) + ' đến ' + aqi.formatTime(last.time) +
          '. Xu hướng ' + trend + ', đỉnh ' + peak.aqi + ' lúc ' + aqi.formatTime(peak.time) +
          ' thuộc mức ' + (aqi.classify(peak.aqi) || {}).label + '. Xem bảng số liệu bên dưới để đọc từng giá trị.'
      );
    }

    function showTip(index) {
      if (!tooltip) return;
      if (index < 0 || index >= points.length) {
        tooltip.hidden = true;
        return;
      }
      const point = points[index];
      const level = aqi.classify(point.aqi);
      tooltip.textContent = '';
      const strong = document.createElement('strong');
      strong.textContent = point.aqi + ' · ' + (level ? level.label : 'Không rõ');
      const meta = document.createElement('span');
      meta.textContent = aqi.formatTime(point.time) + (point.pm25 !== null && point.pm25 !== undefined ? ' · PM2.5 ' + point.pm25 + ' µg/m³' : '');
      const hint = document.createElement('em');
      hint.textContent = level ? level.tip : '';
      tooltip.append(strong, meta, hint);
      tooltip.hidden = false;
      const box = plotBox();
      const x = xAt(index);
      const y = yAt(point.aqi);
      const flip = x > box.x + box.w * 0.62;
      tooltip.style.left = flip ? 'auto' : x + 14 + 'px';
      tooltip.style.right = flip ? Math.max(8, rect.width - x + 14) + 'px' : 'auto';
      tooltip.style.top = Math.max(6, Math.min(y - 10, box.y + box.h - 54)) + 'px';
    }

    function indexFromX(px) {
      if (!points.length) return -1;
      let best = 0;
      let bestDistance = Infinity;
      for (let i = 0; i < points.length; i += 1) {
        const distance = Math.abs(xAt(i) - px);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = i;
        }
      }
      return best;
    }

    function onPointerMove(event) {
      const bounds = canvas.getBoundingClientRect();
      const next = indexFromX(event.clientX - bounds.left);
      if (next === active) return;
      active = next;
      draw();
      showTip(active);
    }

    function onPointerLeave() {
      if (points.length) active = points.length - 1;
      draw();
      if (tooltip) tooltip.hidden = true;
    }

    function onKeyDown(event) {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (step === undefined && event.key !== 'Home' && event.key !== 'End') return;
      if (!points.length) return;
      event.preventDefault();
      if (event.key === 'Home') active = 0;
      else if (event.key === 'End') active = points.length - 1;
      else active = Math.max(0, Math.min(points.length - 1, (active < 0 ? -1 : active) + step));
      draw();
      showTip(active);
    }

    function hexToRgba(hex, alpha) {
      const value = hex.replace('#', '');
      const num = parseInt(value.length === 3 ? value.split('').map((c) => c + c).join('') : value, 16);
      return 'rgba(' + [(num >> 16) & 255, (num >> 8) & 255, num & 255].join(',') + ',' + alpha + ')';
    }

    canvas.setAttribute('role', 'img');
    canvas.setAttribute('tabindex', '0');
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('focus', () => showTip(active));
    canvas.addEventListener('blur', () => {
      if (tooltip) tooltip.hidden = true;
    });
    canvas.addEventListener('keydown', onKeyDown);

    if (window.ResizeObserver) {
      const observer = new ResizeObserver(resize);
      observer.observe(canvas.parentElement || canvas);
      canvas._chartObserver = observer;
    }
    window.addEventListener('resize', resize);
    resize();

    return {
      setData: setPoints,
      redraw: resize,
      destroy() {
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerleave', onPointerLeave);
        canvas.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('resize', resize);
        if (canvas._chartObserver) canvas._chartObserver.disconnect();
      },
    };
  }

  return { create };
})();

window.GreenLessonChart = GreenLessonChart;
