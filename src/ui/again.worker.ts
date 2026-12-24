import { review } from '../core/review.ts';
import type { Ask } from './again.ts';

onmessage = (e: MessageEvent<Ask>): void => {
  const run = review(e.data.list, e.data.level, e.data.foe);
  let x = run.next();
  while (!x.done) x = run.next();
  postMessage(x.value);
};
