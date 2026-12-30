import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {lokiGrid, waitForLokiForm, waitForLokiGrid} from './helpers/grid';
import {ProductFixture} from './helpers/fixture';

type Bundle = {
    type: string;
    options: {title: string; type: string; required: boolean; selections: {sku: string; qty: number; default: boolean}[]}[];
};

function form(page: Page) {
    return page.locator('.loki-form');
}

function options(page: Page) {
    return form(page).locator('[data-role="bundle-option"]');
}

async function save(page: Page): Promise<void> {
    await form(page).getByRole('button', {name: 'Save', exact: true}).click();
    await expect(page.getByText('You saved the product.')).toBeVisible();
}

async function addSelection(page: Page, option: number, sku: string): Promise<void> {
    const scope = options(page).nth(option);
    await scope.locator('[data-role="selection-search"]').fill(sku);
    await scope.locator(`[data-role="selection-result"][data-sku="${sku}"] [data-action="add-selection"]`).click();
    await expect(scope.locator(`[data-role="bundle-selection"][data-sku="${sku}"]`)).toBeVisible();
}

test.describe('Loki product form edits bundle products', () => {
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

    test('a bundle product is created with options and selections and changed afterwards', async ({page}) => {
        await gotoMenuLink(page, 'loki_catalog_product/index/index/');
        await waitForLokiGrid(page);
        await lokiGrid(page).getByRole('button', {name: 'Toggle other actions'}).click();
        await lokiGrid(page).locator('.dropdown-menu .item').filter({hasText: 'Bundle Product'}).click();
        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/form\/type\/bundle\//);
        await waitForLokiForm(page);

        await form(page).locator('input[data-name="product__name"]').fill(`${marker} Bundle`);
        await form(page).locator('input[data-name="product__sku"]').fill(`${marker}-bundle`);

        await form(page).locator('[data-action="add-bundle-option"]').click();
        await options(page).first().locator('[data-role="option-title"]').fill('Main item');
        await options(page).first().locator('[data-role="option-type"]').selectOption('radio');
        await addSelection(page, 0, `${marker}-sku-1`);
        await addSelection(page, 0, `${marker}-sku-2`);
        await options(page).first().locator('[data-role="bundle-selection"]').nth(1).locator('[data-role="selection-qty"]').fill('3');
        await options(page).first().locator('[data-role="bundle-selection"]').nth(1).locator('[data-role="selection-default"]').check();

        await form(page).locator('[data-action="add-bundle-option"]').click();
        await options(page).nth(1).locator('[data-role="option-title"]').fill('Extra');
        await options(page).nth(1).locator('[data-role="option-required"]').uncheck();
        await addSelection(page, 1, `${marker}-sku-3`);
        await save(page);

        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/form\/id\/\d+\//);
        expect(fixture.run<Bundle>('bundle', {sku: `${marker}-bundle`})).toEqual({
            type: 'bundle',
            options: [
                {
                    title: 'Main item',
                    type: 'radio',
                    required: true,
                    selections: [
                        {sku: `${marker}-sku-1`, qty: 1, default: false},
                        {sku: `${marker}-sku-2`, qty: 3, default: true},
                    ],
                },
                {title: 'Extra', type: 'select', required: false, selections: [{sku: `${marker}-sku-3`, qty: 1, default: false}]},
            ],
        });

        await options(page).first().locator(`[data-sku="${marker}-sku-1"] [data-action="remove-selection"]`).click();
        await options(page).nth(1).locator('[data-action="remove-bundle-option"]').click();
        await options(page).first().locator('[data-role="option-title"]').fill('Main choice');
        await save(page);

        expect(fixture.run<Bundle>('bundle', {sku: `${marker}-bundle`}).options).toEqual([
            {
                title: 'Main choice',
                type: 'radio',
                required: true,
                selections: [{sku: `${marker}-sku-2`, qty: 3, default: true}],
            },
        ]);
    });
});
