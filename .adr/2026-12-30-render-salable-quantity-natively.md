# Render the salable quantity column like the core grid

- Date: 2026-12-30
- Status: Accepted

## Context

The product listing column "Salable Quantity" (`Magento_InventorySalesAdminUi`) is rendered by a KnockoutJS template in the core grid. The generic Loki cell joined every value of the data array, so a row showed `1: Default Stock: 0` where the core grid shows `Default Stock: 0`.

## Decision

`Loki_AdminProduct` registers `view/adminhtml/templates/grid/cell/salable_quantity.phtml` for column components ending with `grid/cell/salable-quantity`, through the `cellTemplates` argument of `ListingDefinitionReader`. The template renders the stock name and quantity, the "No manage stock" and message texts, and a collapsible per-source table with the same columns as the core template. It is plain HTML (`details`), so it needs no inline JavaScript.

## Consequences

- The Loki grid matches the core grid cell by cell; the browser parity test compares them.
- Without `Magento_InventorySalesAdminUi` the column does not exist and the registration is unused.
- No database schema change.
