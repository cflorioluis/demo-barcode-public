import { bootstrapApplication } from '@angular/platform-browser';
import { configure } from '@cflorioluis/barcodereader';
import { appConfig } from './app/app.config';
import { App } from './app/app';

// Point the library at the .wasm served from assets (see angular.json).
configure({ wasmPath: '/barcode_wasm_bg.wasm' });

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
