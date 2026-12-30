# Edit store views in the Loki product form

- Date: 2026-12-30
- Status: Accepted

## Context

The core product form edits a single scope at a time and keeps that scope when switching to another page. The Loki product form always edited the default scope, and its link to the core editor dropped the store view.

## Decision

The product form block sets `store_switcher`, so `Loki_AdminComponents` renders a scope selector and the scope-aware fields offer "Use Default Value". The save request still goes to `catalog/product/save` with the `store` of the current page, so the core controller applies store view values and removes overrides. The "Open in Core Editor" button passes the current `store`.

## Consequences

- Administrators can edit and restore store view values without leaving the Loki form.
- Requires `loki/magento2-admin-components` with the store scope controls.
- No PHP signatures, DI configuration, or database schema change.
