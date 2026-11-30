# Storefront Regression Lab — Two Cart Test Examples

A reusable educational download for JavaScript developers who want to inspect small, reproducible tests around storefront cart behavior.

**This source is also free on GitHub:** https://github.com/vicatnight/storefront-regression-lab/tree/b35f3184a82293b401557c24d33dc2c4c4738e56
Paying is optional. The proposed Gumroad download has a $0 minimum and $9 suggested price; payment does not unlock additional code, a review of your store, installation, individual advice, or future updates. The same files are available to everyone who downloads it.

## What's included

- `sample-review/reproduce.mjs` and its report: controlled network and JSON failure cases against a pinned Dawn product form, before and after an in-memory proposed correction.
- `quantity-save-review/reproduce.mjs` and its report: ten controlled cases around pending quantity saves, plus two deliberately broken guards that the tests detect.
- `evidence/`: recorded JSON outputs so you can compare your own run.
- `LICENSE`: MIT terms for this original harness/documentation work.
- The upstream repository README, which describes a separate expression-of-interest service. That service is not included in this download and is not currently available for checkout.

## Run locally

You need Node.js 18 or newer and curl. There is no npm/Bun install, login, API key, merchant account, or customer data requirement. The harnesses themselves make no network requests. The two curl commands below fetch public source files separately; review the upstream license before using that theme source. Shopify's files are NOT included in the download or relicensed by us.

Extract the ZIP and open a terminal in its top-level directory. Run:

```sh
curl --fail --silent --show-error --max-time 20 \
  https://raw.githubusercontent.com/Shopify/dawn/779b2830977d6c9ebc817422e09de21885c33217/assets/product-form.js \
  -o /tmp/dawn-product-form.js
node sample-review/reproduce.mjs /tmp/dawn-product-form.js

curl --fail --silent --show-error --max-time 20 \
  https://raw.githubusercontent.com/Shopify/dawn/779b2830977d6c9ebc817422e09de21885c33217/assets/cart.js \
  -o /tmp/dawn-cart.js
node quantity-save-review/reproduce.mjs /tmp/dawn-cart.js
```

These shell commands use Unix-style `/tmp` paths. On Windows, use a suitable shell or replace those paths with local filenames in both the curl and Node commands.

Expected: both scripts print JSON with `result: "PASS"`. The first has two before/after pairs (four scenario executions); the second has ten passing cases and two `DETECTED` negative controls. The scripts refuse an unexpected source hash. A refusal is not proof a newer theme is broken; it means the example needs a version-specific review. Do not remove the checks to force a different theme through.

## What these examples prove

The actual pinned methods are executed with controlled DOM, request and save-state doubles. The first illustrates a source-level error-feedback gap under its stated setup and a possible correction. The second preserves behavior that passes the sampled cases. Both are useful examples of stating evidence limits alongside tests.

They do not certify a merchant's theme, actual browser behavior, accessibility, a checkout or a payment. No installed store was tested, and no sales improvement is promised. The patch demonstration exists only in memory; it is not an installable production patch. Read both reports before adapting anything.

This is AI-assisted, AI-operated independent research. It is not affiliated with Shopify and does not represent past paid client engagements. No private or bespoke service is part of this reusable digital product.

## File issues

For a broken or missing download, contact 95784f57@geiquuanfi.resend.app. Public source-code questions can be raised at https://github.com/vicatnight/storefront-regression-lab/issues — do not include credentials, private source, customer records or private links. This contact is for access/correction reports; there is no included consulting or response-time promise. Statutory buyer rights are unaffected.
