import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {lokiGrid, lokiSearch, waitForLokiForm, waitForLokiGrid} from './helpers/grid';
import {ProductFixture} from './helpers/fixture';

type OptionRow = {
    title: string;
    type: string;
    required: boolean;
    price: number | null;
    values: {title: string; price: number}[];
};

function form(page: Page) {
    return page.locator('.loki-form');
}

function options(page: Page) {
    return form(page).locator('[data-role="custom-option"]');
}

async function openProduct(page: Page, marker: string, id: string): Promise<void> {
    await gotoMenuLink(page, 'loki_catalog_product/index/index/');
    await waitForLokiGrid(page);
    await lokiSearch(page, marker);
    await lokiGrid(page).locator(`tr[data-item-id="${id}"] [data-action="edit"] a`).click();
    await expect(page).toHaveURL(new RegExp(`/loki_catalog_product/index/form/id/${id}/`));
    await waitForLokiForm(page);
    await form(page).getByText('Customizable Options', {exact: true}).click();
}

async function save(page: Page): Promise<void> {
    await form(page).getByRole('button', {name: 'Save', exact: true}).click();
    await expect(page.getByText('You saved the product.')).toBeVisible();
}

test.describe('Loki product form manages customizable options', () => {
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

    test('a text option and a drop-down option with values are added', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        await expect(options(page)).toHaveCount(0);

        await form(page).locator('[data-action="add-option"]').click();
        await options(page).first().locator('[data-role="option-title"]').fill('Engraving');
        await options(page).first().locator('[data-role="option-type"]').selectOption('field');
        await options(page).first().locator('[data-role="option-price"]').fill('2.5');

        await form(page).locator('[data-action="add-option"]').click();
        const second = options(page).nth(1);
        await second.locator('[data-role="option-title"]').fill('Color');
        await second.locator('[data-action="add-value"]').click();
        await second.locator('[data-action="add-value"]').click();
        await second.locator('[data-role="value-title"]').first().fill('Red');
        await second.locator('[data-role="value-price"]').first().fill('1');
        await second.locator('[data-role="value-title"]').nth(1).fill('Blue');
        await second.locator('[data-role="value-price"]').nth(1).fill('2');
        await second.locator('[data-role="option-required"]').uncheck();
        await save(page);

        expect(fixture.run<OptionRow[]>('optionrows', {id: ids[0]})).toEqual([
            {title: 'Engraving', type: 'field', required: true, price: 2.5, values: []},
            {
                title: 'Color',
                type: 'drop_down',
                required: false,
                price: null,
                values: [{title: 'Red', price: 1}, {title: 'Blue', price: 2}],
            },
        ]);
    });

    test('an option is changed, reordered and a value is deleted', async ({page}) => {
        fixture.run('option', {id: ids[0], title: 'Size', type: 'drop_down', values: ['S', 'M', 'L']});
        fixture.run('option', {id: ids[0], title: 'Note', type: 'area', price: 1});
        await openProduct(page, marker, ids[0]);
        await expect(options(page)).toHaveCount(2);

        await options(page).nth(1).locator('[data-action="move-option-up"]').click();
        await options(page).first().locator('[data-role="option-price"]').fill('4');
        await options(page).nth(1).locator('[data-role="option-title"]').fill('Sizes');
        await options(page).nth(1).locator('[data-action="remove-value"]').nth(1).click();
        await save(page);

        expect(fixture.run<OptionRow[]>('optionrows', {id: ids[0]})).toEqual([
            {title: 'Note', type: 'area', required: true, price: 4, values: []},
            {title: 'Sizes', type: 'drop_down', required: true, price: null, values: [
                {title: 'S', price: 1},
                {title: 'L', price: 3},
            ]},
        ]);
    });

    test('deleting the only option removes all options', async ({page}) => {
        fixture.run('option', {id: ids[0], title: 'Gift note', type: 'field', price: 1});
        await openProduct(page, marker, ids[0]);
        await options(page).first().locator('[data-action="remove-option"]').click();
        await expect(options(page)).toHaveCount(0);
        await save(page);

        expect(fixture.run<OptionRow[]>('optionrows', {id: ids[0]})).toEqual([]);
    });
});
