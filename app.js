const compactBio = matchMedia('(max-width: 700px)');
const artistBio = document.querySelector('.artist-bio');
let bioExpanded = false;
function layoutBio() {
  artistBio.open = !compactBio.matches || bioExpanded;
}
artistBio.addEventListener('toggle', () => {
  if (compactBio.matches) bioExpanded = artistBio.open;
});
compactBio.addEventListener('change', layoutBio);
layoutBio();

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

// Start the entrance once, as the first edge comes into view. The rails share
// one trigger so swiping sideways never restarts the entrance of a whole row.
function setupEntrances() {
  if (!('IntersectionObserver' in window) || motionPreference.matches) return;
  const targets = document.querySelectorAll([
    '.artist-type', '.gallery-heading', '.media-rail', '.stage-story h2',
    '.stage-lead', '.venue-grid li', '.festival-story', '.b2b-copy', '.b2b-photos a',
    '.music-story h2', '.genre-line', '.story-columns', '.artist-context h2',
    '.artist-context > p', '.artist-reveal', '.project-story',
    '.live-library h2', '.live-nav', '#live-clips', '.footer-statement'
  ].join(','));

  // A slow image must fade in when decoded, even if its section is already visible.
  function showMedia(item) {
    let image = item.matches('img') ? item : item.querySelector('img');
    const show = () => item.classList.add('visible');
    const video = item.querySelector('video');
    if (video?.poster && video.readyState < 2) {
      // Reuse the browser's poster request. A playable frame can arrive first.
      video.addEventListener('loadeddata', show, {once: true});
      image = new Image();
      image.src = video.poster;
    }
    if (!image) return show();
    const ready = () => {
      if (image.decode && image.naturalWidth) image.decode().then(show, show);
      else show();
    };
    if (image.complete) ready();
    else {
      image.addEventListener('load', ready, {once: true});
      image.addEventListener('error', show, {once: true});
    }
  }

  const entrance = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      entrance.unobserve(target);
      if (target.matches('.media-rail, #live-clips')) {
        target.querySelectorAll('.media-card, article').forEach(showMedia);
      } else if (target.matches('.festival-story, .project-story')) {
        // Keep the text independent of network speed.
        const photo = target.querySelector('img');
        target.classList.add('visible');
        if (!photo.complete) {
          photo.classList.add('waiting-photo');
          showMedia(photo);
        }
      } else {
        showMedia(target);
      }
    }
  }, {
    // Include the screen just passed, even when a fast fling skips frames.
    rootMargin: innerHeight + 'px 0px 0px'
  });

  for (const target of targets) {
    if (target.matches('.media-rail, #live-clips')) {
      target.querySelectorAll('.media-card, article').forEach(item => item.classList.add('reveal'));
    } else {
      target.classList.add('reveal');
    }
    entrance.observe(target);
  }
  document.documentElement.classList.add('js');
  motionPreference.addEventListener('change', event => {
    if (!event.matches) return;
    entrance.disconnect();
    document.querySelectorAll('.reveal, .waiting-photo').forEach(item => item.classList.add('visible'));
  }, {once: true});
}

const dialog = document.querySelector('#lightbox');
const lightboxImage = dialog.querySelector('img');
const photoCounter = dialog.querySelector('output');
const [previousPhoto, nextPhoto] = dialog.querySelectorAll('.photo-nav button');
let album = [];
let photoIndex = 0;
let trigger;
function notifyModal() {
  window.dispatchEvent(new CustomEvent('shaggy-modal', {
    detail: {open: !!document.querySelector('dialog[open]')}
  }));
}
function displayPhoto(index) {
  photoIndex = (index + album.length) % album.length;
  const photo = album[photoIndex];
  photoCounter.value = (photoIndex + 1) + ' / ' + album.length;
  lightboxImage.alt = photo.querySelector('img').alt;
  lightboxImage.src = photo.href;
}
lightboxImage.addEventListener('error', () => {
  lightboxImage.alt = 'Не удалось загрузить фото';
});
document.querySelectorAll('.photo-open').forEach(link => {
  link.addEventListener('click', event => {
    if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    trigger = link;
    album = [...link.parentElement.closest('.gallery-group, .context-photos, .b2b-photos').querySelectorAll('.photo-open')];
    displayPhoto(album.indexOf(link));
    dialog.showModal();
    notifyModal();
  });
});
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  trigger?.focus({preventScroll: true});
  notifyModal();
});
previousPhoto.addEventListener('click', () => displayPhoto(photoIndex - 1));
nextPhoto.addEventListener('click', () => displayPhoto(photoIndex + 1));
dialog.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  displayPhoto(photoIndex + (event.key === 'ArrowLeft' ? -1 : 1));
});
let swipeStart;
dialog.addEventListener('touchstart', event => {
  swipeStart = event.touches.length === 1 ? event.touches[0] : null;
}, {passive: true});
dialog.addEventListener('touchcancel', () => { swipeStart = null; });
dialog.addEventListener('touchend', event => {
  if (!swipeStart) return;
  const dx = event.changedTouches[0].clientX - swipeStart.clientX;
  const dy = event.changedTouches[0].clientY - swipeStart.clientY;
  swipeStart = null;
  if (Math.abs(dx) >= 38 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
    displayPhoto(photoIndex + (dx < 0 ? 1 : -1));
  }
}, {passive: true});

