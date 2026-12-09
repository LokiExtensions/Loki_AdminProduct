# Loki_AdminProduct

**A drop-in alternative for the products grid and product edit page in the Magento 2 Admin Panel (**Catalog > Products (Loki)**), built with [Loki Admin Components](https://github.com/LokiExtensions/Loki_AdminComponents) instead of the KnockoutJS-based UI components.**

The grid is driven by the core UI component `product_listing`: columns, filters, keyword search, sorting, paging, mass actions (Delete, Change status, Update attributes) and row actions come from that listing. The Loki grid shares its bookmarks with the core grid and posts its mass actions to the original core controllers.

Editing a simple or virtual product opens a Loki form driven by the core UI component `product_form`: the product details, content, search engine optimization, design, gift options, websites, advanced pricing and advanced inventory fields, plus the core buttons (Save, Save & New, Save & Duplicate, Save & Close, Back). The form posts to `catalog/product/save`, like the core form, including the data that the Loki form does not show (like categories, images, tier prices and related products), so this data is kept.

Not (yet) available compared to the core page: the category selector, the image gallery, customizable options, tier prices, related products, product reviews, downloadable information and configurations. Use the button **Open in Core Editor** to edit these. Products of other types (like configurable, bundle or grouped products) open the core product form.

## Installation
```bash
composer require loki/magento2-admin-product
bin/magento module:enable Loki_AdminProduct
```

## Permissions
The grid and form require the ACL resource `Magento_Catalog::products`, like the core pages.
