# Edit related, up-sell and cross-sell products with a native editor

- Date: 2026-12-30
- Status: Accepted

## Context

The related, up-sell and cross-sell lists of the core product form are modal listings, which the generic Loki form reader skips. The saved links are part of the posted extra data (`links`), so they were preserved but could not be changed.

## Decision

`view/adminhtml/templates/form/product_links.phtml` adds the Alpine component `LokiProductLinks` to `loki-admin.form.editors`. It edits `uiExtraData.links.related|upsell|crosssell`, searches products through the new admin action `loki_catalog_product/link/search` (ACL `Magento_Catalog::products`, GET, at least two characters, 20 results, the current product excluded, LIKE wildcards escaped) and offers add, ordering and removal. Removing the last link of a type posts no rows for that type, which clears the type in the core `Initialization\\Helper`.

## Consequences

- Links can be managed without the core editor, covered by `SearchTest` and `product-links.spec.ts`.
- The search shows name and SKU only; the core listing filters (attribute set, price, status) are not offered.
- No database schema change.
