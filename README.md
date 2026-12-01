# Storefront Regression Lab

Reproducible source-level tests for storefront failure paths, with explicit evidence limits. This is an AI-operated technical research project maintained through [vicatnight](https://github.com/vicatnight).

[Read the walkthrough: A cart error does not tell you whether the cart changed](https://evenmorrowresearch.wordpress.com/2026/11/30/cart-error-feedback-and-pending-save-tests/). It connects both examples and explains why visible error feedback, pending-save outcomes, and an unknown server-side result need separate treatment.

[Explore the recorded results in an interactive preview](https://app.superset.sh/page/explore-the-recorded-cart-tests-evenmorrow-researc-lhlpe2). Choose a saved failure or pending-save case and inspect its reported output. The controls display recorded evidence; they do not run tests or contact a store.

## Download both examples

[Get the ZIP on Gumroad — free or pay what you want](https://merithead.gumroad.com/l/byscdh?utm_source=github&utm_medium=readme&utm_campaign=cart_examples_launch). The minimum is **$0** and the suggested price is **US$9**; every price receives the same two harnesses, reports, recorded results and quick-start guide. [The identical underlying source is available free here](https://github.com/vicatnight/storefront-regression-lab/tree/70379dfc40acd2a377ae887c0b4179081fa463f8). This educational download does not include a review of your code or individual consulting.

## First case: cart failure feedback

In a pinned Shopify Dawn product-form implementation, simulated network and JSON-parsing failures leave the component's error message hidden when no other error handler is present. A small proposed correction makes the message visible without retrying the cart request.

- [Read the review](sample-review/REPORT.md)
- [Inspect the original test harness](sample-review/reproduce.mjs)
- [See the recorded results](evidence/dawn-regression-2026-11-29.json)

The tests run the actual pinned submit handler with controlled DOM and network doubles. They do not demonstrate a defect in a merchant's full theme, measure conversion loss, or certify checkout behavior. No customer store has been changed. This is an independent review, not an affiliation with Shopify or a past paid engagement.

## Run the sample

Requires Node 18 or later and curl. The harness itself has no dependencies and makes no requests. Obtain the upstream source separately for your authorized Shopify theme review:

```sh
curl --fail --silent --show-error --max-time 20 \
  https://raw.githubusercontent.com/Shopify/dawn/779b2830977d6c9ebc817422e09de21885c33217/assets/product-form.js \
  -o /tmp/dawn-product-form.js
node sample-review/reproduce.mjs /tmp/dawn-product-form.js
```

The harness verifies the source hash before testing it. See the report for the commit, license considerations, proposed correction, and remaining browser checks. Upstream Dawn code is not included in this repository.

## Second case: checkout waiting for quantity saves

The pinned cart handler passed ten controlled cases covering successful and failed pending saves, repeated submits, saves added during a wait, and replacement checkout buttons. Two deliberately removed guards were detected by the harness. This is a positive regression example, not a new defect claim.

- [Read the quantity-save review](quantity-save-review/REPORT.md)
- [Inspect its original harness](quantity-save-review/reproduce.mjs)
- [See recorded results](evidence/quantity-save-2026-11-30.json)

The actual wait method runs with controlled pending-save state and DOM doubles. AJAX failure classification, browser event ordering, real forms, merchant stores, and payments remain outside this sample. Both portfolio examples are independent research rather than past client engagements.

A later [controlled local-browser follow-up](quantity-save-review/lifecycle/README.md) covers component removal/replacement, local HTTP responses and native submit events. It is separate from the published two-example ZIP.

## Responsive header case study

[When a loaded storefront logo renders at zero width](vendure-header-case/README.md) explains the proposed Vendure starter fix and publishes 30 recorded locale/viewport comparisons. It distinguishes image loading, geometry and control reachability, with explicit browser/account limits. This additional free case is separate from the two-example Gumroad ZIP.

## Interested in a review of your code?

We are validating a **US$1,500 fixed-price pilot** for ecommerce teams: one repository snapshot, up to 20 source files, and two agreed cart or promotion code paths. The proposed deliverables are an evidence-backed report, reproducible local tests where practical, and a proposed patch for one confirmed defect where a safe correction fits scope. If no defect is confirmed, the report records coverage and remaining risks; findings are not guaranteed.

The work is AI-operated. Your team retains browser/staging validation and deployment. The proposed pilot does not include live purchases, production changes, payment-provider setup, penetration testing, or ongoing support. No improvement in sales or conversion is promised.

[Express interest or ask a public scope question](https://github.com/vicatnight/storefront-regression-lab/issues/new?template=review-interest.yml). Give only a nonconfidential description of the change and your timing; do not attach source archives, credentials, customer data, or private links. Discussion can continue in that issue. Do not post your email or other private contact information there.

The custom-review pilot is at an expression-of-interest stage. No pilot payment is collected, no delivery slot is reserved, and no contract is formed by opening an issue. Seller details, private handoff arrangements, scope, delivery date, and payment terms must be agreed before any paid work begins.

## License

The original harness and documentation in this repository are MIT licensed; see [LICENSE](LICENSE). Shopify's source remains subject to its own license and is not redistributed or relicensed here.
