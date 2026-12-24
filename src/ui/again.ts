import type { Mind } from '../core/brain.ts';
import { review, type Decision, type Review } from '../core/review.ts';

/** Looks back at a duel beside the page, so nothing on it waits. Without a worker it does the same in small slices. */
export interface Ask { list: Decision[]; level: number; foe: Mind }

function slices(q: Ask): Promise<Review> {
  return new Promise((ok) => {
    const run = review(q.list, q.level, q.foe);
    const go = (): void => {
      const t0 = performance.now();
      while (performance.now() - t0 < 9) { const x = run.next(); if (x.done) return ok(x.value); }
      setTimeout(go);
    };
    go();
  });
}
export function lookBack(q: Ask): Promise<Review> {
  if (import.meta.env.MODE === 'single') return slices(q);
  return new Promise((ok) => {
    try {
      const w = new Worker(new URL('./again.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (e: MessageEvent<Review>) => { w.terminate(); ok(e.data); };
      w.onerror = () => { w.terminate(); void slices(q).then(ok); };
      w.postMessage(q);
    } catch { void slices(q).then(ok); }
  });
}
