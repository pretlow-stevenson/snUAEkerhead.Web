# snUAEkerhead

Static website for [snUAEkerhead](https://snuaekerhead.ae/). No build step, third-party requests, analytics, or backend. Run from this folder.

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173/. Run the regression tests with Node.js.

```sh
node --check site.js
node --check shirt.js
node --check hem.js
node --test tests/*.test.cjs
```

## Editing the site

- `index.html` contains the landing page, menu and three stories. Update both the dialog and the no-script text. A test checks that they match. Enquiries opens the visitor’s mail app at enquiries@snuaekerhead.ae.
- `site.js` manages the dialog, fragment URLs, focus restoration, motion preferences and interrupted transitions. Opening and closing durations in the CSS must stay below their JavaScript timeout fallbacks.
- `shirt.js` enables the control once both images load. A 500 ms transition pulls the shirt back 3% and switches images at the lowest light. A second tap reverses the motion. Reduced motion switches views immediately. If the back fails to load, the front stays visible.
- `hem.js` opens the front tag in a native dialog once both close-ups decode. Tap the fabric or “Flip the hem” to turn it over. Tap again to reverse, or use Escape to close. Reduced motion skips both the zoom and the fold.
- The fold traces the seam in the 1080 × 1440 images. If the framing changes, check the edge coordinates in `hem.js`, the photo origin in `.hem-photo` and the marker in `#hem-open` against the new assets.
- Update the asset version in the HTML whenever a stylesheet or script changes. Keep the shirt image and its preload candidates and sizes identical. The 1200 × 630 social preview uses an absolute URL on the canonical domain in `CNAME`.
- Validate the cover, keyboard focus, narrow phone landscape, tablet portrait, reduced motion and panel scrolling in a browser. The cover fits typical viewports and allows scrolling on exceptionally short screens or with enlarged text.

## Art direction

The cover pairs “Always Exploring” with the UAE × Japan tee on solid black. The shirt sits to the right of the headline in landscape and above it in portrait. Click, tap or use the keyboard to switch between the chest print with its UAE hem tag and the small 東京 / TOKYO print below the back collar. The Arabic signature sits at the lower left. The menu uses warm graphite with ivory type and gold accents.

The plastisol screen print follows the drape of the shirt. Exploration shows the chest and collar embroidery studies together on a transparent background (`images/uae-japan-motifs.webp`).

Source Serif 4 sets the wordmark. Anton sets the cover and menu, Newsreader the editorial headings, and Instrument Sans the reading text and controls. See `fonts/SOURCES.txt` for attribution and licenses. The sneaker favicon remains available in SVG, PNG, ICO and Apple touch formats.
