%title: Native catalog fields in Loki
%status: pending
---

**As a** catalog administrator,  
**I want to** manage native product data inside Loki,  
**So that** I do not need the core editor to complete ordinary catalog work.

## Acceptance Criteria

### when-creating-a-product

**Given** native product types and available attribute sets  
**When** I select a type and attribute set and create a product  
**Then** applicable required, custom and type-specific attributes render and persist  
**And** invalid or unavailable selections produce a recoverable error.

### when-changing-an-attribute-set-or-product-type

**Given** an existing product with populated attributes and associations  
**When** I perform a type or attribute-set change supported by native Magento  
**Then** available fields and retained/removed values match native Magento rules  
**And** unsupported transitions are rejected without data loss.

### when-managing-categories

**Given** nested categories and existing assignments  
**When** I search, select, deselect or create a category using the product editor  
**Then** the saved assignments match my selection and the category tree is updated  
**And** category creation respects category ACL and validation  
**And** saving an unrelated field does not clear assignments.

### when-managing-media

**Given** images with labels, positions, roles and store-specific metadata  
**When** I upload valid images, reorder them, change roles/labels, hide or remove an image  
**Then** the gallery and storefront roles persist in the selected scope  
**And** invalid uploads are rejected without deleting existing media  
**And** external-video entries can be managed when the native video integration is configured.

### when-managing-prices

**Given** the installation's currency and price scope configuration  
**When** I edit price, cost, tax class, special price and its date range  
**Then** persisted values and effective prices follow native scope and date rules  
**And** invalid numbers or date ranges cannot silently replace existing values.

### when-managing-tier-prices

**Given** website and customer-group price rows  
**When** I add, edit or remove quantity tiers and fixed/percentage discounts supported by native Magento  
**Then** rows round-trip with their website, group, quantity and pricing mode intact  
**And** duplicate or invalid tiers are rejected with recoverable input  
**And** editing an unrelated field preserves every existing tier.

### when-managing-inventory

**Given** MSI sources and stocks available to a product  
**When** I assign/unassign sources and edit source quantity/status or advanced inventory settings  
**Then** source items and stock configuration persist under native validation rules  
**And** unedited source items remain unchanged  
**And** salability follows native inventory behavior rather than a legacy quantity-only approximation.

### when-changing-website-assignments

**Given** multiple available websites  
**When** I add or remove product website assignments  
**Then** only the selected assignments change  
**And** affected website-scoped data follows native Magento behavior  
**And** unavailable or unauthorized website IDs are not silently accepted.

### when-editing-content-and-seo

**Given** product descriptions, short descriptions and SEO values in default and store scope  
**When** I edit content, URL key, meta title, keywords or description  
**Then** values and inheritance round-trip without unwanted encoding or markup loss  
**And** URL-key validation and redirect generation follow native settings  
**And** administrator-entered text cannot execute outside its intended content context.

### when-editing-design-and-scheduling

**Given** native Magento Open Source design, layout and scheduled-design options  
**When** I change layout/design selections and applicable date ranges  
**Then** valid values persist and apply under native rules  
**And** invalid selections or dates remain recoverable  
**And** no Adobe Commerce staging capability is required.

### when-managing-customizable-options

**Given** supported text, file, select and date option types  
**When** I add, reorder, edit or remove options and option values  
**Then** titles, required flags, prices, pricing modes, SKUs and type-specific constraints persist  
**And** invalid nested rows identify the error without losing other rows  
**And** omitted options survive unrelated saves.

### when-managing-product-links

**Given** available related, upsell and cross-sell products  
**When** I search, select, reorder or remove linked products  
**Then** each relationship and its position persists independently  
**And** a missing/deleted linked product produces recoverable feedback  
**And** untouched relationships are preserved.

### when-managing-product-reviews

**Given** a product with reviews and an administrator with review permissions  
**When** I use the product's review management controls  
**Then** native review listing, filtering, creation/editing and moderation actions remain reachable and functional  
**And** product edits do not alter reviews  
**And** review actions enforce their own ACL.
