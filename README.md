# PACC Carols

A phone-friendly score reader for the Prince Albert Carol Consort vocal scores in `01_PACC_full.pdf`.

The app lives in `app/` and is a plain static web app (no build tools or server code):

- **Search** by carol number (`12`), title (`jacobs well`) or words of the first line (`shepherds watched`).
  Press Enter to open the top result.
- **Read** a carol's pages one under another. Pinch or use **− / +** to zoom, and use the
  **Previous / Next** buttons at the bottom to step through the book (arrow keys also work).
- **Dark mode** with the ◐ button. The screen stays awake while a score is open.
- **Works offline** once opened, and can be added to the phone's home screen
  ("Add to Home Screen" in Safari, "Install app" in Chrome).

## Putting it on phones

Host the `app/` folder on any static web host. This repo publishes it with GitHub Pages:
`.github/workflows/pages.yml` deploys `app/` every time `main` changes. One-time setup:
Settings → Pages → Source → **GitHub Actions**.
To try it locally: `cd app && python3 -m http.server`, then open http://localhost:8000.

## Updating the scores

1. Replace `01_PACC_full.pdf`.
2. Run `python3 scripts/build_pages.py` (needs `pdftoppm` from poppler and Pillow). It renders
   every page to `app/pages/` and writes `app/page-sizes.js`.
3. Edit `app/carols.js` so each carol's number, title, pages and first line are right.
4. Bump `CACHE` in `app/sw.js` (e.g. `pacc-carols-v2`) so phones fetch the new version.
