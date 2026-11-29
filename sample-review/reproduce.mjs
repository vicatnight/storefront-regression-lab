// Original test harness. Requires Node 18+; no dependencies, browser, or requests.
// Usage: node reproduce.mjs /path/to/pinned/dawn/assets/product-form.js
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const source = readFileSync(process.argv[2], 'utf8');
const sourceSha256 = createHash('sha256').update(source).digest('hex');
assert.equal(sourceSha256, 'aac169636e4bea2fe681b2263bc83126c816976cb434a8409a0b3c3dc1b4dd7f',
  'Use the source from the pinned commit documented in REPORT.md');
const replacementAnchor = "console.error(e);\n            this.dispatchCartErrorEvent";
assert.equal(source.split(replacementAnchor).length, 2, 'Pinned catch block must match exactly');

async function run(code, failure) {
  let Component;
  let fetchCount = 0;
  const messages = { textContent: '' };
  const wrapper = {
    hidden: false,
    toggleAttribute(name, value) { assert.equal(name, 'hidden'); this.hidden = value; },
    querySelector() { return messages; },
  };
  const attributes = new Map();
  const classes = new Set();
  const classList = {
    add: (name) => classes.add(name), remove: (name) => classes.delete(name),
    contains: (name) => classes.has(name),
  };
  const context = vm.createContext({
    HTMLElement: class {},
    customElements: { get: () => false, define: (_, cls) => { Component = cls; } },
    fetchConfig: () => ({ headers: {} }),
    FormData: class { get(key) { return key === 'id' ? 'example-variant' : '1'; } },
    routes: { cart_add_url: '/cart/add.js' },
    window: { cartStrings: { error: 'Unable to update the cart. Check your cart before trying again.' } },
    fetch: () => {
      fetchCount++;
      return failure === 'network'
        ? Promise.reject(new Error('Synthetic network failure'))
        : Promise.resolve({ json: () => Promise.reject(new SyntaxError('Synthetic invalid JSON')) });
    },
    console: { error() {} },
    CartPerformance: { measureFromEvent() {} },
  });
  vm.runInContext(code, context);
  // Isolate the actual submit handler and actual error-rendering method.
  // Constructor/browser/other theme listeners are deliberately outside this unit test.
  const form = Object.create(Component.prototype);
  form.form = {};
  form.hideErrors = false;
  form.submitButton = {
    classList,
    getAttribute: (name) => attributes.get(name),
    setAttribute: (name, value) => attributes.set(name, String(value)),
    removeAttribute: (name) => attributes.delete(name),
  };
  form.querySelector = (selector) => selector === '.loading__spinner' ? { classList } : wrapper;
  form.onSubmitHandler({ preventDefault() {} });
  await new Promise(setImmediate);
  return {
    failure, errorWrapperHidden: wrapper.hidden, message: messages.textContent,
    buttonDisabled: attributes.has('aria-disabled'), fetchCount,
  };
}

const proposed = source.replace(replacementAnchor,
  'console.error(e);\n            this.handleErrorMessage(window.cartStrings.error);\n            this.dispatchCartErrorEvent');
const results = [];
for (const failure of ['network', 'invalid-json']) {
  const before = await run(source, failure);
  const after = await run(proposed, failure);
  assert.equal(before.errorWrapperHidden, true);
  assert.equal(before.message, '');
  assert.equal(after.errorWrapperHidden, false);
  assert.ok(after.message.length > 0);
  assert.equal(before.fetchCount, 1);
  assert.equal(after.fetchCount, 1, 'Proposed change must not retry an ambiguous cart write');
  assert.equal(after.buttonDisabled, false);
  results.push({ before, after });
}
console.log(JSON.stringify({
  sourceSha256,
  result: 'PASS', cases: results,
  scope: 'Source-level synthetic regression only; no merchant store or browser tested.',
}, null, 2));
