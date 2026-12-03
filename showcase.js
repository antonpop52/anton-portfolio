const film = document.querySelector('.film');
const frames = [...film.querySelectorAll('article')];
const transport = document.querySelector('.transport');
const position = transport.querySelector('.position');
const previous = transport.querySelector('[data-prev]');
const next = transport.querySelector('[data-next]');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;
function updateFrame() {
  const origin = frames[0].offsetLeft;
  current = frames.reduce((closest, frame, i) => {
    const distance = Math.abs(frame.offsetLeft - origin - film.scrollLeft);
    const prior = Math.abs(frames[closest].offsetLeft - origin - film.scrollLeft);
    return distance < prior ? i : closest;
  }, 0);
  const label = (current + 1) + ' / ' + frames.length;
  if (position.textContent !== label) position.textContent = label;
  previous.disabled = current === 0;
  next.disabled = current === frames.length - 1;
}
function move(step) {
  const target = frames[Math.max(0, Math.min(frames.length - 1, current + step))];
  film.scrollTo({ left: target.offsetLeft - frames[0].offsetLeft, behavior: reduced.matches ? 'instant' : 'smooth' });
}
previous.addEventListener('click', () => move(-1));
next.addEventListener('click', () => move(1));
film.addEventListener('scroll', updateFrame, { passive: true });
window.addEventListener('resize', updateFrame);
transport.hidden = false;
updateFrame();
