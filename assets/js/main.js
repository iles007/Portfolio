const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// На первом экране за курсором тянется размытый след. Каждый экран размывается
// отдельно, поэтому его края остаются чёткими. След держится и плавно исчезает.
const stage = document.querySelector('.hero__stage');
if (stage && !calm && matchMedia('(hover: hover) and (min-width: 761px)').matches) {
  const HOLD = 200; // сколько след держится, мс
  const FADE = 650; // за сколько исчезает, мс
  const hero = stage.closest('.hero');
  let trail = [];
  let cursor = null;
  let radius = 0;
  let running = false;

  // Мягкая кисть
  const brush = document.createElement('canvas');
  brush.width = brush.height = 128;
  const paint = brush.getContext('2d');
  const soft = paint.createRadialGradient(64, 64, 0, 64, 64, 64);
  soft.addColorStop(0, '#000');
  soft.addColorStop(0.62, '#000');
  soft.addColorStop(1, 'transparent');
  paint.fillStyle = soft;
  paint.fillRect(0, 0, 128, 128);

  const screens = [...stage.querySelectorAll('.fan')].map((el) => {
    const canvas = document.createElement('canvas');
    const blurred = new Image();
    blurred.src = el.dataset.blur;
    el.append(canvas);
    return { el, canvas, blurred, ctx: canvas.getContext('2d'), photo: el.querySelector('img') };
  });

  const measure = () => {
    radius = stage.offsetWidth * 0.066;
    screens.forEach((s) => {
      s.w = s.canvas.width = s.el.offsetWidth;
      s.h = s.canvas.height = s.el.offsetHeight;
      s.x = s.el.offsetLeft + s.w / 2;
      s.y = s.el.offsetTop + s.h / 2;
      const angle = parseFloat(getComputedStyle(s.el).getPropertyValue('--r')) * Math.PI / 180;
      s.cos = Math.cos(angle);
      s.sin = Math.sin(angle);
      // То же кадрирование, что у object-fit: cover
      const [px, py] = getComputedStyle(s.photo).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
      const [aw, ah] = [s.photo.getAttribute('width'), s.photo.getAttribute('height')].map(Number);
      const scale = Math.max(s.w / aw, s.h / ah);
      s.iw = aw * scale;
      s.ih = ah * scale;
      s.ix = (s.w - s.iw) * px;
      s.iy = (s.h - s.ih) * py;
    });
  };

  const draw = (now) => {
    if (cursor) trail.push({ ...cursor, t: now });
    trail = trail.filter((p) => now - p.t < HOLD + FADE);

    screens.forEach((s) => {
      const { ctx } = s;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, s.w, s.h);
      let touched = false;
      trail.forEach((p) => {
        // Точка в координатах повёрнутого экрана
        const dx = p.x - s.x;
        const dy = p.y - s.y;
        const x = dx * s.cos + dy * s.sin + s.w / 2;
        const y = dy * s.cos - dx * s.sin + s.h / 2;
        if (x < -radius || y < -radius || x > s.w + radius || y > s.h + radius) return;
        const left = 1 - Math.max(0, now - p.t - HOLD) / FADE;
        ctx.globalAlpha = left * left;
        ctx.drawImage(brush, x - radius, y - radius, radius * 2, radius * 2);
        touched = true;
      });
      if (!touched || !s.blurred.naturalWidth) return;
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-in';
      ctx.drawImage(s.blurred, s.ix, s.iy, s.iw, s.ih);
    });

    running = trail.length > 0;
    if (running) requestAnimationFrame(draw);
  };

  hero.addEventListener('pointermove', (e) => {
    const box = stage.getBoundingClientRect();
    const next = { x: e.clientX - box.left, y: e.clientY - box.top };
    // Быстрое движение без разрывов: добавляем точки между двумя событиями
    if (cursor) {
      const steps = Math.floor(Math.hypot(next.x - cursor.x, next.y - cursor.y) / (radius / 3));
      for (let i = 1; i < steps; i += 1) {
        trail.push({ x: cursor.x + (next.x - cursor.x) * i / steps, y: cursor.y + (next.y - cursor.y) * i / steps, t: performance.now() });
      }
    }
    cursor = next;
    if (!running) {
      running = true;
      requestAnimationFrame(draw);
    }
  });
  hero.addEventListener('pointerleave', () => { cursor = null; });
  addEventListener('resize', measure);
  measure();
}

// Видео играет, пока его видно, и останавливается по нажатию.
// Без JavaScript остаются обычные кнопки браузера.
document.querySelectorAll('.film__player').forEach((player) => {
  const video = player.querySelector('video');
  const button = player.querySelector('.film__toggle');
  let stopped = calm;

  video.controls = false;
  button.hidden = false;

  const sync = () => {
    button.toggleAttribute('data-paused', video.paused);
    const en = document.documentElement.lang === 'en';
    button.setAttribute('aria-label', video.paused ? (en ? 'Play video' : 'Включить видео') : (en ? 'Pause video' : 'Остановить видео'));
  };
  const play = () => video.play().catch(sync);

  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  document.addEventListener('langchange', sync);
  button.addEventListener('click', () => {
    stopped = !video.paused;
    if (stopped) video.pause(); else play();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) video.pause();
    else if (!stopped) play();
  }, { threshold: 0.35 }).observe(video);
  sync();
});
