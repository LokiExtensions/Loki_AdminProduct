# Edit product images with a native Alpine editor

- Date: 2026-12-30
- Status: Accepted

## Context

The image gallery of the core product form is HTML content with jQuery widgets, so the Loki form could not show or change it. The data provider does supply `product.media_gallery.images` and the image roles, and the Loki form already posts them back unchanged.

## Decision

The block `loki-admin.product.media` (`view/adminhtml/templates/form/media.phtml`) is added to `loki-admin.form.editors`. Its Alpine component `LokiProductMedia` edits `uiExtraData.product.media_gallery.images` and the role attributes `image`, `small_image`, `thumbnail` and `swatch_image`. It uploads files to the core action `catalog/product_gallery/upload`, which keeps the core validation and ACL, and offers alt text, hiding, ordering with buttons, role assignment and deletion. An image that is not yet saved is dropped locally; a saved image is posted with `removed=1`. The first uploaded image of a product without roles receives the roles that are still empty.

## Consequences

- Images can be managed without the core editor; the browser spec `product-media.spec.ts` covers upload, alt text, roles, ordering, hiding, deletion and a rejected upload.
- Video entries are listed and preserved, but can only be added or changed in the core editor.
- Roles and per-store image values are posted as they are loaded; explicit "use default" handling for image roles in a store view is not provided yet.
- No database schema change.
