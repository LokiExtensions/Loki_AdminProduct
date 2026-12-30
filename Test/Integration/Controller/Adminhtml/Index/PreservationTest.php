<?php
declare(strict_types=1);

namespace Loki\AdminProduct\Test\Integration\Controller\Adminhtml\Index;

use Loki\AdminComponents\UiComponent\FormDefinitionProvider;
use Loki\AdminComponents\UiComponent\ListingLoader;
use Loki\AdminProduct\Test\Fixture\PreservedProduct;
use Magento\Catalog\Api\ProductRepositoryInterface;
use Magento\Catalog\Controller\Adminhtml\Product\Builder;
use Magento\Catalog\Model\Product;
use Magento\Catalog\Model\ResourceModel\Product as ProductResource;
use Magento\Framework\Data\Form\FormKey;
use Magento\Framework\DataObject;
use Magento\Framework\Acl\Builder as AclBuilder;
use Magento\TestFramework\Fixture\AppArea;
use Magento\TestFramework\Fixture\DataFixture;
use Magento\TestFramework\Fixture\DataFixtureStorageManager;
use Magento\TestFramework\Fixture\DbIsolation;
use Magento\TestFramework\TestCase\AbstractBackendController;

#[AppArea('adminhtml')]
class PreservationTest extends AbstractBackendController
{
    private ?FormDefinitionProvider $provider = null;

    protected function setUp(): void
    {
        parent::setUp();
        $this->resource = 'Magento_Catalog::products';
        $this->uri = 'backend/loki_catalog_product/index/form';
    }

    #[DbIsolation(false)]
    #[DataFixture(PreservedProduct::class, as: 'catalog')]
    public function testOpeningLokiFormDoesNotMutatePersistedProductData(): void
    {
        $fixture = $this->fixture();
        $before = $this->snapshot($fixture);
        $this->assertSeeded($before);

        $this->dispatch($this->uri . '/id/' . $fixture->getData('product')->getId());

        self::assertSame(200, $this->getResponse()->getHttpResponseCode());
        self::assertSame($before, $this->snapshot($fixture));
    }

    #[DbIsolation(false)]
    #[DataFixture(PreservedProduct::class, as: 'catalog')]
    public function testDefaultNameSavePreservesOmittedAssociationsAndStoreOverrides(): void
    {
        $fixture = $this->fixture();
        $before = $this->snapshot($fixture);
        $this->assertSeeded($before);

        $this->saveName($fixture, 0, 'Changed default name');

        $after = $this->snapshot($fixture);
        self::assertSame('Changed default name', $after['default_name']);
        $before['default_name'] = 'Changed default name';
        self::assertSame($before, $after);
    }

    #[DbIsolation(false)]
    #[DataFixture(PreservedProduct::class, as: 'catalog')]
    public function testStoreNameSavePreservesDefaultSiblingAndOmittedAssociations(): void
    {
        $fixture = $this->fixture();
        $before = $this->snapshot($fixture);
        $this->assertSeeded($before);

        $this->saveName($fixture, (int)$fixture->getData('store')->getId(), 'Changed local name');

        $after = $this->snapshot($fixture);
        self::assertSame('Changed local name', $after['local_name']);
        $before['local_name'] = 'Changed local name';
        self::assertSame($before, $after);
    }

    #[DbIsolation(false)]
    #[DataFixture(PreservedProduct::class, as: 'catalog')]
    public function testUseDefaultRemovesOverrideAndFollowsLaterDefaultChanges(): void
    {
        $fixture = $this->fixture();
        $before = $this->snapshot($fixture);
        $this->assertSeeded($before);
        $storeId = (int)$fixture->getData('store')->getId();
        $this->post($fixture, $storeId, ['name' => 'Local preservation name'], ['name' => 1], ['back' => 'edit']);
        self::assertSame(302, $this->getResponse()->getHttpResponseCode());
        self::assertSame('Default preservation name', $this->loadProduct($fixture, $storeId)->getName());

        $defaultProduct = $this->loadProduct($fixture, 0);
        $defaultProduct->setName('Later default name');
        $this->_objectManager->get(ProductResource::class)->saveAttribute($defaultProduct, 'name');

        $before['default_name'] = 'Later default name';
        $before['local_name'] = 'Later default name';
        self::assertSame($before, $this->snapshot($fixture));
    }

