(() => {
const cover = document.querySelector('#shaggy-cover .cover');
const button = cover.querySelector('.video-toggle');
const name = cover.querySelector('.cover-name');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width: 900px), (pointer: coarse)');
const embedded = /Instagram|Telegram|FBAN|FBAV|FB_IAB|; wv\)/i.test(navigator.userAgent);

const video = cover.querySelector('video');
let visible = false;
let modalOpen = false;
let userPaused = false;
let request = null;
let tick = 0;

const playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 4 14 8-14 8Z" fill="currentColor"/></svg>';
const pauseIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="2"/></svg>';

function updateButton() {
  const label = video.paused ? 'Воспроизвести ролик' : 'Приостановить ролик';
  if (button.getAttribute('aria-label') === label && button.firstElementChild) return;
  button.innerHTML = video.paused ? playIcon : pauseIcon;
  button.setAttribute('aria-label', label);
}

function canPlay() {
  return visible && !document.hidden && !modalOpen && !userPaused;
}

function showPoster() {
  request = null;
  cover.classList.add('video-failed');
  video.pause();
  updateButton();
}

function startVideo() {
  if (!video.paused || request || video.error) return;
  const active = video.play();
  request = active;
  active.catch(updateButton).finally(() => {
    if (request === active) request = null;
  });
}

function sync() {
  if (!canPlay() || reduced.matches) video.pause();
  else startVideo();
}

video.addEventListener('play', updateButton);
video.addEventListener('pause', updateButton);
video.addEventListener('error', showPoster);
video.addEventListener('playing', () => cover.classList.remove('video-failed'));
button.addEventListener('click', () => {
  const failed = video.error || cover.classList.contains('video-failed');
  if (failed) {
    cover.classList.remove('video-failed');
    request = null;
    const retry = new URL(video.src);
    retry.searchParams.set('retry', Date.now());
    video.src = retry.href;
  } else if (!video.paused) {
    userPaused = true;
    video.pause();
    return;
  }
  userPaused = false;
  startVideo();
});

new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
  if (visible) position();
}).observe(cover);

function position() {
  tick = 0;
  if (reduced.matches || compact.matches || embedded) {
    name.style.transform = 'none';
    return;
  }
  const progress = Math.max(0, Math.min(1, -cover.getBoundingClientRect().top / cover.offsetHeight));
  name.style.transform = 'translate3d(0,' + (-55 * progress) + 'px,0)';
}

window.addEventListener('scroll', () => {
  if (visible && !tick && !compact.matches && !embedded && !reduced.matches) tick = requestAnimationFrame(position);
}, { passive: true });
window.addEventListener('resize', position);
window.addEventListener('pageshow', sync);
document.addEventListener('visibilitychange', sync);
window.addEventListener('shaggy-modal', event => {
  modalOpen = event.detail.open;
  sync();
});
reduced.addEventListener('change', () => {
  sync();
  position();
});
// A first gesture can unlock inline playback in embedded browsers.
document.addEventListener('click', event => {
  if (!event.target.closest('button, a') && canPlay()) sync();
}, { passive: true });
if (video.error) showPoster();
else updateButton();
})();
