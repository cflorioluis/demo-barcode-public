# BarCodeReader — Angular demo

A complete, runnable **Angular v22** app (standalone, signals, zoneless) using
the library. Scaffolded with the Angular CLI and wired to the local library.

## Run

```bash
cd demo/angular
npm install            # installs Angular + the local library (file:../..)
ng serve --ssl         # HTTPS so getUserMedia works (or plain http on localhost)
```

Open the shown URL, click **Scan a code**, point at a QR. On a result the app
runs `runAction()` — it opens URLs and "checks in" everything else. That
`runAction` is the one place you'd wire your real behaviour. There's also an
**Upload image** button that decodes a still photo.

> If your Node is older than the CLI requires, use nvm: `nvm install 22 && nvm use 22`.

## How it's wired

| File | Role |
|------|------|
| `src/app/scanner.service.ts` | wraps `BarcodeScanner` — `scanOnce`, `stop`, `video`, a `scanning` signal |
| `src/app/app.ts` | the button + the **action** on scan (`runAction`) |
| `src/app/app.html` | template with the new control flow (`@if`) |
| `src/main.ts` | one-time `configure({ wasmPath })` for the WASM |
| `angular.json` | copies `barcode_wasm_bg.wasm` from the package into build assets |

The WASM is served as a static asset and loaded via `configure()` — the reliable
path for Angular's builder. See
[../../docs/wasm-bundling.md](../../docs/wasm-bundling.md).

## Verified

`ng build` succeeds; the app renders and decodes end-to-end (the upload path was
tested with a real QR image → `https://kopynator.com`).
