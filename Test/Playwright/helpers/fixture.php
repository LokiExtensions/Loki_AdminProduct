<?php

declare(strict_types=1);

use Magento\Catalog\Api\CategoryRepositoryInterface;
use Magento\Catalog\Api\ProductRepositoryInterface;
use Magento\Catalog\Model\Category;
use Magento\Catalog\Model\Product;
use Magento\Eav\Model\Entity\Attribute\Set;
use Magento\Framework\App\Bootstrap;
use Magento\Framework\App\ResourceConnection;
use Magento\Framework\App\State;

require getcwd() . '/app/bootstrap.php';

$input = json_decode(file_get_contents('php://stdin'), true, 512, JSON_THROW_ON_ERROR);
$marker = $input['marker'] ?? '';
if (strlen($marker) !== 30 || !str_starts_with($marker, 'lokiqa') || !ctype_xdigit(substr($marker, 6))) {
    throw new InvalidArgumentException('A full fixture marker is required.');
}
$om = Bootstrap::create(getcwd(), $_SERVER)->getObjectManager();
$om->get(State::class)->setAreaCode('adminhtml');
$om->get(\Magento\Framework\Registry::class)->register('isSecureArea', true);
$resource = $om->get(ResourceConnection::class);
$db = $resource->getConnection();
$table = fn (string $name): string => $resource->getTableName($name);
$productRepository = $om->get(ProductRepositoryInterface::class);
$categoryRepository = $om->get(CategoryRepositoryInterface::class);
$entityType = $om->get(\Magento\Eav\Model\Config::class)->getEntityType('catalog_product');
$productIds = fn (): array => $db->fetchCol(
    $db->select()->from($table('catalog_product_entity'), 'entity_id')
        ->where('sku LIKE ?', $marker . '-%')->order('entity_id')
);
$trackedProducts = [];
foreach ($input['trackedProducts'] ?? [] as $identity) {
    if (!ctype_digit((string)$identity['id'])
        || !str_starts_with((string)$identity['sku'], $marker . '-')
        || empty($identity['createdAt'])
    ) {
        throw new InvalidArgumentException('Invalid fixture product identity.');
    }
    $trackedProducts[(int)$identity['id']] = $identity;
}
$ownedProduct = function (int $id) use ($productRepository, $marker, $trackedProducts): Product {
    $product = $productRepository->getById($id, false, 0, true);
    $identity = $trackedProducts[$id] ?? null;
    if ($identity && (string)$product->getCreatedAt() !== $identity['createdAt']) {
        throw new RuntimeException('Fixture product identity changed; refusing mutation.');
    }
    if (!$identity && !str_starts_with((string)$product->getSku(), $marker . '-')) {
        throw new RuntimeException('Refusing to mutate a product outside this fixture.');
    }
    return $product;
};
$productIdentity = function (Product $product): array {
    if ((int)$product->getId() <= 0 || !$product->getCreatedAt()) {
        throw new RuntimeException('Cannot track a product without a persisted identity.');
    }
    return [
        'id' => (string)$product->getId(),
        'sku' => (string)$product->getSku(),
        'createdAt' => (string)$product->getCreatedAt(),
    ];
};
$findSet = fn () => $db->fetchOne(
    $db->select()->from($table('eav_attribute_set'), 'attribute_set_id')
        ->where('entity_type_id = ?', $entityType->getId())->where('attribute_set_name = ?', $marker)
);
$findUser = fn () => $om->create(\Magento\User\Model\User::class)->loadByUsername($marker);
$result = null;

