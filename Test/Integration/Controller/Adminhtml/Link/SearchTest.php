<?php declare(strict_types=1);

namespace Loki\AdminProduct\Test\Integration\Controller\Adminhtml\Link;

use Loki\AdminProduct\Test\Fixture\CatalogProduct as ProductFixture;
use Magento\TestFramework\Fixture\DataFixture;
use Magento\TestFramework\Fixture\DataFixtureStorageManager;
use Magento\TestFramework\Fixture\DbIsolation;
use Magento\TestFramework\TestCase\AbstractBackendController;

/**
 * @magentoAppArea adminhtml
 */
class SearchTest extends AbstractBackendController
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->resource = 'Magento_Catalog::products';
        $this->uri = 'backend/loki_catalog_product/link/search';
    }

    #[DbIsolation(true)]
    #[DataFixture(ProductFixture::class, ['name' => 'Linkable Zebra', 'sku' => 'loki-link-zebra'], 'zebra')]
    #[DataFixture(ProductFixture::class, ['name' => 'Linkable Giraffe', 'sku' => 'loki-link-giraffe'], 'giraffe')]
    public function testProductsAreFoundByNameOrSku(): void
    {
        $this->getRequest()->setParam('q', 'Zebra');
        $this->dispatch($this->uri);
        $byName = json_decode((string)$this->getResponse()->getBody(), true);
        $this->assertSame(['loki-link-zebra'], array_column($byName, 'sku'));

        $this->getRequest()->setParam('q', 'loki-link-giraffe');
        $this->dispatch($this->uri);
        $bySku = json_decode((string)$this->getResponse()->getBody(), true);
        $this->assertSame(['Linkable Giraffe'], array_column($bySku, 'name'));
    }

    #[DbIsolation(true)]
    #[DataFixture(ProductFixture::class, ['name' => 'Linkable Zebra', 'sku' => 'loki-link-zebra'], 'zebra')]
    #[DataFixture(
        ProductFixture::class,
        ['name' => 'Linkable Virtual', 'sku' => 'loki-link-virtual', 'type_id' => 'virtual'],
        'virtual'
    )]
    public function testResultsCanBeLimitedToProductTypes(): void
    {
        $this->getRequest()->setParam('q', 'loki-link');
        $this->getRequest()->setParam('types', ['virtual', 'bad type!']);
        $this->dispatch($this->uri);

        $found = json_decode((string)$this->getResponse()->getBody(), true);
        $this->assertSame(['loki-link-virtual'], array_column($found, 'sku'));
    }

    #[DbIsolation(true)]
    #[DataFixture(ProductFixture::class, ['name' => 'Linkable Zebra', 'sku' => 'loki-link-zebra'], 'zebra')]
    public function testTheCurrentProductIsExcluded(): void
    {
        $zebra = DataFixtureStorageManager::getStorage()->get('zebra');
        $this->getRequest()->setParam('q', 'Zebra');
        $this->getRequest()->setParam('exclude', (string)$zebra->getId());
        $this->dispatch($this->uri);

        $this->assertSame([], json_decode((string)$this->getResponse()->getBody(), true));
    }

    #[DbIsolation(true)]
    #[DataFixture(ProductFixture::class, ['name' => 'Linkable Zebra', 'sku' => 'loki-link-zebra'], 'zebra')]
    public function testWildcardsAreNotInterpreted(): void
    {
        $this->getRequest()->setParam('q', 'Z%bra');
        $this->dispatch($this->uri);

        $this->assertSame([], json_decode((string)$this->getResponse()->getBody(), true));
    }

    public function testTooShortKeywordsReturnNothing(): void
    {
        $this->getRequest()->setParam('q', 'a');
        $this->dispatch($this->uri);

        $this->assertSame([], json_decode((string)$this->getResponse()->getBody(), true));
    }
}
