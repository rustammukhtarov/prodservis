import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`UPDATE site_settings SET whatsapp = '+7 (925) 396-81-79'`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`UPDATE site_settings SET whatsapp = '+79260070880'
    WHERE whatsapp = '+7 (925) 396-81-79'`)
}