switch ($input['action']) {
    case 'setup':
        if ($findSet() || $findUser()->getId() || $productIds()) {
            throw new RuntimeException('Fixture marker already exists.');
        }
        $role = $om->create(\Magento\Authorization\Model\Role::class);
        $role->setName($marker)->setPid(0)->setRoleType('G')->setUserType(2)->save();
        $om->create(\Magento\Authorization\Model\Rules::class)
            ->setRoleId($role->getId())->setResources(['Magento_Backend::all'])->saveRel();
        $user = $om->create(\Magento\User\Model\User::class);
        $user->setData([
            'username' => $marker,
            'firstname' => 'Browser',
            'lastname' => 'Fixture',
            'email' => $marker . '@example.invalid',
            'password' => $input['password'],
            'is_active' => 1,
            'role_id' => $role->getId(),
        ])->save();
        $set = $om->create(Set::class);
        $set->setEntityTypeId($entityType->getId())->setAttributeSetName($marker)->save();
        $set->initFromSkeleton((int)$entityType->getDefaultAttributeSetId())->save();
        $store = $om->get(\Magento\Store\Model\StoreManagerInterface::class)->getDefaultStoreView();
        if (!$store || !$store->getRootCategoryId()) {
            throw new RuntimeException('The browser fixture needs an installed storefront with a root category.');
        }
        $root = $categoryRepository->get((int)$store->getRootCategoryId(), 0);
        $category = $om->create(Category::class);
        $category->setStoreId(0)->setName($marker)->setUrlKey($marker)->setIsActive(true)
            ->setIncludeInMenu(false)->setParentId($root->getId());
        $category = $categoryRepository->save($category);
        if ((int)$category->getId() <= 0) {
            throw new RuntimeException('The saved fixture category has no persisted ID.');
        }
        $result = ['categoryId' => (string)$category->getId(), 'userId' => (string)$user->getId()];
        break;

    case 'seed':
        $setId = $findSet();
        if (!$setId) {
            throw new RuntimeException('Call setup before seeding products.');
        }
        $websiteId = $om->get(\Magento\Store\Model\StoreManagerInterface::class)
            ->getDefaultStoreView()->getWebsiteId();
        $result = [];
        for ($i = 1; $i <= (int)$input['count']; $i++) {
            $product = $om->create(Product::class);
            $product->setStoreId(0)->setAttributeSetId($setId)->setTypeId($input['type'])
                ->setSku($marker . '-' . $input['suffix'] . 'sku-' . $i)
                ->setName($marker . ' Product ' . $i)->setUrlKey($marker . '-' . $input['suffix'] . 'product-' . $i)
                ->setPrice(10 * $i)->setStatus(1)->setVisibility(4)->setTaxClassId(0)
                ->setWebsiteIds([(int)$websiteId])
                ->setStockData(['qty' => 100, 'is_in_stock' => 1, 'manage_stock' => 1, 'use_config_manage_stock' => 0]);
            $product = $productRepository->save($product);
            $product = $productRepository->getById((int)$product->getId(), false, 0, true);
            $result[] = $productIdentity($product);
        }
        break;

    case 'category':
        $category = $categoryRepository->get((int)$input['categoryId'], 0);
        if ($category->getName() !== $marker) {
            throw new RuntimeException('Category is not owned by this fixture.');
        }
        $product = $ownedProduct((int)$input['id']);
        $product->setCategoryIds([(int)$category->getId()]);
        $product = $productRepository->save($product);
        break;

    case 'tier':
        $product = $ownedProduct((int)$input['id']);
        $product->setTierPrice([[
            'website_id' => 0,
            'cust_group' => \Magento\Customer\Api\Data\GroupInterface::CUST_GROUP_ALL,
            'price_qty' => (float)$input['qty'],
            'price' => (float)$input['price'],
        ]]);
        $product = $productRepository->save($product);
        break;

    case 'products':
        $result = [];
        foreach (array_unique(array_merge($productIds(), array_keys($trackedProducts))) as $id) {
            try {
                $product = $ownedProduct((int)$id);
            } catch (\Magento\Framework\Exception\NoSuchEntityException) {
                continue;
            }
            $result[(string)$id] = [
                'sku' => $product->getSku(),
                'type' => $product->getTypeId(),
                'name' => $product->getName(),
                'price' => number_format((float)$product->getPrice(), 2, '.', ''),
                'status' => (string)$product->getStatus(),
                'createdAt' => (string)$product->getCreatedAt(),
            ];
        }
        $result = (object)$result;
        break;

    case 'track':
        $product = $ownedProduct((int)$input['id']);
        if (!str_starts_with((string)$product->getSku(), $marker . '-')) {
            throw new RuntimeException('Register the product identity before changing its fixture SKU.');
        }
        $result = $productIdentity($product);
        break;

    case 'categories':
        $result = array_map('strval', $ownedProduct((int)$input['id'])->getCategoryIds());
        sort($result);
        break;

    case 'media':
        $product = $ownedProduct((int)$input['id']);
        $entries = $product->getMediaGalleryEntries() ?? [];
        usort($entries, static fn ($a, $b): int => (int)$a->getPosition() <=> (int)$b->getPosition());
        $result = [
            'entries' => array_map(static fn ($entry): array => [
                'file' => (string)$entry->getFile(),
                'label' => (string)$entry->getLabel(),
                'position' => (int)$entry->getPosition(),
                'hidden' => (bool)$entry->isDisabled(),
            ], $entries),
            'image' => (string)$product->getImage(),
            'thumbnail' => (string)$product->getThumbnail(),
        ];
        break;

    case 'image':
        $product = $ownedProduct((int)$input['id']);
        $png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
        $entries = $product->getMediaGalleryEntries() ?? [];
        $entries[] = $om->create(\Magento\Catalog\Api\Data\ProductAttributeMediaGalleryEntryInterfaceFactory::class)
            ->create()
            ->setMediaType('image')
            ->setLabel((string)$input['label'])
            ->setPosition(count($entries) + 1)
            ->setDisabled(false)
            ->setTypes(count($entries) === 0 ? ['image', 'small_image', 'thumbnail'] : [])
            ->setContent($om->create(\Magento\Framework\Api\Data\ImageContentInterfaceFactory::class)->create()
                ->setBase64EncodedData($png)->setType('image/png')->setName($marker . '-' . (count($entries) + 1)));
        $product->setMediaGalleryEntries($entries);
        $productRepository->save($product);
        break;

    case 'option':
        $product = $ownedProduct((int)$input['id']);
        $options = $product->getOptions() ?? [];
        $data = [
            'title' => (string)$input['title'],
            'type' => (string)$input['type'],
            'is_require' => 1,
            'sort_order' => count($options) + 1,
            'sku' => '',
        ];
        if (isset($input['values'])) {
            $data['values'] = array_map(
                static fn (string $title, int $index): array => [
                    'title' => $title, 'price' => $index + 1, 'price_type' => 'fixed', 'sku' => '',
                    'sort_order' => $index + 1,
                ],
                $input['values'],
                array_keys($input['values'])
            );
        } else {
            $data += ['price' => (float)($input['price'] ?? 0), 'price_type' => 'fixed', 'max_characters' => 0];
        }
        $option = $om->create(\Magento\Catalog\Api\Data\ProductCustomOptionInterfaceFactory::class)
            ->create(['data' => $data]);
        $option->setProductSku($product->getSku());
        $options[] = $option;
        $product->setOptions($options);
        $productRepository->save($product);
        break;

    case 'associated':
        $sku = (string)$input['sku'];
        if (!str_starts_with($sku, $marker . '-')) {
            throw new RuntimeException('Refusing to read a product outside this fixture.');
        }
        $product = $productRepository->get($sku, false, 0, true);
        $links = array_filter(
            $product->getProductLinks() ?? [],
            static fn ($link): bool => $link->getLinkType() === 'associated'
        );
        usort($links, static fn ($a, $b): int => (int)$a->getPosition() <=> (int)$b->getPosition());
        $result = [
            'type' => $product->getTypeId(),
            'items' => array_map(static fn ($link): array => [
                'sku' => (string)$link->getLinkedProductSku(),
                'qty' => (float)$link->getExtensionAttributes()->getQty(),
            ], array_values($links)),
        ];
        break;

    case 'downloadable':
        $sku = (string)$input['sku'];
        if (!str_starts_with($sku, $marker . '-')) {
            throw new RuntimeException('Refusing to read a product outside this fixture.');
        }
        $product = $productRepository->get($sku, false, 0, true);
        $extension = $product->getExtensionAttributes();
        $result = [
            'type' => $product->getTypeId(),
            'links' => array_map(static fn ($link): array => [
                'title' => (string)$link->getTitle(),
                'price' => (float)$link->getPrice(),
                'downloads' => (int)$link->getNumberOfDownloads(),
                'linkType' => (string)$link->getLinkType(),
                'sampleType' => (string)$link->getSampleType(),
                'hasFile' => str_contains((string)$link->getLinkFile(), $marker),
                'hasSampleFile' => str_contains((string)$link->getSampleFile(), $marker),
            ], $extension->getDownloadableProductLinks() ?? []),
            'samples' => array_map(static fn ($sample): array => [
                'title' => (string)$sample->getTitle(),
                'type' => (string)$sample->getSampleType(),
                'hasFile' => str_contains((string)$sample->getSampleFile(), $marker),
            ], $extension->getDownloadableProductSamples() ?? []),
        ];
        break;

    case 'details':
        $product = $ownedProduct((int)$input['id']);
        $stock = $om->get(\Magento\CatalogInventory\Api\StockRegistryInterface::class)
            ->getStockItem((int)$product->getId());
        $set = $om->create(Set::class)->load($product->getAttributeSetId());
        $result = [
            'urlKey' => (string)$product->getUrlKey(),
            'metaTitle' => (string)$product->getMetaTitle(),
            'specialPrice' => $product->getSpecialPrice() === null ? null : (float)$product->getSpecialPrice(),
            'qty' => (float)$stock->getQty(),
            'inStock' => (bool)$stock->getIsInStock(),
            'backorders' => (int)$stock->getBackorders(),
            'websites' => count($product->getWebsiteIds()),
            'attributeSet' => (string)$set->getAttributeSetName(),
        ];
        break;

    case 'attributeset':
        $setId = $findSet();
        $second = $om->create(Set::class);
        $second->setEntityTypeId($entityType->getId())->setAttributeSetName($marker . '-second');
        $second->validate();
        $second->save();
        $second->initFromSkeleton($entityType->getDefaultAttributeSetId())->save();
        $result = ['id' => (string)$second->getId(), 'name' => $marker . '-second'];
        break;

    case 'attribute':
        $code = $marker . '_' . preg_replace('/[^a-z0-9]/', '', strtolower((string)$input['name']));
        $attribute = $om->create(\Magento\Catalog\Model\ResourceModel\Eav\Attribute::class);
        $options = ['value' => [], 'order' => []];
        foreach ((array)$input['options'] as $index => $label) {
            $options['value']['option_' . $index] = [0 => $label];
            $options['order']['option_' . $index] = $index + 1;
        }
        $attribute->setData([
            'attribute_code' => $code,
            'entity_type_id' => $entityType->getId(),
            'frontend_input' => 'select',
            'frontend_label' => [$marker . ' ' . $input['name']],
            'backend_type' => 'int',
            'source_model' => \Magento\Eav\Model\Entity\Attribute\Source\Table::class,
            'is_user_defined' => 1,
            'is_global' => \Magento\Eav\Model\Entity\Attribute\ScopedAttributeInterface::SCOPE_GLOBAL,
            'is_required' => 0,
            'option' => $options,
        ])->save();
        $result = ['code' => $code, 'id' => (string)$attribute->getId()];
        break;

    case 'configurable':
        $sku = (string)$input['sku'];
        if (!str_starts_with($sku, $marker . '-')) {
            throw new RuntimeException('Refusing to read a product outside this fixture.');
        }
        $product = $productRepository->get($sku, false, 0, true);
        $type = $product->getTypeInstance();
        $children = [];
        foreach ($type->getUsedProducts($product) as $child) {
            $child = $productRepository->get($child->getSku(), false, 0, true);
            $children[] = [
                'sku' => (string)$child->getSku(),
                'price' => (float)$child->getPrice(),
                'status' => (int)$child->getStatus(),
                'type' => (string)$child->getTypeId(),
                'values' => array_values(array_map(
                    static fn ($attribute): string => (string)$child->getAttributeText($attribute['attribute_code']),
                    $type->getConfigurableAttributesAsArray($product)
                )),
            ];
        }
        usort($children, static fn ($a, $b): int => strcmp($a['sku'], $b['sku']));
        $result = [
            'type' => $product->getTypeId(),
            'attributes' => array_values(array_map(
                static fn ($attribute): string => (string)$attribute['attribute_code'],
                $type->getConfigurableAttributesAsArray($product)
            )),
            'children' => $children,
        ];
        break;

    case 'bundle':
        $sku = (string)$input['sku'];
        if (!str_starts_with($sku, $marker . '-')) {
            throw new RuntimeException('Refusing to read a product outside this fixture.');
        }
        $product = $productRepository->get($sku, false, 0, true);
        $options = $product->getExtensionAttributes()->getBundleProductOptions() ?? [];
        usort($options, static fn ($a, $b): int => (int)$a->getPosition() <=> (int)$b->getPosition());
        $result = [
            'type' => $product->getTypeId(),
            'options' => array_map(static function ($option): array {
                $links = $option->getProductLinks() ?? [];
                usort($links, static fn ($a, $b): int => (int)$a->getPosition() <=> (int)$b->getPosition());
                return [
                    'title' => (string)$option->getTitle(),
                    'type' => (string)$option->getType(),
                    'required' => (bool)$option->getRequired(),
                    'selections' => array_map(static fn ($link): array => [
                        'sku' => (string)$link->getSku(),
                        'qty' => (float)$link->getQty(),
                        'default' => (bool)$link->getIsDefault(),
                    ], $links),
                ];
            }, array_values($options)),
        ];
        break;

    case 'link':
        $product = $ownedProduct((int)$input['id']);
        $target = $ownedProduct((int)$input['targetId']);
        $links = $product->getProductLinks() ?? [];
        $links[] = $om->create(\Magento\Catalog\Api\Data\ProductLinkInterfaceFactory::class)->create()
            ->setSku($product->getSku())
            ->setLinkedProductSku($target->getSku())
            ->setLinkType((string)$input['type'])
            ->setPosition(count($links) + 1);
        $product->setProductLinks($links);
        $productRepository->save($product);
        break;

    case 'links':
        $product = $productRepository->get($ownedProduct((int)$input['id'])->getSku(), false, 0, true);
        $result = ['related' => [], 'upsell' => [], 'crosssell' => []];
        $links = $product->getProductLinks() ?? [];
        usort($links, static fn ($a, $b): int => (int)$a->getPosition() <=> (int)$b->getPosition());
        foreach ($links as $link) {
            $result[$link->getLinkType()][] = (string)$link->getLinkedProductSku();
        }
        break;

    case 'optionrows':
        $product = $productRepository->getById((int)$input['id'], false, 0, true);
        $ownedProduct((int)$input['id']);
        $rows = [];
        foreach ($product->getOptions() ?? [] as $option) {
            $values = [];
            foreach ($option->getValues() ?? [] as $value) {
                $values[] = ['title' => (string)$value->getTitle(), 'price' => (float)$value->getPrice(),
                    'sort' => (int)$value->getSortOrder()];
            }
            usort($values, static fn (array $a, array $b): int => $a['sort'] <=> $b['sort']);
            $rows[] = [
                'title' => (string)$option->getTitle(),
                'type' => (string)$option->getType(),
                'required' => (bool)$option->getIsRequire(),
                'sort' => (int)$option->getSortOrder(),
                'price' => $values ? null : (float)$option->getPrice(),
                'values' => array_map(static fn (array $v): array => ['title' => $v['title'], 'price' => $v['price']], $values),
            ];
        }
        usort($rows, static fn (array $a, array $b): int => $a['sort'] <=> $b['sort']);
        $result = array_map(static function (array $row): array {
            unset($row['sort']);
            return $row;
        }, $rows);
        break;

    case 'tierrows':
        $product = $ownedProduct((int)$input['id']);
        $result = array_map(
            fn (array $tier): array => [
                'qty' => (int)$tier['price_qty'],
                'price' => isset($tier['percentage_value']) && $tier['percentage_value'] !== null
                    ? null : number_format((float)$tier['price'], 2, '.', ''),
                'percentage' => isset($tier['percentage_value']) && $tier['percentage_value'] !== null
                    ? (float)$tier['percentage_value'] : null,
            ],
            $product->getData('tier_price') ?? []
        );
        usort($result, static fn (array $a, array $b): int => $a['qty'] <=> $b['qty']);
        break;

    case 'tiers':
        $product = $ownedProduct((int)$input['id']);
        $result = array_map(
            fn (array $tier): string => (int)$tier['price_qty'] . ':' . number_format((float)$tier['price'], 2, '.', ''),
            $product->getTierPrice()
        );
        sort($result);
        break;

    case 'bookmarks':
        $user = $findUser();
        if (!$user->getId()) {
            throw new RuntimeException('Fixture admin does not exist.');
        }
        $db->delete($table('ui_bookmark'), [
            'user_id = ?' => (int)$user->getId(),
            'namespace = ?' => $input['namespace'],
        ]);
        break;

    case 'cleanup':
        $result = [];
        $attempt = function (string $label, callable $operation) use (&$result): void {
            try {
                $operation();
            } catch (\Throwable $error) {
                $result[] = $label . ': ' . $error->getMessage();
            }
        };
        $ids = array_keys($trackedProducts);
        $attempt('Discover products', function () use (&$ids, $productIds): void {
            $ids = array_unique(array_merge($ids, $productIds()));
        });
        foreach ($ids as $id) {
            $attempt('Delete product ' . $id, function () use ($id, $productRepository, $ownedProduct, $om): void {
                try {
                    $product = $ownedProduct((int)$id);
                } catch (\Magento\Framework\Exception\NoSuchEntityException) {
                    return;
                }
                $files = array_map(
                    static fn ($entry): string => 'catalog/product' . $entry->getFile(),
                    $product->getMediaGalleryEntries() ?? []
                );
                if ($product->getTypeId() === 'downloadable') {
                    $extension = $productRepository->get($product->getSku(), false, 0, true)->getExtensionAttributes();
                    foreach ($extension->getDownloadableProductLinks() ?? [] as $link) {
                        $files[] = 'downloadable/files/links' . $link->getLinkFile();
                        $files[] = 'downloadable/files/link_samples' . $link->getSampleFile();
                    }
                    foreach ($extension->getDownloadableProductSamples() ?? [] as $sample) {
                        $files[] = 'downloadable/files/samples' . $sample->getSampleFile();
                    }
                }
                $productRepository->delete($product);
                $media = $om->get(\Magento\Framework\Filesystem::class)
                    ->getDirectoryWrite(\Magento\Framework\App\Filesystem\DirectoryList::MEDIA);
                foreach ($files as $file) {
                    if (str_contains($file, '.') && $media->isFile($file)) {
                        $media->delete($file);
                    }
                }
            });
        }
        $attempt('Delete temporary downloadable files', function () use ($om, $marker): void {
            $media = $om->get(\Magento\Framework\Filesystem::class)
                ->getDirectoryWrite(\Magento\Framework\App\Filesystem\DirectoryList::MEDIA);
            if (!$media->isDirectory('downloadable/tmp')) {
                return;
            }
            foreach ($media->readRecursively('downloadable/tmp') as $path) {
                if (str_contains(basename($path), $marker) && $media->isFile($path)) {
                    $media->delete($path);
                }
            }
        });
        $categories = [];
        $attempt('Discover categories', function () use (&$categories, $om, $marker): void {
            $collection = $om->create(\Magento\Catalog\Model\ResourceModel\Category\Collection::class);
            $categories = $collection->setStoreId(0)->addAttributeToFilter('name', $marker)->getItems();
        });
        foreach ($categories as $category) {
            $attempt('Delete category ' . $category->getId(), function () use (
                $category,
                $db,
                $table,
                $categoryRepository
            ): void {
                if ($category->getChildrenCount()) {
                    throw new RuntimeException('Fixture category has child categories; refusing deletion.');
                }
                $assigned = $db->fetchOne(
                    $db->select()->from($table('catalog_category_product'), 'product_id')
                        ->where('category_id = ?', $category->getId())->limit(1)
                );
                if ($assigned) {
                    throw new RuntimeException('Fixture category still has products; refusing deletion.');
                }
                $categoryRepository->delete($category);
            });
        }
        $attempt('Delete attributes', function () use ($db, $table, $om, $marker): void {
            $codes = $db->fetchCol(
                $db->select()->from($table('eav_attribute'), 'attribute_id')
                    ->where('attribute_code LIKE ?', $marker . '\\_%')
            );
            foreach ($codes as $id) {
                $om->create(\Magento\Catalog\Model\ResourceModel\Eav\Attribute::class)->load($id)->delete();
            }
        });
        $attempt('Delete second attribute set', function () use ($db, $table, $om, $marker, $entityType): void {
            $setId = $db->fetchOne(
                $db->select()->from($table('eav_attribute_set'), 'attribute_set_id')
                    ->where('entity_type_id = ?', $entityType->getId())
                    ->where('attribute_set_name = ?', $marker . '-second')
            );
            if (!$setId) {
                return;
            }
            $assigned = $db->fetchOne(
                $db->select()->from($table('catalog_product_entity'), 'entity_id')
                    ->where('attribute_set_id = ?', $setId)->limit(1)
            );
            if ($assigned) {
                throw new RuntimeException('Fixture attribute set still has products; refusing deletion.');
            }
            $om->create(Set::class)->load($setId)->delete();
        });
        $attempt('Delete attribute set', function () use ($findSet, $db, $table, $om): void {
            $setId = $findSet();
            if (!$setId) {
                return;
            }
            $assigned = $db->fetchOne(
                $db->select()->from($table('catalog_product_entity'), 'entity_id')
                    ->where('attribute_set_id = ?', $setId)->limit(1)
            );
            if ($assigned) {
                throw new RuntimeException('Fixture attribute set still has products; refusing deletion.');
            }
            $om->create(Set::class)->load($setId)->delete();
        });
        $attempt('Delete bookmarks', function () use ($findUser, $db, $table): void {
            $user = $findUser();
            if ($user->getId()) {
                $db->delete($table('ui_bookmark'), ['user_id = ?' => (int)$user->getId()]);
            }
        });
        $attempt('Delete admin', function () use ($findUser): void {
            $user = $findUser();
            if ($user->getId()) {
                $user->delete();
            }
        });
        $roles = [];
        $attempt('Discover roles', function () use (&$roles, $om, $marker): void {
            $roles = $om->create(\Magento\Authorization\Model\ResourceModel\Role\Collection::class)
                ->addFieldToFilter('role_name', $marker)->addFieldToFilter('role_type', 'G')->getItems();
        });
        foreach ($roles as $role) {
            $attempt('Delete role ' . $role->getId(), function () use ($role, $db, $table): void {
                $assigned = $db->fetchOne(
                    $db->select()->from($table('authorization_role'), 'role_id')
                        ->where('parent_id = ?', $role->getId())->limit(1)
                );
                if ($assigned) {
                    throw new RuntimeException('Fixture role still has users; refusing deletion.');
                }
                $role->delete();
            });
        }
        break;

    default:
        throw new InvalidArgumentException('Unknown fixture action.');
}
echo "\nLOKI_FIXTURE_RESULT=" . json_encode($result, JSON_THROW_ON_ERROR) . "\n";
