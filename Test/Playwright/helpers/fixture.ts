import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {magento} from './admin';
import type {TestInfo} from '@playwright/test';

export type ProductData = {sku: string; type: string; name: string; price: string; status: string; createdAt: string};
type ProductIdentity = {id: string; sku: string; createdAt: string};

export class ProductFixture {
    readonly marker = `lokiqa${randomBytes(12).toString('hex')}`;
    readonly password = `${randomBytes(24).toString('base64url')}!aA9`;
    categoryId = '';
    userId = '';
    private readonly trackedProducts = new Map<string, ProductIdentity>();

    constructor(private readonly execute: typeof magento = magento) {}

    run<T = void>(action: string, data: Record<string, unknown> = {}): T {
        const source = readFileSync(`${__dirname}/fixture.php`, 'utf8').replace(/^<\?php\s*/, '');
        const output = this.execute(JSON.stringify({
            ...data,
            action,
            marker: this.marker,
            trackedProducts: [...this.trackedProducts.values()],
        }), 'php', '-r', source);
        const line = output.split('\n').find(line => line.startsWith('LOKI_FIXTURE_RESULT='));
        if (!line) {
            throw new Error(`Fixture ${action} did not return a result`);
        }
        return JSON.parse(line.slice('LOKI_FIXTURE_RESULT='.length)) as T;
    }

    setup(): void {
        const result = this.run<{categoryId: string; userId: string}>('setup', {password: this.password});
        this.categoryId = result.categoryId;
        this.userId = result.userId;
    }

    seed(count: number, type = 'simple', suffix = ''): string[] {
        const products = this.run<ProductIdentity[]>('seed', {count, type, suffix});
        for (const product of products) {
            this.trackedProducts.set(product.id, product);
        }
        return products.map(product => product.id);
    }

    products(): Record<string, ProductData> {
        const products = this.run<Record<string, ProductData>>('products');
        for (const [id, product] of Object.entries(products)) {
            if (!this.trackedProducts.has(id)) {
                this.trackedProducts.set(id, {id, sku: product.sku, createdAt: product.createdAt});
            }
        }
        return products;
    }

    trackProduct(id: string): void {
        const product = this.run<ProductIdentity>('track', {id});
        this.trackedProducts.set(product.id, product);
    }

    async cleanup(testInfo: TestInfo): Promise<void> {
        let failures: string[];
        try {
            failures = this.run<string[]>('cleanup');
        } catch (error) {
            failures = [error instanceof Error ? error.message : String(error)];
        }
        if (failures.length === 0) {
            return;
        }
        const details = failures.join('\n');
        testInfo.annotations.push({type: 'fixture-cleanup-failed', description: details});
        try {
            await testInfo.attach('fixture-cleanup-errors', {body: details, contentType: 'text/plain'});
        } catch (error) {
            console.error('Could not attach fixture cleanup errors:', error);
        }
        if (testInfo.errors.length === 0 && testInfo.status !== 'failed' && testInfo.status !== 'timedOut') {
            throw new Error(`Fixture cleanup failed:\n${details}`);
        }
        console.error(`Fixture cleanup failed after the original test/setup error:\n${details}`);
    }
}
