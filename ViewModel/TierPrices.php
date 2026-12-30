<?php declare(strict_types=1);

namespace Loki\AdminProduct\ViewModel;

use Magento\Catalog\Helper\Data as CatalogHelper;
use Magento\Customer\Model\ResourceModel\Group\CollectionFactory as GroupCollectionFactory;
use Magento\Framework\View\Element\Block\ArgumentInterface;
use Magento\Store\Model\StoreManagerInterface;

class TierPrices implements ArgumentInterface
{
    public const ALL_GROUPS = '32000';
    public const ALL_WEBSITES = '0';

    public function __construct(
        private readonly GroupCollectionFactory $groupCollectionFactory,
        private readonly StoreManagerInterface $storeManager,
        private readonly CatalogHelper $catalogHelper,
    ) {
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    public function getCustomerGroups(): array
    {
        $groups = [['value' => self::ALL_GROUPS, 'label' => (string)__('ALL GROUPS')]];
        foreach ($this->groupCollectionFactory->create()->setRealGroupsFilter()->toOptionArray() as $group) {
            $groups[] = ['value' => (string)$group['value'], 'label' => (string)$group['label']];
        }

        return $groups;
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    public function getWebsites(): array
    {
        $websites = [['value' => self::ALL_WEBSITES, 'label' => (string)__('All Websites')]];
        if ($this->catalogHelper->isPriceGlobal()) {
            return $websites;
        }

        foreach ($this->storeManager->getWebsites() as $website) {
            $websites[] = ['value' => (string)$website->getId(), 'label' => (string)$website->getName()];
        }

        return $websites;
    }
}
