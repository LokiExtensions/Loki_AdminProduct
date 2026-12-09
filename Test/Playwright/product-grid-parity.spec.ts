import {expect, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {
    coreRowIds,
    coreRowTexts,
    createMarker,
    lokiGrid,
    lokiRowIds,
    lokiRowTexts,
    lokiSearch,
    resetBookmarks,
    waitForLokiForm,
    waitForLokiGrid,
} from './helpers/grid';
import {cleanupProducts, getProducts, seedProducts} from './helpers/product';

const NAMESPACE = 'product_listing';

test.describe.configure({mode: 'serial'});

test.describe('Loki products grid has parity with the core product_listing', () => {
    let marker = '';
    let ids: string[] = [];

    test.beforeEach(async ({page}) => {
        marker = createMarker();
        resetBookmarks(NAMESPACE);
        ids = seedProducts(marker, 3);
        await adminLogin(page);
        await gotoMenuLink(page, 'loki_catalog_product/index/index/');
        await waitForLokiGrid(page);
    });

    test.afterEach(() => {
        cleanupProducts(marker);
        resetBookmarks(NAMESPACE);
    });

    test('a search shows the same rows and cells as the core grid', async ({page}) => {
        await lokiSearch(page, marker);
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
        await lokiGrid(page).getByRole('button', {name: 'Actions'}).click();
        await lokiGrid(page).locator('[data-role="mass-actions"] > li').filter({hasText: 'Change status'}).click();
        await lokiGrid(page).locator('.action-submenu li').filter({hasText: 'Disable'}).click();

        await expect(page.getByText('A total of 2 record(s) have been updated.')).toBeVisible();
        await expect(page).toHaveURL(/loki_catalog_product\/index\/index/);
        const products = getProducts(marker);
        expect([products[ids[0]].status, products[ids[1]].status, products[ids[2]].status]).toEqual(['2', '2', '1']);
    });

    test('the mass action "Delete" posts to catalog/product/massDelete', async ({page}) => {
        await lokiSearch(page, marker);
        await lokiGrid(page).locator(`input[data-row-id="${ids[2]}"]`).click();
        await lokiGrid(page).getByRole('button', {name: 'Actions'}).click();
        page.once('dialog', dialog => dialog.accept());
        await lokiGrid(page).locator('[data-role="mass-actions"] > li').filter({hasText: 'Delete'}).click();

        await expect(page.getByText('A total of 1 record(s) have been deleted.')).toBeVisible();
        expect(Object.keys(getProducts(marker))).toEqual([ids[0], ids[1]]);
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

    test('products of an unsupported type open the core product form', async ({page}) => {
        const configurableIds = seedProducts(`${marker}-conf`, 1, 'configurable');
        await lokiSearch(page, `${marker}-conf`);
        await lokiGrid(page).locator(`tr[data-item-id="${configurableIds[0]}"] [data-action="edit"] a`).click();
        await expect(page).toHaveURL(new RegExp(`/catalog/product/edit/id/${configurableIds[0]}/`));
    });
});
