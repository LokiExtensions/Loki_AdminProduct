import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {lokiGrid, waitForLokiForm, waitForLokiGrid} from './helpers/grid';
import {ProductFixture} from './helpers/fixture';

type Configurable = {
    type: string;
    attributes: string[];
    children: {sku: string; price: number; status: number; type: string; values: string[]}[];
};

function form(page: Page) {
    return page.locator('.loki-form');
}

function variation(page: Page, sku: string) {
    return form(page).locator(`[data-role="configurable-variation"][data-sku="${sku}"]`);
}

async function save(page: Page): Promise<void> {
    await form(page).getByRole('button', {name: 'Save', exact: true}).click();
    await expect(page.getByText('You saved the product.')).toBeVisible();
}

test.describe('Loki product form edits configurable products', () => {
    let fixture: ProductFixture;
    let marker = '';
    let code = '';

    test.beforeEach(async ({page}) => {
        fixture = new ProductFixture();
        marker = fixture.marker;
        fixture.setup();
        code = fixture.run<{code: string}>('attribute', {name: 'Colour', options: ['Red', 'Blue', 'Green']}).code;
        await adminLogin(page, marker, fixture.password);
    });

    test.afterEach(async ({}, testInfo) => {
        await fixture?.cleanup(testInfo);
    });

    test('a configurable product generates variations and manages them afterwards', async ({page}) => {
        await gotoMenuLink(page, 'loki_catalog_product/index/index/');
        await waitForLokiGrid(page);
        await lokiGrid(page).getByRole('button', {name: 'Toggle other actions'}).click();
        await lokiGrid(page).locator('.dropdown-menu .item').filter({hasText: 'Configurable Product'}).click();
        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/form\/type\/configurable\//);
        await waitForLokiForm(page);

        await form(page).locator('input[data-name="product__name"]').fill(`${marker} Shirt`);
        await form(page).locator('input[data-name="product__sku"]').fill(`${marker}-shirt`);

        const attribute = form(page).locator(`[data-role="configurable-attribute"][data-code="${code}"]`);
        await attribute.locator('[data-role="attribute-toggle"]').check();
        await attribute.locator('[data-role="value-toggle"][data-label="Red"]').check();
        await attribute.locator('[data-role="value-toggle"][data-label="Blue"]').check();
        await form(page).locator('[data-action="generate-variations"]').click();

        const red = variation(page, `${marker}-shirt-Red`);
        const blue = variation(page, `${marker}-shirt-Blue`);
        await expect(red).toBeVisible();
        await expect(blue).toBeVisible();
        await red.locator('[data-role="variation-price"]').fill('20');
        await red.locator('[data-role="variation-qty"]').fill('5');
        await red.locator('[data-role="variation-weight"]').fill('1');
        await blue.locator('[data-role="variation-price"]').fill('25');
        await blue.locator('[data-role="variation-qty"]').fill('7');
        await blue.locator('[data-role="variation-weight"]').fill('1');
        await save(page);

        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/form\/id\/\d+\//);
        expect(fixture.run<Configurable>('configurable', {sku: `${marker}-shirt`})).toEqual({
            type: 'configurable',
            attributes: [code],
            children: [
                {sku: `${marker}-shirt-Blue`, price: 25, status: 1, type: 'simple', values: ['Blue']},
                {sku: `${marker}-shirt-Red`, price: 20, status: 1, type: 'simple', values: ['Red']},
            ],
        });

        const attributeAgain = form(page).locator(`[data-role="configurable-attribute"][data-code="${code}"]`);
        await attributeAgain.locator('[data-role="value-toggle"][data-label="Green"]').check();
        await form(page).locator('[data-action="generate-variations"]').click();
        const green = variation(page, `${marker}-shirt-Green`);
        await green.locator('[data-role="variation-price"]').fill('30');
        await green.locator('[data-role="variation-weight"]').fill('1');
        await variation(page, `${marker}-shirt-Blue`).locator('[data-role="variation-price"]').fill('26');
        await variation(page, `${marker}-shirt-Red`).locator('[data-action="remove-variation"]').click();
        await save(page);

        expect(fixture.run<Configurable>('configurable', {sku: `${marker}-shirt`}).children).toEqual([
            {sku: `${marker}-shirt-Blue`, price: 26, status: 1, type: 'simple', values: ['Blue']},
            {sku: `${marker}-shirt-Green`, price: 30, status: 1, type: 'simple', values: ['Green']},
        ]);
    });
});
