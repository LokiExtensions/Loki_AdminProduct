# Product parity acceptance coverage

Target: Magento **Open Source 2.4.8 and 2.4.9**, including the module CI patch versions. Adobe Commerce features are excluded. Native behavior is the reference; a core-editor fallback is not completion.

All stories remain pending until demonstrated in Loki. A test file or existing baseline assertion is not evidence that a scenario passes.

## Foundation coverage

| Story / scenario | Automated coverage introduced here | Status |
|---|---|---|
| `product-scope-and-safe-save / when-opening-an-existing-product` | `PreservationTest::testOpeningLokiFormDoesNotMutatePersistedProductData` | Passing (integration) |
| `product-scope-and-safe-save / when-saving-one-default-value` | `PreservationTest::testDefaultNameSavePreservesOmittedAssociationsAndStoreOverrides` | Passing (integration); native delegated save contract only |
| `product-scope-and-safe-save / when-editing-a-store-value` | `PreservationTest::testStoreNameSavePreservesDefaultSiblingAndOmittedAssociations` | Passing (integration); native delegated save contract only |
| `product-scope-and-safe-save / when-restoring-default-inheritance` | `PreservationTest::testUseDefaultRemovesOverrideAndFollowsLaterDefaultChanges` | Passing (integration); native delegated save contract only |
| Default attribute-set selection | `FormTest::testNewProductFormUsesTheDefaultAttributeSet` | Passing (integration) |
| Explicit clear versus omission | `PreservationTest::testExplicitCategoryClearRemovesAssignmentsWithoutClearingOtherData` | Passing (integration) |
| Empty override versus inheritance | `PreservationTest::testEmptyOptionalStoreValueIsNotReplacedByDefault` | Passing (integration) |
| Invalid form key | `PreservationTest::testInvalidFormKeyCannotChangeProductData` | Passing (integration) |
| Save ACL denial | `PreservationTest::testDeniedProductPermissionCannotChangeProductData` | Passing (integration) |

Preservation snapshots require nonempty categories, website assignments, tier prices, options, product links and media; assert that the requested name actually changed; and compare default/local/sibling names, type, attribute set, price, description and SEO title. Reloads bypass repository caches. Save tests resolve the actual `product_form` definition's configured submit URL using `FormDefinitionProvider`; they do not call the generic `SaveAction` or `UiFormHandler::saveItem`. These tests are not proof that the browser's complete serialized payload preserves data: browser round-trip coverage is still required.

Security/payload follow-up gates: stale or malicious hidden association values must not silently overwrite persisted associations; distinguish omitted values from intentional clears. Verify forged product/store/type/attribute-set identifiers and noneditable fields, missing form keys as well as invalid ones, website-scope isolation, and explicit numeric `0`/boolean `false` versus inheritance. No test in this unit claims those gates are satisfied. Hidden `extraData` is not an authoritative preservation mechanism.

## Remaining acceptance matrix

