// Thin wrapper around the validation Workers: one per engine, each spawned
// lazily the first time that engine is used (a shacler user never causes a
// Pyodide download), resolving requests by id, and able to force a terminate
// + respawn-on-next-use of one engine's worker (used by the hard wall-clock
// cap — Security #2).
import type { Engine } from './options';
import type { InferenceResult, ParseRequest, ValidateRequest } from './worker-protocol';

// A failed run may still carry a usable inference outcome (e.g. a broken
// SHACL rule aborts validate() but the rule error itself belongs in the
// Inferred tab), so rejections keep it alongside the message.
export class RunError extends Error {
  readonly inference?: InferenceResult;

  constructor(message: string, inference?: InferenceResult) {
    super(message);
    this.inference = inference;
  }
}

type Pending = { resolve: (value: any) => void; reject: (reason: unknown) => void };

type Slot = {
  worker: Worker;
  ready: Promise<void>;
  pending: Map<number, Pending>;
};

function createWorker(engine: Engine): Worker {
  // Each URL stays a literal `new URL(..., import.meta.url)` inside
  // `new Worker(...)` so the bundler recognises and emits the worker.
  return engine === 'shacler'
    ? new Worker(new URL('./worker-shacler.ts', import.meta.url), { type: 'module' })
    : new Worker(new URL('./worker-pyshacl.ts', import.meta.url), { type: 'module' });
}

export class WorkerClient {
  private slots: Partial<Record<Engine, Slot>> = {};
  private nextId = 1;
  private readonly onReadyChange: (engine: Engine, ready: boolean) => void;
  private readonly onBootError: (engine: Engine, message: string) => void;

  constructor(
    onReadyChange: (engine: Engine, ready: boolean) => void,
    onBootError: (engine: Engine, message: string) => void,
  ) {
    this.onReadyChange = onReadyChange;
    this.onBootError = onBootError;
  }

  private spawn(engine: Engine): Slot {
    const worker = createWorker(engine);
    const pending = new Map<number, Pending>();
    this.onReadyChange(engine, false);
    const ready = new Promise<void>((resolve, reject) => {
      const onFirstMessage = (ev: MessageEvent) => {
        if (ev.data?.type === 'ready') {
          worker.removeEventListener('message', onFirstMessage);
          this.onReadyChange(engine, true);
          resolve();
        } else if (ev.data?.type === 'boot-error') {
          worker.removeEventListener('message', onFirstMessage);
          this.onBootError(engine, String(ev.data.error));
          reject(new Error(String(ev.data.error)));
        }
      };
      worker.addEventListener('message', onFirstMessage);
    });
    worker.addEventListener('message', (ev) => this.handleMessage(pending, ev));
    const slot: Slot = { worker, ready, pending };
    this.slots[engine] = slot;
    return slot;
  }

  private handleMessage(pending: Map<number, Pending>, ev: MessageEvent): void {
    const data = ev.data;
    if (data?.type === 'ready' || data?.type === 'boot-error') return;
    const entry = pending.get(data.id);
    if (!entry) return;
    pending.delete(data.id);
    if (data.type === 'error') entry.reject(new RunError(data.error, data.inference));
    else entry.resolve(data);
  }

  private slot(engine: Engine): Slot {
    return this.slots[engine] ?? this.spawn(engine);
  }

  awaitReady(engine: Engine): Promise<void> {
    return this.slot(engine).ready;
  }

  async send<T>(
    engine: Engine,
    msg: Omit<ValidateRequest, 'id'> | Omit<ParseRequest, 'id'>,
  ): Promise<T> {
    const slot = this.slot(engine);
    await slot.ready;
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      slot.pending.set(id, { resolve, reject });
      slot.worker.postMessage({ ...msg, id });
    });
  }

  // Stops the worker the run used and rejects its outstanding requests; the
  // next use of that engine spawns a fresh one. The other engine is untouched.
  terminate(engine: Engine, reason: string): void {
    const slot = this.slots[engine];
    if (!slot) return;
    slot.worker.terminate();
    delete this.slots[engine];
    for (const entry of slot.pending.values()) entry.reject(new Error(reason));
    slot.pending.clear();
    this.onReadyChange(engine, false);
  }
}
