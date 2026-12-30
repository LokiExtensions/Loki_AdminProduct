<?php declare(strict_types=1);

namespace Loki\AdminProduct\Controller\Adminhtml\Index;

use Magento\Backend\App\Action;
use Magento\Backend\App\Action\Context;
use Magento\Catalog\Controller\Adminhtml\Product\Builder;
use Magento\Catalog\Model\ProductFactory;
use Magento\Framework\App\Action\HttpGetActionInterface;
use Magento\Framework\Controller\ResultInterface;
use Magento\Framework\View\Result\Page;

class Form extends Action implements HttpGetActionInterface
{
    public const ADMIN_RESOURCE = 'Magento_Catalog::products';

    /**
     * Product types without components (like configurations, bundle options or links) that the Loki form lacks
     */
    private const SUPPORTED_TYPES = ['simple', 'virtual', 'grouped', 'downloadable', 'bundle', 'configurable'];

    public function __construct(
        Context $context,
        private readonly Builder $productBuilder,
        private readonly ProductFactory $productFactory,
    ) {
        parent::__construct($context);
    }

    public function execute(): ResultInterface
    {
        $request = $this->getRequest();
        $productId = (int)$request->getParam('id');
        if ($productId < 1 && (int)$request->getParam('set') < 1) {
            $request->setParam('set', $this->productFactory->create()->getDefaultAttributeSetId());
        }

        $product = $this->productBuilder->build($request);

        if ($productId > 0 && !$product->getId()) {
            $this->messageManager->addErrorMessage(__('This product doesn\'t exist.'));
            return $this->resultRedirectFactory->create()->setPath('*/*/index');
        }

        if (false === in_array($product->getTypeId(), self::SUPPORTED_TYPES, true)) {
            $params = array_filter([
                'id' => $productId ?: null,
                'set' => $request->getParam('set'),
                'type' => $request->getParam('type'),
                'store' => $request->getParam('store'),
            ]);

            return $this->resultRedirectFactory->create()->setPath(
                $productId > 0 ? 'catalog/product/edit' : 'catalog/product/new',
                $params
            );
        }

        /** @var Page $resultPage */
        $resultPage = $this->resultFactory->create('page');
        $resultPage->addHandle('loki_catalog_product_index_form_'.$product->getTypeId());
        $resultPage->setActiveMenu('Loki_AdminProduct::products');
        $resultPage->getConfig()->getTitle()->prepend((string)__('Products'));
        $resultPage->getConfig()->getTitle()->prepend(
            $productId > 0 ? (string)$product->getName() : (string)__('New Product')
        );

        return $resultPage;
    }
}
