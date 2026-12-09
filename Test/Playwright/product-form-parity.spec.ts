import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {createMarker, lokiGrid, lokiSearch, resetBookmarks, waitForLokiForm, waitForLokiGrid} from './helpers/grid';
import {
    addTierPrice,
    assignCategory,
    cleanupProducts,
    getCategoryIds,
    getProducts,
    getTierPrices,
    seedProducts,
} from './helpers/product';

test.describe.configure({mode: 'serial'});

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

test.describe('Loki product form has parity with the core product_form', () => {
    let marker = '';
    let ids: string[] = [];

    test.beforeEach(async ({page}) => {
        marker = createMarker();
        resetBookmarks('product_listing');
        ids = seedProducts(marker, 1);
        assignCategory(ids[0], '3');
        addTierPrice(ids[0], 2, 5);
        await adminLogin(page);
    });

    test.afterEach(() => {
        cleanupProducts(marker);
        resetBookmarks('product_listing');
    });

    test('the form shows the product data and only the supported fieldsets', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        await expect(form(page).locator('input[data-name="product__name"]')).toHaveValue(`${marker} Product 1`);
        await expect(form(page).locator('input[data-name="product__sku"]')).toHaveValue(`${marker}-sku-1`);
        await expect(form(page).locator('input[data-name="product__price"]')).toHaveValue('10.00');
        await expect(form(page).locator('select[data-name="product__visibility"]')).toHaveValue('4');

        for (const label of ['Content', 'Search Engine Optimization', 'Advanced Pricing', 'Advanced Inventory']) {
            await expect(fieldsetTitle(page, label)).toHaveCount(1);
        }
        for (const label of ['Customizable Options', 'Configurations', 'Related Products', 'Downloadable Information']) {
            await expect(fieldsetTitle(page, label)).toHaveCount(0);
        }

        const coreLink = page.getByRole('button', {name: 'Open in Core Editor'});
        await expect(coreLink).toBeVisible();
        await coreLink.click();
        await expect(page).toHaveURL(new RegExp(`/catalog/product/edit/id/${ids[0]}/`));
    });

    test('"Save" posts product[...] to catalog/product/save and keeps the data without fields', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        await form(page).locator('input[data-name="product__name"]').fill(`${marker} Saved`);
        await form(page).locator('input[data-name="product__price"]').fill('42.50');
        await form(page).getByRole('button', {name: 'Save', exact: true}).click();

        await expect(page.getByText('You saved the product.')).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`/loki_catalog_product/index/form/id/${ids[0]}/`));
        const product = getProducts(marker)[ids[0]];
        expect(product.name).toBe(`${marker} Saved`);
        expect(product.price).toBe('42.50');
        expect(product.type).toBe('simple');
        expect(getCategoryIds(ids[0])).toEqual(['3']);
        expect(getTierPrices(ids[0])).toEqual(['2:5.00']);
    });

    test('"Save & Close" disables the product and returns to the Loki grid', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        await form(page).locator('label[data-name="product__status"]').click();
        await form(page).locator('.action-toggle').click();
        await form(page).getByText('Save & Close', {exact: true}).click();

        await expect(page.getByText('You saved the product.')).toBeVisible();
        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/index\//);
        expect(getProducts(marker)[ids[0]].status).toBe('2');
    });

    test('"Save & Duplicate" creates a copy via the core controller and opens it in the Loki form', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        await form(page).locator('.action-toggle').click();
        await form(page).getByText('Save & Duplicate', {exact: true}).click();

        await expect(page.getByText('You duplicated the product.')).toBeVisible();
        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/form\/id\/\d+\//);
        await waitForLokiForm(page);
        const products = getProducts(marker);
        expect(Object.keys(products)).toHaveLength(2);
        expect(page.url()).toContain(`/id/${Object.keys(products)[1]}/`);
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
        const product = Object.entries(getProducts(marker)).find(([, data]) => data.sku === `${marker}-new`);
        expect(product).toBeTruthy();
        expect(product![1].type).toBe('simple');
        expect(product![1].price).toBe('12.00');
        await expect(page).toHaveURL(new RegExp(`/loki_catalog_product/index/form/id/${product![0]}/`));
    });
});
