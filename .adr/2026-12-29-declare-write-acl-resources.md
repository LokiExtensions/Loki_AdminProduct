# Declare the write ACL resources of the product grid and form

- Date: 2026-12-29
- Status: Accepted

## Context

Since `Loki_AdminComponents` requires explicit write permissions, the built-in Save, Save & New, Save & Duplicate, Save & Close and Delete buttons are only shown when the block declares `save_acl_resource` and `delete_acl_resource`. The product grid and form only declared `acl_resource`, so the Loki product form showed no Save button at all.

## Decision

Both layout blocks declare `Magento_Catalog::products` as `save_acl_resource` and `delete_acl_resource`. This is the resource that the core product save, delete and mass-action controllers require, so the Loki pages grant the same access as the core pages.

## Consequences

- The save and delete buttons are available to every role that may use the core product pages.
- Installations that need separate view and write permissions must override these block arguments.
- No PHP signatures, DI configuration, or database schema change.
