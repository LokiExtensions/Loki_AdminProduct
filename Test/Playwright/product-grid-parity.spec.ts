import {expect, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {
    coreRowIds,
    coreRowTexts,
    lokiGrid,
    lokiRowIds,
    lokiRowTexts,
    lokiSearch,
    waitForLokiForm,
    waitForLokiGrid,
} from './helpers/grid';
import {ProductFixture} from './helpers/fixture';

const NAMESPACE = 'product_listing';

test.describe('Loki products grid baseline (not full native parity)', () => {
    let fixture: ProductFixture;
    let marker = '';
    let ids: string[] = [];

    test.beforeEach(async ({page}) => {
        fixture = new ProductFixture();
        marker = fixture.marker;
        fixture.setup();
        ids = fixture.seed(3);
        await adminLogin(page, marker, fixture.password);
        await gotoMenuLink(page, 'loki_catalog_product/index/index/');
        await waitForLokiGrid(page);
    });

    test.afterEach(async ({}, testInfo) => {
        await fixture?.cleanup(testInfo);
    });

    test('a search shows the same rows and cells as the core grid', async ({page}) => {
        await lokiSearch(page, marker);
        await expect.poll(async () => (await lokiRowIds(page)).sort()).toEqual([...ids].sort());
        const lokiIds = await lokiRowIds(page);
        expect([...lokiIds].sort()).toEqual([...ids].sort());
        const lokiTexts = await lokiRowTexts(page, lokiIds[0]);

        await gotoMenuLink(page, 'catalog/product/');
        expect(await coreRowIds(page, NAMESPACE)).toEqual(lokiIds);
        expect(await coreRowTexts(page, NAMESPACE, 0)).toEqual(lokiTexts);
    });

    test('the mass action "Change status" posts its sub-action to catalog/product/massStatus', async ({page}) => {
        await lokiSearch(page, marker);
        await lokiGrid(page).locator(`input[data-row-id="${ids[0]}"]`).click();
        await lokiGrid(page).locator(`input[data-row-id="${ids[1]}"]`).click();
        await lokiGrid(page).getByRole('button', {name: 'Bulk actions'}).click();
        await lokiGrid(page).locator('[data-role="mass-actions"] > li').filter({hasText: 'Change status'}).click();
        await lokiGrid(page).locator('.action-submenu li').filter({hasText: 'Disable'}).click();

        await expect(page.getByText('A total of 2 record(s) have been updated.')).toBeVisible();
        await expect(page).toHaveURL(/loki_catalog_product\/index\/index/);
        const products = fixture.products();
        expect([products[ids[0]].status, products[ids[1]].status, products[ids[2]].status]).toEqual(['2', '2', '1']);
    });

    test('the mass action "Delete" posts to catalog/product/massDelete', async ({page}) => {
        await lokiSearch(page, marker);
        await lokiGrid(page).locator(`input[data-row-id="${ids[2]}"]`).click();
        await lokiGrid(page).getByRole('button', {name: 'Bulk actions'}).click();
        page.once('dialog', dialog => dialog.accept());
        await lokiGrid(page).locator('[data-role="mass-actions"] > li').filter({hasText: 'Delete'}).click();

        await expect(page.getByText('A total of 1 record(s) have been deleted.')).toBeVisible();
        expect(Object.keys(fixture.products())).toEqual([ids[0], ids[1]]);
    });

    test('the row action "Edit" opens the Loki product form', async ({page}) => {
        await lokiSearch(page, marker);
        await lokiGrid(page).locator(`tr[data-item-id="${ids[0]}"] [data-action="edit"] a`).click();
        await expect(page).toHaveURL(new RegExp(`/loki_catalog_product/index/form/id/${ids[0]}/`));
        await waitForLokiForm(page);
        await expect(page.locator('.loki-form input[data-name="product__sku"]')).toHaveValue(`${marker}-sku-1`);
    });

    test('the button "Add Product" opens an empty Loki product form', async ({page}) => {
        await lokiGrid(page).getByRole('button', {name: 'Add Product'}).click();
        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/form\/type\/simple\//);
        await waitForLokiForm(page);
        await expect(page.locator('.loki-form input[data-name="product__sku"]')).toHaveValue('');
    });

    test('no export is offered, like the core grid', async ({page}) => {
        await gotoMenuLink(page, 'catalog/product/');
        await expect(page.locator('[data-bind*="export"], .admin__data-grid-export')).toHaveCount(0);

        await gotoMenuLink(page, 'loki_catalog_product/index/index/');
        await waitForLokiGrid(page);
        await expect(lokiGrid(page).locator('[data-role="export-toggle"]')).toHaveCount(0);
    });

    test('the mass action "Update attributes" opens the native attribute editor for the selection', async ({page}) => {
        await lokiSearch(page, marker);
        await lokiGrid(page).locator(`input[data-row-id="${ids[0]}"]`).click();
        await lokiGrid(page).getByRole('button', {name: 'Bulk actions'}).click();
        await lokiGrid(page).locator('[data-role="mass-actions"] > li').filter({hasText: 'Update attributes'}).click();

        await expect(page).toHaveURL(/catalog\/product_action_attribute\/edit/);
    });

});
