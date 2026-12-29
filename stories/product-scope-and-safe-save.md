%title: Product scope and safe saves
%status: pending
---

**As a** catalog administrator,  
**I want to** edit products safely in the selected scope,  
**So that** unrelated catalog data and other store views remain intact.

## Acceptance Criteria

### when-opening-an-existing-product

**Given** a product with categories, tier prices, media, options, links, website assignments and store overrides  
**When** I open its Loki editor without saving  
**Then** all persisted values and associations remain unchanged.

### when-saving-one-default-value

**Given** a product with populated associations and store overrides  
**When** I change only its default name and save  
**Then** the new default name persists  
**And** omitted categories, tier prices, media, options, links, website assignments and store overrides remain unchanged.

### when-editing-a-store-value

**Given** default values and distinct overrides in two store views  
**When** I edit a store-scoped field in one store view  
**Then** only that store override changes  
**And** default values, sibling overrides and global attributes retain their previous values.

### when-restoring-default-inheritance

**Given** a store-scoped field has a saved override  
**When** I select Use Default Value and save  
**Then** its override is removed rather than replaced with a copy  
**And** changing the default later changes the inherited value in that store  
**And** sibling overrides remain unchanged.

### when-switching-store-scope

**Given** inherited values and explicit overrides including empty optional values  
**When** I switch between All Store Views and individual store views  
**Then** each scope displays its effective values and correct inheritance controls  
**And** unsaved edits are not silently committed or applied to another scope.

### when-saving-empty-zero-or-false

**Given** an optional store-scoped field with a nonempty default, a numeric field allowing zero and a boolean field allowing false  
**When** I explicitly save empty, zero or false with inheritance disabled  
**Then** each explicit value remains distinct from Use Default Value after reopening  
**And** omitted fields keep their existing values and inheritance state.

### when-saving-a-website-scoped-value

**Given** website-scoped pricing with separate values on two websites  
**When** I change a price in a store belonging to one website  
**Then** the affected website's stores share the new price according to native price scope  
**And** the other website's price and unrelated store-scoped overrides remain unchanged.

### when-clearing-an-association-explicitly

**Given** populated categories, links, options and tier prices  
**When** I explicitly clear one supported association collection and save  
**Then** that collection is cleared  
**And** collections omitted from the edit remain populated and unchanged.

### when-validation-fails

**Given** I have edited several fields  
**When** a required field, SKU uniqueness rule or numeric/date constraint fails client or server validation  
**Then** the product is not partially saved  
**And** field-specific errors are accessible  
**And** my submitted values, scope, inheritance selections and nested rows remain available for correction in Loki.

### when-correcting-a-rejected-submission

**Given** a rejected submission with retained input  
**When** I correct the invalid value and save again  
**Then** the corrected input persists exactly once  
**And** stale errors disappear without losing unrelated edits.

### when-a-save-request-fails

**Given** unsaved changes in Loki  
**When** a network failure or server error prevents saving  
**Then** no success message is shown  
**And** the entered values remain available for retry  
**And** retrying does not duplicate options, links or tier-price rows.

### when-selecting-a-save-action

**Given** a valid new or existing product  
**When** I use Save, Save and Continue, Save and New or Save and Duplicate where native Magento offers that action  
**Then** the corresponding persistence and navigation behavior matches native Magento  
**And** the resulting edit/new form stays in Loki with the correct product type, attribute set and scope  
**And** duplication creates a distinct product without altering the source.

### when-cancelling-or-deleting

**Given** an existing product with unsaved edits  
**When** I cancel or confirm deletion  
**Then** cancellation does not persist edits and confirmed deletion removes only the selected product  
**And** declining deletion leaves the product intact.
