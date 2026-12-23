import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import changes from './botanica-packs.json'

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
    return { sku: r.sku, slug: r.slug, src, dst, body: dst.text ? description(dst.text) : null }
  })
  await db.execute(sql`
    UPDATE products p SET
      country = CASE WHEN dst ? 'country' AND p.country IS NOT DISTINCT FROM (src->>'country')
        THEN dst->>'country' ELSE p.country END,
      cut = CASE WHEN dst ? 'cut' AND p.cut IS NOT DISTINCT FROM (src->>'cut')
        THEN dst->>'cut' ELSE p.cut END,
      ean = CASE WHEN dst ? 'ean' AND p.ean IS NOT DISTINCT FROM (src->>'ean')
        THEN dst->>'ean' ELSE p.ean END,
      grade = CASE WHEN dst ? 'grade' AND p.grade IS NOT DISTINCT FROM (src->>'grade')
        THEN dst->>'grade' ELSE p.grade END,
      packaging = CASE WHEN dst ? 'packaging' AND p.packaging IS NOT DISTINCT FROM (src->>'packaging')
        THEN dst->>'packaging' ELSE p.packaging END,
      portion = CASE WHEN dst ? 'portion' AND p.portion IS NOT DISTINCT FROM (src->>'portion')
        THEN dst->>'portion' ELSE p.portion END,
      source_url = CASE WHEN dst ? 'sourceUrl' AND p.source_url IS NOT DISTINCT FROM (src->>'sourceUrl')
        THEN dst->>'sourceUrl' ELSE p.source_url END,
      photo_note = CASE WHEN dst ? 'photoNote' AND p.photo_note IS NOT DISTINCT FROM (src->>'photoNote')
        THEN dst->>'photoNote' ELSE p.photo_note END,
      description = CASE WHEN body IS NOT NULL AND p.description #>> '{root,children,0,children,0,text}' = src->>'text'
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
