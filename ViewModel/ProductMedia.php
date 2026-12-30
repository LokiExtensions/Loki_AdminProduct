<?php declare(strict_types=1);

namespace Loki\AdminProduct\ViewModel;

use Magento\Catalog\Model\Product\Media\Config;
use Magento\Framework\View\Element\Block\ArgumentInterface;

class ProductMedia implements ArgumentInterface
{
    public function __construct(
        private readonly Config $mediaConfig,
    ) {
    }

    public function getBaseMediaUrl(): string
    {
        return rtrim($this->mediaConfig->getBaseMediaUrl(), '/');
    }
}
