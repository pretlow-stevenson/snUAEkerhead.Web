'use strict';

(() => {
  const button = document.getElementById('shirt-flip');
  const [front, back] = button.parentElement.querySelectorAll('img');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = front;
  let requested = front;
  let motion = null;

  function showRequested() {
    visible = requested;
    front.setAttribute('aria-hidden', String(visible !== front));
    back.setAttribute('aria-hidden', String(visible !== back));
  }

  function settle() {
    motion?.cancel();
    motion = null;
    showRequested();
    button.setAttribute('aria-busy', 'false');
  }

  function playHalf(direction) {
    const animation = visible.animate([
      { transform: 'scale(1)', opacity: 1 },
      { opacity: .76 },
      { transform: 'scale(.97)', opacity: .16 }
    ], { duration: 250, easing: 'ease-in-out', direction, fill: 'both' });
    motion = animation;
    animation.finished.then(() => {
      if (motion !== animation) return;
      motion = null;
      animation.cancel();
      if (visible === requested) {
        button.setAttribute('aria-busy', 'false');
        return;
      }
      // Cut at the dimmest frame. Only one print is ever visible.
      showRequested();
      playHalf('reverse');
    }, () => {}); // Settling a running animation cancels its finished promise.
  }

  function switchSide() {
    requested = requested === front ? back : front;
    button.setAttribute('aria-label', 'Show ' + (requested === back ? 'front' : 'back') + ' of the UAE × Japan T-shirt');
    if (reducedMotion.matches || document.hidden || !visible.animate) return settle();
    button.setAttribute('aria-busy', 'true');
    if (motion) motion.reverse();
    else playHalf('normal');
  }

  // Keep the front visible if the other view is still loading or unavailable.
  function enableSwitch() {
    if (![front, back].every(image => image.complete && image.naturalWidth)) return;
    front.removeEventListener('load', enableSwitch);
    back.removeEventListener('load', enableSwitch);
    button.addEventListener('click', switchSide);
    reducedMotion.addEventListener('change', settle);
    document.addEventListener('visibilitychange', settle);
    button.hidden = false;
  }
  front.addEventListener('load', enableSwitch);
  back.addEventListener('load', enableSwitch);
  enableSwitch();
})();
