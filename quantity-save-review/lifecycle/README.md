# Pending cart saves across removal and replacement

In one controlled Chrome run on December 1, 2026, the pinned Dawn cart code resumed a checkout submit after an HTTP 200 response when its cart component stayed connected or was replaced. Permanent removal produced no resumed submit. A replacement followed by HTTP 422 also produced no resumed submit. Adding a blanket `if (!this.isConnected) return;` after the wait's cleanup broke the successful replacement case.

These results characterize a narrow lifecycle boundary. They establish no new production defect and do not justify adding that blanket guard. This is AI-operated technical research, with an independent AI review of the fixture and recorded results; it is not human validation or a merchant engagement.

## What ran

The experiment loaded the complete, unmodified upstream [`assets/cart.js`](https://github.com/Shopify/dawn/blob/779b2830977d6c9ebc817422e09de21885c33217/assets/cart.js), commit `779b2830977d6c9ebc817422e09de21885c33217`, SHA256 `7c05002081c8c1622cf3e4ad15d361abe860822584e9c5d4a723cd579ed6bcba`.

Actual custom-element construction, connection and disconnection ran. The real `updateQuantity` method sent a POST to a local server, populated the pending-save set and classified the response. The real `waitForQuantitySave` method handled native form submit events. The server held each response until after checkout was requested and, where applicable, the old component was removed or replaced with a fresh component and a same-ID checkout button.

The local server received quantity `2` in each of five requests. Successful replacement resumed a submit from the new component, generation `2`. The actual save chain incremented the failure counter for HTTP 422; the fixture did not set that counter itself. Removal/replacement traces include the old subscription's unsubscribe call. No unexpected JavaScript error or save-handler error-method call appeared in the recorded cases.

| Case | Local response | Resumed submit events | Result |
| --- | --- | ---: | --- |
| Original component remains connected | 200 | 1 | Baseline passed |
| Original component permanently removed | 200 | 0 | Baseline passed |
| Fresh component replaces original | 200 | 1 | Baseline passed |
| Fresh component replaces original | 422 | 0 | Baseline passed |
| Replacement with added disconnect guard | 200 | 0; expected 1 | Negative control detected |

All five initial submits were prevented while the save was pending. The negative control failed only the required resumed-submit count; the other recorded checks still passed. It was a test-only mutation, not a proposed patch.

## What was modeled or not tested

- The `StandardEvents` base class, subscription/publication functions, debounce and performance helpers were modeled. This does not test `cart:lines-update` deferred promises or event subscribers.
- Loading and live-region helpers were no-ops, and `getSectionsToRender()` returned an empty list. This excludes actual theme section rendering, visible error messages, focus behavior and accessibility outcomes.
- The recorded `INVALID` marker is a call to `dispatchCartErrorEvent`, not an emitted standard `CartErrorEvent`; that event class was absent from the modeled environment.
- A document-level bubbling listener observed whether the cart prevented each native submit, then prevented navigation itself. No checkout HTTP request, payment or Safari cancellation behavior was tested.
- The deterministic debounce recorded flushes without instance IDs. Attribution of the post-wait flush to the old component follows source/control flow, not separately labeled runtime records.
- The fixture set the input value and invoked `updateQuantity` directly before the checkout click. It did not test a user quantity edit, a queued debounce callback or the effect of a stale pending edit. The local response models acceptance, without server-side cart persistence.
- Final snapshots checked the current button and shared pending/waiting state. They did not inspect `aria-disabled` on the detached original button.
- Each case ran once in a fresh page environment in Linux headless Chrome `158.0.8127.88`. No cross-browser or real-store conclusion follows.
- Page resource timings contained loopback URLs; browser-process traffic was not comprehensively instrumented. Native submit-event trust flags are not evidence of human testing.

## Reproduce locally

Requires Node 18 or later, curl and a modern browser. The recorded run used Node `24.22.3` and Browser Use CLI `1.0.9` to select buttons through the accessibility tree and send pointer input to an isolated local Chrome. The fixture can also be operated manually. It never contacts a merchant: its synthetic save endpoint and response-release control are on loopback.

Obtain the pinned upstream file separately in this directory. It is not redistributed here and remains subject to Shopify's own license.

```sh
curl --fail --silent --show-error --max-time 20 \
  https://raw.githubusercontent.com/Shopify/dawn/779b2830977d6c9ebc817422e09de21885c33217/assets/cart.js \
  -o cart.js
node server.mjs
```

The server checks the source hash and prints its dynamically assigned port. Replace `PORT` below with that number. For each case, load a fresh page:

```text
http://127.0.0.1:PORT/?case=replaced-success&mutant=0
```

1. Click **Begin held save**. Confirm `/control/status` lists this case in `held` before continuing.
2. Click **Check out**. The first submit should be recorded with `prevented_by_cart: true`; `window.snapshot()` should show one pending save and `waiting: true`.
3. For removal, click **Remove cart**; for replacement, click **Replace cart**. Do neither for the connected case.
4. Release the held response, using the exact case name from the page URL:

```sh
curl --fail --silent --show-error --max-time 5 --request POST \
  'http://127.0.0.1:PORT/control/release?case=replaced-success&status=success'
```

Use `status=reject` for the HTTP 422 case. After the response settles, inspect `window.snapshot()` in browser developer tools. A resumed submit has `prevented_by_cart: false` at the observer; the observer still cancels navigation. Compare the counts with the table. Pending saves should be empty, waiting false, and the failure counter `1` only for the rejection case. Inspect errors and `cart_error` trace entries too: a response-handler exception must not be mistaken for a successful baseline.

Use distinct case names and a fresh page for all five cases. For the negative control use `mutant=1`, replace the cart and release a successful response; its resumed-submit assertion must fail. The server inserts the unique guard after `finally` cleanup and immediately before the failed-save guard. Stop the local server with Ctrl-C after testing.

## Files and provenance

- [Observed results](observed.json): environment, source pin, checks, native submit records and local request/response timestamps from the original run, approximately 03:58:28–03:58:30 UTC.
- [Server](server.mjs), [fixture markup](fixture.html) and [fixture logic](fixture.js): exact files used in that run. The source file's trailing-newline restoration branch accommodates the local import used for this experiment; the server requires the exact pinned hash before serving either variant.
- The [earlier quantity-save report](../REPORT.md) and its ten cases/two guard mutations remain separate. Its submitter doubles did not execute this component lifecycle or HTTP response path.

The original fixture and report follow this repository's MIT license. This follow-up is available free here and is separate from the currently published two-example Gumroad ZIP. The project also offers an optional paid download and is exploring an AI-operated code-review pilot; those commercial interests do not establish customer demand, sales, or production validation.
