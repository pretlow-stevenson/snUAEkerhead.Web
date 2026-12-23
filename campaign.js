'use strict';

(() => {
  const gallery = document.querySelector('.campaign-images');
  const photos = Array.from(gallery.querySelectorAll('img'));
  const captions = document.querySelectorAll('.campaign-caption p');
  const controls = document.querySelector('.gallery-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const number = document.getElementById('frame-number');
  const announcement = document.getElementById('frame-announcement');
  let current = 0;
  let requested = 0;
  let revision = 0;

  async function step(direction) {
    const ticket = ++revision;
    requested = (requested + direction + photos.length) % photos.length;
    if (requested === current) return;

    // Keep the current photo visible while the next one loads, even during rapid swipes.
    const photo = photos[requested];
    photo.loading = 'eager';
    try {
      await photo.decode();
    } catch {
      if (ticket === revision) {
        requested = current;
        announcement.textContent = 'Image unavailable. Try the other direction.';
      }
      return;
    }
    if (ticket !== revision) return;

    // Use the actual decoded pair. Fast navigation can skip an entire view.
    const outgoing = photos[current];
    if (outgoing.dataset.tee && photo.dataset.tee) gallery.dataset.turn = photo.dataset.tee;
    else delete gallery.dataset.turn;
    outgoing.classList.remove('is-active');
    outgoing.setAttribute('aria-hidden', 'true');
    captions[current].hidden = true;
    current = requested;
    photo.hidden = false;
    photo.removeAttribute('aria-hidden');
    // Keep an interrupted turn paused through its exit fade. Reset it only on re-entry.
    photo.classList.remove('has-turn');
    photo.getBoundingClientRect();
    if (gallery.dataset.turn) photo.classList.add('has-turn');
    photo.classList.add('is-active');
    captions[current].hidden = false;
    number.textContent = String(current + 1).padStart(2, '0');
    announcement.textContent = 'Image ' + (current + 1) + ' of ' + photos.length + '. ' + photo.alt;
  }

  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  controls.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });

  let start;
  gallery.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  gallery.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
  });
  gallery.addEventListener('touchcancel', () => { start = null; });
  controls.hidden = false;
})();
