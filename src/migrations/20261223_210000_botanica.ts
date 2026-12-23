import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import changes from './botanica.json'

function description(text: string) {
  const leaf = { type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }
  const block = { version: 1, format: '', indent: 0, direction: 'ltr' }
  return { root: { ...block, type: 'root', children: [
    { ...block, type: 'paragraph', textFormat: 0, textStyle: '', children: [leaf] },
  ] } }
}


async function apply(db: MigrateUpArgs['db'], reverse: boolean) {
  const rows = changes.map(r => {
    const src = reverse ? r.after : r.before
    const dst = reverse ? r.before : r.after
    return { sku: r.sku, slug: r.slug, src, dst, body: description(dst.text) }
  })
  await db.execute(sql`
    UPDATE products p SET
      caliber = CASE WHEN dst ? 'caliber' AND p.caliber IS NOT DISTINCT FROM (src->>'caliber')
        THEN dst->>'caliber' ELSE p.caliber END,
      color = CASE WHEN dst ? 'color' AND p.color IS NOT DISTINCT FROM (src->>'color')
        THEN dst->>'color' ELSE p.color END,
      country = CASE WHEN dst ? 'country' AND p.country IS NOT DISTINCT FROM (src->>'country')
        THEN dst->>'country' ELSE p.country END,
      cut = CASE WHEN dst ? 'cut' AND p.cut IS NOT DISTINCT FROM (src->>'cut')
        THEN dst->>'cut' ELSE p.cut END,
      ean = CASE WHEN dst ? 'ean' AND p.ean IS NOT DISTINCT FROM (src->>'ean')
        THEN dst->>'ean' ELSE p.ean END,
      energy = CASE WHEN dst ? 'energy' AND p.energy IS NOT DISTINCT FROM (src->>'energy')
        THEN dst->>'energy' ELSE p.energy END,
      fat_content = CASE WHEN dst ? 'fatContent' AND p.fat_content IS NOT DISTINCT FROM (src->>'fatContent')
        THEN dst->>'fatContent' ELSE p.fat_content END,
      flavor = CASE WHEN dst ? 'flavor' AND p.flavor IS NOT DISTINCT FROM (src->>'flavor')
        THEN dst->>'flavor' ELSE p.flavor END,
      grade = CASE WHEN dst ? 'grade' AND p.grade IS NOT DISTINCT FROM (src->>'grade')
        THEN dst->>'grade' ELSE p.grade END,
      manufacturer = CASE WHEN dst ? 'manufacturer' AND p.manufacturer IS NOT DISTINCT FROM (src->>'manufacturer')
        THEN dst->>'manufacturer' ELSE p.manufacturer END,
      pack_qty = CASE WHEN dst ? 'packQty' AND p.pack_qty IS NOT DISTINCT FROM (src->>'packQty')
        THEN dst->>'packQty' ELSE p.pack_qty END,
      packaging = CASE WHEN dst ? 'packaging' AND p.packaging IS NOT DISTINCT FROM (src->>'packaging')
        THEN dst->>'packaging' ELSE p.packaging END,
      portion = CASE WHEN dst ? 'portion' AND p.portion IS NOT DISTINCT FROM (src->>'portion')
        THEN dst->>'portion' ELSE p.portion END,
      processing = CASE WHEN dst ? 'processing' AND p.processing IS NOT DISTINCT FROM (src->>'processing')
        THEN dst->>'processing' ELSE p.processing END,
      seo_description = CASE WHEN dst ? 'seo' AND p.seo_description IS NOT DISTINCT FROM (src->>'seo')
        THEN dst->>'seo' ELSE p.seo_description END,
      source_url = CASE WHEN dst ? 'sourceUrl' AND p.source_url IS NOT DISTINCT FROM (src->>'sourceUrl')
        THEN dst->>'sourceUrl' ELSE p.source_url END,
      sugar_info = CASE WHEN dst ? 'sugarInfo' AND p.sugar_info IS NOT DISTINCT FROM (src->>'sugarInfo')
        THEN dst->>'sugarInfo' ELSE p.sugar_info END,
      title = CASE WHEN dst ? 'title' AND p.title IS NOT DISTINCT FROM (src->>'title')
        THEN dst->>'title' ELSE p.title END,
      description = CASE WHEN p.description #>> '{root,children,0,children,0,text}' = src->>'text'
        AND jsonb_array_length(p.description #> '{root,children}') = 1
        AND jsonb_array_length(p.description #> '{root,children,0,children}') = 1
        THEN body ELSE p.description END,
      updated_at = now()
    FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
      AS data(sku text, slug text, src jsonb, dst jsonb, body jsonb)
    WHERE p.sku=data.sku AND p.slug=data.slug AND p.brand='Botanica'
  `)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await apply(db, false)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await apply(db, true)
}
