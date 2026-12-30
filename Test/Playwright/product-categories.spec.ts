import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {lokiGrid, lokiSearch, waitForLokiForm, waitForLokiGrid} from './helpers/grid';
import {ProductFixture} from './helpers/fixture';

function form(page: Page) {
    return page.locator('.loki-form');
}

function categoryBox(page: Page) {
    return form(page).locator('#category-selection-box');
}

async function openProduct(page: Page, marker: string, id: string): Promise<void> {
    await gotoMenuLink(page, 'loki_catalog_product/index/index/');
    await waitForLokiGrid(page);
    await lokiSearch(page, marker);
    await lokiGrid(page).locator(`tr[data-item-id="${id}"] [data-action="edit"] a`).click();
    await expect(page).toHaveURL(new RegExp(`/loki_catalog_product/index/form/id/${id}/`));
    await waitForLokiForm(page);
}

async function toggleCategory(page: Page, label: string): Promise<void> {
    await categoryBox(page).locator('[data-role="advanced-select"]').click();
    const item = categoryBox(page).locator('.action-menu-item').filter({hasText: label}).first();
    if (!await item.isVisible()) {
        await categoryBox(page).locator('.admin__action-multiselect-dropdown').first().click();
    }
    await categoryBox(page).locator('.action-menu-item').filter({hasText: label}).first().click();
    await categoryBox(page).getByRole('button', {name: 'Done'}).click();
}

async function save(page: Page): Promise<void> {
    await form(page).getByRole('button', {name: 'Save', exact: true}).click();
    await expect(page.getByText('You saved the product.')).toBeVisible();
}

test.describe('Loki product form manages categories', () => {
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

    test('an assigned category is shown as selected', async ({page}) => {
        fixture.run('category', {id: ids[0], categoryId: fixture.categoryId});
        await openProduct(page, marker, ids[0]);

        await expect(categoryBox(page).locator('[data-role="advanced-select"]')).toContainText(marker);
    });

    test('a category is assigned by selecting it in the tree and saving', async ({page}) => {
        expect(fixture.run<string[]>('categories', {id: ids[0]})).toEqual([]);
        await openProduct(page, marker, ids[0]);
        await toggleCategory(page, marker);
        await save(page);

        expect(fixture.run<string[]>('categories', {id: ids[0]})).toEqual([fixture.categoryId]);
        await page.reload();
        await waitForLokiForm(page);
        await expect(categoryBox(page).locator('[data-role="advanced-select"]')).toContainText(marker);
    });

    test('deselecting the only category and saving removes the assignment', async ({page}) => {
        fixture.run('category', {id: ids[0], categoryId: fixture.categoryId});
        await openProduct(page, marker, ids[0]);
        await toggleCategory(page, marker);
        await save(page);

        expect(fixture.run<string[]>('categories', {id: ids[0]})).toEqual([]);
    });
});
