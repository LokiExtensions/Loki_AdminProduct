%title: Product grid and authorization
%status: pending
---

**As an** authorized catalog administrator,  
**I want to** find products and perform only permitted actions,  
**So that** product management is efficient without bypassing Magento security.

## Acceptance Criteria

### when-using-the-product-grid

**Given** products spanning types, websites, statuses and attribute sets  
**When** I search, filter, sort, paginate, select columns and save/reload a grid view  
**Then** displayed rows, counts and retained view settings match native Magento semantics  
**And** row editing and type-specific Add Product actions open the correct Loki form.

### when-applying-mass-actions

**Given** a filtered product selection including explicit and all-matching selections  
**When** I confirm a permitted mass status, attribute-update or delete action  
**Then** only selected products change  
**And** excluded products and rows outside the selection remain unchanged  
**And** partial failures are reported without claiming every product succeeded.

### when-exporting-products

**Given** the native product grid's available export actions and a filtered selection  
**When** I export using an action offered by the installed Magento version  
**Then** columns, selected rows and data formats match that native action  
**And** no new export capability is implied when native Magento does not offer one.

### when-catalog-permission-is-denied

**Given** an authenticated administrator without product permission  
**When** they access Loki grid/form or directly submit a product mutation  
**Then** access is denied server-side  
**And** no product data changes or protected product data is disclosed.

### when-an-action-specific-permission-is-denied

**Given** a role allowed to view products but denied a native action-specific resource  
**When** they attempt that action through UI or direct request  
**Then** native ACL restrictions apply to save, delete, mass actions, categories, media and reviews as applicable  
**And** hiding a button is not the only enforcement.

### when-the-form-key-is-invalid

**Given** a product mutation request with a missing or invalid form key  
**When** the request reaches the save, delete, upload or mass-action endpoint  
**Then** Magento rejects it without modifying data  
**And** a valid form key with sufficient permissions permits the corresponding valid action.

### when-the-session-expires

**Given** an expired admin session and unsaved edits  
**When** I attempt an action  
**Then** Magento requires authentication and does not report a successful save  
**And** protected data is not returned to an unauthenticated request.

### when-hidden-association-data-is-stale-or-forged

**Given** a product whose persisted associations differ from a stale or tampered hidden form payload  
**When** I save an unrelated editable field  
**Then** hidden data cannot silently replace categories, media, options, tier prices or product links  
**And** invalid association references are rejected or reconciled under native validation without partial data loss  
**And** an intentional visible association edit remains distinguishable from an untouched hidden value.

### when-request-identifiers-or-noneditable-fields-are-forged

**Given** a product opened in a permitted type, attribute set and scope  
**When** a request supplies conflicting or invalid product/store/type/set identifiers or fields that are noneditable in that context  
**Then** server-side validation and authorization prevent unauthorized changes  
**And** another product or scope is not modified  
**And** protected fields are ignored or rejected rather than silently persisted.
