import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {lokiGrid, lokiSearch, waitForLokiForm, waitForLokiGrid} from './helpers/grid';
import {ProductFixture} from './helpers/fixture';

function form(page: Page) {
    return page.locator('.loki-form');
}

function fieldsetTitle(page: Page, label: string) {
    return form(page).locator('.fieldset-wrapper-title').filter({has: page.getByText(label, {exact: true})});
}

async function openProduct(page: Page, marker: string, id: string): Promise<void> {
    await gotoMenuLink(page, 'loki_catalog_product/index/index/');
    await waitForLokiGrid(page);
    await lokiSearch(page, marker);
    await lokiGrid(page).locator(`tr[data-item-id="${id}"] [data-action="edit"] a`).click();
    await expect(page).toHaveURL(new RegExp(`/loki_catalog_product/index/form/id/${id}/`));
    await waitForLokiForm(page);
}

test.describe('Loki product form baseline (not full native parity)', () => {
    let fixture: ProductFixture;
    let marker = '';
    let ids: string[] = [];

    test.beforeEach(async ({page}) => {
        fixture = new ProductFixture();
        marker = fixture.marker;
        fixture.setup();
        ids = fixture.seed(1);
        fixture.run('category', {id: ids[0], categoryId: fixture.categoryId});
        fixture.run('tier', {id: ids[0], qty: 2, price: 5});
        await adminLogin(page, marker, fixture.password);
    });

    test.afterEach(async ({}, testInfo) => {
        await fixture?.cleanup(testInfo);
    });

    test('the native form shows the seeded simple product and existing fieldsets', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        await expect(form(page).locator('input[data-name="product__name"]')).toHaveValue(`${marker} Product 1`);
        await expect(form(page).locator('input[data-name="product__sku"]')).toHaveValue(`${marker}-sku-1`);
        await expect(form(page).locator('input[data-name="product__price"]')).toHaveValue('10.00');
        await expect(form(page).locator('select[data-name="product__visibility"]')).toHaveValue('4');

        for (const label of ['Content', 'Search Engine Optimization', 'Advanced Pricing', 'Advanced Inventory']) {
            await expect(fieldsetTitle(page, label)).toHaveCount(1);
        }
    });

    test('"Save" posts product[...] to catalog/product/save and keeps the data without fields', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        await form(page).locator('input[data-name="product__name"]').fill(`${marker} Saved`);
        await form(page).locator('input[data-name="product__price"]').fill('42.50');
        await form(page).getByRole('button', {name: 'Save', exact: true}).click();

        await expect(page.getByText('You saved the product.')).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`/loki_catalog_product/index/form/id/${ids[0]}/`));
        const product = fixture.products()[ids[0]];
        expect(product.name).toBe(`${marker} Saved`);
        expect(product.price).toBe('42.50');
        expect(product.type).toBe('simple');
        expect(fixture.run<string[]>('categories', {id: ids[0]})).toEqual([fixture.categoryId]);
        expect(fixture.run<string[]>('tiers', {id: ids[0]})).toEqual(['2:5.00']);
        await page.reload();
        await waitForLokiForm(page);
        await expect(form(page).locator('input[data-name="product__name"]')).toHaveValue(`${marker} Saved`);
        await expect(form(page).locator('input[data-name="product__price"]')).toHaveValue('42.50');
    });

    test('"Save & Close" disables the product and returns to the Loki grid', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        await form(page).locator('label[data-name="product__status"]').click();
        await form(page).locator('.action-toggle').click();
        await form(page).getByText('Save & Close', {exact: true}).click();

        await expect(page.getByText('You saved the product.')).toBeVisible();
        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/index\//);
        expect(fixture.products()[ids[0]].status).toBe('2');
    });

    test('"Save & Duplicate" creates a copy via the core controller and opens it in the Loki form', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        await form(page).locator('.action-toggle').click();
        await form(page).getByText('Save & Duplicate', {exact: true}).click();

        await expect(page.getByText('You duplicated the product.')).toBeVisible();
        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/form\/id\/\d+\//);
        await waitForLokiForm(page);
        const products = fixture.products();
        expect(Object.keys(products)).toHaveLength(2);
        const duplicateId = Object.keys(products).find(id => id !== ids[0])!;
        expect(page.url()).toContain(`/id/${duplicateId}/`);
        expect(products[duplicateId].sku).not.toBe(products[ids[0]].sku);
        expect(products[duplicateId].price).toBe(products[ids[0]].price);
        expect(fixture.run<string[]>('categories', {id: duplicateId})).toEqual([fixture.categoryId]);
        expect(fixture.run<string[]>('tiers', {id: duplicateId})).toEqual(['2:5.00']);
    });

    test('a new product is created via "Add Product"', async ({page}) => {
        await gotoMenuLink(page, 'loki_catalog_product/index/index/');
        await waitForLokiGrid(page);
        await lokiGrid(page).getByRole('button', {name: 'Add Product'}).click();
        await waitForLokiForm(page);
        await form(page).locator('input[data-name="product__name"]').fill(`${marker} New`);
        await form(page).locator('input[data-name="product__sku"]').fill(`${marker}-new`);
        await form(page).locator('input[data-name="product__price"]').fill('12');
        await form(page).getByRole('button', {name: 'Save', exact: true}).click();

        await expect(page.getByText('You saved the product.')).toBeVisible();
        const product = Object.entries(fixture.products()).find(([, data]) => data.sku === `${marker}-new`);
        expect(product).toBeTruthy();
        expect(product![1].type).toBe('simple');
        expect(product![1].price).toBe('12.00');
        await expect(page).toHaveURL(new RegExp(`/loki_catalog_product/index/form/id/${product![0]}/`));
    });

    test('a virtual product is created through the type menu of "Add Product"', async ({page}) => {
        await gotoMenuLink(page, 'loki_catalog_product/index/index/');
        await waitForLokiGrid(page);
        await lokiGrid(page).getByRole('button', {name: 'Toggle other actions'}).click();
        await lokiGrid(page).locator('.dropdown-menu .item').filter({hasText: 'Virtual Product'}).click();
        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/form\/type\/virtual\//);
        await waitForLokiForm(page);
        await form(page).locator('input[data-name="product__name"]').fill(`${marker} Virtual`);
        await form(page).locator('input[data-name="product__sku"]').fill(`${marker}-virtual`);
        await form(page).locator('input[data-name="product__price"]').fill('7');
        await form(page).getByRole('button', {name: 'Save', exact: true}).click();

        await expect(page.getByText('You saved the product.')).toBeVisible();
        const product = Object.values(fixture.products()).find(data => data.sku === `${marker}-virtual`);
        expect(product?.type).toBe('virtual');
    });
});
