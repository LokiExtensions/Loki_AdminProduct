# Declare the module dependencies used by the product form

## Context

The product form uses classes from `Magento_Customer`, `Magento_Store` and `Loki_Components` and calls PCRE functions,
but none of these were declared.

## Decision

Declare them in `composer.json`, and add the modules to the sequence in `etc/module.xml` and `MODULE.json`.

## Consequences

`composer.json` now requires `ext-pcre`, `loki/magento2-components`, `magento/module-customer` and
`magento/module-store`. `Loki_AdminProduct` loads after `Loki_Components`, `Magento_Customer` and `Magento_Store`.
Run `bin/magento setup:upgrade` after updating.
