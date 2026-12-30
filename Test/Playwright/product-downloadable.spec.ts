import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {lokiGrid, waitForLokiForm, waitForLokiGrid} from './helpers/grid';
import {ProductFixture} from './helpers/fixture';

type Downloadable = {
    type: string;
    links: {
        title: string;
        price: number;
        downloads: number;
        linkType: string;
        sampleType: string;
        hasFile: boolean;
        hasSampleFile: boolean;
    }[];
    samples: {title: string; type: string; hasFile: boolean}[];
};

function form(page: Page) {
    return page.locator('.loki-form');
}

function text(name: string) {
    return {name, mimeType: 'text/plain', buffer: Buffer.from('downloadable content')};
}

async function save(page: Page): Promise<void> {
    await form(page).getByRole('button', {name: 'Save', exact: true}).click();
    await expect(page.getByText('You saved the product.')).toBeVisible();
}

test.describe('Loki product form edits downloadable products', () => {
    let fixture: ProductFixture;
    let marker = '';

    test.beforeEach(async ({page}) => {
        fixture = new ProductFixture();
        marker = fixture.marker;
        fixture.setup();
        await adminLogin(page, marker, fixture.password);
    });

    test.afterEach(async ({}, testInfo) => {
        await fixture?.cleanup(testInfo);
    });

    test('a downloadable product is created with a link, a sample and changed afterwards', async ({page}) => {
        await gotoMenuLink(page, 'loki_catalog_product/index/index/');
        await waitForLokiGrid(page);
        await lokiGrid(page).getByRole('button', {name: 'Toggle other actions'}).click();
        await lokiGrid(page).locator('.dropdown-menu .item').filter({hasText: 'Downloadable Product'}).click();
        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/form\/type\/downloadable\//);
        await waitForLokiForm(page);

        await form(page).locator('input[data-name="product__name"]').fill(`${marker} Download`);
        await form(page).locator('input[data-name="product__sku"]').fill(`${marker}-download`);
        await form(page).locator('input[data-name="product__price"]').fill('9');

        await form(page).locator('[data-action="add-downloadable-link"]').click();
        const link = form(page).locator('[data-role="downloadable-link"]').first();
        await link.locator('[data-role="link-title"]').fill('Manual');
        await link.locator('[data-role="link-price"]').fill('4');
        await link.locator('[data-role="link-unlimited"]').uncheck();
        await link.locator('[data-role="link-downloads"]').fill('5');
        await link.locator('[data-role="link-file"]').setInputFiles(text(`${marker}-manual.txt`));
        await expect(link.locator('[data-role="link-file-name"]')).toContainText(`${marker}-manual.txt`);
        await link.locator('[data-role="link-sample-type"]').selectOption('file');
        await link.locator('[data-role="link-sample-file"]').setInputFiles(text(`${marker}-preview.txt`));
        await expect(link.locator('[data-role="link-sample-file-name"]')).toContainText(`${marker}-preview.txt`);

        await form(page).locator('[data-action="add-downloadable-sample"]').click();
        const sample = form(page).locator('[data-role="downloadable-sample"]').first();
        await sample.locator('[data-role="sample-title"]').fill('Preview');
        await sample.locator('[data-role="sample-file"]').setInputFiles(text(`${marker}-sample.txt`));
        await expect(sample.locator('[data-role="sample-file-name"]')).toContainText(`${marker}-sample.txt`);
        await form(page).locator('[data-action="add-downloadable-sample"]').click();
        const second = form(page).locator('[data-role="downloadable-sample"]').nth(1);
        await second.locator('[data-role="sample-title"]').fill('Extract');
        await second.locator('[data-role="sample-file"]').setInputFiles(text(`${marker}-extract.txt`));
        await expect(second.locator('[data-role="sample-file-name"]')).toContainText(`${marker}-extract.txt`);
        await save(page);

        await expect(page).toHaveURL(/\/loki_catalog_product\/index\/form\/id\/\d+\//);
        expect(fixture.run<Downloadable>('downloadable', {sku: `${marker}-download`})).toEqual({
            type: 'downloadable',
            links: [{title: 'Manual', price: 4, downloads: 5, linkType: 'file', sampleType: 'file', hasFile: true, hasSampleFile: true}],
            samples: [{title: 'Preview', type: 'file', hasFile: true}, {title: 'Extract', type: 'file', hasFile: true}],
        });

        await expect(form(page).locator('[data-role="link-title"]')).toHaveValue('Manual');
        await form(page).locator('[data-role="link-title"]').fill('Guide');
        await form(page).locator('[data-action="remove-sample-row"]').first().click();
        await save(page);

        const changed = fixture.run<Downloadable>('downloadable', {sku: `${marker}-download`});
        expect(changed.links.map(item => item.title)).toEqual(['Guide']);
        expect(changed.links[0].hasFile).toBe(true);
        expect(changed.samples.map(item => item.title)).toEqual(['Extract']);
    });
});
