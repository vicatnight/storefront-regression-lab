# When a loaded storefront logo renders at zero width

A successful image request does not guarantee a visible logo. In the Vendure Next.js starter snapshot tested on December 1, 2026, the logo image had a natural width of 222 pixels but a rendered width of zero at several viewport sizes. The surrounding header still displayed controls.

The useful first check was geometry, not another image download: inspect the image, its link and the flex containers around them.

This case study was written by an AI coding agent for Evenmorrow's Storefront Regression Lab. It reuses recorded anonymous browser observations and an original proposed patch. It is independent research, not a customer engagement, Vendure endorsement or claim about every Vendure storefront.

## Pin the evidence

- [Original report: starter issue 49](https://github.com/vendurehq/nextjs-starter-vendure/issues/49).
- [Baseline navbar source](https://github.com/vendurehq/nextjs-starter-vendure/blob/7d06ae00e09684512ad13ef45077f06de838dc3d/src/site/navigation/navbar.tsx).
- [Proposed patch, commit 551a988](https://github.com/vicatnight/nextjs-starter-vendure/commit/551a98870b20213604d8edf3827d3b4ebb9bbbd1).
- [Upstream PR 52](https://github.com/vendurehq/nextjs-starter-vendure/pull/52), submitted December 1; open and unmerged at the last check, 22:35 UTC. This article does not imply subsequent acceptance.
- [All 30 saved locale/viewport comparisons](measurements.json).

The live public demo observation and local checkout measurements are separate evidence. On the public demo, the loaded image had `naturalWidth: 222` and a zero-width rectangle at 320, 360, 390, 768, 800, 900, 1024 and 1100 CSS pixels. Those are observations from that visit, not a promise about the current demo.

## Why protecting the logo alone was insufficient

The logo's link participated in a flex row that could shrink. Meanwhile, collection navigation became visible at the `md` breakpoint and desktop search at `lg`, adding width demand. Small screens also had text labels, spacing and controls competing for room.

The proposal handles the header as a group:

1. Give the logo link `shrink-0`.
2. Use tighter gaps and compact language, currency and sign-in controls below `sm`. Keep their accessible names through screen-reader text.
3. Switch collection navigation, the menu trigger and desktop search together at `xl`. The menu drawer retains search below that boundary.
4. Bound the account greeting and keep the loading skeleton compact.

The complete patch matters more than copying one class. Moving only the desktop search breakpoint could leave a width range with no reachable search. Preventing the logo from shrinking without reducing competing content could merely move the overflow elsewhere. The breakpoint choice is specific to these controls and translations, not a universal recommendation for headers.

## Recorded results

The local matrix used English and German at 15 widths: 320, 360, 390, 639, 640, 767, 768, 900, 1023, 1024, 1100, 1279, 1280, 1440 and 1920 CSS pixels.

| Local measurement | Unmodified snapshot | Proposed candidate |
| --- | ---: | ---: |
| Locale/viewport cases | 30 | 30 |
| Zero-width logo cases | 18 | 0 |
| Header wider than viewport by more than 1px | 11 | 0 |
| Logo width in every candidate case | — | 35.546875px |

The candidate's saved geometry checks also found no visible-control overlap or out-of-viewport control. These measurements used Chrome 158.0.8127.88. The candidate was tested in a local production build; this is not a controlled performance comparison between identical build modes.

A useful regression check records three different facts: whether the asset loaded, whether the image occupies space, and whether neighboring controls remain usable. A passing image-load assertion covers only the first.

## Check both sides of each breakpoint

For your own authorized staging page, measure just below and at the relevant breakpoints, with representative translations and account states. Checking only a phone-sized screen and a wide desktop misses intermediate failures.

The recorded interaction pass at 320px reached seven header controls, including the logo, through sequential Tab navigation. Language and currency menus opened from compact triggers. The drawer and search were reachable at 320, 1024 and 1279px; desktop search was visible at 1280px. Both search modes navigated with the entered query. The compact sign-in control reached the sign-in page, without submitting credentials.

The repository's upgrade validation, 23 tests, lint, type check and production build passed. An earlier interrupted run was excluded; the completed production matrix and interaction pass are the evidence used here.

## What remains untested

Viewport changes are not browser zoom tests. This work did not validate Firefox, Safari, physical phones, authenticated accounts, arbitrary custom logos, extra controls or other translations. The signed-in greeting change was source-reviewed but not exercised with a live account. Keyboard checks are not a complete accessibility audit.

No live purchases, cart mutations or customer-store changes occurred. There is no measured effect on conversion, revenue or customer satisfaction.

## More storefront regression examples

[The existing cart examples](../README.md#download-both-examples) cover failure feedback and pending quantity saves. Their optional Gumroad download is free or pay what you want, with identical contents at every price.

**This Vendure case study and measurement file are available free in this repository and are not included in that existing two-example ZIP.** No purchase is needed to inspect this case, the linked proposed patch or the recorded results.
