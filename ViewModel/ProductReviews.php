<?php declare(strict_types=1);

namespace Loki\AdminProduct\ViewModel;

use Magento\Framework\App\RequestInterface;
use Magento\Framework\AuthorizationInterface;
use Magento\Framework\UrlInterface;
use Magento\Framework\View\Element\Block\ArgumentInterface;
use Magento\Review\Model\Review;
use Magento\Review\Model\ResourceModel\Review\CollectionFactory;

class ProductReviews implements ArgumentInterface
{
    public const ACL_RESOURCE = 'Magento_Review::reviews_all';

    public function __construct(
        private readonly CollectionFactory $collectionFactory,
        private readonly AuthorizationInterface $authorization,
        private readonly RequestInterface $request,
        private readonly UrlInterface $urlBuilder,
    ) {
    }

    public function isAllowed(): bool
    {
        return $this->getProductId() > 0 && $this->authorization->isAllowed(self::ACL_RESOURCE);
    }

    /**
     * @return array<int, array{id: string, date: string, title: string, nickname: string, status: string, url: string}>
     */
    public function getReviews(): array
    {
        if (false === $this->isAllowed()) {
            return [];
        }

        $collection = $this->collectionFactory->create()
            ->addEntityFilter(Review::ENTITY_PRODUCT_CODE, $this->getProductId())
            ->setDateOrder();

        $reviews = [];
        foreach ($collection as $review) {
            $reviews[] = [
                'id' => (string)$review->getId(),
                'date' => (string)$review->getCreatedAt(),
                'title' => (string)$review->getTitle(),
                'nickname' => (string)$review->getNickname(),
                'status' => $this->getStatusLabel((int)$review->getStatusId()),
                'url' => $this->urlBuilder->getUrl('review/product/edit', ['id' => $review->getId()]),
            ];
        }

        return $reviews;
    }

    private function getProductId(): int
    {
        return (int)$this->request->getParam('id');
    }

    private function getStatusLabel(int $status): string
    {
        return match ($status) {
            Review::STATUS_APPROVED => (string)__('Approved'),
            Review::STATUS_PENDING => (string)__('Pending'),
            Review::STATUS_NOT_APPROVED => (string)__('Not Approved'),
            default => (string)$status,
        };
    }
}
