'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const css = read('styles.css');
const hero = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
const images = hero.match(/<img\b[^>]*>/g) ?? [];
const attribute = (tag, name) => tag.match(new RegExp('\\s' + name + '="([^"]*)"'))?.[1];

test('the cover starts on the shirt front with the headline and Arabic signature', () => {
  assert.equal(images.length, 2);
  assert.match(attribute(images[0], 'class'), /\bhero-shirt\b/);
  assert.match(attribute(images[0], 'alt'), /shirt|tee/i);
  assert.doesNotMatch(images[0], /\shidden\b|loading="lazy"/);
  assert.match(attribute(images[1], 'alt'), /back.*東京.*TOKYO/i);
  assert.equal(attribute(images[1], 'aria-hidden'), 'true');
  assert.equal(attribute(images[1], 'fetchpriority'), 'low');
  assert.equal(attribute(images[1], 'sizes'), attribute(images[0], 'sizes'));
  assert.match(hero, /<button\b[^>]*id="shirt-flip"[^>]*aria-label="Show back[^"]*"[^>]*hidden/);
  assert.match(html, /<script src="shirt\.js[^"]*" defer>/);
  const headline = hero.match(/<h1\b[^>]*id="hero-title"[^>]*>([\s\S]*?)<\/h1>/)[1];
  assert.equal(headline.replace(/<[^>]*>/g, ' ').trim().replace(/\s+/g, ' '), 'Always Exploring');
  assert.match(hero, /aria-label="الحب والسلام"/);
  assert.doesNotMatch(hero, /\bglobe\b|gallery-controls|campaign-images|frame-number|data-tee|href="#exploration"/);
  const menu = html.match(/<nav\b[^>]*class="menu-nav"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.match(menu, /href="#exploration"/);
});

function shirtFixture() {
  function element(props = {}) {
    return Object.assign(new EventTarget(), props, {
      setAttribute(key, value) { this[key] = value; }
    });
  }
  const front = element({ complete: true, naturalWidth: 768 });
  const back = element({ complete: true, naturalWidth: 0, 'aria-hidden': attribute(images[1], 'aria-hidden') });
  const animations = [];
  front.animate = back.animate = function (frames, options) {
    const animation = {
      image: this, frames, options,
      reverse() { this.reversed = true; },
      cancel() { this.cancelled = true; }
    };
    animation.finished = new Promise(resolve => { animation.finish = resolve; });
    animations.push(animation);
    return animation;
  };
  const view = { querySelectorAll: () => [front, back] };
  const button = element({ parentElement: view, hidden: true });
  const document = element({ getElementById: () => button });
  const motion = element({ matches: false });
  vm.runInNewContext(read('shirt.js'), { document, window: { matchMedia: () => motion } });
  assert.equal(button.hidden, true);
  back.naturalWidth = 768;
  back.dispatchEvent(new Event('load'));
  assert.equal(button.hidden, false);
  return { front, back, button, animations, motion, click: () => button.dispatchEvent(new Event('click')) };
}

test('the shirt waits for both images and switches immediately with reduced motion', () => {
  const { front, back, button, animations, motion, click } = shirtFixture();
  motion.matches = true;
  for (const showingBack of [true, false]) {
    click();
    assert.equal(front['aria-hidden'], String(showingBack));
    assert.equal(back['aria-hidden'], String(!showingBack));
    assert.match(button['aria-label'], showingBack ? /Show front/ : /Show back/);
  }
  assert.equal(animations.length, 0);
});

test('both directions cut between prints at the dip and return to full size', async () => {
  const { front, back, button, animations, click } = shirtFixture();
  for (const [from, to] of [[front, back], [back, front]]) {
    click();
    assert.equal(button['aria-busy'], 'true');
    const out = animations.at(-1);
    assert.equal(out.image, from);
    assert.equal(out.options.direction, 'normal');
    assert.equal(to['aria-hidden'], 'true');
    assert.equal(out.frames.at(-1).transform, 'scale(.97)');
    out.finish();
    await out.finished;
    const incoming = animations.at(-1);
    assert.equal(button['aria-busy'], 'true');
    assert.equal(from['aria-hidden'], 'true');
    assert.equal(to['aria-hidden'], 'false');
    assert.equal(incoming.image, to);
    assert.equal(incoming.options.direction, 'reverse');
    assert.equal(incoming.options.duration + out.options.duration, 500);
    incoming.finish();
    await incoming.finished;
    assert.equal(button['aria-busy'], 'false');
  }
  assert.equal(animations.length, 4);
});

test('another click reverses in place and a motion change settles the latest request', async () => {
  const { front, back, button, animations, motion, click } = shirtFixture();
  click();
  click();
  assert.equal(animations[0].reversed, true);
  animations[0].finish();
  await animations[0].finished;
  assert.equal(animations.length, 1);
  assert.equal(button['aria-busy'], 'false');
  assert.equal(back['aria-hidden'], 'true');
  click();
  motion.matches = true;
  motion.dispatchEvent(new Event('change'));
  assert.equal(animations[1].cancelled, true);
  assert.equal(button['aria-busy'], 'false');
  assert.equal(front['aria-hidden'], 'true');
  assert.equal(back['aria-hidden'], 'false');
});

test('the hem viewer uses a separate trigger and two matching, low-priority close-ups', () => {
  assert.match(hero, /<button\b[^>]*id="hem-open"[^>]*aria-controls="hem-detail"[^>]*hidden/);
  assert.match(html, /<script src="hem\.js[^"]*" defer>/);
  const detail = html.match(/<dialog id="hem-detail"[^>]*>([\s\S]*?)<\/dialog>/)[1];
  const photos = detail.match(/<img\b[^>]*>/g);
  assert.deepEqual(photos.map(img => attribute(img, 'src')), ['images/hem-uae.webp', 'images/hem-japan.webp']);
  assert.match(photos[1], /\shidden/);
  const canvas = detail.match(/<canvas\b[^>]*>/)[0];
  for (const img of photos) {
    assert.equal(attribute(img, 'fetchpriority'), 'low');
    for (const axis of ['width', 'height']) assert.equal(attribute(img, axis), attribute(canvas, axis));
  }
});

test('the page does not load the previous carousel, strike or city photos', () => {
  const retired = /campaign\.js|strike\.svg|images\/(?:dubai-|exploration-|uae-japan-(?:front|back)-platinum-)/;
  assert.equal((html + css).match(retired)?.[0], undefined);
});

test('the cover preload requests the same shirt as the page', () => {
  const preload = html.match(/<link\b[^>]*as="image"[^>]*>/g) ?? [];
  assert.equal(preload.length, 1);
  assert.equal(attribute(preload[0], 'rel'), 'preload');
  const [img] = images;
  assert.ok(attribute(img, 'src'));
  assert.equal(attribute(preload[0], 'href'), attribute(img, 'src'));
  for (const attr of ['srcset', 'sizes']) {
    assert.equal(attribute(preload[0], 'image' + attr), attribute(img, attr));
  }
});

test('the shirt preview exists on the canonical site path', () => {
  const share = html.match(/<meta\b[^>]*property="og:image"[^>]*>/)[0];
  const url = new URL(attribute(share, 'content'));
  assert.equal(url.origin, 'https://' + read('CNAME').trim());
  assert.ok(fs.statSync(path.join(root, url.pathname)).size > 1000);
  const alt = html.match(/<meta\b[^>]*property="og:image:alt"[^>]*>/)[0];
  assert.match(attribute(alt, 'content'), /shirt|tee/i);
});

test('all stylesheet assets exist', () => {
  for (const [, file] of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
    assert.ok(fs.statSync(path.join(root, file)).size > 0, file);
  }
});

test('editorial content is identical with or without scripts', () => {
  for (const route of ['about', 'exploration', 'enquiries']) {
    const story = attr => html.split(attr + '="' + route + '"')[1].split('</section>')[0]
      .split('<p class="eyebrow">')[1].replace(/<h2[^>]*>/, '<h2>');
    assert.equal(story('id'), story('data-pane'));
  }
});