    #[DbIsolation(false)]
    #[DataFixture(PreservedProduct::class, as: 'catalog')]
    public function testExplicitCategoryClearRemovesAssignmentsWithoutClearingOtherData(): void
    {
        $fixture = $this->fixture();
        $before = $this->snapshot($fixture);
        $this->assertSeeded($before);
        $this->post($fixture, 0, ['name' => 'Explicit category clear', 'category_ids' => []]);

        $before['default_name'] = 'Explicit category clear';
        $before['category_ids'] = [];
        self::assertSame($before, $this->snapshot($fixture));
    }

    #[DbIsolation(false)]
    #[DataFixture(PreservedProduct::class, as: 'catalog')]
    public function testEmptyOptionalStoreValueIsNotReplacedByDefault(): void
    {
        $fixture = $this->fixture();
        $before = $this->snapshot($fixture);
        $this->assertSeeded($before);
        $this->post(
            $fixture,
            (int)$fixture->getData('store')->getId(),
            ['name' => 'Explicit local empty title', 'meta_title' => ''],
            ['meta_title' => 0]
        );

        $before['local_name'] = 'Explicit local empty title';
        $before['local_meta_title'] = '';
        self::assertSame($before, $this->snapshot($fixture));
    }

    #[DbIsolation(false)]
    #[DataFixture(PreservedProduct::class, as: 'catalog')]
    public function testInvalidFormKeyCannotChangeProductData(): void
    {
        $fixture = $this->fixture();
        $before = $this->snapshot($fixture);
        $this->assertSeeded($before);
        $this->post(
            $fixture,
            0,
            ['name' => 'Unauthorized change', 'category_ids' => []],
            [],
            ['form_key' => 'invalid-form-key']
        );

        self::assertSame($before, $this->snapshot($fixture));
        self::assertNotSame(200, $this->getResponse()->getHttpResponseCode());
    }

    #[DbIsolation(false)]
    #[DataFixture(PreservedProduct::class, as: 'catalog')]
    public function testDeniedProductPermissionCannotChangeProductData(): void
    {
        $fixture = $this->fixture();
        $before = $this->snapshot($fixture);
        $this->assertSeeded($before);
        $payload = $this->payload($fixture, 0, ['name' => 'Denied change', 'category_ids' => []]);
        $this->_objectManager->get(AclBuilder::class)->getAcl()->deny(
            $this->_auth->getUser()->getRoles(),
            'Magento_Catalog::products'
        );
        $this->dispatchPost($this->saveUrl($fixture, 0), $payload);

        self::assertSame(403, $this->getResponse()->getHttpResponseCode());
        self::assertSame($before, $this->snapshot($fixture));
    }

    #[DbIsolation(false)]
    #[DataFixture(PreservedProduct::class, as: 'catalog')]
    public function testStoreViewFormOffersTheDefaultValueOfScopedFields(): void
    {
        $fixture = $this->fixture();
        $id = $fixture->getData('product')->getId();
        $storeId = (int)$fixture->getData('store')->getId();

        $this->dispatch($this->uri . '/id/' . $id . '/store/' . $storeId);
        $body = html_entity_decode((string)$this->getResponse()->getBody());

        self::assertSame(200, $this->getResponse()->getHttpResponseCode());
        self::assertStringContainsString('data-use-default-field="product__name"', $body);
        self::assertStringContainsString('Use Default Value', $body);
        self::assertStringContainsString('[STORE VIEW]', $body);
        self::assertStringNotContainsString('data-use-default-field="product__sku"', $body);
        self::assertStringContainsString('data-role="store-switcher"', $body);
        self::assertMatchesRegularExpression(
            '#data-url="[^"]*/catalog/product/edit/id/' . $id . '/store/' . $storeId . '/#',
            $body
        );
        self::assertMatchesRegularExpression(
            '#<option value="[^"]*/store/' . $storeId . '/[^"]*"\s+selected>#',
            $body
        );
        self::assertMatchesRegularExpression('#<option value="[^"]*/store/0/[^"]*"\s*>\s*All Store Views#', $body);
    }

