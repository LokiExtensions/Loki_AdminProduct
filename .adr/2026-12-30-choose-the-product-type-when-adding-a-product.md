# Choose the product type when adding a product

- Date: 2026-12-30
- Status: Accepted

## Context

The "Add Product" button of the Loki product grid always created a simple product, whereas the core grid offers a split button with every product type.

## Decision

`loki_catalog_product_index_index.xml` defines the options virtual, downloadable, bundle, grouped and configurable on the "Add Product" button. All of them open `loki_catalog_product/index/form` with the type. The form action keeps redirecting types that it cannot edit natively yet to the core editor, so a type works as soon as it is supported.

## Consequences

- The product type is chosen like in the core grid; the attribute set is the default one and can be changed in the form.
- Product types of other modules are not listed.
- No database schema change.
