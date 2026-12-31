# Loki_AdminProduct

**A drop-in alternative for the products grid and product edit page in the Magento 2 Admin Panel (**Catalog > Products (Loki)**), built with [Loki Admin Components](https://github.com/LokiExtensions/Loki_AdminComponents) instead of the KnockoutJS-based UI components.**

The grid is driven by the core UI component `product_listing`: columns, filters, keyword search, sorting, paging, mass actions (Delete, Change status, Update attributes) and row actions come from that listing. The Loki grid shares its bookmarks with the core grid and posts its mass actions to the original core controllers.

Simple, virtual, configurable, bundle, grouped and downloadable products open a Loki form driven by the core UI component `product_form`: the product details, content, search engine optimization, design, gift options, websites, advanced pricing and advanced inventory fields, plus the core buttons (Save, Save & New, Save & Duplicate, Save & Close, Back). The form also has a store view switcher, a category tree and editors for images, tier prices, customizable options, related, up-sell and cross-sell products, configurations, bundle items, grouped products and downloadable links and samples. Product reviews are listed with links to the core review editor. The form posts to `catalog/product/save`, like the core form.

Limitations compared to the core page:

- Videos are listed and kept, but can only be added or changed in the core editor.
- Images per variation, swatch data and bulk price or quantity entry for configurations are not offered.
- Per-store titles of customizable options are not handled separately.

Use the button **Open in Core Editor** for these. Products of other types open the core product form.

## Installation
```bash
composer require loki/magento2-admin-product
bin/magento module:enable Loki_AdminProduct
```

## Permissions
The grid and form require the ACL resource `Magento_Catalog::products`, like the core pages.
