<?php
declare(strict_types=1);

namespace Loki\AdminProduct\Test\Fixture;

use Magento\Catalog\Model\ProductFactory;
use Magento\Catalog\Test\Fixture\Product;
use Magento\Framework\DataObject;
use Magento\Store\Model\StoreManagerInterface;
use Magento\TestFramework\Fixture\RevertibleDataFixtureInterface;

class CatalogProduct implements RevertibleDataFixtureInterface
{
    public function __construct(
        private readonly Product $productFixture,
        private readonly ProductFactory $productFactory,
        private readonly StoreManagerInterface $storeManager
    ) {
    }

    public function apply(array $data = []): ?DataObject
    {
        $data += ['attribute_set_id' => $this->productFactory->create()->getDefaultAttributeSetId()];
        $data['extension_attributes'] = ($data['extension_attributes'] ?? []) + [
            'website_ids' => [(int)$this->storeManager->getDefaultStoreView()->getWebsiteId()],
        ];
        $data['custom_attributes'] = ($data['custom_attributes'] ?? []) + ['tax_class_id' => 0];

        return $this->productFixture->apply($data);
    }

    public function revert(DataObject $data): void
    {
        $this->productFixture->revert($data);
    }
}
