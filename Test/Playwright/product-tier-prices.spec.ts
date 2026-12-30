import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {lokiGrid, lokiSearch, waitForLokiForm, waitForLokiGrid} from './helpers/grid';
import {ProductFixture} from './helpers/fixture';

type Tier = {qty: number; price: string | null; percentage: number | null};

function form(page: Page) {
    return page.locator('.loki-form');
}

function rows(page: Page) {
    return form(page).locator('[data-role="tier-price-row"]');
}

async function openProduct(page: Page, marker: string, id: string): Promise<void> {
    await gotoMenuLink(page, 'loki_catalog_product/index/index/');
    await waitForLokiGrid(page);
    await lokiSearch(page, marker);
    await lokiGrid(page).locator(`tr[data-item-id="${id}"] [data-action="edit"] a`).click();
    await expect(page).toHaveURL(new RegExp(`/loki_catalog_product/index/form/id/${id}/`));
    await waitForLokiForm(page);
    await form(page).getByText('Customer Group Price', {exact: true}).click();
}

async function save(page: Page): Promise<void> {
    await form(page).getByRole('button', {name: 'Save', exact: true}).click();
    await expect(page.getByText('You saved the product.')).toBeVisible();
}

test.describe('Loki product form manages tier prices', () => {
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

    test('a fixed and a percentage tier price are added and saved', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        await expect(rows(page)).toHaveCount(0);

        await form(page).locator('[data-action="add-tier-price"]').click();
        await rows(page).first().locator('[data-role="qty"]').fill('5');
        await rows(page).first().locator('[data-role="price"]').fill('12.5');
        await form(page).locator('[data-action="add-tier-price"]').click();
        await rows(page).nth(1).locator('[data-role="qty"]').fill('10');
        await rows(page).nth(1).locator('[data-role="value-type"]').selectOption('percent');
        await rows(page).nth(1).locator('[data-role="percentage"]').fill('15');
        await save(page);

        expect(fixture.run<Tier[]>('tierrows', {id: ids[0]})).toEqual([
            {qty: 5, price: '12.50', percentage: null},
            {qty: 10, price: null, percentage: 15},
        ]);

        await page.reload();
        await waitForLokiForm(page);
        await form(page).getByText('Customer Group Price', {exact: true}).click();
        await expect(rows(page)).toHaveCount(2);
        await expect(rows(page).first().locator('[data-role="price"]')).toHaveValue('12.50');
        await expect(rows(page).nth(1).locator('[data-role="percentage"]')).toHaveValue('15.00');
    });

    test('an existing tier price is changed and another one is deleted', async ({page}) => {
        fixture.run('tier', {id: ids[0], qty: 3, price: 20});
        await openProduct(page, marker, ids[0]);
        await expect(rows(page)).toHaveCount(1);

        await rows(page).first().locator('[data-role="price"]').fill('18');
        await form(page).locator('[data-action="add-tier-price"]').click();
        await rows(page).nth(1).locator('[data-role="qty"]').fill('8');
        await rows(page).nth(1).locator('[data-role="price"]').fill('15');
        await save(page);

        expect(fixture.run<Tier[]>('tierrows', {id: ids[0]})).toEqual([
            {qty: 3, price: '18.00', percentage: null},
            {qty: 8, price: '15.00', percentage: null},
        ]);

        await page.reload();
        await waitForLokiForm(page);
        await form(page).getByText('Customer Group Price', {exact: true}).click();
        await rows(page).first().locator('[data-action="remove-tier-price"]').click();
        await expect(rows(page)).toHaveCount(1);
        await save(page);

        expect(fixture.run<Tier[]>('tierrows', {id: ids[0]})).toEqual([
            {qty: 8, price: '15.00', percentage: null},
        ]);
    });

    test('deleting the only tier price removes it', async ({page}) => {
        fixture.run('tier', {id: ids[0], qty: 4, price: 9});
        await openProduct(page, marker, ids[0]);
        await rows(page).first().locator('[data-action="remove-tier-price"]').click();
        await expect(rows(page)).toHaveCount(0);
        await save(page);

        expect(fixture.run<Tier[]>('tierrows', {id: ids[0]})).toEqual([]);
    });
});
