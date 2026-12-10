# PACC Carols

A phone-friendly score reader for the Prince Albert Carol Consort vocal scores in `01_PACC_full.pdf`.

The app lives in `docs/` and is a plain static web app (no build tools or server code):

- **Search** by carol number (`12`), title (`jacobs well`) or words of the first line (`shepherds watched`).
  Press Enter to open the top result.
- **Read** a carol's pages one under another. Pinch or use **− / +** to zoom, and use the
  **Previous / Next** buttons at the bottom to step through the book (arrow keys also work).
- The screen stays awake while a score is open.
- **Works offline** once opened, and can be added to the phone's home screen
  ("Add to Home Screen" in Safari, "Install app" in Chrome).

## Putting it on phones

Host the `docs/` folder on any static web host. With GitHub Pages: Settings → Pages →
Deploy from a branch → choose the branch and the `/docs` folder.
To try it locally: `cd docs && python3 -m http.server`, then open http://localhost:8000.

## Updating the scores

1. Replace `01_PACC_full.pdf`.
2. Run `python3 scripts/build_pages.py` (needs `pdftoppm` from poppler and Pillow). It renders
   every page to `docs/pages/` and writes `docs/page-sizes.js`.
3. Edit `docs/carols.js` so each carol's number, title, pages and first line are right.
4. Bump `CACHE` in `docs/sw.js` (e.g. `pacc-carols-v2`) so phones fetch the new version.
