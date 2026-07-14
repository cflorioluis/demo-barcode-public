# BarCodeReader — Angular demo

Angular demo of [**@cflorioluis/barcodereader**](https://www.npmjs.com/package/@cflorioluis/barcodereader)
— a dependency-free QR + 1D barcode scanner (Rust core → WebAssembly).

**▶ Live demo:** https://demo-barcode-deploy.pages.dev
*(open on a phone; camera needs HTTPS — this is served over HTTPS)*

## What it shows

- **Scan from the camera** — QR, EAN-13, EAN-8, UPC-A (supermarket barcodes).
- **Scan from an image** (upload) with `scanFile`.
- A ⋮ menu with **camera switch**, **torch/flash**, **"show video"** (scan without
  the preview) and a **format picker** — all persisted in `localStorage`.
- Decoding runs **off the main thread** (Web Worker + OffscreenCanvas), so the
  preview stays smooth.

The library is just a scanner primitive: your button calls
`scanner.start(onResult)`, and `onResult` runs your action. Everything in this
app around that is plain Angular.

## Run it

```bash
npm install
npm start          # ng serve → http://localhost:4200
```

Camera needs a secure context — `localhost` counts, so `npm start` works. On a
LAN IP you'd need HTTPS.

## How it's wired

| File | What |
|------|------|
| [`src/main.ts`](src/main.ts) | `configure({ wasmPath })` — points the lib at the `.wasm` asset |
| [`src/app/scanner.service.ts`](src/app/scanner.service.ts) | wraps `BarcodeScanner` (signals) |
| [`src/app/app.ts`](src/app/app.ts) | the UI: buttons, ⋮ menu, persistence, your `onScanned()` action |
| [`angular.json`](angular.json) | copies `barcode_wasm_bg.wasm` into the build assets |

## Stack

Angular 22 (standalone, signals) · `@cflorioluis/barcodereader` (Rust + WASM) ·
deployed as static files on Cloudflare Pages.