    #[DbIsolation(false)]
    #[DataFixture(PreservedProduct::class, as: 'catalog')]
    public function testDefaultScopeFormOffersNoDefaultValue(): void
    {
        $this->dispatch($this->uri . '/id/' . $this->fixture()->getData('product')->getId() . '/store/0');
        $body = html_entity_decode((string)$this->getResponse()->getBody());

        self::assertSame(200, $this->getResponse()->getHttpResponseCode());
        self::assertStringNotContainsString('data-use-default-field', $body);
        self::assertStringNotContainsString('Use Default Value', $body);
    }

    private function saveName(DataObject $fixture, int $storeId, string $name): void
    {
        $this->post($fixture, $storeId, ['name' => $name], [], ['back' => 'edit']);
        self::assertSame(302, $this->getResponse()->getHttpResponseCode());
    }

    /**
     * Mirrors LokiAdminUiFormComponent::uiSaveAction(): the extra data of the form data provider, the value of every
     * field under its post name and the form key. Edits are overlaid like a user would change a field or extra data.
     */
    private function payload(
        DataObject $fixture,
        int $storeId,
        array $product,
        array $useDefault = [],
        array $extra = []
    ): array {
        $this->saveUrl($fixture, $storeId);
        $id = (string)$fixture->getData('product')->getId();
        $definition = $this->provider()->get('product_form', 'catalog/product');
        $values = $this->provider()->getValues('product_form', $id, 'catalog/product');
        $payload = $this->provider()->getExtraData('product_form', $id, 'catalog/product');

        foreach ($definition->getPostNames() as $code => $postName) {
            $value = $values[$code] ?? null;
            $valueMap = $definition->getFields()[$code]['value_map'] ?? null;
            if (is_array($valueMap)) {
                $isTrue = in_array($value, [true, 1, '1', $valueMap['true']], true);
                $value = $isTrue ? $valueMap['true'] : $valueMap['false'];
            }
            $this->setByPostName($payload, $postName, $value ?? '');
        }

        foreach ($definition->getUseDefaultStates() as $code => $state) {
            $payload['use_default'][$definition->getUseDefaultNames()[$code]] = $state ? 1 : 0;
        }

        $payload['product'] = array_replace((array)($payload['product'] ?? []), $product);
        if (!empty($useDefault)) {
            $payload['use_default'] = array_replace((array)($payload['use_default'] ?? []), $useDefault);
        }

        $payload['use_default'] = array_map('strval', (array)($payload['use_default'] ?? []));

        return array_replace(
            $payload,
            ['form_key' => $this->_objectManager->get(FormKey::class)->getFormKey(), 'loki_ui' => '1'],
            $extra
        );
    }

    private function setByPostName(array &$payload, string $postName, mixed $value): void
    {
        preg_match_all('/[^\[\]]+/', $postName, $matches);
        $target = &$payload;
        foreach ($matches[0] as $segment) {
            if (!isset($target[$segment]) || !is_array($target[$segment])) {
                $target[$segment] = [];
            }
            $target = &$target[$segment];
        }
        $target = $value;
    }

    private function post(
        DataObject $fixture,
        int $storeId,
        array $product,
        array $useDefault = [],
        array $extra = []
    ): void {
        $payload = $this->payload($fixture, $storeId, $product, $useDefault, $extra);
        $this->dispatchPost($this->saveUrl($fixture, $storeId), $payload);
    }

    private function dispatchPost(string $saveUrl, array $payload): void
    {
        $this->getRequest()->setMethod('POST');
        $this->getRequest()->setPostValue($payload);
        $this->dispatch($saveUrl);
    }

    private function provider(): FormDefinitionProvider
    {
        return $this->provider ??= $this->_objectManager->create(FormDefinitionProvider::class, [
            'componentLoader' => $this->_objectManager->create(ListingLoader::class),
        ]);
    }