const menu = document.querySelector('#site-menu');
const menuButton = document.querySelector('.menu-button');
function closeMenu() {
  menu.close();
  menuButton.setAttribute('aria-expanded', 'false');
}
menuButton.addEventListener('click', () => {
  menu.showModal();
  notifyModal();
  menuButton.setAttribute('aria-expanded', 'true');
});
menu.querySelector('.menu-close').addEventListener('click', closeMenu);
menu.addEventListener('close', () => {
  menuButton.setAttribute('aria-expanded', 'false');
  notifyModal();
});
menu.addEventListener('click', event => {
  if (event.target === menu) closeMenu();
});
menu.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', () => {
    closeMenu();
    const section = document.getElementById(link.hash.slice(1));
    if (!section) return;
    section.tabIndex = -1;
    section.focus({preventScroll: true});
    section.addEventListener('blur', () => section.removeAttribute('tabindex'), {once: true});
  });
});

const rail=document.querySelector('.media-rail');
const track=document.createElement('div');track.className='gallery-track';const group=document.createElement('div');group.className='gallery-group';while(rail.firstChild)group.append(rail.firstChild);track.append(group);const duplicate=group.cloneNode(true);duplicate.setAttribute('aria-hidden','true');duplicate.querySelectorAll('a').forEach((a,i)=>{a.tabIndex=-1;a.addEventListener('click',e=>{e.preventDefault();group.querySelectorAll('a')[i].click()})});track.append(duplicate);rail.append(track);
setupEntrances();
// A single position drives both automatic motion and touch dragging.
let stripPosition=0,stripLast=0,stripDrag=null,stripMoved=false,stripResume=0,stripLength=0,stripFrame=0,stripVisible=false;
const galleryToggle = document.querySelector('.gallery-toggle');
let galleryPaused = motionPreference.matches;
function setGalleryPaused(paused) {
  galleryPaused = paused;
  galleryToggle.classList.toggle('is-paused', paused);
  galleryToggle.setAttribute('aria-label', paused ? 'Включить прокрутку фотографий' : 'Остановить прокрутку фотографий');
  if (paused) stopStrip();
  else startStrip();
}
galleryToggle.hidden = false;
setGalleryPaused(galleryPaused);
galleryToggle.addEventListener('click', () => setGalleryPaused(!galleryPaused));
function paintStrip(){if(stripLength){stripPosition=((stripPosition%stripLength)+stripLength)%stripLength;track.style.transform='translate3d('+(-stripPosition)+'px,0,0)'}}
let keyboardInGallery = false;
function moveStrip(time) {
  stripFrame = 0;
  const dt = stripLast ? Math.min(40, time - stripLast) : 0;
  stripLast = time;
  if (!stripDrag && !dialog.open && time > stripResume && !menu.open && !keyboardInGallery) {
    stripPosition += dt * .014;
    paintStrip();
  }
  startStrip();
}
function startStrip(){if(!stripFrame&&stripVisible&&!document.hidden&&!galleryPaused){stripFrame=requestAnimationFrame(moveStrip)}}
function stopStrip(){cancelAnimationFrame(stripFrame);stripFrame=0;stripLast=0}
new IntersectionObserver(entries=>{stripVisible=entries[0].isIntersecting;if(stripVisible)startStrip();else stopStrip()},{rootMargin:'100px'}).observe(rail);
new ResizeObserver(()=>{const nextLength=group.getBoundingClientRect().width;if(stripLength&&nextLength)stripPosition=stripPosition/stripLength*nextLength;stripLength=nextLength;paintStrip()}).observe(group);
document.addEventListener('visibilitychange',()=>document.hidden?stopStrip():startStrip());motionPreference.addEventListener('change',()=>setGalleryPaused(motionPreference.matches));
rail.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0)return;stripDrag={id:e.pointerId,x:e.clientX,start:stripPosition};stripMoved=false});
rail.addEventListener('pointermove',e=>{if(!stripDrag||e.pointerId!==stripDrag.id)return;const distance=stripDrag.x-e.clientX;if(Math.abs(distance)>6){stripMoved=true;if(!rail.hasPointerCapture(e.pointerId))rail.setPointerCapture(e.pointerId)}if(stripMoved){stripPosition=stripDrag.start+distance;paintStrip()}});
rail.addEventListener('touchstart',e=>{if(e.touches.length!==1)return;const t=e.touches[0];stripDrag={id:'touch',x:t.clientX,y:t.clientY,start:stripPosition};stripMoved=false},{passive:true});
rail.addEventListener('touchmove',e=>{if(!stripDrag||stripDrag.id!=='touch'||e.touches.length!==1)return;const t=e.touches[0],dx=stripDrag.x-t.clientX,dy=stripDrag.y-t.clientY;if(!stripMoved&&Math.abs(dy)>Math.abs(dx)*1.6&&Math.abs(dy)>18){stripDrag=null;return}if(Math.abs(dx)>4||stripMoved){stripMoved=true;if(e.cancelable)e.preventDefault();stripPosition=stripDrag.start+dx;paintStrip()}},{passive:false});
rail.addEventListener('touchend',()=>{stripDrag=null;stripResume=performance.now()+1800},{passive:true});rail.addEventListener('touchcancel',()=>{stripDrag=null;stripMoved=false},{passive:true});
function endStrip(e){if(stripDrag?.id==='touch'&&e?.type?.startsWith('pointer'))return;if(stripDrag?.id==='touch'&&e?.type==='lostpointercapture')return;stripDrag=null;stripResume=performance.now()+1200}rail.addEventListener('pointerup',endStrip);rail.addEventListener('pointercancel',e=>{if(stripDrag?.id==='touch')return;stripMoved=false;endStrip(e)});rail.addEventListener('lostpointercapture',endStrip);window.addEventListener('pointerup',()=>{if(stripDrag)endStrip()});rail.addEventListener('click',e=>{if(stripMoved){e.preventDefault();e.stopImmediatePropagation();stripMoved=false}},true);rail.addEventListener('dragstart',e=>e.preventDefault());
rail.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();stripPosition+=(e.key==='ArrowRight'?1:-1)*rail.clientWidth*.7;paintStrip();stripResume=performance.now()+2500}});
rail.addEventListener('focusout', () => { keyboardInGallery = false; });
rail.addEventListener('focusin', event => {
  const item = event.target.closest('.media-card');
  if (!item || !item.matches(':focus-visible') || dialog.open) return;
  keyboardInGallery = true;
  rail.scrollLeft = 0;
  stripPosition = item.getBoundingClientRect().left - group.getBoundingClientRect().left;
  stripResume = performance.now() + 3000;
  paintStrip();
});

