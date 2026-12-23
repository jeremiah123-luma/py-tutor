// Main-thread runner: owns a live worker plus a pre-warmed spare.
// A run that exceeds the time limit kills its worker; the spare takes over instantly.
import type { GradeResult, RunResult, TestCase, VizResult } from '../types';
import type { PyRequest, PyResponse } from './core';

export interface WorkerLike {
  postMessage(msg: unknown): void;
  terminate(): void;
  onmessage: ((ev: { data: any }) => void) | null;
  /** the worker's own file didn't download */
  onerror?: ((ev: any) => void) | null;
}

export type WorkerFactory = () => WorkerLike;

interface Slot {
  w: WorkerLike;
  ready: Promise<void>;
  pending: Map<number, (r: { result?: PyResponse; error?: string }) => void>;
  /** the download failed: this one will never be ready */
  failed: boolean;
  /** what the program printed so far, kept in case it has to be stopped */
  out: string;
}

const NOT_LOADED = 'Python didn’t finish loading. Check your connection, then try again.';
/** Python itself couldn't be downloaded. Nothing is wrong with the code, and it isn't an attempt. */
export class PythonNotLoaded extends Error {
  constructor() {
    super(NOT_LOADED);
  }
}
export const notLoaded = (r: { error?: { type: string } }) => r.error?.type === 'NotLoaded';
/** How long to wait before each new try at the download. */
const RETRY_MS = [500, 2000];

export const RUN_LIMIT_MS = 3000;
/** Tracing every step is slower than a plain run, so the visualizer gets more time. */
export const VIZ_LIMIT_MS = 8000;

export class PyRunner {
  private live: Slot;
  private spare: Slot;
  private nextId = 1;

  private factory: WorkerFactory;
  private limitMs: number;
  private retryMs: number[];

  constructor(factory: WorkerFactory, limitMs = RUN_LIMIT_MS, retryMs = RETRY_MS) {
    this.retryMs = retryMs;
    this.factory = factory;
    this.limitMs = limitMs;
    this.live = this.spawn();
    this.spare = this.spawn();
  }

  private spawn(): Slot {
    const w = this.factory();
    const pending = new Map<number, (r: { result?: PyResponse; error?: string }) => void>();
    let resolveReady!: () => void;
    let rejectReady!: (e: Error) => void;
    const ready = new Promise<void>((res, rej) => {
      resolveReady = res;
      rejectReady = rej;
    });
    const slot: Slot = { w, ready, pending, failed: false, out: '' };
    ready.catch(() => {
      slot.failed = true;
      w.terminate();
    });
    w.onerror = () => rejectReady(new Error('worker'));
    w.onmessage = (ev) => {
      const m = ev.data;
      if (m.type === 'ready') resolveReady();
      else if (m.type === 'out') slot.out += m.text;
      else if (m.type === 'fatal') rejectReady(new Error(m.message));
      else if (m.type === 'result') {
        pending.get(m.id)?.(m);
        pending.delete(m.id);
      }
    };
    return slot;
  }

  /** Resolves once Python is loaded in the live worker. */
  whenReady() {
    return this.live.ready;
  }

  /** The worker to use, loaded. A download that failed (bad Wi-Fi) is tried again, now and on every later run. */
  private async loaded(): Promise<Slot> {
    for (let k = 0; ; k++) {
      if (this.live.failed) this.live = this.spawn();
      if (this.spare.failed) this.spare = this.spawn();
      const slot = this.live;
      try {
        await slot.ready;
        return slot;
      } catch {
        if (k >= this.retryMs.length) throw new PythonNotLoaded();
        await new Promise((r) => setTimeout(r, this.retryMs[k]));
      }
    }
  }