    private function saveUrl(DataObject $fixture, int $storeId): string
    {
        $this->getRequest()->setParams([
            'id' => $fixture->getData('product')->getId(),
            'store' => $storeId,
            'type' => $fixture->getData('product')->getTypeId(),
            'set' => $fixture->getData('product')->getAttributeSetId(),
        ]);
        $this->_objectManager->get(Builder::class)->build($this->getRequest());
        $url = $this->provider()->get('product_form', 'catalog/product')->getSubmitUrl();
        self::assertNotEmpty($url);

        return ltrim((string)preg_replace('#^/index\.php#', '', (string)parse_url($url, PHP_URL_PATH)), '/');
    }

    private function fixture(): DataObject
    {
        return DataFixtureStorageManager::getStorage()->get('catalog');
    }

    private function loadProduct(DataObject $fixture, int $storeId): Product
    {
        return $this->_objectManager->get(ProductRepositoryInterface::class)->get(
            $fixture->getData('product')->getSku(),
            false,
            $storeId,
            true
        );
    }

    private function snapshot(DataObject $fixture): array
    {
        $product = $this->loadProduct($fixture, 0);
        $categories = array_map('intval', $product->getCategoryIds());
        $websites = array_map('intval', $product->getWebsiteIds());
        sort($categories);
        sort($websites);

        return [
            'default_name' => $product->getName(),
            'local_name' => $this->loadProduct($fixture, (int)$fixture->getData('store')->getId())->getName(),
            'sibling_name' => $this->loadProduct($fixture, (int)$fixture->getData('sibling_store')->getId())->getName(),
            'sku' => $product->getSku(),
            'type_id' => $product->getTypeId(),
            'attribute_set_id' => (int)$product->getAttributeSetId(),
            'price' => (float)$product->getPrice(),
            'description' => $product->getDescription(),
            'meta_title' => $product->getMetaTitle(),
            'local_meta_title' => (string)$this->loadProduct(
                $fixture,
                (int)$fixture->getData('store')->getId()
            )->getMetaTitle(),
            'sibling_meta_title' => (string)$this->loadProduct(
                $fixture,
                (int)$fixture->getData('sibling_store')->getId()
            )->getMetaTitle(),
            'category_ids' => $categories,
            'website_ids' => $websites,
            'tier_prices' => array_map(static fn ($tier): array => [
                'group' => (int)$tier->getCustomerGroupId(),
                'qty' => (float)$tier->getQty(),
                'value' => (float)$tier->getValue(),
                'website' => (int)$tier->getExtensionAttributes()->getWebsiteId(),
            ], $product->getTierPrices()),
            'options' => array_map(static fn ($option): array => [
                'id' => (int)$option->getOptionId(),
                'title' => $option->getTitle(),
                'type' => $option->getType(),
                'required' => (bool)$option->getIsRequire(),
                'price' => (float)$option->getPrice(),
                'sku' => $option->getSku(),
            ], $product->getOptions()),
            'links' => array_map(static fn ($link): array => [
                'sku' => $link->getLinkedProductSku(),
                'type' => $link->getLinkType(),
                'position' => (int)$link->getPosition(),
            ], $product->getProductLinks()),
            'media' => array_map(static fn ($entry): array => [
                'id' => (int)$entry->getId(),
                'file' => $entry->getFile(),
                'label' => $entry->getLabel(),
                'types' => $entry->getTypes(),
                'disabled' => (bool)$entry->getDisabled(),
                'position' => (int)$entry->getPosition(),
            ], $product->getMediaGalleryEntries()),
        ];
    }

    private function assertSeeded(array $snapshot): void
    {
        foreach (['category_ids', 'website_ids', 'tier_prices', 'options', 'links', 'media'] as $key) {
            self::assertNotEmpty($snapshot[$key], $key . ' must be populated before testing preservation');
        }
        self::assertSame('Default preservation name', $snapshot['default_name']);
        self::assertSame('Local preservation name', $snapshot['local_name']);
        self::assertSame('Sibling preservation name', $snapshot['sibling_name']);
    }
}
