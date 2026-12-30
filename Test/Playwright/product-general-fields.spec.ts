import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {lokiGrid, lokiSearch, waitForLokiForm, waitForLokiGrid} from './helpers/grid';
import {ProductFixture} from './helpers/fixture';

type Details = {
    urlKey: string;
    metaTitle: string;
    specialPrice: number | null;
    qty: number;
    inStock: boolean;
    backorders: number;
    websites: number;
    attributeSet: string;
};

function form(page: Page) {
    return page.locator('.loki-form');
}

async function openProduct(page: Page, marker: string, id: string): Promise<void> {
    await gotoMenuLink(page, 'loki_catalog_product/index/index/');
    await waitForLokiGrid(page);
    await lokiSearch(page, marker);
    await lokiGrid(page).locator(`tr[data-item-id="${id}"] [data-action="edit"] a`).click();
    await expect(page).toHaveURL(new RegExp(`/loki_catalog_product/index/form/id/${id}/`));
    await waitForLokiForm(page);
}

async function save(page: Page): Promise<void> {
    await form(page).getByRole('button', {name: 'Save', exact: true}).click();
    await expect(page.getByText('You saved the product.')).toBeVisible();
}

async function openFieldset(page: Page, title: string): Promise<void> {
    await form(page).getByText(title, {exact: true}).first().click();
}

test.describe('Loki product form edits the general fields', () => {
    let fixture: ProductFixture;
    let marker = '';
    let ids: string[] = [];

    test.beforeEach(async ({page}) => {
        fixture = new ProductFixture();
        marker = fixture.marker;
        fixture.setup();
        ids = fixture.seed(1);
        await adminLogin(page, marker, fixture.password);
    });

    test.afterEach(async ({}, testInfo) => {
        await fixture?.cleanup(testInfo);
    });

    test('SEO, special price and inventory values are saved and shown again', async ({page}) => {
        await openProduct(page, marker, ids[0]);

        await openFieldset(page, 'Search Engine Optimization');
        await form(page).locator('input[data-name="product__url_key"]').fill(`${marker}-seo-key`);
        await form(page).locator('input[data-name="product__meta_title"]').fill('Meta title');
        await openFieldset(page, 'Advanced Pricing');
        await form(page).locator('input[data-name="product__special_price"]').fill('7.5');
        await form(page).locator('input[data-name="product__quantity_and_stock_status__qty"]').fill('42');
        await save(page);

        const saved = fixture.run<Details>('details', {id: ids[0]});
        expect(saved).toMatchObject({
            urlKey: `${marker}-seo-key`,
            metaTitle: 'Meta title',
            specialPrice: 7.5,
            qty: 42,
            inStock: true,
        });

        await page.reload();
        await waitForLokiForm(page);
        await openFieldset(page, 'Search Engine Optimization');
        await expect(form(page).locator('input[data-name="product__url_key"]')).toHaveValue(`${marker}-seo-key`);
        await expect(form(page).locator('input[data-name="product__meta_title"]')).toHaveValue('Meta title');
        await openFieldset(page, 'Advanced Pricing');
        await expect(form(page).locator('input[data-name="product__special_price"]')).toHaveValue('7.50');
    });

    test('the website assignment is removed and added again', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        await openFieldset(page, 'Product in Websites');
        const website = form(page).getByRole('checkbox', {name: 'Main Website', exact: true});
        await expect(website).toBeChecked();
        await form(page).locator('label[data-name="product__website_ids__1"]').first().click();
        await expect(website).not.toBeChecked();
        await save(page);
        expect(fixture.run<Details>('details', {id: ids[0]}).websites).toBe(0);

        await page.reload();
        await waitForLokiForm(page);
        await openFieldset(page, 'Product in Websites');
        await expect(form(page).getByRole('checkbox', {name: 'Main Website', exact: true})).not.toBeChecked();
        await form(page).locator('label[data-name="product__website_ids__1"]').first().click();
        await expect(form(page).getByRole('checkbox', {name: 'Main Website', exact: true})).toBeChecked();
        await save(page);
        expect(fixture.run<Details>('details', {id: ids[0]}).websites).toBe(1);
    });

    test('the attribute set of a product is changed', async ({page}) => {
        const second = fixture.run<{id: string; name: string}>('attributeset');
        await openProduct(page, marker, ids[0]);
        await form(page).locator('select[data-name="product__attribute_set_id"]').selectOption(second.id);
        await save(page);

        expect(fixture.run<Details>('details', {id: ids[0]}).attributeSet).toBe(second.name);
        await page.reload();
        await waitForLokiForm(page);
        await expect(form(page).locator('select[data-name="product__attribute_set_id"]')).toHaveValue(second.id);
    });

    test('a new product is created in the chosen attribute set', async ({page}) => {
        const second = fixture.run<{id: string; name: string}>('attributeset');
        await gotoMenuLink(page, 'loki_catalog_product/index/index/');
        await waitForLokiGrid(page);
        await lokiGrid(page).getByRole('button', {name: 'Add Product'}).click();
        await waitForLokiForm(page);
        await form(page).locator('select[data-name="product__attribute_set_id"]').selectOption(second.id);
        await form(page).locator('input[data-name="product__name"]').fill(`${marker} Set`);
        await form(page).locator('input[data-name="product__sku"]').fill(`${marker}-set`);
        await form(page).locator('input[data-name="product__price"]').fill('5');
        await save(page);

        const product = Object.entries(fixture.products()).find(([, data]) => data.sku === `${marker}-set`);
        expect(product).toBeTruthy();
        expect(fixture.run<Details>('details', {id: product![0]}).attributeSet).toBe(second.name);
    });
});
