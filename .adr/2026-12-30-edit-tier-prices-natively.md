# Edit tier prices with a native Alpine editor

- Date: 2026-12-30
- Status: Accepted

## Context

The tier price rows of the core product form are a `dynamicRows` component, which the generic Loki form reader skips. The rows are part of the posted extra data (`product.tier_price`), so they were preserved but could not be changed.

## Decision

`view/adminhtml/templates/form/tier_prices.phtml` is added to `loki-admin.form.editors` as the Alpine component `LokiProductTierPrices`. It edits `uiExtraData.product.tier_price`: website, customer group, quantity, fixed price or discount percentage. A saved row is posted with `delete=1` when it is removed, as the core backend model expects; an unsaved row is dropped locally. The view model `TierPrices` offers the customer groups (with ALL GROUPS) and, only when the price scope is not global, the websites.

## Consequences

- Tier prices can be added, changed and deleted in the Loki form, covered by `product-tier-prices.spec.ts`.
- Validation of overlapping rows stays with the core backend model.
- No database schema change.
