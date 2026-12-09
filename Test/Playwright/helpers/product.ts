import {sql} from './admin';
import {sqlRows} from './grid';

function attributeValue(table: string, code: string, entityId: string, value: string): void {
    sql(`INSERT INTO catalog_product_entity_${table} (attribute_id, store_id, entity_id, value)
         SELECT attribute_id, 0, ${entityId}, '${value}' FROM eav_attribute WHERE attribute_code = '${code}' AND entity_type_id = 4`);
}

export function seedProducts(marker: string, count: number, typeId = 'simple'): string[] {
    const ids: string[] = [];
    for (let i = 1; i <= count; i++) {
        const sku = `${marker}-sku-${i}`;
        sql(`INSERT INTO catalog_product_entity (attribute_set_id, type_id, sku, has_options, required_options, created_at, updated_at)
             VALUES (4, '${typeId}', '${sku}', 0, 0, NOW(), NOW())`);
        const id = sqlRows(`SELECT entity_id FROM catalog_product_entity WHERE sku = '${sku}'`)[0][0];
        attributeValue('varchar', 'name', id, `${marker} Product ${i}`);
        attributeValue('varchar', 'url_key', id, `${marker}-product-${i}`);
        attributeValue('decimal', 'price', id, `${10 * i}.000000`);
        attributeValue('int', 'status', id, '1');
        attributeValue('int', 'visibility', id, '4');
        attributeValue('int', 'tax_class_id', id, '2');
        sql(`INSERT INTO catalog_product_website (product_id, website_id) VALUES (${id}, 1)`);
        sql(`INSERT INTO cataloginventory_stock_item (product_id, stock_id, qty, is_in_stock, website_id) VALUES (${id}, 1, 100, 1, 0)`);
        ids.push(id);
    }
    return ids;
}

export function assignCategory(productId: string, categoryId: string): void {
    sql(`INSERT INTO catalog_category_product (category_id, product_id, position) VALUES (${categoryId}, ${productId}, 0)`);
}

export function addTierPrice(productId: string, qty: number, price: number): void {
    sql(`INSERT INTO catalog_product_entity_tier_price (entity_id, all_groups, customer_group_id, qty, value, website_id)
         VALUES (${productId}, 1, 0, ${qty}, ${price}, 0)`);
}

export function getCategoryIds(productId: string): string[] {
    return sqlRows(`SELECT category_id FROM catalog_category_product WHERE product_id = ${productId} ORDER BY category_id`).map(row => row[0]);
}

export function getTierPrices(productId: string): string[] {
    return sqlRows(`SELECT FLOOR(qty), FORMAT(value, 2) FROM catalog_product_entity_tier_price WHERE entity_id = ${productId}`).map(row => row.join(':'));
}

export function getProducts(marker: string): Record<string, {sku: string, type: string, name: string, price: string, status: string}> {
    const products: Record<string, {sku: string, type: string, name: string, price: string, status: string}> = {};
    const rows = sqlRows(`SELECT e.entity_id, e.sku, e.type_id,
            (SELECT value FROM catalog_product_entity_varchar v JOIN eav_attribute a ON a.attribute_id = v.attribute_id AND a.attribute_code = 'name' AND a.entity_type_id = 4 WHERE v.entity_id = e.entity_id AND v.store_id = 0),
            (SELECT FORMAT(value, 2) FROM catalog_product_entity_decimal d JOIN eav_attribute a ON a.attribute_id = d.attribute_id AND a.attribute_code = 'price' AND a.entity_type_id = 4 WHERE d.entity_id = e.entity_id AND d.store_id = 0),
            (SELECT value FROM catalog_product_entity_int i JOIN eav_attribute a ON a.attribute_id = i.attribute_id AND a.attribute_code = 'status' AND a.entity_type_id = 4 WHERE i.entity_id = e.entity_id AND i.store_id = 0)
        FROM catalog_product_entity e WHERE e.sku LIKE '${marker}%' ORDER BY e.entity_id`);
    for (const [id, sku, type, name, price, status] of rows) {
        products[id] = {sku, type, name, price, status};
    }
    return products;
}

export function cleanupProducts(marker: string): void {
    sql(`DELETE FROM catalog_product_entity WHERE sku LIKE '${marker}%'`);
    sql(`DELETE FROM url_rewrite WHERE request_path LIKE '${marker}%'`);
}
