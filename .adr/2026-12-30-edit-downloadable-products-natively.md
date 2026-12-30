# Edit downloadable products in the Loki form

- Date: 2026-12-30
- Status: Accepted

## Context

Downloadable links and samples are `dynamicRows` components with file uploaders, which the generic reader skips, and the form action sent downloadable products to the core editor.

## Decision

`downloadable` is a supported product type. Its layout handle `loki_catalog_product_index_form_downloadable.xml` adds `view/adminhtml/templates/form/downloadable.phtml` with the Alpine component `LokiProductDownloadable`. It edits `uiExtraData.downloadable.link|sample` and the link and sample titles and the "purchased separately" flag of `uiExtraData.product`. Files are uploaded to the core actions `adminhtml/downloadable_file/upload` (types `links`, `link_samples`, `samples`), and the response is stored as `file[0]` with status `new`, as the core plugin expects. A saved row that is removed is posted with `is_delete=1`.

## Consequences

- Downloadable products can be created and edited with files or URLs, covered by `product-downloadable.spec.ts`.
- The core update handlers ignore an empty list, so the last link or sample of a product cannot be removed, in the core editor either.
- URL links depend on the core `downloadable_domains` allow-list.
- No database schema change.
