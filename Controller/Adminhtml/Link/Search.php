<?php declare(strict_types=1);

namespace Loki\AdminProduct\Controller\Adminhtml\Link;

use Magento\Backend\App\Action;
use Magento\Backend\App\Action\Context;
use Magento\Catalog\Model\Product;
use Magento\Catalog\Model\ResourceModel\Product\CollectionFactory;
use Magento\Framework\App\Action\HttpGetActionInterface;
use Magento\Framework\Controller\Result\JsonFactory;
use Magento\Framework\Controller\ResultInterface;
use Magento\Framework\DB\Helper as DbHelper;

class Search extends Action implements HttpGetActionInterface
{
    public const ADMIN_RESOURCE = 'Magento_Catalog::products';

    private const LIMIT = 20;
    private const MIN_LENGTH = 2;

    public function __construct(
        Context $context,
        private readonly JsonFactory $jsonFactory,
        private readonly CollectionFactory $collectionFactory,
        private readonly DbHelper $dbHelper,
    ) {
        parent::__construct($context);
    }

    public function execute(): ResultInterface
    {
        $keyword = trim((string)$this->getRequest()->getParam('q'), " \n\r\t\v\x00");
        $result = $this->jsonFactory->create();
        if (mb_strlen($keyword) < self::MIN_LENGTH) {
            return $result->setData([]);
        }

        $like = $this->dbHelper->addLikeEscape($keyword, ['position' => 'any']);
        $collection = $this->collectionFactory->create();
        $collection->addAttributeToSelect(['name', 'price']);
        $collection->addAttributeToFilter([
            ['attribute' => 'name', 'like' => $like],
            ['attribute' => 'sku', 'like' => $like],
        ]);
        $excluded = (int)$this->getRequest()->getParam('exclude');
        if ($excluded > 0) {
            $collection->addFieldToFilter('entity_id', ['neq' => $excluded]);
        }

        $types = array_values(array_filter(
            (array)$this->getRequest()->getParam('types', []),
            static fn ($type): bool => is_string($type) && preg_match('/^[a-z0-9_]{1,32}$/', $type) === 1
        ));
        if ($types !== []) {
            $collection->addAttributeToFilter('type_id', ['in' => $types]);
        }

        $collection->setOrder('entity_id', 'DESC')->setPageSize(self::LIMIT);

        $products = [];
        /** @var Product $product */
        foreach ($collection as $product) {
            $products[] = [
                'id' => (string)$product->getId(),
                'sku' => (string)$product->getSku(),
                'name' => (string)$product->getName(),
                'price' => (string)$product->getPrice(),
            ];
        }

        return $result->setData($products);
    }
}
