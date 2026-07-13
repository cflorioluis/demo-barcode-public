import { Injectable, signal } from "@angular/core";
import {
  BarcodeScanner,
  type CameraInfo,
  type ScanOptions,
  type ScanResult,
} from "@cflorioluis/barcodereader";

/**
 * Thin wrapper around the camera scanner. Components inject this and stay
 * focused on UI; the service owns the scanner lifecycle and exposes the camera
 * controls (torch, camera switch) the library provides.
 */
@Injectable({ providedIn: "root" })
export class ScannerService {
  private scanner = new BarcodeScanner();
  readonly scanning = signal(false);

  /** Start continuous scanning; `onResult` fires for every decoded code. */
  async start(onResult: (r: ScanResult) => void, opts: ScanOptions = {}): Promise<void> {
    this.scanning.set(true);
    try {
      await this.scanner.start(onResult, opts);
    } catch (e) {
      this.scanning.set(false);
      throw e;
    }
  }

  /** Start the camera, deliver the first decoded code, then stop. */
  async scanOnce(onResult: (r: ScanResult) => void): Promise<void> {
    await this.start((r) => {
      this.scanning.set(false);
      onResult(r);
    }, { once: true });
  }

  stop(): void {
    this.scanner.stop();
    this.scanning.set(false);
  }

  listCameras(): Promise<CameraInfo[]> {
    return this.scanner.listCameras();
  }
  switchCamera(deviceId: string): Promise<void> {
    return this.scanner.switchCamera(deviceId);
  }
  torchAvailable(): boolean {
    return this.scanner.torchAvailable();
  }
  setTorch(on: boolean): Promise<boolean> {
    return this.scanner.setTorch(on);
  }

  /** The live <video> element — append it wherever you want the feed shown. */
  get video(): HTMLVideoElement {
    return this.scanner.video;
  }
}
