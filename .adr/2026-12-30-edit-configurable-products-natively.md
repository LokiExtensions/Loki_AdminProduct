# Edit configurable products in the Loki form

- Date: 2026-12-30
- Status: Accepted

## Context

The configurable panel of the core form is a modal wizard and a `dynamicRows` matrix, which the generic reader skips. Configurable products were still sent to the core editor, and the generic price field is required although a configurable product has no price of its own.

## Decision

- `configurable` is a supported product type. `loki_catalog_product_index_form_configurable.xml` excludes the `product__price` field and adds `form/configurable.phtml` (Alpine component `LokiProductConfigurable`) to `loki-admin.form.editors`.
- The component replaces the wizard with one panel. The user selects applicable attributes (`ViewModel/ConfigurableAttributes`, from `ConfigurableAttributeHandler`) and their values, generates the missing combinations as new variation rows, and edits SKU, price, quantity, weight and status of every row.
- It writes the contract of the core save plugins into `uiExtraData`: `attributes`, `product.configurable_attributes_data`, `affect_configurable_product_attributes`, `new-variations-attribute-set-id`, `associated_product_ids_serialized` and `configurable-matrix-serialized` (with `newProduct` and `was_changed`). The core plugins create new child products and update changed ones. Removing a row unlinks the child without deleting it.
- The attribute selection is locked once the product has variations, so attributes are not removed from a product that already has children.

## Consequences

- Configurable products can be created and edited with generated variations, covered by `product-configurable.spec.ts`.
- Variations without a weight become virtual products, as in the core wizard.
- Images per variation, swatch data and bulk price or quantity entry of the wizard are not offered.
- No database schema change.
