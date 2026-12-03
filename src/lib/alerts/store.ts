/**
 * SKANDA — alert persistence behind an interface, so the JSON file store can
 * be swapped for SQLite or a hosted database later without touching callers.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { AlertRule } from './types';

export interface AlertStore {
  listRules(): Promise<AlertRule[]>;
  saveRule(rule: AlertRule): Promise<void>;
  deleteRule(id: string): Promise<boolean>;
  /** True once per (rule, entity) within the dedupe window: the first sighting. */
  firstSighting(ruleId: string, entityKey: string, now: number): Promise<boolean>;
}

interface FileShape { rules: AlertRule[]; seen: Record<string, number> }

/** Entities stay "already notified" this long, so a ship idling in the area alerts once a day, not every poll. */
export const DEDUPE_MS = 24 * 60 * 60_000;

export class MemoryAlertStore implements AlertStore {
  protected data: FileShape = { rules: [], seen: {} };
  protected async read(): Promise<FileShape> { return this.data; }
  protected async write(d: FileShape): Promise<void> { this.data = d; }

  async listRules() { return (await this.read()).rules; }
  async saveRule(rule: AlertRule) {
    const d = await this.read();
    d.rules = [...d.rules.filter(r => r.id !== rule.id), rule];
    await this.write(d);
  }
  async deleteRule(id: string) {
    const d = await this.read();
    const before = d.rules.length;
    d.rules = d.rules.filter(r => r.id !== id);
    for (const k of Object.keys(d.seen)) if (k.startsWith(`${id}|`)) delete d.seen[k];
    await this.write(d);
    return d.rules.length < before;
  }
  async firstSighting(ruleId: string, entityKey: string, now: number) {
    const d = await this.read();
    for (const [k, t] of Object.entries(d.seen)) if (now - t > DEDUPE_MS) delete d.seen[k];
    const k = `${ruleId}|${entityKey}`;
    if (d.seen[k] !== undefined) return false;
    d.seen[k] = now;
    await this.write(d);
    return true;
  }
}

/** A JSON file, written atomically (temp file + rename). One writer per process. */
export class FileAlertStore extends MemoryAlertStore {
  private loaded = false;
  private queue: Promise<void> = Promise.resolve();
  constructor(private readonly file: string) { super(); }

  protected async read(): Promise<FileShape> {
    if (!this.loaded) {
      try {
        const raw = JSON.parse(await fs.readFile(this.file, 'utf8'));
        this.data = { rules: Array.isArray(raw?.rules) ? raw.rules : [], seen: raw?.seen && typeof raw.seen === 'object' ? raw.seen : {} };
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      }
      this.loaded = true;
    }
    return this.data;
  }

  protected async write(d: FileShape): Promise<void> {
    this.data = d;
    const body = JSON.stringify(d);
    this.queue = this.queue.then(async () => {
      await fs.mkdir(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.${process.pid}.tmp`;
      await fs.writeFile(tmp, body, { mode: 0o600 });
      await fs.rename(tmp, this.file);
    });
    return this.queue;
  }
}

const g = globalThis as unknown as { __skandaAlertStore?: AlertStore };
/** The process-wide store: ALERTS_DATA_FILE, default ./data/alerts.json. */
export function alertStore(): AlertStore {
  return (g.__skandaAlertStore ??= new FileAlertStore(process.env.ALERTS_DATA_FILE || path.join(process.cwd(), 'data', 'alerts.json')));
}
export function setAlertStore(s: AlertStore | undefined) { g.__skandaAlertStore = s; }
