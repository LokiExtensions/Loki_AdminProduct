import {expect, test} from '@playwright/test';
import type {TestInfo} from '@playwright/test';
import {ProductFixture} from './helpers/fixture';

function teardownInfo(errors: TestInfo['errors'] = []) {
    const attachments: string[] = [];
    const info = {
        errors,
        status: errors.length ? 'failed' : 'passed',
        annotations: [],
        attach: async (name: string) => { attachments.push(name); },
    } as unknown as TestInfo;
    return {info, attachments};
}

test.describe('Browser fixture safety (no browser or Magento connection)', () => {
    test('cleanup errors preserve an existing setup failure and remain visible', async () => {
        const original = new Error('Original setup failure');
        const fixture = new ProductFixture(input => {
            const request = JSON.parse(input);
            if (request.action === 'setup') {
                throw original;
            }
            return 'LOKI_FIXTURE_RESULT=["Product deletion failed","Category deletion failed"]';
        });
        expect(() => fixture.setup()).toThrow(original);
        const {info, attachments} = teardownInfo([{message: original.message}]);
        await expect(fixture.cleanup(info)).resolves.toBeUndefined();
        expect(info.errors).toEqual([{message: original.message}]);
        expect(info.annotations).toEqual([{
            type: 'fixture-cleanup-failed',
            description: 'Product deletion failed\nCategory deletion failed',
        }]);
        expect(attachments).toEqual(['fixture-cleanup-errors']);
    });

    test('cleanup command failures fail an otherwise passing test', async () => {
        const fixture = new ProductFixture(() => { throw new Error('PHP unavailable'); });
        const {info} = teardownInfo();
        await expect(fixture.cleanup(info)).rejects.toThrow('Fixture cleanup failed:\nPHP unavailable');
        expect(info.annotations[0].description).toBe('PHP unavailable');
    });

    test('cleanup command and attachment failures do not replace a failed test', async () => {
        const fixture = new ProductFixture(() => { throw new Error('PHP unavailable'); });
        const {info} = teardownInfo([{message: 'Original assertion failure'}]);
        info.attach = async () => { throw new Error('Attachment unavailable'); };
        await expect(fixture.cleanup(info)).resolves.toBeUndefined();
        expect(info.errors).toEqual([{message: 'Original assertion failure'}]);
        expect(info.annotations[0].description).toBe('PHP unavailable');
    });

    test('seed and browser-created product identities survive later SKU changes', async () => {
        const requests: {trackedProducts: {id: string; sku: string; createdAt: string}[]}[] = [];
        const createdAt = '2026-12-29 12:00:00';
        const fixture = new ProductFixture(input => {
            const request = JSON.parse(input);
            requests.push(request);
            if (request.action === 'seed') {
                return `LOKI_FIXTURE_RESULT=${JSON.stringify([
                    {id: '123', sku: `${request.marker}-sku-1`, createdAt},
                ])}`;
            }
            if (request.action === 'products') {
                return `LOKI_FIXTURE_RESULT=${JSON.stringify({
                    '123': {sku: 'renamed-product', createdAt},
                    '124': {sku: `${request.marker}-new`, createdAt},
                })}`;
            }
            return 'LOKI_FIXTURE_RESULT=[]';
        });
        expect(fixture.seed(1)).toEqual(['123']);
        fixture.products();
        const {info} = teardownInfo();
        await fixture.cleanup(info);
        expect(requests[2].trackedProducts).toEqual([
            {id: '123', sku: `${fixture.marker}-sku-1`, createdAt},
            {id: '124', sku: `${fixture.marker}-new`, createdAt},
        ]);
    });

    test('successful cleanup adds no errors or annotations', async () => {
        const fixture = new ProductFixture(() => 'LOKI_FIXTURE_RESULT=[]');
        const {info, attachments} = teardownInfo();
        await fixture.cleanup(info);
        expect(info.annotations).toEqual([]);
        expect(attachments).toEqual([]);
    });
});
