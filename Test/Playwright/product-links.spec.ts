import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {lokiGrid, lokiSearch, waitForLokiForm, waitForLokiGrid} from './helpers/grid';
import {ProductFixture} from './helpers/fixture';

type Links = {related: string[]; upsell: string[]; crosssell: string[]};

function form(page: Page) {
    return page.locator('.loki-form');
}

function section(page: Page, type: string) {
    return form(page).locator(`[data-link-type="${type}"]`);
}

async function openProduct(page: Page, marker: string, id: string): Promise<void> {
    await gotoMenuLink(page, 'loki_catalog_product/index/index/');
    await waitForLokiGrid(page);
    await lokiSearch(page, marker);
    await lokiGrid(page).locator(`tr[data-item-id="${id}"] [data-action="edit"] a`).click();
    await expect(page).toHaveURL(new RegExp(`/loki_catalog_product/index/form/id/${id}/`));
    await waitForLokiForm(page);
    await form(page).getByText('Related Products, Up-Sells, and Cross-Sells', {exact: true}).click();
}

async function save(page: Page): Promise<void> {
    await form(page).getByRole('button', {name: 'Save', exact: true}).click();
    await expect(page.getByText('You saved the product.')).toBeVisible();
}

test.describe('Loki product form manages product links', () => {
    let fixture: ProductFixture;
    let marker = '';
    let ids: string[] = [];

    test.beforeEach(async ({page}) => {
        fixture = new ProductFixture();
        marker = fixture.marker;
        fixture.setup();
        ids = fixture.seed(3);
        await adminLogin(page, marker, fixture.password);
    });

    test.afterEach(async ({}, testInfo) => {
        await fixture?.cleanup(testInfo);
    });

    test('products are found, linked once per type and saved', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        const related = section(page, 'related');
        await related.locator('[data-role="link-search"]').fill(`${marker}-sku-2`);
        await expect(related.locator('[data-role="link-result"]')).toHaveCount(1);
        await related.locator('[data-action="add-link"]').click();
        await expect(related.locator('[data-action="add-link"]')).toBeDisabled();
        await expect(related.locator('[data-role="linked-product"]')).toHaveCount(1);

        const upsell = section(page, 'upsell');
        await upsell.locator('[data-role="link-search"]').fill(marker);
        await expect(upsell.locator('[data-role="link-result"]')).toHaveCount(2);
        await expect(upsell.locator(`[data-role="link-result"][data-sku="${marker}-sku-1"]`)).toHaveCount(0);
        await upsell.locator(`[data-role="link-result"][data-sku="${marker}-sku-3"] [data-action="add-link"]`).click();
        await upsell.locator(`[data-role="link-result"][data-sku="${marker}-sku-2"] [data-action="add-link"]`).click();
        await upsell.locator('[data-role="linked-product"]').nth(1).locator('[data-action="move-link-up"]').click();
        await save(page);

        expect(fixture.run<Links>('links', {id: ids[0]})).toEqual({
            related: [`${marker}-sku-2`],
            upsell: [`${marker}-sku-2`, `${marker}-sku-3`],
            crosssell: [],
        });
    });

    test('a link is removed and the other links are kept', async ({page}) => {
        fixture.run('link', {id: ids[0], targetId: ids[1], type: 'related'});
        fixture.run('link', {id: ids[0], targetId: ids[2], type: 'related'});
        fixture.run('link', {id: ids[0], targetId: ids[1], type: 'crosssell'});
        await openProduct(page, marker, ids[0]);
        await expect(section(page, 'related').locator('[data-role="linked-product"]')).toHaveCount(2);

        await section(page, 'related').locator(`[data-sku="${marker}-sku-2"] [data-action="remove-link"]`).click();
        await save(page);

        expect(fixture.run<Links>('links', {id: ids[0]})).toEqual({
            related: [`${marker}-sku-3`],
            upsell: [],
            crosssell: [`${marker}-sku-2`],
        });
    });

    test('removing the last link of a type clears it', async ({page}) => {
        fixture.run('link', {id: ids[0], targetId: ids[1], type: 'upsell'});
        await openProduct(page, marker, ids[0]);
        await section(page, 'upsell').locator('[data-action="remove-link"]').click();
        await save(page);

        expect(fixture.run<Links>('links', {id: ids[0]})).toEqual({related: [], upsell: [], crosssell: []});
    });
});
