# Edit grouped products in the Loki form

- Date: 2026-12-30
- Status: Accepted

## Context

The form action sent every product type except simple and virtual to the core editor. The associated products of a grouped product are a `dynamicRows` component, which the generic reader skips.

## Decision

- `Form` adds the layout handle `loki_catalog_product_index_form_<type>` for supported types and treats `grouped` as supported.
- `loki_catalog_product_index_form_grouped.xml` excludes the core `grouped` fieldset and adds a second instance of the links editor with a quantity column for `links.associated`.
- `product_links.phtml` takes the link types, title, fieldset code, quantity column and searchable product types from block arguments. The search action accepts `types[]` (validated identifiers) to limit the results, so a group only offers simple, virtual and downloadable products like the core listing.

## Consequences

- Grouped products can be created from the type menu and edited, covered by `product-grouped.spec.ts`.
- The core listing's additional filters for grouped products (status, attribute set) are not offered.
- No database schema change.
