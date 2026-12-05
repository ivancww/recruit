# Recruit v2.1.7 integration review

Prepared 2026-12-06 (Hong Kong). All changes remain Draft. No merge or deployment is authorized.

## Scope and baselines

| Repository | Verified main baseline | Supporting PR |
|---|---|---|
| Recruit | 5c4b0cad9fb604662d8faa10db1eaae18cd2f782 | This PR |
| Medical | 628c9c44fd299957518765c91e78a71180e8ac24 | https://github.com/ivancww/medical/pull/52 |
| Critical Illness | 2ba9d03cfd2b3fac6ab758e0d38e775552d6a0e8 | https://github.com/ivancww/critical-illness-/pull/43 |
| Saving | bce877824ea93c6083d605ffef6e508b4e9a1988 | https://github.com/ivancww/5pay-saving-plan/pull/50 |
| Everbliss | 52e917d4139613823310d784816b60e3c70fd104 | https://github.com/ivancww/everbliss/pull/20 |

The read-only Platform Registry at 46c0c2122e63f8b30534bfdbd198b0bca9c1df28 confirms all four production Front End destinations. Platform is not changed.

## Presentation

Responsive, text-based SVG reproduces the approved pastel three-business-circle and six-future-segment direction. Mobile shows the whole diagram and offers a keyboard-accessible enlargement dialog. No image text is rasterized. Flexible and Full-time use five-step development journeys; the compare → choose → package sequence is retained. Programme qualification and no-guarantee conditions remain concise. The financial engine and package rules are unchanged.

## Navigation contract

Recruit saves the candidate locally before same-tab launch. The URL carries only `avaEntry=frontend`, `avaFrom=recruit`, and `avaRecruitPage=ava-method`. A private per-tab sessionStorage pointer preserves the originating candidate if another tab changes the shared active-candidate pointer. No candidate information or money is put in URLs.

Each App accepts only the fixed `https://ivancww.github.io` origin and exact deployed App path, then constructs one fixed Recruit Front End deep link. No supplied return URL is used. The context grants no authentication. A valid existing Recruit opener may be focused; otherwise return uses the current tab. A missing session opens the module presentation without deleting storage. Platform, standalone, User and Admin behavior stays separate.

## Executed validation

- Recruit: 93 automated/rendered tests, including legacy backups, User Edit, branching, calculation, cache/update and six responsive viewports.
- Medical: 31 standalone regression scripts plus navigation tests.
- CI: 164 unit tests plus navigation tests.
- Saving: 61 Node tests; 20 of 22 additional Python scripts pass. `customer_flow_round2.test.py` and `multi_phase_runtime.test.py` already fail on unmodified main with the same obsolete-copy expectations; no Saving content/calculation changes are made to satisfy them.
- Everbliss: 159 tests plus build and navigation tests.
- `tests/cross-app.browser.cjs` uses all five actual sources plus the pinned Platform source at production origins. It verifies four round trips, four normal Platform returns, standalone and malicious-context behavior, refresh, popup return, missing session, legacy data, cursor stability, engine totals, and six responsive viewports. Screenshots are uploaded by the integration workflow.
- Actual localhost Service Workers control all five shells, cache each new navigation/diagram asset, reload offline and preserve a Local Storage sentinel. CI’s pre-existing navigate-mode Request cloning bug is repaired with a one-line URL fetch and an offline-response regression test.
- External cloud calls are blocked. The Platform fixture represents an installed, initialized customer shell; it does not grant Admin access. This is source integration evidence, not authenticated production proof.

## Unresolved acceptance gates

**MDRT scenario display: implemented with qualification caveat.** On 2026-12-06 the Owner decided that selecting MDRT in year one should model the assumption of continued MDRT performance in years 1–7. The option and A/B equal-annual-activity preview now explicitly use that seven-year assumption. The existing engine still gates basic and continuous additions on each year's FYC threshold, including year one; turning the flag off does not suppress the annual basic award. This is a scenario assumption, **not a company-verified future entitlement**. Official award/payment eligibility remains an external verification item. See [MDRT-SCENARIO-PROPOSAL.md](MDRT-SCENARIO-PROPOSAL.md). No engine rates or eligibility rules are modified.

**BLOCKED: physical and post-deployment proof.** Chromium viewport QA covers iPad portrait/landscape, HONOR unfolded/folded, phone and desktop dimensions. Actual iPad Safari, HONOR Chrome, installed PWA lifecycle and public deployed round trips require device/production verification after approval. No Draft change is deployed for this review.

## Approval and merge order

After Product Owner review, merge/deploy the four independent navigation PRs first (mutually independent), verify their public contextual and normal returns, then merge/deploy Recruit last and repeat production round trips. If another App PR lands first, rebase this App's narrow navigation PR and rerun its CI. Never merge automatically from this report. MDRT future-year calculation approval remains a separate source-validated requirement.
