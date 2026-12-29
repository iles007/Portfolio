const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Экраны на первом экране чуть сдвигаются за курсором
const hero = document.querySelector('.hero');
if (hero && !calm && matchMedia('(hover: hover) and (min-width: 761px)').matches) {
  hero.addEventListener('pointermove', (e) => {
    const box = hero.getBoundingClientRect();
    hero.style.setProperty('--px', ((e.clientX - box.left) / box.width - 0.5).toFixed(3));
    hero.style.setProperty('--py', ((e.clientY - box.top) / box.height - 0.5).toFixed(3));
  });
  hero.addEventListener('pointerleave', () => {
    hero.style.setProperty('--px', 0);
    hero.style.setProperty('--py', 0);
  });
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
    button.setAttribute('aria-label', video.paused ? 'Включить видео' : 'Остановить видео');
  };
  const play = () => video.play().catch(sync);

  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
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
