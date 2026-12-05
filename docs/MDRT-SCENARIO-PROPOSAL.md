# MDRT future-year proposal

## Existing engine contract (not a verified company award schedule)

`recruit-engine.js` independently calculates FYC for each of seven years. These existing amounts are preserved:

| Annual FYC threshold | Basic MDRT | continuousMdrt addition | excellentAgent addition |
|---|---:|---:|---:|
| 391,000 | 30,000 | 20,000 | 15,000 |
| 1,328,000 | 60,000 | 35,000 | 15,000 |
| 2,656,000 | 120,000 | 65,000 | 15,000 |

The highest reached threshold applies once per year. Both flags are global booleans and affect every qualifying year, including year one. The engine has no separate first-award, qualification-year, consecutive-year history or annual eligibility fields. `continuousMdrt=false` still includes the basic award in every year whose FYC reaches the threshold. It does not mean no later-year MDRT qualification.

The visible A/B preview uses the unmodified engine with false/true and explicitly labels the retained basic annual awards and first-year addition. Neither preview is represented as the requested source-verified future-year-only comparison.

## Missing company-source confirmations

Confirm the actual qualification measure and annual thresholds, first qualification versus award/payment year, consecutive qualification requirements, first eligible subsequent award year, applicable package/employment requirements, amount schedule, and interaction with excellentAgent. Confirm whether keeping the same annual activity implies ordinary annual MDRT qualification; the engine currently assumes it from FYC alone.

## Separate calculation proposal — not implemented

After source validation and Owner approval, introduce an explicit eligibility record for each year, separating basic, consecutive and excellent-agent eligibility from amounts. Preserve legacy booleans and backups rather than replacing stored answers. Scenario A would retain the confirmed first-year treatment and avoid assuming later MDRT eligibility. Scenario B would retain that same first-year treatment and apply only independently confirmed later eligibility, once per award. Qualification year and payment year must be distinguished if company rules differ.

Acceptance must reconcile all seven annual components and cumulative totals against confirmed company examples at each threshold, interruptions in qualification, zero business, both optional awards, and legacy session import. No new rates, assumed company entitlements, annual-eligibility changes or financial-engine modifications are included in this PR.
