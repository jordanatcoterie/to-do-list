# 覚書 — To-Do

A minimalist to-do planner inspired by the Hobonichi Techo / Tomoe River paper. Vanilla HTML/CSS/JS — no build step, no backend. Tasks are stored locally in the browser (`localStorage`), with JSON export/import for backup. Installable as a PWA and works offline.

## Run locally

Any static file server works, e.g.:

```sh
python3 -m http.server 8712
```

Then open <http://localhost:8712>.

## Deploy (GitHub Pages)

This is a static site with no build step. In **Settings → Pages**, set **Source: Deploy from a branch**, branch `main`, folder **`/ (root)`**. It publishes at `https://<user>.github.io/<repo>/` over HTTPS. Because all asset paths are relative, it works correctly under the `/​<repo>/` subpath.

## Updating

After changing any shipped asset (`index.html`, `styles.css`, `app.js`, icons…), **bump `CACHE_VERSION` in `sw.js`** (e.g. `techo-v1` → `techo-v2`). Otherwise the service worker keeps serving the previously cached files.

## Data & backup

Tasks live in `localStorage` under the key `techo.todos.v1` — per-browser and per-device. Use **export** to download a JSON backup and **import** to restore it or move it to another device. There is no cross-device sync (a possible future addition).

## Files

- `index.html`, `styles.css`, `app.js` — the app
- `manifest.webmanifest`, `sw.js`, `favicon.svg`, `icons/` — PWA assets
