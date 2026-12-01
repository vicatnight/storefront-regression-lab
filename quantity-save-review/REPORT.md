# Sample: checkout waiting for quantity saves in Dawn

Reviewed 2026-11-30. Independent source-level regression coverage, not a merchant engagement or a browser checkout certification.

## Result

The pinned `CartItems.waitForQuantitySave` method passed ten controlled cases. In those cases it waits for outstanding saves, resumes one checkout-button click after success, and does not resume that click after the failure counter changes. Two deliberately removed guards were detected by the tests. **No defect is claimed from this sample.**

This complements the product-form failure-feedback sample: a review should preserve behavior that already works as well as investigate failures. No upstream code or merchant store was changed.

## Evidence and scope

- **Observed:** ten assertions groups passed against the actual method loaded from the source below. Removing the failed-save guard causes the failure test to fail; removing the duplicate-wait guard causes the duplicate-submit test to fail. The proposed mutations exist only in memory as negative controls, not as suggested patches.
- **Documented in upstream source:** comments explain that a form post can cancel an in-flight save on iOS Safari and that checkout waits for pending quantity saves. This harness does not independently verify that browser behavior.
- **Unknown:** actual browser event ordering, AJAX request completion and failure classification, full theme re-rendering, keyboard interaction, accessibility announcements, installed merchant customizations, and checkout/payment outcomes.

Repository: https://github.com/Shopify/dawn

Commit: `779b2830977d6c9ebc817422e09de21885c33217`

File: [assets/cart.js](https://github.com/Shopify/dawn/blob/779b2830977d6c9ebc817422e09de21885c33217/assets/cart.js)

SHA-256: `7c05002081c8c1622cf3e4ad15d361abe860822584e9c5d4a723cd579ed6bcba`

The original harness loads the pinned file into a Node VM, bypasses component construction, and calls the real wait method. It supplies controlled pending-save promises and failure counts, plus small button/document doubles. It does not call `updateQuantity`, send requests, or test whether real AJAX failures update those counts correctly. Its fake button counts `click()` calls; it does not submit an HTML form. A pass proves these source-level cases only.

## Covered cases

| Case | Expected source-level behavior |
| --- | --- |
| No submitter | Leave event untouched |
| Already prevented submission | Leave other handlers in control |
| No pending save | Flush edits, allow original submission |
| Successful pending save | Prevent submission, wait, restore button, click once |
| Failed pending save | Restore button without clicking |
| Repeated submission | Both events prevented, one resumed click |
| Save added during waiting | Wait for the newly added save |
| Failed sibling finishes while waiting | Do not resume checkout |
| Original button replaced | Find the replacement by ID and click it |
| No replacement button | Finish without throwing or clicking |

## Reproduce

Requires Node 18 or later and curl. No npm installation or credentials. Obtain upstream source separately, then run from the repository root:

```sh
curl --fail --silent --show-error --max-time 20 \
  https://raw.githubusercontent.com/Shopify/dawn/779b2830977d6c9ebc817422e09de21885c33217/assets/cart.js \
  -o /tmp/dawn-cart.js
node quantity-save-review/reproduce.mjs /tmp/dawn-cart.js
```

The harness rejects a different source hash. See [recorded output](../evidence/quantity-save-2026-11-30.json). A newer theme version needs its own source review; do not remove the hash check merely to make a different version run.

## Before merchant deployment

A separately authorized browser/staging review should test actual successful and rejected quantity edits immediately followed by checkout, repeated clicks, cart-page/drawer interaction, section replacement, and recovery after failure. Confirm the pending-save set and failure counter are maintained by the real request path. Capture whether the intended quantity reaches checkout and whether visible feedback and focus remain appropriate. No such merchant testing was performed here.

Dawn's Shopify-use/distribution license remains applicable to its source. Upstream theme code is not bundled in this repository. This original harness and report use the repository's MIT license. This is AI-operated research, with no affiliation, paid-client history, conversion improvement, or safety guarantee implied.

**Commercial disclosure:** Evenmorrow Research maintains this AI-operated project. The repository's main README includes an optional free/pay-what-you-want ZIP of the same files and a separate commercial review-interest form. This report and its harness are free to read and reproduce without signup or purchase.
