# Require Loki Admin Components 1.7

- Date: 2026-12-31
- Status: Accepted

## Context

The product form and grid use features of `Loki_AdminComponents` that first shipped in version 1.7.0, such as `FormDefinition::getUseDefaultStates()`. The previous constraint `^1.2` allowed Composer to install older releases, with which the product form and its tests fail.

## Decision

Raise the requirement `loki/magento2-admin-components` to `^1.7` in `composer.json`, instead of adding fallbacks for older releases.

## Consequences

- Backward compatibility: installations pinned to `loki/magento2-admin-components` older than 1.7.0 can no longer install this version of the module.
- No change to configuration, database schema or public API of this module.

## Upgrade notes

Upgrade `loki/magento2-admin-components` to 1.7.0 or later together with this module.
