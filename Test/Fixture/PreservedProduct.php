<?php
declare(strict_types=1);

namespace Loki\AdminProduct\Test\Fixture;

use Magento\Catalog\Api\ProductRepositoryInterface;
use Magento\Catalog\Model\ResourceModel\Product as ProductResource;
use Magento\Framework\App\Filesystem\DirectoryList;
use Magento\Framework\DataObject;
use Magento\Framework\Filesystem;
use Magento\Store\Model\ResourceModel\Group as GroupResource;
use Magento\Store\Model\ResourceModel\Website as WebsiteResource;
use Magento\Store\Model\StoreManagerInterface;
use Magento\Store\Test\Fixture\Group;
use Magento\Store\Test\Fixture\Store;
use Magento\Store\Test\Fixture\Website;
use Magento\TestFramework\Fixture\RevertibleDataFixtureInterface;

class PreservedProduct implements RevertibleDataFixtureInterface
{
    public function __construct(
        private readonly CatalogProduct $products,
        private readonly CatalogCategory $categories,
        private readonly Website $websites,
        private readonly Group $groups,
        private readonly Store $stores,
        private readonly GroupResource $groupResource,
        private readonly WebsiteResource $websiteResource,
        private readonly ProductRepositoryInterface $productRepository,
        private readonly ProductResource $productResource,
        private readonly StoreManagerInterface $storeManager,
        private readonly Filesystem $filesystem
    ) {
    }

    public function apply(array $data = []): ?DataObject
    {
        $fixture = new DataObject(['media_files' => []]);
        try {
            $fixture->setData('category', $this->categories->apply());
            $fixture->setData('website', $this->websites->apply());
            $fixture->setData('group', $this->groups->apply([
                'website_id' => $fixture->getData('website')->getId(),
                'root_category_id' => $fixture->getData('category')->getId(),
            ]));
            $fixture->setData('store', $this->stores->apply([
                'store_group_id' => $fixture->getData('group')->getId(),
            ]));
            $fixture->setData('sibling_store', $this->stores->apply([
                'store_group_id' => $fixture->getData('group')->getId(),
            ]));
            $fixture->getData('group')->setDefaultStoreId($fixture->getData('store')->getId());
            $this->groupResource->save($fixture->getData('group'));
            $fixture->getData('website')->setDefaultGroupId($fixture->getData('group')->getId());
            $this->websiteResource->save($fixture->getData('website'));
            $this->storeManager->reinitStores();
            $fixture->setData('linked_product', $this->products->apply([
                'extension_attributes' => ['website_ids' => [$fixture->getData('website')->getId()]],
            ]));
            $fixture->setData('product', $this->products->apply([
                'name' => 'Default preservation name',
                'price' => 37,
                'category_ids' => [$fixture->getData('category')->getId()],
                'extension_attributes' => ['website_ids' => [$fixture->getData('website')->getId()]],
                'custom_attributes' => [
                    'description' => 'Preserved description',
                    'meta_title' => 'Default SEO title',
                ],
                'tier_prices' => [
                    ['customer_group_id' => 32000, 'qty' => 5, 'value' => 29,
                        'extension_attributes' => ['website_id' => 0]],
                ],
                'options' => [['title' => 'Preserved engraving', 'sku' => 'engraving', 'price' => 3]],
                'product_links' => [$fixture->getData('linked_product')->getSku()],
                'media_gallery_entries' => [['label' => 'Preserved image']],
            ]));
            $product = $this->productRepository->get(
                $fixture->getData('product')->getSku(),
                false,
                0,
                true
            );
            $fixture->setData('media_files', array_map(
                static fn ($entry): string => (string)$entry->getFile(),
                $product->getMediaGalleryEntries()
            ));
            foreach (['store' => 'Local preservation name', 'sibling_store' => 'Sibling preservation name'] as $key => $name) {
                $scoped = $this->productRepository->get(
                    $product->getSku(),
                    false,
                    (int)$fixture->getData($key)->getId(),
                    true
                );
                $scoped->setName($name);
                $this->productResource->saveAttribute($scoped, 'name');
            }
        } catch (\Throwable $exception) {
            try {
                $this->revert($fixture);
            } catch (\Throwable $cleanupException) {
                throw new \RuntimeException(
                    'Product preservation fixture setup failed: ' . $exception->getMessage()
                    . '. Cleanup also failed: ' . $cleanupException->getMessage(),
                    0,
                    $exception
                );
            }
            throw $exception;
        }

        return $fixture;
    }

    public function revert(DataObject $data): void
    {
        foreach (['product', 'linked_product'] as $key) {
            if ($data->getData($key)) {
                $this->products->revert($data->getData($key));
            }
        }
        $media = $this->filesystem->getDirectoryWrite(DirectoryList::MEDIA);
        foreach ($data->getData('media_files') ?? [] as $file) {
            $media->delete('catalog/product' . $file);
        }
        foreach (['sibling_store', 'store'] as $key) {
            if ($data->getData($key)) {
                $this->stores->revert($data->getData($key));
            }
        }
        if ($data->getData('group')) {
            $this->groupResource->delete($data->getData('group'));
        }
        if ($data->getData('website')) {
            $this->websites->revert($data->getData('website'));
        }
        if ($data->getData('category')) {
            $this->categories->revert($data->getData('category'));
        }
        $this->storeManager->reinitStores();
    }
}
