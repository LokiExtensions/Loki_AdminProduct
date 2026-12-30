<?php
declare(strict_types=1);

namespace Loki\AdminProduct\Test\Fixture;

use Magento\Catalog\Helper\DefaultCategory;
use Magento\Catalog\Test\Fixture\Category;
use Magento\Framework\DataObject;
use Magento\TestFramework\Fixture\RevertibleDataFixtureInterface;

class CatalogCategory implements RevertibleDataFixtureInterface
{
    public function __construct(
        private readonly Category $categoryFixture,
        private readonly DefaultCategory $defaultCategory
    ) {
    }

    public function apply(array $data = []): ?DataObject
    {
        return $this->categoryFixture->apply($data + ['parent_id' => $this->defaultCategory->getId()]);
    }

    public function revert(DataObject $data): void
    {
        $this->categoryFixture->revert($data);
    }
}
