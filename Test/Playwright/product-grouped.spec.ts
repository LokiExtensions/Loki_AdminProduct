import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {lokiGrid, waitForLokiForm, waitForLokiGrid} from './helpers/grid';
import {ProductFixture} from './helpers/fixture';

type Associated = {type: string; items: {sku: string; qty: number}[]};

function form(page: Page) {
    return page.locator('.loki-form');
}

function group(page: Page) {
    return form(page).locator('[data-link-type="associated"]');
}

async function save(page: Page): Promise<void> {
    await form(page).getByRole('button', {name: 'Save', exact: true}).click();
    await expect(page.getByText('You saved the product.')).toBeVisible();
}

test.describe('Loki product form edits grouped products', () => {
    let fixture: ProductFixture;
    let marker = '';

    test.beforeEach(async ({page}) => {
        fixture = new ProductFixture();
        marker = fixture.marker;
        fixture.setup();
        fixture.seed(3);
        await adminLogin(page, marker, fixture.password);
    });

    test.afterEach(async ({}, testInfo) => {
        await fixture?.cleanup(testInfo);
    });

    test('a grouped product is created with associated products and changed afterwards', async ({page}) => {
        await gotoMenuLink(page, 'loki_catalog_product/index/index/');
        await waitForLokiGrid(page);
        await lokiGrid(page).getByRole('button', {name: 'Toggle other actions'}).click();
        await lokiGrid(page).locator('.dropdown-menu .item').filter({hasText: 'Grouped Product'}).click();
        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/form\/type\/grouped\//);
        await waitForLokiForm(page);

        await form(page).locator('input[data-name="product__name"]').fill(`${marker} Group`);
        await form(page).locator('input[data-name="product__sku"]').fill(`${marker}-group`);
        await form(page).getByText('Grouped Products', {exact: true}).click();
        await group(page).locator('[data-role="link-search"]').fill(marker);
        await expect(group(page).locator('[data-role="link-result"]')).toHaveCount(3);
        await group(page).locator(`[data-role="link-result"][data-sku="${marker}-sku-1"] [data-action="add-link"]`).click();
        await group(page).locator(`[data-role="link-result"][data-sku="${marker}-sku-2"] [data-action="add-link"]`).click();
        await group(page).locator('[data-role="linked-product"]').nth(1).locator('[data-role="link-qty"]').fill('3');
        await save(page);

        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/form\/id\/\d+\//);
        expect(fixture.run<Associated>('associated', {sku: `${marker}-group`})).toEqual({
            type: 'grouped',
            items: [{sku: `${marker}-sku-1`, qty: 1}, {sku: `${marker}-sku-2`, qty: 3}],
        });

        await form(page).getByText('Grouped Products', {exact: true}).click();
        await group(page).locator(`[data-sku="${marker}-sku-1"] [data-action="remove-link"]`).click();
        await group(page).locator(`[data-sku="${marker}-sku-2"] [data-role="link-qty"]`).fill('5');
        await save(page);

        expect(fixture.run<Associated>('associated', {sku: `${marker}-group`}).items).toEqual([
            {sku: `${marker}-sku-2`, qty: 5},
        ]);
    });
});
