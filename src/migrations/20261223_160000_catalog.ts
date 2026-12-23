import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import assortment from './assortment.json'

function description(text: string) {
  const leaf = { type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }
  const block = { version: 1, format: '', indent: 0, direction: 'ltr' }
  return { root: { ...block, type: 'root', children: [
    { ...block, type: 'paragraph', textFormat: 0, textStyle: '', children: [leaf] },
  ] } }
}

// Однократное наполнение. Последующие правки в админке не перезаписываются.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const level of [false, true]) {
    const rows = assortment.categories.filter(c => !!c.parent === level)
    await db.execute(sql`
      INSERT INTO categories (title, slug, parent_id, sort, seo_description)
      SELECT c.title, c.slug, parent.id, c.sort, c.note
      FROM jsonb_to_recordset(${JSON.stringify(rows.map(c => ({ ...c, note: c.text })))}::jsonb)
        AS c(title text, slug text, parent text, sort integer, note text)
      LEFT JOIN categories parent ON parent.slug = c.parent
      ON CONFLICT (slug) DO UPDATE SET sort = excluded.sort,
        seo_description = COALESCE(categories.seo_description, excluded.seo_description)
    `)
  }

  const products = assortment.products.map(p => ({ ...p, body: description(p.text) }))
  await db.execute(sql`
    INSERT INTO products (title, slug, sku, category_id, unit, country, brand, storage, description, seo_description, stock, is_active)
    SELECT p.title, p.slug, p.sku, c.id, p.unit::enum_products_unit, p.country, p.brand,
      p.storage::enum_products_storage, p.body, p.text, 0, true
    FROM jsonb_to_recordset(${JSON.stringify(products)}::jsonb)
      AS p(title text, slug text, sku text, category text, unit text, country text,
           brand text, storage text, body jsonb, text text)
    JOIN categories c ON c.slug = p.category
    ON CONFLICT (slug) DO UPDATE SET is_active = true
    WHERE products.sku = excluded.sku AND products.guid1c IS NULL AND NOT products.is_active
  `)

  // Сохраняем тестовые записи и ссылки на них в истории заказов.
  await db.execute(sql`
    UPDATE products p SET is_active = false
    FROM jsonb_to_recordset(${JSON.stringify(assortment.demo)}::jsonb) AS d(sku text, title text)
    WHERE p.sku = d.sku AND p.title = d.title AND NULLIF(p.guid1c, '') IS NULL
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE products p SET is_active = false FROM
      jsonb_to_recordset(${JSON.stringify(assortment.products)}::jsonb) AS d(slug text, sku text)
    WHERE p.sku = d.sku AND p.slug = d.slug AND p.guid1c IS NULL
  `)
  await db.execute(sql`
    UPDATE products p SET is_active = true FROM
      jsonb_to_recordset(${JSON.stringify(assortment.demo)}::jsonb) AS d(sku text, title text)
    WHERE p.sku = d.sku AND p.title = d.title AND NULLIF(p.guid1c, '') IS NULL
  `)
}
