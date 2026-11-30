// Original source-level regression harness; Node 18+, no dependencies or requests.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const source = readFileSync(process.argv[2], 'utf8');
const sourceSha256 = createHash('sha256').update(source).digest('hex');
assert.equal(sourceSha256, '7c05002081c8c1622cf3e4ad15d361abe860822584e9c5d4a723cd579ed6bcba',
  'Use assets/cart.js at the pinned commit in REPORT.md');

function fixture(code = source) {
  const classes = new Map();
  const replacements = new Map();
  const context = vm.createContext({
    HTMLElement: class {},
    window: { StandardEvents: { createViewEventElement: (base) => base } },
    customElements: { define: (name, value) => classes.set(name, value), get: () => true },
    document: { getElementById: (id) => replacements.get(id) },
  });
  vm.runInContext(code, context);
  const CartItems = classes.get('cart-items');
  const component = Object.create(CartItems.prototype);
  let flushCount = 0;
  component.debouncedOnChange = { flush() { flushCount++; } };
  function button(id = 'checkout') {
    const attrs = new Map();
    return { id, isConnected: true, clicks: 0, attrs,
      click() { this.clicks++; },
      setAttribute(k, v) { attrs.set(k, v); }, removeAttribute(k) { attrs.delete(k); } };
  }
  function event(submitter = button()) {
    return { submitter, defaultPrevented: false, prevents: 0,
      preventDefault() { this.defaultPrevented = true; this.prevents++; } };
  }
  function save() {
    let resolve;
    const pending = new Promise((r) => { resolve = r; });
    CartItems.pendingQuantitySaves.add(pending);
    return { finish(failed = false) {
      if (failed) CartItems.failedQuantitySaves++;
      CartItems.pendingQuantitySaves.delete(pending);
      resolve();
    } };
  }
  return { CartItems, component, button, event, save, replacements,
    get flushCount() { return flushCount; } };
}

const cases = [];
async function check(name, action, code = source) {
  await action(fixture(code));
  cases.push({ name, result: 'PASS' });
}
await check('No submitter: leave the event untouched', async (f) => {
  const e = f.event(null);
  await f.component.waitForQuantitySave(e);
  assert.equal(e.prevents, 0); assert.equal(f.flushCount, 0);
});
await check('Already prevented: leave other handlers in control', async (f) => {
  const e = f.event(); e.defaultPrevented = true;
  await f.component.waitForQuantitySave(e);
  assert.equal(e.prevents, 0); assert.equal(f.flushCount, 0);
});
await check('No save pending: allow original submit after flushing edits', async (f) => {
  const e = f.event();
  await f.component.waitForQuantitySave(e);
  assert.equal(e.prevents, 0); assert.equal(e.submitter.clicks, 0);
  assert.equal(f.flushCount, 1);
});
await check('Successful pending save: wait, restore button, resume once', async (f) => {
  const s = f.save(), e = f.event();
  const waiting = f.component.waitForQuantitySave(e);
  assert.equal(e.prevents, 1); assert.equal(e.submitter.clicks, 0);
  assert.equal(e.submitter.attrs.get('aria-disabled'), 'true');
  s.finish(); await waiting;
  assert.equal(e.submitter.clicks, 1); assert.equal(e.submitter.attrs.has('aria-disabled'), false);
  assert.equal(f.CartItems.waitingForQuantitySave, false);
});
const rejectedSaveCase = async (f) => {
  const s = f.save(), e = f.event();
  const waiting = f.component.waitForQuantitySave(e);
  s.finish(true); await waiting;
  assert.equal(e.submitter.clicks, 0, 'A failed save must not resume checkout');
  assert.equal(e.submitter.attrs.has('aria-disabled'), false);
  assert.equal(f.CartItems.waitingForQuantitySave, false);
};
await check('Failed pending save: restore button without resubmitting', rejectedSaveCase);
const duplicateSubmitCase = async (f) => {
  const s = f.save(), first = f.event(), second = f.event();
  const a = f.component.waitForQuantitySave(first);
  const b = f.component.waitForQuantitySave(second);
  assert.equal(first.prevents, 1); assert.equal(second.prevents, 1);
  s.finish(); await Promise.all([a, b]);
  assert.equal(first.submitter.clicks + second.submitter.clicks, 1, 'Only one wait may resume checkout');
};
await check('Repeated submit during same save: one resumed click', duplicateSubmitCase);
await check('Save added while waiting: wait for the new save too', async (f) => {
  const first = f.save(), e = f.event();
  const waiting = f.component.waitForQuantitySave(e);
  const second = f.save(); first.finish();
  await new Promise(setImmediate);
  assert.equal(e.submitter.clicks, 0);
  second.finish(); await waiting;
  assert.equal(e.submitter.clicks, 1);
});
await check('Failed sibling finishing during another wait blocks resubmit', async (f) => {
  const first = f.save(), e = f.event();
  const waiting = f.component.waitForQuantitySave(e);
  const second = f.save(); second.finish(true); first.finish();
  await waiting; assert.equal(e.submitter.clicks, 0);
});
await check('Section re-render: resume through replacement button by ID', async (f) => {
  const s = f.save(), e = f.event(), replacement = f.button();
  const waiting = f.component.waitForQuantitySave(e);
  e.submitter.isConnected = false; f.replacements.set(e.submitter.id, replacement);
  s.finish(); await waiting;
  assert.equal(e.submitter.clicks, 0); assert.equal(replacement.clicks, 1);
});
await check('Missing replacement button: finish without throwing or clicking', async (f) => {
  const s = f.save(), e = f.event();
  const waiting = f.component.waitForQuantitySave(e);
  e.submitter.isConnected = false; s.finish(); await waiting;
  assert.equal(e.submitter.clicks, 0); assert.equal(f.CartItems.waitingForQuantitySave, false);
});

// Prove two central checks can detect deliberately broken safety guards.
const mutations = [];
for (const [name, anchor, scenario] of [
  ['remove failed-save guard', 'if (CartItems.failedQuantitySaves !== failedSaves) return;', rejectedSaveCase],
  ['remove duplicate-wait guard', 'if (CartItems.waitingForQuantitySave) return;', duplicateSubmitCase],
]) {
  assert.equal(source.split(anchor).length, 2, 'Mutation anchor must be unique');
  await assert.rejects(() => scenario(fixture(source.replace(anchor, ''))), { name: 'AssertionError' });
  mutations.push({ name, result: 'DETECTED' });
}
console.log(JSON.stringify({ sourceSha256, result: 'PASS', cases, mutations,
  scope: 'Actual waitForQuantitySave method; controlled pending-save state and DOM doubles. No constructor, real save requests, browser, store, checkout or payment tested.' }, null, 2));
