import type { Payload } from 'payload'

import { buildPriceContext, type CustomerLike } from './priceContext'
import { type Agreement, moscowDay, resolvePrice, type ResolvedPrice } from './resolvePrice'

type Rel = number | { id: number } | null | undefined
const idOf = (v: Rel) => (v == null ? null : typeof v === 'object' ? v.id : v)

const DAY = 24 * 60 * 60 * 1000

/**
 * Цены для списка товаров глазами конкретного посетителя.
 * Единственное место, где сервер читает закрытые прайсы, — наружу уходит только итог.
 *
 * @param customer  вошедший клиент или null для гостя
 * @param buyerId   юрлицо, от имени которого клиент смотрит каталог (для физлица — null)
 * @param date      дата доставки, на которую считаются цены
 */
export async function getPrices(
  payload: Payload,
  opts: { customer: CustomerLike | null; buyerId?: number | null; productIds: number[]; date?: Date },
): Promise<Map<number, ResolvedPrice | null>> {
  const date = opts.date ?? new Date()
  if (opts.customer?.status !== 'active' || !opts.buyerId || !opts.productIds.length) return new Map()

  const buyer = await payload
    .findByID({ collection: 'buyers', id: opts.buyerId, depth: 1, overrideAccess: true })
    .catch(() => null)
  const ctx = buildPriceContext(opts.customer, buyer, date)
  if (!ctx.buyerIds?.length) return new Map()

  const products = await payload.find({
    collection: 'products',
    where: { id: { in: opts.productIds } },
    limit: opts.productIds.length || 1,
    depth: 0,
    overrideAccess: true,
    select: { prices: true },
  })

  // Торги сети и инд. цены покупателя, которые могут действовать на эту дату (±1 день на часовой пояс).
  const agreements: Agreement[] = []
  const targets = [
    ...(ctx.groupId != null ? [{ and: [{ kind: { equals: 'tender' } }, { group: { equals: ctx.groupId } }] }] : []),
    ...(ctx.buyerIds?.length ? [{ and: [{ kind: { equals: 'individual' } }, { buyer: { in: ctx.buyerIds } }] }] : []),
  ]
  if (targets.length) {
    const found = await payload.find({
      collection: 'price-agreements',
      where: {
        and: [
          { or: targets },
          { validFrom: { less_than_equal: new Date(date.getTime() + DAY).toISOString() } },
          { validTo: { greater_than_equal: new Date(date.getTime() - DAY).toISOString() } },
        ],
      } as never,
      limit: 200,
      depth: 0,
      overrideAccess: true,
    })
    for (const a of found.docs) {
      agreements.push({
        id: a.id,
        kind: a.kind,
        groupId: idOf(a.group as Rel),
        buyerId: idOf(a.buyer as Rel),
        validFrom: moscowDay(a.validFrom),
        validTo: moscowDay(a.validTo),
        prices: new Map((a.items ?? []).map((it) => [String(idOf(it.product as Rel)), it.price])),
      })
    }
  }

  const out = new Map<number, ResolvedPrice | null>()
  for (const p of products.docs) {
    const base = (p.prices ?? []).map((row) => ({ priceTypeId: idOf(row.priceType as Rel) as number, value: row.value }))
    out.set(p.id, resolvePrice(p.id, base, ctx, agreements))
  }
  return out
}
