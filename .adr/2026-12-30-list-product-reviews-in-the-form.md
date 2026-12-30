# List product reviews in the Loki form

- Date: 2026-12-30
- Status: Accepted

## Context

The core product form shows a review grid, a `listing` component that the generic form reader skips. Reviews have their own admin pages, ACL resource and workflow in Magento Open Source.

## Decision

`form/reviews.phtml` lists the reviews of the product (ID, date, title, nickname, status) from the review collection and links each one to the native review editor `review/product/edit`. It is only rendered for administrators that are allowed `Magento_Review::reviews_all`, checked on the server. Review editing, approval and deletion stay with the native review pages and their ACL.

The module now requires and sequences the modules whose products it edits natively: bundle, configurable product, downloadable, grouped product and review.

## Consequences

- Reviews are visible from the product, and the native review actions remain the single implementation.
- No database schema change.
