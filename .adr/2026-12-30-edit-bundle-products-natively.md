# Edit bundle products in the Loki form

- Date: 2026-12-30
- Status: Accepted

## Context

Bundle options and their selections are nested `dynamicRows` in the core form, which the generic reader skips. The core `price` and `tax_class_id` fields import their disabled state from the "Dynamic Price" checkbox, so a dynamic bundle has no price, but the generic form rendered the price as a required field and blocked saving.

## Decision

- `bundle` is a supported product type. `loki_catalog_product_index_form_bundle.xml` excludes the core bundle fieldsets and adds `form/bundle_options.phtml` (Alpine component `LokiProductBundle`) to `loki-admin.form.editors`. It edits `uiExtraData.bundle_options.bundle_options`, searches products through the link search action (simple and virtual only) and posts removed saved rows with `delete=1`.
- `Loki_AdminComponents` reads `imports.disabled = "... index = <field>:checked"` into `disabled_by`. `field.phtml` wraps such a field in a `<fieldset :disabled>` that follows the controlling field, so the browser skips it during validation.

## Consequences

- Bundle products can be created and edited, covered by `product-bundle.spec.ts`.
- `disabled_by` is generic and applies to every core field with that import.
- Requires a version of `loki/magento2-admin-components` that provides `disabled_by`.
- No database schema change.
