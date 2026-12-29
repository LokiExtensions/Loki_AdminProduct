%title: Native product types
%status: pending
---

**As a** catalog administrator,  
**I want to** manage every Magento Open Source product type in Loki,  
**So that** complex products do not require a fallback editor.

## Acceptance Criteria

### when-editing-simple-and-virtual-products

**Given** simple and virtual products  
**When** I create or edit each type  
**Then** type-specific weight, inventory, pricing and option behavior matches native Magento  
**And** the saved type and entered attributes survive reopening in Loki.

### when-generating-configurable-variations

**Given** eligible configurable attributes and attribute options  
**When** I select variation axes and generate or associate child products  
**Then** configurable attributes, child links and chosen variation data persist  
**And** existing child stock, media and prices are preserved unless explicitly changed  
**And** invalid or duplicate combinations are rejected without losing the variation selection.

### when-editing-configurable-associations

**Given** an existing configurable with associated children  
**When** I change variation labels, associations or supported variation overrides  
**Then** selections reopen correctly and storefront option selection resolves to the intended children  
**And** removing an association does not delete the child product.

### when-managing-bundle-options

**Given** a bundle with multiple option types and selections  
**When** I add, edit, reorder or remove options and selections  
**Then** required flags, default selections, quantities and user-defined quantity flags persist  
**And** fixed/dynamic SKU, weight and pricing plus shipment settings follow native behavior  
**And** invalid selections do not erase other options.

### when-managing-grouped-products

**Given** eligible associated products  
**When** I add, remove or reorder grouped associations and edit default quantities  
**Then** links, positions and quantities round-trip  
**And** an unrelated save preserves all grouped associations  
**And** removing an association does not delete its product.

### when-managing-downloadable-products

**Given** downloadable links and samples with file or URL sources  
**When** I create, edit, reorder or remove them  
**Then** titles, prices, download limits, shareability and separately-purchasable settings persist  
**And** upload and URL validation failures preserve other submitted rows  
**And** omitted files/links/samples remain intact after unrelated saves.

### when-opening-any-supported-native-type

**Given** any native Magento Open Source product type  
**When** I open its product editor or follow a post-save edit action  
**Then** the type's management controls render in Loki  
**And** redirecting to the core editor or merely offering an Open in Core Editor link does not satisfy this scenario.
