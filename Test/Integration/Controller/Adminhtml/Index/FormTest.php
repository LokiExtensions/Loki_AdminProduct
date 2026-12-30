<?php declare(strict_types=1);

namespace Loki\AdminProduct\Test\Integration\Controller\Adminhtml\Index;

use Loki\AdminProduct\Test\Fixture\CatalogProduct as ProductFixture;
use Loki\AdminProduct\Test\Fixture\CatalogCategory as CategoryFixture;
use Magento\Bundle\Test\Fixture\Product as BundleProductFixture;
use Magento\Catalog\Model\ProductFactory;
use Magento\Review\Test\Fixture\Review as ReviewFixture;
use Magento\TestFramework\Fixture\DataFixture;
use Magento\TestFramework\Fixture\DataFixtureStorageManager;
use Magento\TestFramework\Fixture\DbIsolation;
use Magento\TestFramework\TestCase\AbstractBackendController;

/**
 * @magentoAppArea adminhtml
 */
class FormTest extends AbstractBackendController
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->resource = 'Magento_Catalog::products';
        $this->uri = 'backend/loki_catalog_product/index/form';
    }

    #[DbIsolation(true)]
    #[DataFixture(CategoryFixture::class, as: 'category')]
    #[DataFixture(
        ProductFixture::class,
        ['name' => 'Loki Form Product', 'sku' => 'loki-form-product', 'category_ids' => ['$category.id$']],
        'product'
    )]
    public function testFormRendersTheSupportedPartsOfTheProductForm(): void
    {
        $product = DataFixtureStorageManager::getStorage()->get('product');
        $category = DataFixtureStorageManager::getStorage()->get('category');
        $this->dispatch($this->uri.'/id/'.$product->getId());

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = html_entity_decode((string)$this->getResponse()->getBody());
        $this->assertStringContainsString('LokiAdminUiFormComponent', $body);
        $this->assertStringContainsString('data-name="product__name"', $body);
        $this->assertStringContainsString('Loki Form Product', $body);
        $this->assertStringContainsString('Advanced Pricing', $body);
        $this->assertStringContainsString('/catalog/product/save/id/'.$product->getId().'/type/simple/', str_replace('\\/', '/', $body));
        $this->assertStringContainsString('"product__category_ids":["'.$category->getId().'"]', $body);
        $this->assertStringContainsString('"product__category_ids":"product[category_ids]"', $body);
        $this->assertStringContainsString('Open in Core Editor', $body);
        $this->assertStringContainsString('Save &amp; Duplicate', htmlspecialchars($body));
        $this->assertStringContainsString('x-data="CategorySelection"', $body);
        $this->assertStringContainsString('data-field-code="product__category_ids"', $body);
        $this->assertStringContainsString('x-data="LokiProductMedia"', $body);
        $this->assertStringContainsString('x-data="LokiProductTierPrices"', $body);
        $this->assertStringContainsString('x-data="LokiProductCustomOptions"', $body);
        $this->assertStringContainsString('x-data="LokiProductLinks"', $body);
        $this->assertStringContainsString('loki_catalog_product/link/search', str_replace('\\/', '/', $body));
        $this->assertStringContainsString('"value":"drop_down"', $body);
        $this->assertStringContainsString('"value":"32000","label":"ALL GROUPS"', $body);
        $this->assertStringContainsString('"value":"0","label":"All Websites"', $body);
        $this->assertStringContainsString('data-upload-url="', $body);
        $this->assertStringContainsString('catalog/product_gallery/upload', str_replace('\\/', '/', $body));
        $this->assertStringContainsString('Customizable Options', $body);
        $this->assertStringNotContainsString('data-name="product__price_qty"', $body);
    }

    #[DbIsolation(true)]
    #[DataFixture(ProductFixture::class, ['sku' => 'loki-form-virtual', 'type_id' => 'virtual'], 'product')]
    public function testVirtualProductsAreSupported(): void
    {
        $product = DataFixtureStorageManager::getStorage()->get('product');
        $this->dispatch($this->uri.'/id/'.$product->getId());

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $this->assertStringContainsString('loki-form-virtual', (string)$this->getResponse()->getBody());
    }

    public function testNewProductFormUsesTheDefaultAttributeSet(): void
    {
        $this->dispatch($this->uri.'/type/simple');

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = str_replace('\\/', '/', (string)$this->getResponse()->getBody());
        $this->assertStringContainsString('data-name="product__sku"', $body);
        $setId = $this->_objectManager->get(ProductFactory::class)->create()->getDefaultAttributeSetId();
        $this->assertStringContainsString('/catalog/product/save/type/simple/store/0/set/' . $setId . '/', $body);
    }

    public function testProductTypesOfOtherModulesRedirectToTheCoreForm(): void
    {
        $this->dispatch($this->uri.'/type/lokicustom');

        $this->assertRedirect($this->stringContains('catalog/product/new'));
    }

    #[DbIsolation(true)]
    #[DataFixture(ProductFixture::class, ['sku' => 'loki-form-configurable', 'type_id' => 'configurable'], 'product')]
    public function testConfigurableProductsGetTheirOwnEditorWithoutAPrice(): void
    {
        $product = DataFixtureStorageManager::getStorage()->get('product');
        $this->dispatch($this->uri.'/id/'.$product->getId());

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = html_entity_decode((string)$this->getResponse()->getBody());
        $this->assertStringContainsString('x-data="LokiProductConfigurable"', $body);
        $this->assertStringNotContainsString('data-name="product__price"', $body);
    }

    #[DbIsolation(true)]
    #[DataFixture(ProductFixture::class, ['sku' => 'loki-form-grouped', 'type_id' => 'grouped'], 'product')]
    public function testGroupedProductsGetTheirOwnEditor(): void
    {
        $product = DataFixtureStorageManager::getStorage()->get('product');
        $this->dispatch($this->uri.'/id/'.$product->getId());

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = html_entity_decode((string)$this->getResponse()->getBody());
        $this->assertStringContainsString('data-fieldset="product_grouped"', $body);
        $this->assertStringContainsString('data-with-quantity="1"', $body);
        $this->assertStringContainsString('"associated":"Products in the Group"', $body);
    }

    #[DbIsolation(true)]
    #[DataFixture(ProductFixture::class, ['sku' => 'loki-form-download', 'type_id' => 'downloadable'], 'product')]
    public function testDownloadableProductsGetTheirOwnEditor(): void
    {
        $product = DataFixtureStorageManager::getStorage()->get('product');
        $this->dispatch($this->uri.'/id/'.$product->getId());

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = html_entity_decode((string)$this->getResponse()->getBody());
        $this->assertStringContainsString('x-data="LokiProductDownloadable"', $body);
        $this->assertStringContainsString('downloadable_file/upload/type/links', str_replace('\\/', '/', $body));
    }

    #[DbIsolation(true)]
    #[DataFixture(BundleProductFixture::class, ['sku' => 'loki-form-bundle'], 'product')]
    public function testBundleProductsGetTheirOwnEditorAndADisabledPrice(): void
    {
        $product = DataFixtureStorageManager::getStorage()->get('product');
        $this->dispatch($this->uri.'/id/'.$product->getId());

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = html_entity_decode((string)$this->getResponse()->getBody());
        $this->assertStringContainsString('x-data="LokiProductBundle"', $body);
        $this->assertStringContainsString('data-disabled-by="product__price_type"', $body);
    }

    #[DbIsolation(true)]
    #[DataFixture(ProductFixture::class, ['sku' => 'loki-form-reviewed'], 'product')]
    #[DataFixture(ReviewFixture::class, ['entity_pk_value' => '$product.id$', 'title' => 'Loki review title'], 'review')]
    public function testTheReviewsOfAProductAreListedWithALinkToTheCoreEditor(): void
    {
        $product = DataFixtureStorageManager::getStorage()->get('product');
        $review = DataFixtureStorageManager::getStorage()->get('review');
        $this->dispatch($this->uri.'/id/'.$product->getId());

        $body = html_entity_decode((string)$this->getResponse()->getBody());
        $this->assertStringContainsString('data-review-id="'.$review->getId().'"', $body);
        $this->assertStringContainsString('Loki review title', $body);
        $this->assertStringContainsString('review/product/edit/id/'.$review->getId().'/', $body);
    }

    #[DbIsolation(true)]
    #[DataFixture(ProductFixture::class, ['sku' => 'loki-form-plain'], 'product')]
    public function testSimpleProductsHaveNoGroupedEditor(): void
    {
        $product = DataFixtureStorageManager::getStorage()->get('product');
        $this->dispatch($this->uri.'/id/'.$product->getId());

        $body = (string)$this->getResponse()->getBody();
        $this->assertStringNotContainsString('data-fieldset="product_grouped"', $body);
        $this->assertStringNotContainsString('x-data="LokiProductDownloadable"', $body);
        $this->assertStringNotContainsString('x-data="LokiProductBundle"', $body);
        $this->assertStringNotContainsString('x-data="LokiProductConfigurable"', $body);
    }

    public function testMissingProductRedirectsToTheGrid(): void
    {
        $this->dispatch($this->uri.'/id/999999');

        $this->assertRedirect($this->stringContains('loki_catalog_product/index/index'));
    }
}
