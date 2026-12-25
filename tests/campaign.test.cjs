'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('index.html');
const script = read('campaign.js');
const frames = html.split('<div class="campaign-images">')[1].split('</div>')[0].match(/<img [^>]+>/g);

test('the gallery contains the back, front and Dubai, with a caption for each', () => {
  assert.equal(frames.length, 3);
  assert.match(frames[0], /data-tee="back".*src="images\/uae-japan-back-/);
  assert.match(frames[1], /data-tee="front".*src="images\/uae-japan-front-/);
  assert.match(frames[2], /src="images\/dubai-/);
  const captions = html.split('<div class="campaign-caption">')[1].split('</div>')[0];
  assert.equal(captions.match(/<p\b/g).length, frames.length);
  assert.equal(captions.match(/<p>(.*?)<\/p>/)[1], 'UAE × Japan');
  assert.equal(Number(html.match(/class="progress"><\/span>(\d+)/)[1]), frames.length);
});

test('the cover ends at the headline and the menu keeps a route to Exploration', () => {
  const statement = html.split('<div class="hero-statement">')[1].split('<div class="hero-base">')[0];
  assert.match(statement, /<\/h1>\s*<\/div>\s*$/);
  const menu = html.split('<nav class="menu-nav"')[1].split('</nav>')[0];
  assert.match(menu, /href="#exploration"/);
});

function createGallery() {
  const requests = [];
  const element = () => ({
    handlers: {}, hidden: true, dataset: {},
    addEventListener(type, fn) { this.handlers[type] = fn; }
  });
  const photos = frames.map((frame, i) => ({
    dataset: { tee: frame.match(/data-tee="(\w+)"/)?.[1] },
    hidden: i !== 0, alt: 'Frame ' + i, attrs: {},
    classList: new Set(i === 0 ? ['is-active'] : []),
    setAttribute(name, value) { this.attrs[name] = value; },
    removeAttribute(name) { delete this.attrs[name]; },
    getBoundingClientRect() {},
    decode() {
      return new Promise((resolve, reject) => requests.push({ i, resolve, reject }));
    }
  }));
  for (const photo of photos) photo.classList.remove = photo.classList.delete;
  const captions = photos.map(p => ({ hidden: p.hidden }));
  const buttons = [element(), element()];
  const gallery = { ...element(), querySelectorAll: () => photos };
  const controls = { ...element(), querySelectorAll: () => buttons };
  const counter = { textContent: '01' };
  const status = {};
  const document = {
    querySelector: sel => ({ '.campaign-images': gallery, '.gallery-controls': controls })[sel],
    querySelectorAll: sel => sel === '.campaign-caption p' ? captions : [],
    getElementById: id => ({ 'frame-number': counter, 'frame-announcement': status })[id]
  };
  vm.runInNewContext(script, { document });
  assert.equal(controls.hidden, false);
  return {
    requests, status, controls, gallery, photos,
    prev: buttons[0].handlers.click, next: buttons[1].handlers.click,
    check(active) {
      assert.equal(counter.textContent, '0' + (active + 1));
      photos.forEach((photo, i) => {
        assert.equal(photo.classList.has('is-active'), i === active);
        assert.equal(!photo.hidden && !photo.attrs['aria-hidden'], i === active);
        assert.equal(!captions[i].hidden, i === active);
      });
    }
  };
}

test('only switches between the two shirt views trigger directional motion', async () => {
  const g = createGallery();
  assert.equal(g.gallery.dataset.turn, undefined);
  for (const [step, turn] of [[g.next, 'front'], [g.prev, 'back'], [g.prev, undefined], [g.next, undefined]]) {
    const pending = step();
    g.requests.at(-1).resolve();
    await pending;
    assert.equal(g.gallery.dataset.turn, turn);
    const active = g.photos.find(p => p.classList.has('is-active'));
    assert.equal(active.classList.has('has-turn'), Boolean(turn));
  }
});

test('an interrupted portrait keeps its pose while fading, then resets on return from Dubai', async () => {
  const g = createGallery();
  for (const [step, holdTurn] of [[g.next, true], [g.next, true], [g.prev, false]]) {
    const pending = step();
    g.requests.at(-1).resolve();
    await pending;
    assert.equal(g.photos[1].classList.has('has-turn'), holdTurn);
  }
  g.check(1);
});

test('the latest selection wins even when earlier images finish decoding later', async () => {
  const g = createGallery();
  const first = g.next();
  const second = g.next();
  g.check(0);
  g.requests[1].resolve();
  await second;
  g.requests[0].resolve();
  await first;
  g.check(2);
  assert.equal(g.gallery.dataset.turn, undefined);
  assert.equal(g.status.textContent, 'Image 3 of ' + frames.length + '. Frame 2');
});

test('previous and next wrap around the full gallery', async () => {
  const g = createGallery();
  const last = g.prev();
  g.requests[0].resolve();
  await last;
  g.check(frames.length - 1);
  const wrap = g.next();
  g.requests[1].resolve();
  await wrap;
  g.check(0);
});

test('returning to the active image cancels a pending change', async () => {
  const g = createGallery();
  const pending = g.prev();
  await g.next();
  g.requests[0].resolve();
  await pending;
  g.check(0);
});

test('a failed image leaves the previous one visible and the opposite control usable', async () => {
  const g = createGallery();
  const failed = g.next();
  g.requests[0].reject(new Error('network'));
  await failed;
  g.check(0);
  assert.equal(g.gallery.dataset.turn, undefined);
  assert.match(g.status.textContent, /unavailable/);
  const back = g.prev();
  assert.equal(g.requests[1].i, frames.length - 1);
  g.requests[1].resolve();
  await back;
  g.check(frames.length - 1);
});

test('keyboard changes respect browser shortcuts and swipes ignore vertical scrolling', () => {
  const g = createGallery();
  const { keydown } = g.controls.handlers;
  keydown({ key: 'ArrowLeft', altKey: true });
  keydown({ key: 'Enter' });
  const { touchstart, touchend } = g.gallery.handlers;
  const swipe = (clientX, clientY) => {
    touchstart({ touches: [{ clientX: 100, clientY: 100 }] });
    touchend({ changedTouches: [{ clientX, clientY }] });
  };
  swipe(90, 96);
  swipe(30, 220);
  assert.equal(g.requests.length, 0);
  let prevented = false;
  keydown({ key: 'ArrowRight', preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  swipe(20, 90);
  assert.deepEqual(g.requests.map(r => r.i), [1, 2]);
});

test('the cover preload matches the image, and the social preview and style assets exist', () => {
  const preload = html.match(/<link rel="preload"[^>]*as="image"[^>]*>/)[0];
  const img = html.match(/<img class="is-active"[^>]*>/)[0];
  for (const attr of ['srcset', 'sizes']) {
    const value = img.match(new RegExp(' ' + attr + '="([^"]+)"'))[1];
    assert.ok(preload.includes('image' + attr + '="' + value + '"'));
  }
  const share = html.match(/property="og:image" content="https:\/\/snuaekerhead\.ae\/([^"]+)"/)[1];
  assert.ok(read(share).length > 1000);
  for (const [,file] of read('styles.css').matchAll(/url\('([^']+)'\)/g)) {
    assert.ok(read(file).length > 0);
  }
});

test('editorial content is identical with or without scripts', () => {
  for (const route of ['about', 'exploration', 'enquiries']) {
    const story = attr => html.split(attr + '="' + route + '"')[1].split('</section>')[0]
      .split('<p class="eyebrow">')[1].replace(/<h2[^>]*>/, '<h2>');
    assert.equal(story('id'), story('data-pane'));
  }
});
