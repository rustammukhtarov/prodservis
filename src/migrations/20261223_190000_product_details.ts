import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import details from './product-details.json'

function description(text: string) {
  const leaf = { type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }
  const block = { version: 1, format: '', indent: 0, direction: 'ltr' }
  return { root: { ...block, type: 'root', children: [
    { ...block, type: 'paragraph', textFormat: 0, textStyle: '', children: [leaf] },
  ] } }
}


export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE products
    ADD COLUMN IF NOT EXISTS portion varchar,
    ADD COLUMN IF NOT EXISTS packaging varchar,
    ADD COLUMN IF NOT EXISTS pieces varchar,
    ADD COLUMN IF NOT EXISTS pack_mark varchar,
    ADD COLUMN IF NOT EXISTS variety varchar,
    ADD COLUMN IF NOT EXISTS grade varchar,
    ADD COLUMN IF NOT EXISTS caliber varchar,
    ADD COLUMN IF NOT EXISTS item_size varchar,
    ADD COLUMN IF NOT EXISTS color varchar,
    ADD COLUMN IF NOT EXISTS cut varchar,
    ADD COLUMN IF NOT EXISTS processing varchar,
    ADD COLUMN IF NOT EXISTS fat_content varchar,
    ADD COLUMN IF NOT EXISTS flavor varchar,
    ADD COLUMN IF NOT EXISTS sugar_info varchar,
    ADD COLUMN IF NOT EXISTS energy varchar,
    ADD COLUMN IF NOT EXISTS manufacturer varchar,
    ADD COLUMN IF NOT EXISTS ean varchar,
    ADD COLUMN IF NOT EXISTS source_url varchar,
    ADD COLUMN IF NOT EXISTS photo_note varchar,
    ADD COLUMN IF NOT EXISTS source_title varchar`)
  const rows = details.map(d => ({ ...d, body: description(d.text) }))
  await db.execute(sql`
    UPDATE products p SET
      title = d->>'title',
      description = CASE WHEN p.description #>> '{root,children,0,children,0,text}' = d->>'oldText'
        THEN d->'body' ELSE p.description END,
      seo_description = CASE WHEN p.seo_description = d->>'oldText' THEN d->>'seo' ELSE p.seo_description END,
      brand = CASE WHEN p.brand IS NOT DISTINCT FROM d->>'oldBrand' THEN d->>'brand' ELSE p.brand END,
      country = CASE WHEN p.country IS NOT DISTINCT FROM d->>'oldCountry' THEN d->>'country' ELSE p.country END,
      category_id = CASE WHEN d ? 'moveTo' AND p.category_id = (SELECT id FROM categories WHERE slug=d->>'oldCat')
        THEN (SELECT id FROM categories WHERE slug=d->>'moveTo') ELSE p.category_id END,
      pack_qty = COALESCE(p.pack_qty, d->>'packQty'),
      shelf_life = COALESCE(p.shelf_life, d->>'shelfLife'),
      portion = d->>'portion',
      packaging = d->>'packaging',
      pieces = d->>'pieces',
      pack_mark = d->>'packMark',
      variety = d->>'variety',
      grade = d->>'grade',
      caliber = d->>'caliber',
      item_size = d->>'itemSize',
      color = d->>'color',
      cut = d->>'cut',
      processing = d->>'processing',
      fat_content = d->>'fatContent',
      flavor = d->>'flavor',
      sugar_info = d->>'sugarInfo',
      energy = d->>'energy',
      manufacturer = d->>'manufacturer',
      ean = d->>'ean',
      source_url = d->>'sourceUrl',
      photo_note = d->>'photoNote',
      source_title = d->>'sourceTitle',
      updated_at = now()
    FROM jsonb_array_elements(${JSON.stringify(rows)}::jsonb) AS data(d)
    WHERE p.sku=d->>'sku' AND p.slug=d->>'slug' AND p.title=d->>'sourceTitle' AND p.source_title IS NULL
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  const rows = details.map(d => ({ ...d, body: description(d.oldText) }))
  await db.execute(sql`
    UPDATE products p SET title=p.source_title,
      description=CASE WHEN p.description #>> '{root,children,0,children,0,text}'=d->>'text' THEN d->'body' ELSE p.description END,
      seo_description=CASE WHEN p.seo_description=d->>'seo' THEN d->>'oldText' ELSE p.seo_description END,
      brand=CASE WHEN p.brand IS NOT DISTINCT FROM d->>'brand' THEN d->>'oldBrand' ELSE p.brand END,
      country=CASE WHEN p.country IS NOT DISTINCT FROM d->>'country' THEN d->>'oldCountry' ELSE p.country END,
      pack_qty=NULLIF(p.pack_qty,d->>'packQty'), shelf_life=NULLIF(p.shelf_life,d->>'shelfLife'),
      category_id=CASE WHEN p.category_id=(SELECT id FROM categories WHERE slug=d->>'moveTo')
        THEN (SELECT id FROM categories WHERE slug=d->>'oldCat') ELSE p.category_id END
    FROM jsonb_array_elements(${JSON.stringify(rows)}::jsonb) AS data(d)
    WHERE p.sku=d->>'sku' AND p.title=d->>'title' AND p.source_title IS NOT NULL
  `)
  await db.execute(sql`ALTER TABLE products
    DROP COLUMN IF EXISTS portion,
    DROP COLUMN IF EXISTS packaging,
    DROP COLUMN IF EXISTS pieces,
    DROP COLUMN IF EXISTS pack_mark,
    DROP COLUMN IF EXISTS variety,
    DROP COLUMN IF EXISTS grade,
    DROP COLUMN IF EXISTS caliber,
    DROP COLUMN IF EXISTS item_size,
    DROP COLUMN IF EXISTS color,
    DROP COLUMN IF EXISTS cut,
    DROP COLUMN IF EXISTS processing,
    DROP COLUMN IF EXISTS fat_content,
    DROP COLUMN IF EXISTS flavor,
    DROP COLUMN IF EXISTS sugar_info,
    DROP COLUMN IF EXISTS energy,
    DROP COLUMN IF EXISTS manufacturer,
    DROP COLUMN IF EXISTS ean,
    DROP COLUMN IF EXISTS source_url,
    DROP COLUMN IF EXISTS photo_note,
    DROP COLUMN IF EXISTS source_title`)
}
