/**
 * SKANDA — aisstream.io feed (server side only).
 *
 * aisstream.io forbids browser connections with an API key, so one websocket
 * per server process subscribes and writes into the shared store. The
 * service has announced it shuts down on 2026-12-31 (UTC); after that date the
 * feed does not connect and Digitraffic remains.
 */
import WebSocket from 'ws';
import { backoffDelay } from './backoff';
import { parseAisstream } from './parse';
import type { FeedStatus, VesselUpdate } from './types';

export const AISSTREAM_URL = 'wss://stream.aisstream.io/v0/stream';
export const AISSTREAM_SUNSET = '2026-12-31T00:00:00Z';

/** aisstream boxes are [[lat, lon], [lat, lon]]. The default covers the world; aisstream samples it. */
export type AisstreamBox = [[number, number], [number, number]];
export const WORLD_BOXES: AisstreamBox[] = [[[-90, -180], [90, 180]]];

export function subscriptionMessage(apiKey: string, boxes: AisstreamBox[] = WORLD_BOXES) {
  return {
    APIKey: apiKey,
    BoundingBoxes: boxes,
    FilterMessageTypes: ['PositionReport', 'StandardClassBPositionReport', 'ExtendedClassBPositionReport', 'ShipStaticData', 'StaticDataReport'],
  };
}

export interface AisstreamOptions {
  apiKey: string;
  onUpdate: (u: VesselUpdate) => void;
  now?: () => number;
  /** Injected for tests. */
  createSocket?: (url: string) => WebSocket;
}

export class AisstreamFeed {
  private ws: WebSocket | null = null;
  private attempt = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private stopped = false;
  readonly status: FeedStatus = {
    id: 'aisstream', label: 'aisstream.io', coverage: 'Global terrestrial AIS (crowd-sourced receivers; open ocean is sparse)',
    enabled: true, connected: false, lastMessageAt: null, lastError: null, sunset: AISSTREAM_SUNSET,
  };

  constructor(private readonly opts: AisstreamOptions) {}

  private now() { return this.opts.now?.() ?? Date.now(); }

  start() {
    this.stopped = false;
    if (this.now() >= Date.parse(AISSTREAM_SUNSET)) {
      this.status.enabled = false;
      this.status.lastError = 'aisstream.io has shut down (31 Dec 2026).';
      return;
    }
    this.connect();
  }

  stop() {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.ws?.removeAllListeners();
    this.ws?.terminate();
    this.ws = null;
    this.status.connected = false;
  }

  private connect() {
    if (this.stopped) return;
    let ws: WebSocket;
    try {
      ws = this.opts.createSocket ? this.opts.createSocket(AISSTREAM_URL) : new WebSocket(AISSTREAM_URL, { perMessageDeflate: true, handshakeTimeout: 15_000 });
    } catch (e) {
      this.status.lastError = e instanceof Error ? e.message : String(e);
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;
    ws.on('open', () => {
      // The subscription has to arrive within three seconds of connecting.
      ws.send(JSON.stringify(subscriptionMessage(this.opts.apiKey)));
      this.status.connected = true;
      this.status.lastError = null;
    });
    ws.on('message', (data: WebSocket.RawData) => {
      let parsed: unknown;
      try { parsed = JSON.parse(data.toString()); } catch { return; }
      const o = parsed as { error?: unknown };
      if (o && typeof o === 'object' && typeof o.error === 'string') { this.status.lastError = o.error; return; }
      const now = this.now();
      const u = parseAisstream(parsed, now);
      if (!u) return;
      this.attempt = 0;
      this.status.lastMessageAt = now;
      this.opts.onUpdate(u);
    });
    ws.on('close', (code: number) => {
      this.status.connected = false;
      if (code !== 1000 && !this.status.lastError) this.status.lastError = `Connection closed (${code})`;
      this.ws = null;
      this.scheduleReconnect();
    });
    ws.on('error', (err: Error) => {
      this.status.lastError = err.message;
      try { ws.terminate(); } catch { /* already gone */ }
    });
  }

  private scheduleReconnect() {
    if (this.stopped || this.timer) return;
    const delay = backoffDelay(this.attempt++);
    this.timer = setTimeout(() => { this.timer = null; this.connect(); }, delay);
    this.timer.unref?.();
  }
}
