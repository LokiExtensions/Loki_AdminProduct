<?php declare(strict_types=1);

namespace Loki\AdminProduct\Test\Integration;

use Loki\AdminComponents\UiComponent\ListingDefinitionProvider;
use Loki\AdminComponents\UiComponent\ListingDefinitionReader;
use Magento\Framework\Module\Manager;
use Magento\Framework\ObjectManager\ConfigInterface;
use Magento\TestFramework\Helper\Bootstrap;
use Magento\TestFramework\TestCase\AbstractBackendController;

/**
 * @magentoAppArea adminhtml
 */
class ProductListingCellsTest extends AbstractBackendController
{
    private const TEMPLATE = 'Loki_AdminProduct::grid/cell/salable_quantity.phtml';

    public function testSalableQuantityCellTemplateIsRegistered(): void
    {
        $arguments = Bootstrap::getObjectManager()->get(ConfigInterface::class)
            ->getArguments(ListingDefinitionReader::class);

        self::assertSame(self::TEMPLATE, $arguments['cellTemplates']['grid/cell/salable-quantity']);
    }

    public function testSalableQuantityColumnUsesItsOwnCellTemplate(): void
    {
        $objectManager = Bootstrap::getObjectManager();
        if (!$objectManager->get(Manager::class)->isEnabled('Magento_InventorySalesAdminUi')) {
            self::markTestSkipped('Magento_InventorySalesAdminUi is disabled');
        }

        $columns = $objectManager->create(ListingDefinitionProvider::class)->get('product_listing')->getColumns();

        self::assertSame(self::TEMPLATE, $columns['salable_quantity']['cell_template']);
    }
}
