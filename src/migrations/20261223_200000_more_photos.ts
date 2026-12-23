import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import extra from './extra-details.json'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS cooking varchar`)
  await db.execute(sql`
    UPDATE products p SET
      source_url=d->>'sourceUrl', photo_note=COALESCE(p.photo_note,d->>'photoNote'),
      energy=COALESCE(p.energy,d->>'energy'), cooking=COALESCE(p.cooking,d->>'cooking'),
      country=COALESCE(p.country,d->>'country'), manufacturer=COALESCE(p.manufacturer,d->>'manufacturer'),
      shelf_life=COALESCE(p.shelf_life,d->>'shelfLife'), updated_at=now()
    FROM jsonb_array_elements(${JSON.stringify(extra)}::jsonb) AS data(d)
    WHERE p.sku=d->>'sku' AND p.source_title IS NOT NULL AND p.source_url IS NULL
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE products p SET source_url=NULL,
      photo_note=NULLIF(p.photo_note,d->>'photoNote'), energy=NULLIF(p.energy,d->>'energy'),
      country=NULLIF(p.country,d->>'country'), manufacturer=NULLIF(p.manufacturer,d->>'manufacturer'),
      shelf_life=NULLIF(p.shelf_life,d->>'shelfLife')
    FROM jsonb_array_elements(${JSON.stringify(extra)}::jsonb) AS data(d)
    WHERE p.sku=d->>'sku' AND p.source_url=d->>'sourceUrl'
  `)
  await db.execute(sql`ALTER TABLE products DROP COLUMN IF EXISTS cooking`)
}
