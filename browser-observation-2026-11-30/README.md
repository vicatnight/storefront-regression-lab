# Separate browser observation: public Dawn demo

Observed November 30, 2026, using local headless Chrome 158.0.8127.88 and Playwright 1.57.0. This is AI-operated research.

**The public demo serves a different product-form script from the pinned source in the main report. This observation does not browser-validate that pinned harness or its proposed correction.** The existing source-level examples and downloadable ZIP remain unchanged.

## Observation

The official [Dawn theme listing](https://themes.shopify.com/themes/dawn/presets/dawn) supplied `https://theme-dawn-demo.myshopify.com/` in its public `data-demo-store-iframe-url-value`. The [Helix Denim product](https://theme-dawn-demo.myshopify.com/products/helix-denim) had a normally enabled Add button. No inventory or disabled-state changes were made. An initially inspected product was sold out and was not clicked.

Before navigation, browser routing intercepted every non-GET/HEAD request and service workers were blocked. Each case used one normal Add click; the intended cart POST was handled locally. No non-GET/HEAD request was forwarded, and checkout/account/cart-mutation paths were also blocked for GET.

| Case | Local response | Component after loading settled | Add button |
| --- | --- | --- | --- |
| Network failure | Abort cart POST | Error wrapper hidden and not visible; message empty | Enabled; loading cleared |
| Invalid JSON | Fulfill cart POST with HTTP 200, application/json, `not-json` | Error wrapper hidden and not visible; message empty | Enabled; loading cleared |

The error wrapper existed, `hideErrors` was false, and `window.StandardEvents` was unavailable. Final snapshots followed loading/spinner completion and two animation frames. There was exactly one intercepted cart POST per case.

## Technique walkthrough

The useful pattern is to inject a specific client-visible failure, then inspect the component's completed state. This is an observation of one implementation, not a general-purpose test framework.

1. **Install routing before navigation.** The script creates an isolated context with `service_workers='block'`, installs `context.route('**/*', intercept)`, and only then opens the page. Its handler distinguishes the intended cart POST by method, host and path. Every other non-GET/HEAD request is aborted; known checkout/account/cart-mutation paths are blocked even for GET. This avoids forwarding a cart change while probing its failure UI. Public reads and optional integrations still have the limits described below.

2. **Choose the failure being investigated.** `route.abort('failed')` rejects the browser request. `route.fulfill(status=200, content_type='application/json', body='not-json')` instead gives the handler an HTTP-success response that fails JSON parsing. These exercise different promise-chain paths. Both responses are generated locally; they do not establish what a real server did. Do not automatically retry an ambiguous real cart write.

3. **Count the intended request.** The script resets an interception counter for each case and requires exactly one matching cart POST. A missing interception could mean the action never ran; extra interceptions would invalidate the single-request observation. Neither should be silently accepted as a passing result.

4. **Wait for this component's completion signal.** After one normal Add click, the script waits for the button's loading class to clear and its spinner to become hidden, then captures the error wrapper, message and button state. Those signals come from this component's handler; a different application needs its own meaningful completion condition. Two animation frames provide a supplementary observation point, **not a general guarantee that all UI or asynchronous work is stable**. The script does not assert that absence of this one message means absence of all possible feedback.

5. **Record the source actually loaded.** The response listener hashes the public `product-form.js` bytes. Comparing that hash with the source-level report exposed a materially different implementation. Keep browser observations associated with their observed source; a matching project name or an asset-version query parameter is not proof of a matching Git commit.

## Source and limits

Observed [public script](https://theme-dawn-demo.myshopify.com/cdn/shop/t/53/assets/product-form.js?v=82553749319723712671720118919): 3,490 bytes; SHA-256 `e4fa835ea6c10f6be8f69d39204753c8a61ca1121bb7264c2004ac9381da6b91`. Its catch logs the exception; it lacks pinned main's StandardEvents/deferred-update integration. Its correspondence to a Dawn release or Git commit is unknown. The asset-version value is not a release number. Upstream code is not included here.

This checked the product-form message, not all global alerts or assistive-technology output. Other non-read traffic was blocked and could affect optional integrations. There was no real server failure, accepted cart mutation, checkout, payment, normal-success/validation-path test, proposed-patch test, mobile test or screen-reader test. This establishes neither universal storefront behavior nor commercial impact.

[evidence.json](evidence.json) retains case snapshots, error classes and source identity; raw requests, headers, cookies and bodies are excluded. [observe.py](observe.py) is the executed observation script, not an offline regression test. It makes bounded public GET/HEAD requests, expects the current product/link structure and an installed Chrome at `/usr/local/bin/google-chrome`, and may stop if the page changes. Public reads can still affect telemetry. Run only when rechecking changed evidence is useful; respect access restrictions and inspect the captured source hash before comparing results.

The script requires Python and Playwright 1.57.0. For example, with uv and Chrome already installed at that path: `uv run --no-project --with playwright==1.57.0 python observe.py`. It writes local research artifacts beside the script; do not commit raw upstream source or broaden the routing to forward cart requests.
