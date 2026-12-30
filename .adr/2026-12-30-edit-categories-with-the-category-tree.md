# Edit product categories with the Loki category tree

- Date: 2026-12-30
- Status: Accepted

## Context

The Loki product form hid the `category_ids` field, so categories could only be edited in the core editor.

## Decision

`etc/adminhtml/di.xml` maps the core component `components/new-category` to the `category_selection` field type of `Loki_AdminComponents`, and `category_ids` is no longer excluded from the form. The selection is posted as `product[category_ids][]`; clearing the selection posts no value, and core then removes all category links, as it does in its own form.

## Consequences

- Categories can be assigned and removed in the Loki form, covered by `Test/Playwright/product-categories.spec.ts`.
- `Loki_AdminComponents` 1.5 or newer features are required for the field type mapping.
- No database schema change.
