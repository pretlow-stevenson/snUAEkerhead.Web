# snUAEkerhead

Static website for [snUAEkerhead](https://snuaekerhead.ae/). No build step, third-party requests, analytics, or backend. Run from this folder.

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173/. Run the regression tests with Node.js.

```sh
node --check site.js
node --check campaign.js
node --test tests/*.test.cjs
```

## Editing the site

- `index.html` contains the landing page, menu and three stories. Update both the dialog and the no-script text. A test checks that they match. Enquiries opens the visitor’s mail app at enquiries@snuaekerhead.ae.
- `site.js` manages the dialog, fragment URLs, focus restoration, motion preferences and interrupted transitions. Opening and closing durations in the CSS must stay below their JavaScript timeout fallbacks.
- `campaign.js` handles manual previous and next controls, keyboard navigation and horizontal swipes. Keep image order, captions and the total count in sync. Before showing a new image, the script waits for it to decode. A later selection supersedes any pending one.
- Update the asset version in the HTML whenever a stylesheet or script changes. Keep the first image and its preload candidates and sizes identical. The social preview uses an absolute URL on the canonical domain in `CNAME`.
- Validate the cover, gallery, keyboard focus, narrow phone landscape, tablet portrait, reduced motion and panel scrolling in a browser. The cover fits typical viewports and allows scrolling on exceptionally short screens or with enlarged text.

## Art direction

The UAE × Japan tee opens the Travel Series. The first two frames are generated views of the back (東京 above TOKYO just below the collar) and front (the multilingual chest print and the outside of the hem tag). The UAE flag faces out and the Japanese flag faces in. When changing the crop, check that the collar print and outer flag remain visible throughout the pan. A generated Dubai cityscape closes the gallery.

The model wears the plastisol screen print. The lettering follows the drape of the shirt. Exploration shows both designs embroidered on a single sheet of black jersey (`images/uae-japan-embroidery.webp`). Keep the chest lettering and the smaller Tokyo motif clear of the fade at the edges. The Arabic signature uses the earlier supplied lettering.

The opening pan of each image runs for up to 4.8 seconds. Switching between shirt views adds a short directional movement. Dubai uses a crossfade. Animations pause behind the dialog or in a hidden tab. Reduced motion disables animations and transitions.

Anton sets the cover and menu, Newsreader the wordmark and editorial headings, and Instrument Sans the reading text and controls. See `fonts/SOURCES.txt` for attribution and licenses. The sneaker favicon remains available in SVG, PNG, ICO and Apple touch formats.
