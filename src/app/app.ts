import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { scanFile, type CameraInfo, type ScanResult } from '@cflorioluis/barcodereader';
import { ScannerService } from './scanner.service';

const FORMATS = ['QR', 'EAN-13', 'EAN-8', 'UPC-A'] as const;
const PREFS_KEY = 'bcr.ng.prefs';

interface Prefs {
  camera?: string;
  torch?: boolean;
  showVideo?: boolean;
  formats?: string[];
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private scanner = inject(ScannerService);
  private stage = viewChild<ElementRef<HTMLElement>>('stage');

  protected readonly formatList = FORMATS;
  protected readonly scanning = this.scanner.scanning;
  protected readonly result = signal<ScanResult | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly menuOpen = signal(false);
  protected readonly cameras = signal<CameraInfo[]>([]);
  protected readonly selectedCamera = signal('');
  protected readonly torchOn = signal(false);
  protected readonly torchAvailable = signal(false);
  protected readonly showVideo = signal(true);
  protected readonly formats = signal<Record<string, boolean>>(
    Object.fromEntries(FORMATS.map((f) => [f, true])),
  );
  protected readonly libSize = signal('');

  constructor() {
    // Restore the saved scan-view settings (camera, flash, preview, formats).
    const p = this.loadPrefs();
    if (p.camera) this.selectedCamera.set(p.camera);
    if (p.showVideo === false) this.showVideo.set(false);
    if (p.torch) this.torchOn.set(true);
    if (Array.isArray(p.formats)) {
      this.formats.set(Object.fromEntries(FORMATS.map((f) => [f, p.formats!.includes(f)])));
    }
    this.measureSize();
  }

  // ── your action ──────────────────────────────────────────────────────────
  // `r` is a ScanResult { format, text }. Replace this with real behaviour
  // (POST to a backend, navigate, validate a ticket, …).
  private onScanned(r: ScanResult): void {
    this.result.set(r);
  }
  // ──────────────────────────────────────────────────────────────────────────

  async scan(): Promise<void> {
    this.error.set(null);
    try {
      await this.scanner.start((r) => this.onScanned(r), this.scanOpts());
    } catch (e) {
      // A saved camera that no longer exists → drop it and retry with default.
      if (this.selectedCamera()) {
        this.selectedCamera.set('');
        this.savePrefs({ camera: undefined });
        try {
          await this.scanner.start((r) => this.onScanned(r), this.scanOpts());
        } catch (e2) {
          this.error.set((e2 as Error).message);
          return;
        }
      } else {
        this.error.set((e as Error).message);
        return;
      }
    }
    this.renderVideo();
    await this.refreshCameras();
    this.refreshTorch();
    if (this.torchOn() && this.scanner.torchAvailable()) {
      await this.scanner.setTorch(true);
    }
  }

  stop(): void {
    this.scanner.stop();
    this.menuOpen.set(false);
    this.torchAvailable.set(false);
    this.result.set(null); // clear the last read
    this.error.set(null);
    this.renderVideo();
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  async onCameraChange(deviceId: string): Promise<void> {
    this.selectedCamera.set(deviceId);
    this.savePrefs({ camera: deviceId });
    await this.scanner.switchCamera(deviceId);
    this.refreshTorch();
    this.renderVideo();
  }

  async toggleTorch(): Promise<void> {
    const next = !this.torchOn();
    const ok = await this.scanner.setTorch(next);
    this.torchOn.set(ok && next);
    this.savePrefs({ torch: this.torchOn() });
  }

  toggleShowVideo(): void {
    this.showVideo.update((v) => !v);
    this.savePrefs({ showVideo: this.showVideo() });
    this.renderVideo();
  }

  toggleFormat(f: string): void {
    this.formats.update((m) => ({ ...m, [f]: !m[f] }));
    this.savePrefs({ formats: this.selectedFormats() });
  }

  async upload(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.error.set(null);
    const res = await scanFile(file);
    if (res.length) this.onScanned(res[0]);
    else this.error.set('No code found in that image.');
  }

  // ── internals ─────────────────────────────────────────────────────────────
  private scanOpts() {
    return {
      dedupeMs: 1500,
      scanIntervalMs: 33,
      deviceId: this.selectedCamera() || undefined,
      formats: this.selectedFormats(),
    };
  }

  private selectedFormats(): string[] {
    return this.formatList.filter((f) => this.formats()[f]);
  }

  private async refreshCameras(): Promise<void> {
    const cams = await this.scanner.listCameras();
    this.cameras.set(cams);
    if (this.selectedCamera() && !cams.some((c) => c.deviceId === this.selectedCamera())) {
      this.selectedCamera.set('');
    }
  }

  private refreshTorch(): void {
    this.torchAvailable.set(this.scanner.torchAvailable());
    if (!this.torchAvailable()) this.torchOn.set(false);
  }

  private renderVideo(): void {
    const stage = this.stage()?.nativeElement;
    if (!stage) return;
    const video = this.scanner.video;
    if (this.showVideo() && this.scanning()) {
      if (video.parentElement !== stage) stage.appendChild(video);
    } else if (video.parentElement === stage) {
      stage.removeChild(video);
    }
  }

  private loadPrefs(): Prefs {
    try {
      return JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Prefs;
    } catch {
      return {};
    }
  }

  private savePrefs(patch: Prefs): void {
    const merged = { ...this.loadPrefs(), ...patch };
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(merged));
    } catch {
      /* storage unavailable — ignore */
    }
  }

  private async measureSize(): Promise<void> {
    // Only the .wasm is copied to assets; the JS is bundled by Angular.
    try {
      const bytes = await fetch('/barcode_wasm_bg.wasm')
        .then((r) => r.arrayBuffer())
        .then((b) => b.byteLength);
      this.libSize.set(`${(bytes / 1024).toFixed(0)} KB (WASM decoder)`);
    } catch {
      this.libSize.set('');
    }
  }
}