| Area | Story scenarios | Required evidence beyond foundation tests |
|---|---|---|
| Scope/default inheritance | `product-scope-and-safe-save`: restoring-default-inheritance, switching-store-scope | Execute inheritance integration contract; browser: controls, payload and scope navigation |
| Empty/zero/false and website scope | same: saving-empty-zero-or-false, saving-a-website-scoped-value | Explicit values versus inheritance, website-scoped price isolation and sibling-store behavior |
| Explicit clear | same: clearing-an-association-explicitly | Execute category clear test and cover links/options/tier prices independently |
| Validation/recovery | same: validation-fails, correcting-a-rejected-submission, a-save-request-fails | Server rejection with no partial writes; browser retains fields, nested rows and scope, corrects and retries |
| Save actions | same: selecting-a-save-action, cancelling-or-deleting | Each native action, redirects, duplication identity and source preservation |
| Categories | `product-catalog-fields`: managing-categories | Assign, unassign and show-as-selected verified in `product-categories.spec.ts` (3 passed). Still open: create a category from the form, search in the tree, category ACL |
| Media | same: managing-media | Upload, alt text, roles, reorder, hide, delete and rejected upload verified in `product-media.spec.ts` (4 passed). Still open: native video, use-default for roles per store view |
| Type/attribute set | same: creating-a-product, changing-an-attribute-set-or-product-type | Type choice at creation (menu), creating in a chosen attribute set and changing the set of a saved product verified in `product-general-fields.spec.ts`. Still open: reloading the form with the fields of another set before the first save, required attributes of the new set |
| Prices | same: managing-prices | Special price saved and shown again (`product-general-fields.spec.ts`). Still open: cost, tax, special dates across the configured price scope |
| Tier prices | same: managing-tier-prices | Add, edit, delete, fixed and percentage verified in `product-tier-prices.spec.ts` (3 passed). Still open: invalid and duplicate rows, multiple websites and groups |
| MSI/inventory | same: managing-inventory | Quantity and stock status saved through the generic fields (`product-general-fields.spec.ts`). Still open: multiple source items, advanced inventory and resulting salability |
| Websites | same: changing-website-assignments | Removing and adding the assignment verified in `product-general-fields.spec.ts` (single website). Still open: multiple websites and website-scoped preservation |
| Content/SEO | same: editing-content-and-seo | URL key and meta title round trip verified in `product-general-fields.spec.ts`. Still open: editor round-trip in the browser, URL key conflicts/redirects |
| Design | same: editing-design-and-scheduling | Native OSS layout/design/date settings and validation; no Commerce staging |
| Options | same: managing-customizable-options | Text, drop-down values, required flag, price, ordering and deletion verified in `product-custom-options.spec.ts` (3 passed). Still open: file, date and time options in the browser, per-store titles, validation of invalid input |
| Links | same: managing-product-links | Search, add, order and removal of related, up-sell and cross-sell verified in `SearchTest` and `product-links.spec.ts` (3 passed). Still open: stale product handling, linked-product filters |
| Reviews | same: managing-product-reviews | Reviews of the product are listed with a link to the native review editor, gated by `Magento_Review::reviews_all` (`FormTest`). Approval and deletion stay in the native review pages. Still open: browser check, restricted role check |
| Simple/virtual | `product-types`: editing-simple-and-virtual-products | Create/edit/reopen and relevant stock/weight/option rules |
| Configurable | same: generating-configurable-variations, editing-configurable-associations | Attribute and value selection, generation, price/qty/weight per variation, adding values, unlinking and changing variations verified in `product-configurable.spec.ts` (1 passed) and `FormTest`. Still open: images per variation, swatches, changing the attribute set of attributes, storefront selection |
| Bundle | same: managing-bundle-options | Creation, options, selections, quantity, default, ordering and removal verified in `product-bundle.spec.ts` (1 passed) and `FormTest`. Dynamic price disables the core price field. Still open: fixed-price selection prices in the browser, shipping mode, invalid rows |
| Grouped | same: managing-grouped-products | Creation from the type menu, association, quantities, ordering and removal verified in `product-grouped.spec.ts` (1 passed) and `FormTest`. Still open: child preservation check, ordering in the browser |
| Downloadable | same: managing-downloadable-products | Link and sample creation with uploads, price, download limit, change and removal verified in `product-downloadable.spec.ts` (1 passed). Still open: URL links (needs the domain allow-list), shareable and sort order, omitted file preservation |
| No fallback | same: opening-any-supported-native-type | Render and complete all type workflows in Loki, including post-save |
| Grid | `product-grid-and-security`: using-the-product-grid | Search/filter/sort/page/columns/bookmarks and type-specific entry points |
| Mass actions | same: applying-mass-actions | Change status, delete and the native attribute editor for the selection verified in `product-grid-parity.spec.ts`. Still open: all-matching and excluded selections, partial failures |
| Export | same: exporting-products | The core Open Source product grid offers no export, and neither does the Loki grid (`product-grid-parity.spec.ts`) |
| ACL | same: catalog-permission-is-denied, an-action-specific-permission-is-denied | Restricted roles, direct requests and unchanged persisted data |
| CSRF | same: the-form-key-is-invalid | Missing/invalid/valid form-key requests for each mutation surface |
| Session | same: the-session-expires | Authentication enforcement and truthful failure feedback |
| Forged/stale payload | same: hidden-association-data-is-stale-or-forged, request-identifiers-or-noneditable-fields-are-forged | Actual configured save route; hidden data versus intentional edit, cross-product/scope isolation and immutable fields |

All rows in the remaining matrix are **required and not verified by this unit**. Browser tests and production changes are coordinated separately. Existing `FormTest` exclusions and bundle fallback assertions describe the old baseline, not accepted parity; replace those assertions when the corresponding feature is delivered, rather than counting them as passing parity tests.

## Fixture and compatibility notes

- `CatalogProduct` resolves the configured product attribute set and default storefront website, and explicitly uses the native non-taxable tax class sentinel instead of assuming a seeded tax class.
- `CatalogCategory` resolves its parent through Magento's default-category helper instead of assuming a category ID.
- `PreservedProduct` creates its own category, website, group, two stores, linked product and enriched product. It reverses these records and deletes its generated media file. Default store scope `0`, all-websites tier scope `0` and native all-customer-groups sentinel `32000` are semantic values, not assumed fixture entity IDs.
- Existing form fixtures now use these wrappers; no category `3`, attribute set `4` or website `1` dependency remains in this integration scope.
- CI integration defaults to Magento 2.4.9; unit/static jobs also reference 2.4.8-p5. CI selects PHPUnit 9/10 integration configuration and supplies PHPUnit ^10.5 when absent. Images determine PHP; no explicit PHP-version matrix is declared in these jobs.
- The requested `magento2-test-compatibility` skill was unavailable. APIs were inspected in the installed framework; PHP 8.1-compatible syntax and existing Magento fixture attributes are retained. This is not a two-version compatibility certification.
- Execution is serialized by the coordinator; the author did not launch a concurrent test run. See the coordinator-run baseline below. Focused reruns and the full module integration suite on both upstream target Magento versions remain required. Record actual PHP/PHPUnit versions with results before sign-off.

## Verified results

Run on **Mage-OS 4.0 with PHP 8.5.12** in Hersir; this is not upstream Magento Open Source 2.4.8/2.4.9 compatibility proof.

- Module integration suite: **23 tests, 153 assertions, all passing**.
- `Loki_AdminComponents` unit suite: **593 tests, all passing**.
- Defects found and fixed by the foundation tests: the Loki form showed no Save button because the blocks declared no `save_acl_resource`; saving through the Loki form dropped website assignments because core field `value` was ignored; the store view form could not use the default value of a parent scope and had no store switcher.
- `PreservationTest` builds its payload like the form component does (extra data of the data provider plus every field under its post name, `use_default` as strings) and then overlays the edit. It dispatches to the actual configured `product_form` submit URL. Tests that create stores run with `DbIsolation(false)`, because the store fixture creates sequence tables (DDL).
- The browser specs are not yet verified; see `Test/Playwright/README.md`.
- Upstream Magento 2.4.8 and 2.4.9 runs remain required before sign-off.
