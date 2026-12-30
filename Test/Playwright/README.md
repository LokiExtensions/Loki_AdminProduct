# Browser baseline

These specs cover existing simple-product workflows, not full native product-editor parity.
Opening the core editor or hiding unsupported fields does not satisfy native parity.

## Fixture isolation

Each test creates a random `lokiqa` marker, its own admin user and ACL role, a cloned
product attribute set, a hidden category, and products. Magento repositories perform
product/category writes and deletes; no sample-data IDs are assumed. The installed
default storefront and its website/root category are read-only prerequisites.
Products are initially created with the marker followed by `-`. Seeding records
their IDs, original SKUs and creation timestamps; `products()` records browser-created
or duplicated products. Call `trackProduct(id)` before renaming a new product outside
the marker. Recorded identities remain eligible for cleanup after a SKU change;
the creation timestamp must still match. Arbitrary IDs cannot be registered through
`trackProduct()` unless their current SKU belongs to this fixture.

Cleanup deletes only marker-owned data, including the fixture admin's bookmarks.
It refuses to remove fixture categories or sets that acquired foreign products.
No global bookmark reset, URL-rewrite prefix deletion, or global reindex is performed.
Cleanup attempts independent products, categories, attribute sets, bookmarks, users
and roles even if another operation fails. Failures are attached and annotated;
they fail an otherwise successful test without replacing an existing setup/assertion
failure. `fixture-safety.spec.ts` tests the TypeScript bookkeeping/error reporting
without opening a browser or connecting to Magento.

Cleanup runs after failures too. A killed worker loses its in-memory identity records
and may leave its own fixture behind;
do not bulk-delete all `lokiqa*` data while another run is active.

The CLI helper runs PHP in `PHP_CONTAINER` when supplied. `MAGENTO_CLI_ROOT` sets the
container Magento root independently of the host `MAGENTO_ROOT` used by the runner.
Without `PHP_CONTAINER`, the runner must already be inside the PHP-capable test
environment. Credentials are generated per fixture and passed on stdin.

## Coverage and outstanding acceptance gaps

Baseline: search/core-grid comparison, selected-row status changes and deletion,
Loki edit/create navigation, simple-product values, save and reload, save-and-close,
duplicate with category/tier preservation, and creation.

Still requires live verification and dedicated native acceptance coverage:

- Required-field and duplicate-SKU errors with no partial persistence.
- Sorting, filters, pagination, column controls and bookmark persistence/isolation.
- Store-view inheritance, website assignment and attribute-set changes.
- Categories, tier-price editing, inventory/MSI, media, content and SEO editing.
- Custom options, related/up-sell/cross-sell products and custom EAV attributes.
- Configurable, grouped, bundle, virtual and downloadable creation/editing.
- Product deletion, ACL-restricted users and forged unauthorized updates.

These gaps are not represented by empty tests or expected-failure tests that can
mistake an infrastructure failure for a successful parity check. Add executable
assertions only after inspecting the corresponding live Loki workflow.

The baseline must be run independently on OSS Magento 2.4.8 and 2.4.9 before claiming
both versions supported. A test-list or syntax check is not browser verification.
