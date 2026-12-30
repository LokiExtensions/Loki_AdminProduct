# Edit customizable options with a native Alpine editor

- Date: 2026-12-30
- Status: Accepted

## Context

The customizable options of the core product form are a `dynamicRows` component with nested rows, which the generic Loki form reader skips. The saved options are part of the posted extra data (`product.options`), so they were preserved but could not be changed.

## Decision

`view/adminhtml/templates/form/custom_options.phtml` is added to `loki-admin.form.editors` as the Alpine component `LokiProductCustomOptions`. It edits `uiExtraData.product.options`: title, type (grouped as in core), required flag, price, price type and SKU, max characters for text, extension and size for files, and rows of values for drop-down, radio, checkbox and multiple options. Ordering uses the `sort_order` fields. A saved option or value is posted with `is_delete=1` when removed, as `Initialization\Helper` expects; an unsaved one is dropped locally. New values are posted without an `option_type_id`, because the value `-1` that the editor could use makes the core repository insert a price row for a missing value (reproduced with `ProductRepository`).

## Consequences

- Customizable options can be added, changed, reordered and deleted in the Loki form, covered by `product-custom-options.spec.ts`.
- Per-store titles ("use default" for options) are not handled; the options are edited in the scope that the form shows.
- No database schema change.
