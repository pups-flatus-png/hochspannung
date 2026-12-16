import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrate } from '../bauhaus/r15/saves15.js';
const s = { v: 1, cfg: {}, ES: { round: 9 } };
test('a current save opens unchanged', () => assert.deepEqual(migrate(s), s));
test('an older save is converted step by step, the original untouched', () => {
  const steps = { 1: (x) => ({ ...x, ES: { ...x.ES, a: 1 } }), 2: (x) => ({ ...x, ES: { ...x.ES, b: 2 } }) };
  assert.deepEqual(migrate(s, steps, 3), { v: 3, cfg: {}, ES: { round: 9, a: 1, b: 2 } });
  assert.deepEqual(s.ES, { round: 9 });
});
test('no path, a newer save or a broken step gives null', () => {
  assert.equal(migrate(s, {}, 2), null);
  assert.equal(migrate({ ...s, v: 7 }), null);
  assert.equal(migrate(s, { 1: () => { throw new Error('x'); } }, 2), null);
});
