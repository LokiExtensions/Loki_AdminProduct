<?php declare(strict_types=1);

namespace Loki\AdminProduct\Test\Integration\Controller\Adminhtml\Index;

use Magento\TestFramework\TestCase\AbstractBackendController;

/**
 * @magentoAppArea adminhtml
 */
class IndexTest extends AbstractBackendController
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->resource = 'Magento_Catalog::products';
        $this->uri = 'backend/loki_catalog_product/index/index';
    }

    public function testGridRendersTheCoreProductListing(): void
    {
        $this->dispatch($this->uri);

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = (string)$this->getResponse()->getBody();
        $this->assertStringContainsString('name="namespace" value="product_listing"', $body);
        $this->assertStringContainsString('Change status', $body);
        $this->assertStringContainsString('catalog/product/massStatus', $body);
        $this->assertStringContainsString('catalog/product/massDelete', $body);
        $this->assertStringContainsString('Add Product', $body);
        $this->assertStringContainsString('loki_catalog_product/index/form/type/simple/', $body);
        foreach (['virtual', 'downloadable', 'bundle', 'grouped', 'configurable'] as $type) {
            $this->assertStringContainsString('loki_catalog_product/index/form/type/'.$type.'/', $body);
        }
    }
}