  private async send(req: PyRequest, limitMs: number, on?: (slot: Slot) => void): Promise<PyResponse | 'timeout'> {
    const slot = await this.loaded();
    slot.out = '';
    on?.(slot);
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        slot.pending.delete(id);
        slot.w.terminate();
        // promote the spare, warm a new one
        this.live = this.spare;
        this.spare = this.spawn();
        resolve('timeout');
      }, limitMs);
      slot.pending.set(id, (m) => {
        clearTimeout(timer);
        if (m.error) reject(new Error(m.error));
        else resolve(m.result!);
      });
      slot.w.postMessage({ id, req });
    });
  }

  async run(code: string, stdin?: string[], files?: Record<string, string>, trace = false): Promise<RunResult> {
    let slot: Slot | null = null;
    const r = await this.send({ kind: 'run', code, stdin, files, trace }, this.limitMs, (s) => (slot = s)).catch((e: unknown) => {
      if (e instanceof PythonNotLoaded) return 'unloaded' as const;
      throw e;
    });
    if (r === 'unloaded') return { stdout: '', stderr: '', timedOut: false, files: {}, ms: 0, error: { type: 'NotLoaded', message: 'Python didn’t load', friendly: NOT_LOADED } };
    if (r === 'timeout') {
      return {
        // what it printed before it was stopped: usually the clue to which loop never ends
        stdout: (slot as Slot | null)?.out ?? '',
        stderr: '',
        timedOut: true,
        files: {},
        ms: this.limitMs,
        error: {
          type: 'Timeout',
          message: `Stopped after ${this.limitMs / 1000} seconds`,
          friendly:
            "Your program ran too long, so I stopped it. Usually that's a loop that never ends. Check that the loop's condition can become False.",
        },
      };
    }
    return r as RunResult;
  }

  /** Trace a whole program for the visualizer: every frame, variable, and object at every step. */
  async visualize(code: string, stdin?: string[], files?: Record<string, string>): Promise<VizResult> {
    const r = await this.send({ kind: 'visualize', code, stdin, files }, Math.max(this.limitMs, VIZ_LIMIT_MS)).catch((e: unknown) => {
      if (e instanceof PythonNotLoaded) return 'unloaded' as const;
      throw e;
    });
    if (r === 'unloaded') return { steps: [], stdout: '', stopped: false, maxSteps: 0, error: { type: 'NotLoaded', message: 'Python didn’t load', friendly: NOT_LOADED } };
    if (r === 'timeout') {
      return {
        steps: [], stdout: '', stopped: true, maxSteps: 0, timedOut: true,
        error: { type: 'Timeout', message: 'Stopped: the program ran too long to show step by step.', friendly: 'Usually that means a loop never ends. Check that its condition can become False.' },
      };
    }
    const v = r as VizResult & { outDelta?: boolean };
    if (v.outDelta) {
      // each step arrives with only what it printed; rebuild the running output the screen shows
      let acc = '';
      for (const st of v.steps) {
        acc += st.out;
        st.out = acc;
      }
    }
    if (v.needsInput) {
      // It is waiting at an input(), not crashed: end on the line that asks (with any prompt it printed), so the
      // screen can take the value there and carry on.
      let k = v.steps.length;
      while (k > 0 && v.steps[k - 1].event !== 'line') k--;
      if (k > 0) {
        const out = v.steps[v.steps.length - 1].out;
        v.steps = v.steps.slice(0, k);
        v.steps[k - 1] = { ...v.steps[k - 1], out };
      }
    }
    return v;
  }

  /** Throws PythonNotLoaded when Python can't be downloaded: that is no reason to fail anyone's code.
   *  One request per test, so one runaway loop fails only its own test. */
  async grade(code: string, tests: TestCase[], extraAllowed?: string[]): Promise<GradeResult> {
    const results: GradeResult['results'] = [];
    let bannedUsed: string[] | null = null;
    let notes: string[] | undefined;
    for (const t of tests) {
      const r = await this.send({ kind: 'grade', code, tests: [t], extraAllowed }, this.limitMs);
      if (r === 'timeout') {
        results.push({ name: t.name, passed: false, hidden: !!t.hidden, error: 'Timed out: a loop probably never ends.' });
        continue;
      }
      const g = r as GradeResult;
      results.push(g.results[0]);
      bannedUsed ??= g.bannedUsed;
      notes ??= g.notes;
    }
    const banned = bannedUsed ?? [];
    return { passed: results.every((x) => x.passed) && banned.length === 0, results, bannedUsed: banned, notes };
  }

  dispose() {
    this.live.w.terminate();
    this.spare.w.terminate();
  }
}

export function browserRunner() {
  return new PyRunner(
    () => new Worker(new URL('./py.worker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike,
  );
}
