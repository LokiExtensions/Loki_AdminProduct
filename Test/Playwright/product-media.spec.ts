import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {lokiGrid, lokiSearch, waitForLokiForm, waitForLokiGrid} from './helpers/grid';
import {ProductFixture} from './helpers/fixture';

const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
);

type Media = {
    entries: {file: string; label: string; position: number; hidden: boolean}[];
    image: string;
    thumbnail: string;
};

function form(page: Page) {
    return page.locator('.loki-form');
}

function items(page: Page) {
    return form(page).locator('[data-role="product-media-item"]');
}

async function openProduct(page: Page, marker: string, id: string): Promise<void> {
    await gotoMenuLink(page, 'loki_catalog_product/index/index/');
    await waitForLokiGrid(page);
    await lokiSearch(page, marker);
    await lokiGrid(page).locator(`tr[data-item-id="${id}"] [data-action="edit"] a`).click();
    await expect(page).toHaveURL(new RegExp(`/loki_catalog_product/index/form/id/${id}/`));
    await waitForLokiForm(page);
}

async function upload(page: Page, name: string): Promise<void> {
    const before = await items(page).count();
    await form(page).locator('[data-role="product-media-upload"]').setInputFiles({name, mimeType: 'image/png', buffer: png});
    await expect(items(page)).toHaveCount(before + 1);
}

async function save(page: Page): Promise<void> {
    await form(page).getByRole('button', {name: 'Save', exact: true}).click();
    await expect(page.getByText('You saved the product.')).toBeVisible();
}

test.describe('Loki product form manages images', () => {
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

    test('uploaded images are saved with their alt text and roles', async ({page}) => {
        await openProduct(page, marker, ids[0]);
        await upload(page, 'first.png');
        await items(page).first().locator('[data-role="label"]').fill('First alt');
        await upload(page, 'second.png');
        await items(page).nth(1).locator('[data-role="label"]').fill('Second alt');
        await expect(items(page).first().locator('[data-role="role-image"]')).toBeChecked();
        await save(page);

        const media = fixture.run<Media>('media', {id: ids[0]});
        expect(media.entries.map(entry => entry.label)).toEqual(['First alt', 'Second alt']);
        expect(media.entries[0].file).toBe(media.image);
        expect(media.entries[0].file).toBe(media.thumbnail);

        await page.reload();
        await waitForLokiForm(page);
        await expect(items(page)).toHaveCount(2);
        await expect(items(page).first().locator('[data-role="label"]')).toHaveValue('First alt');
    });

    test('images can be reordered, hidden and given another role', async ({page}) => {
        fixture.run('image', {id: ids[0], label: 'One'});
        fixture.run('image', {id: ids[0], label: 'Two'});
        await openProduct(page, marker, ids[0]);
        await expect(items(page)).toHaveCount(2);

        await items(page).nth(1).locator('[data-action="move-up"]').click();
        await items(page).first().locator('[data-role="hidden"]').check();
        await items(page).first().locator('[data-role="role-image"]').check();
        await save(page);

        const media = fixture.run<Media>('media', {id: ids[0]});
        expect(media.entries.map(entry => entry.label)).toEqual(['Two', 'One']);
        expect(media.entries.map(entry => entry.hidden)).toEqual([true, false]);
        expect(media.image).toBe(media.entries[0].file);
        expect(media.thumbnail).toBe(media.entries[1].file);
    });

    test('a deleted image is removed and the others are kept', async ({page}) => {
        fixture.run('image', {id: ids[0], label: 'Keep'});
        fixture.run('image', {id: ids[0], label: 'Drop'});
        await openProduct(page, marker, ids[0]);

        await items(page).nth(1).locator('[data-action="remove"]').click();
        await expect(items(page)).toHaveCount(1);
        await save(page);

        const media = fixture.run<Media>('media', {id: ids[0]});
        expect(media.entries.map(entry => entry.label)).toEqual(['Keep']);
    });

    test('an invalid upload is rejected and keeps the existing images', async ({page}) => {
        fixture.run('image', {id: ids[0], label: 'Existing'});
        await openProduct(page, marker, ids[0]);

        await form(page).locator('[data-role="product-media-upload"]').setInputFiles({
            name: 'not-an-image.png',
            mimeType: 'image/png',
            buffer: Buffer.from('this is not an image'),
        });
        await expect(form(page).locator('[data-role="product-media-error"]')).toBeVisible();
        await expect(items(page)).toHaveCount(1);
        await save(page);

        expect(fixture.run<Media>('media', {id: ids[0]}).entries.map(entry => entry.label)).toEqual(['Existing']);
    });
});