const mainNav = document.querySelector('.reference-nav');
let previousY = Math.max(0, window.scrollY);
let navTick = false, navDistance = 0, navDirection = 0, navTimer;

function clearReadingArea() {
  if (window.scrollY < 110 || menu.open || mainNav.matches(':focus-within,:hover,.nav-away')) return;
  const {left, top, right, bottom} = mainNav.getBoundingClientRect();
  const intersects = el => {
    const rect = el.getBoundingClientRect();
    return rect.bottom > top && rect.top < bottom && rect.left < right && rect.right > left;
  };
  if ([...document.querySelectorAll('main h2, main p, main summary, main button, .footer-platforms, .rider-link')].some(intersects)) {
    mainNav.classList.add('nav-away');
  }
}
function syncNav() {
  const y = Math.max(0, window.scrollY);
  const delta = y - previousY;
  previousY = y;
  navTick = false;
  if (Math.abs(delta) < 1) return;
  const direction = Math.sign(delta);
  if (direction !== navDirection) navDistance = 0;
  navDirection = direction;
  navDistance += Math.abs(delta);
  clearTimeout(navTimer);
  if (y < 110 || menu.open) {
    mainNav.classList.remove('nav-away');
    navDistance = 0;
  } else if (direction > 0 && y > 180 && navDistance > 72) {
    if (mainNav.contains(document.activeElement)) document.activeElement.blur();
    mainNav.classList.add('nav-away');
    navDistance = 0;
  } else if (direction < 0 && navDistance > 28) {
    mainNav.classList.remove('nav-away');
    navDistance = 0;
  }
  if (direction < 0) navTimer = setTimeout(clearReadingArea, 1850);
}
window.addEventListener('scroll', () => {
  if (!navTick) { requestAnimationFrame(syncNav); navTick = true; }
}, {passive: true});
mainNav.addEventListener('focusin', () => mainNav.classList.remove('nav-away'));

