# Sample: cart request failure feedback in Dawn

Reviewed 2026-11-29. This is an independent source review, not a commissioned merchant audit or a claim of affiliation with Shopify.

## Finding

The product form clears its visible error at submission. If the cart-add request rejects, or its response cannot be parsed as JSON, the catch block logs the error and optionally dispatches a standard cart error event. It does not call the form's own error-message renderer. In the isolated component with StandardEvents unavailable, the error wrapper remains hidden and the button becomes available again.

**Observed:** both failure branches reproduce in a local Node harness running the pinned source. **Hypothesis:** a shopper may receive insufficient feedback in a theme without another error listener. **Unknown:** whether another component or customization supplies visible feedback in any particular installed store; actual browser and screen-reader behavior; how often these failures occur; any effect on sales.

Priority: investigate as a medium-severity feedback gap. This is not a demonstrated checkout outage, security vulnerability, or lost-revenue estimate.

## Source and method

- Repository: https://github.com/Shopify/dawn
- Commit: `779b2830977d6c9ebc817422e09de21885c33217`
- File: [assets/product-form.js](https://github.com/Shopify/dawn/blob/779b2830977d6c9ebc817422e09de21885c33217/assets/product-form.js#L108)
- SHA-256: `aac169636e4bea2fe681b2263bc83126c816976cb434a8409a0b3c3dc1b4dd7f`
- Catch block: lines 108–112; renderer: lines 123–136.
- The harness executes the real submit handler and renderer in a Node VM, with minimal DOM doubles. It bypasses the constructor and other theme components. Fetch, form data, console, and performance APIs are controlled doubles. It sends no network requests or cart writes.

The test covers rejected fetch and rejected JSON parsing. The starting error wrapper is visible, so the test also verifies that submission hides it before the failure. Both original runs finish with the wrapper hidden and empty message. Both locally patched runs finish with it visible and nonempty. All four runs make exactly one mocked request; no automatic retry is introduced.

## Proposed correction

Call the existing `handleErrorMessage` from the failure handler with an appropriate localized, customer-facing string. Preserve the existing event dispatch and deferred rejection. Do not expose raw network error strings to shoppers.

Do not automatically retry cart writes: a network failure can occur after the server accepts an item. Prefer copy that asks the shopper to check their cart before retrying. The sample supplies this copy through a stubbed localization object; the real locale strings still need review.

Before applying to a store, confirm its exact theme/version, error markup, localization keys, standard-event consumers, and `hideErrors` behavior. Test the full browser journey in an authorized preview, including success, validation failures, quick-add, cart drawer, keyboard focus, and announcements. These checks were not performed here. No upstream or merchant code has been changed.

## Reproduce

Use Node 18 or later. Download the identified source for your authorized Shopify theme review and pass its local path:

```sh
curl --fail --silent --show-error --max-time 20 \
  https://raw.githubusercontent.com/Shopify/dawn/779b2830977d6c9ebc817422e09de21885c33217/assets/product-form.js \
  -o /tmp/dawn-product-form.js
node reproduce.mjs /tmp/dawn-product-form.js
```

Compare the printed hash with the hash above. The harness performs the proposed source replacement in memory only. Recorded output is in `../evidence/dawn-regression-2026-11-29.json`.

Dawn's license contains Shopify-use and distribution restrictions. The source and license were inspected locally and are not bundled into this sales sample. Review [the upstream license](https://github.com/Shopify/dawn/blob/779b2830977d6c9ebc817422e09de21885c33217/LICENSE.md) before using or distributing theme code. The harness and this report are original work.
