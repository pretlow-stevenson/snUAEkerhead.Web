'use strict';

(() => {
  const open = document.getElementById('hem-open');
  const dialog = document.getElementById('hem-detail');
  const close = document.getElementById('hem-close');
  const flip = document.getElementById('hem-flip');
  const status = document.getElementById('hem-side');
  const photo = flip.querySelector('.hem-photo');
  const [outside, inside] = photo.querySelectorAll('img');
  const canvas = photo.querySelector('canvas');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ctx;
  let progress = 0;
  let target = 0;
  let frame = 0;
  let zoom = null;
  let closing = false;

  // Trace the rolled edge in the 1080 × 1440 reverse photo. The tag lifts
  // first, then the softer fabric to either side follows its curved edge.
  function edge(lift) {
    ctx.beginPath();
    ctx.moveTo(0, 752 + lift);
    ctx.bezierCurveTo(115, 691 + lift, 170, 672 + lift, 320, 702 + lift);
    ctx.lineTo(322, 692 + lift);
    ctx.lineTo(753, 713 + lift);
    ctx.lineTo(753, 724 + lift);
    ctx.bezierCurveTo(875, 733 + lift, 976, 767 + lift, 1080, 839 + lift);
    ctx.lineTo(1080, 1440);
    ctx.lineTo(0, 1440);
    ctx.closePath();
  }

  function drawFold(t) {
    const lift = Math.round(350 * (1 - t));
    const bend = Math.sin(Math.PI * t);
    const pull = Math.round(78 * bend);
    ctx.save();
    // Both sides share the same silhouette until the fold clears the hem.
    if (t < .35) {
      const slope = pull + 500 * t * t;
      ctx.clearRect(0, 940, 1080, 500);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 940 + slope);
      ctx.lineTo(1080, 1074 + slope);
      ctx.lineTo(1080, 0);
      ctx.clip();
    }
    // Tension draws the jersey toward the fold, leaving the distant folds still.
    ctx.drawImage(outside, 0, 0, 1080, 360, 0, 0, 1080, 360);
    ctx.drawImage(outside, 0, 360, 1080, 340, 0, 360, 1080, 340 + pull);
    ctx.drawImage(outside, 0, 700, 1080, 740, 0, 700 + pull, 1080, 740);
    // Once the original stitching is tucked away, relax the loose jersey
    // behind the rising lip. Neither flag is blended into the other.
    if (t > .6) {
      ctx.globalAlpha = Math.min(1, (t - .6) * 4);
      ctx.drawImage(inside, 0, 0, 1080, 680, 0, 0, 1080, 680 + lift);
      ctx.drawImage(inside, 0, 680, 1080, 760, 0, 680 + lift, 1080, 760);
      ctx.globalAlpha = 1;
    }
    edge(lift);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,' + .95 * bend + ')';
    ctx.shadowOffsetY = -38 * bend;
    ctx.shadowBlur = 62 * bend;
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.restore();

    // Project the underside over a round bend. The last threads wrap under
    // the lower edge while the leading lip stays at its photographed scale.
    ctx.clip();
    const bottom = 1040 + Math.round(50 * t ** 6);
    const radius = Math.round(Math.min(140 * bend, 350 * t));
    const start = bottom - radius;
    ctx.drawImage(inside, 0, lift);
    if (radius > 1) {
      for (let y = 0; y < radius; y++) {
        const src = start - lift + radius * Math.asin(y / radius);
        ctx.drawImage(inside, 0, src, 1080, 1, 0, start + y, 1080, 1);
      }
      const shade = ctx.createLinearGradient(0, start, 0, bottom);
      shade.addColorStop(0, 'rgba(0,0,0,0)');
      shade.addColorStop(.7, 'rgba(0,0,0,.2)');
      shade.addColorStop(1, '#000');
      ctx.fillStyle = shade;
      ctx.fillRect(0, start, 1080, radius);
    }
    ctx.fillStyle = '#000';
    ctx.fillRect(0, bottom, 1080, 400);
    ctx.restore();
  }

  function settleFold() {
    cancelAnimationFrame(frame);
    frame = 0;
    progress = target;
    canvas.hidden = true;
    outside.hidden = !!target;
    inside.hidden = !target;
    status.textContent = target ? inside.alt : outside.alt;
  }

  function select(side) {
    target = side;
    flip.toggleAttribute('data-inside', !!target);
    flip.setAttribute('aria-label', target ? 'Flip the hem to show the UAE flag' : 'Flip the hem to show the Japanese flag');
  }

  function turn() {
    if (closing) return;
    select(1 - target);
    if (reduced.matches || document.hidden) return settleFold();
    ctx ??= canvas.getContext('2d', { alpha: false });
    if (!ctx) return settleFold();
    if (frame) return;
    let last = performance.now();
    function tick(now) {
      const step = Math.max(0, now - last) / 650;
      last = now;
      progress += target ? step : -step;
      if (target ? progress >= 1 : progress <= 0) return settleFold();
      drawFold(.5 - .5 * Math.cos(progress * Math.PI));
      canvas.hidden = false;
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  function settleZoom() {
    if (zoom) {
      for (const motion of zoom) motion.cancel();
      zoom = null;
    }
    if (closing && dialog.open) dialog.close();
  }

  function moveCamera(out) {
    closing = out;
    if (reduced.matches || document.hidden || !photo.animate) return settleZoom();
    if (zoom) {
      for (const motion of zoom) motion.reverse();
      return;
    }
    const shirt = open.parentElement.getBoundingClientRect();
    const detail = photo.getBoundingClientRect();
    const dx = shirt.left + shirt.width * .698 - (detail.left + detail.width * .494);
    const dy = shirt.top + shirt.height * .965 - (detail.top + detail.height * .6);
    const scale = shirt.width * .03 / (detail.width * .34);
    const timing = { duration: out ? 400 : 580, easing: 'cubic-bezier(.3,.04,.2,1)', direction: out ? 'reverse' : 'normal', fill: 'both' };
    const controls = [{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }];
    zoom = [
      photo.animate([{ transform: `translate(${dx}px,${dy}px) scale(${scale})` }, { transform: 'none' }], timing),
      dialog.animate([{ opacity: 0 }, { opacity: 1, offset: .42 }, { opacity: 1 }], timing),
      close.animate(controls, timing),
      flip.querySelector('.hem-prompt').animate(controls, timing)
    ];
    const current = zoom;
    Promise.all(current.map(animation => animation.finished)).then(() => {
      if (zoom === current) settleZoom();
    }, () => {});
  }

  function dismiss() {
    if (closing || !dialog.open) return;
    settleFold();
    moveCamera(true);
  }

  open.addEventListener('click', () => {
    select(0);
    settleFold();
    dialog.showModal();
    moveCamera(false);
  });
  flip.addEventListener('click', turn);
  close.addEventListener('click', dismiss);
  dialog.addEventListener('click', event => { if (event.target === dialog) dismiss(); });
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  window.addEventListener('hashchange', () => {
    if (!dialog.open) return;
    closing = true;
    settleZoom();
    settleFold();
  }, true);
  function settleMotion() {
    if (!reduced.matches && !document.hidden) return;
    settleFold();
    settleZoom();
  }
  reduced.addEventListener('change', settleMotion);
  document.addEventListener('visibilitychange', settleMotion);

  // An unavailable detail must never block the regular shirt controls.
  Promise.all([outside, inside].map(image => image.decode())).then(() => {
    open.hidden = false;
  }, () => {});
})();