const liveStrip = document.querySelector('#live-clips');
const clips = [...liveStrip.querySelectorAll('video')];
const liveNav = document.querySelector('.live-nav');
const [previousClip, nextClip] = liveNav.querySelectorAll('button');
let activeClip = null;
let preferredClip = null;
let scrollTimer;
const pausedByUser = new Set();

function activateClip(clip) {
  if (clip === activeClip) return;
  activeClip = clip;
  for (const other of clips) {
    other.toggleAttribute('data-current', other === clip);
    if (other !== clip && !other.paused) other.pause();
  }
  if (!clip) return;
  const index = clips.indexOf(clip);
  previousClip.disabled = index === 0;
  nextClip.disabled = index === clips.length - 1;
  liveNav.querySelector('output').value = (index + 1) + ' / ' + clips.length;
  if (clip.paused && !motionPreference.matches && !pausedByUser.has(clip)) {
    clip.muted = true;
    clip.play().catch(() => { /* Keep native controls available if autoplay is blocked. */ });
  }
}
function syncClips() {
  if (document.hidden || document.querySelector('dialog[open]')) return activateClip(null);
  if (document.fullscreenElement || clips.some(clip => clip.webkitDisplayingFullscreen)) return;
  const strip = liveStrip.getBoundingClientRect();
  const candidates = clips.map(clip => {
    const rect = clip.getBoundingClientRect();
    const width = Math.min(strip.right, rect.right) - Math.max(strip.left, rect.left);
    const height = Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top);
    return { clip, ratio: height >= rect.height * .32 ? width / rect.width : 0 };
  });
  if (scrollTimer && preferredClip && candidates.some(item => item.ratio >= .45)) return;
  const preferred = candidates.find(item => item.clip === preferredClip && item.ratio >= .75);
  const best = preferred || candidates.find(item => item.ratio > .99)
    || candidates.sort((a, b) => b.ratio - a.ratio)[0];
  if (best.ratio >= .45 && !preferred) preferredClip = best.clip;
  activateClip(best.ratio >= .45 ? best.clip : null);
}
function browseClip(step) {
  manualScroll = false;
  const index = clips.indexOf(activeClip || preferredClip);
  const clip = clips[index + step];
  if (!clip) return;
  preferredClip = clip;
  scheduleClipSync();
  activateClip(clip);
  const rect = clip.getBoundingClientRect();
  const strip = liveStrip.getBoundingClientRect();
  liveStrip.scrollBy({
    left: rect.left + rect.width / 2 - strip.left - strip.width / 2,
    behavior: motionPreference.matches ? 'instant' : 'smooth'
  });
}
previousClip.addEventListener('click', () => browseClip(-1));
nextClip.addEventListener('click', () => browseClip(1));
const clipObserver = new IntersectionObserver(syncClips, { threshold: [0, .32, .5, .75, .95] });
clips.forEach((clip, index) => {
  clip.setAttribute('aria-label', 'Выступление SHAGGY ' + (index + 1));
  // Blend the native poster into the first decoded frame, once per clip.
  // Leave native controls, seeking and later resumes untouched.
  clip.addEventListener('playing', () => {
    if (motionPreference.matches || !clip.poster) return;
    const card = clip.parentElement;
    card.style.setProperty('--still', 'url("' + clip.poster + '")');
    card.classList.add('first-frame');
  }, {once: true});
  clipObserver.observe(clip);
  clip.addEventListener('pause', () => {
    if (clip === activeClip && clip.paused && !document.hidden) pausedByUser.add(clip);
  });
  clip.addEventListener('play', () => {
    if (clip.paused) return;
    pausedByUser.delete(clip);
    if (clip !== activeClip) {
      preferredClip = clip;
      activateClip(clip);
    }
  });
  clip.addEventListener('webkitendfullscreen', syncClips);
});
let manualScroll = false;
for (const event of ['touchstart', 'wheel', 'pointerdown', 'keydown']) {
  liveStrip.addEventListener(event, () => { manualScroll = true; }, { passive: true });
}
function scheduleClipSync() {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    scrollTimer = null;
    syncClips();
  }, 180);
}
liveStrip.addEventListener('scroll', () => {
  if (manualScroll) preferredClip = null;
  scheduleClipSync();
}, { passive: true });
document.addEventListener('visibilitychange', syncClips);
document.addEventListener('fullscreenchange', syncClips);
window.addEventListener('shaggy-modal', syncClips);
window.addEventListener('pageshow', syncClips);
motionPreference.addEventListener('change', () => {
  activateClip(null);
  syncClips();
});
