import type { ID, PriceContext } from './resolvePrice'

type Rel<T = object> = ID | ({ id: ID } & Partial<T>) | null | undefined

const idOf = (value: Rel<unknown>): ID | null =>
  value == null ? null : typeof value === 'object' ? value.id : value

export interface BuyerLike {
  id: ID
  isActive?: boolean | null
  group?: Rel
  priceType?: Rel
  /** Контрагент партнёра — у него берутся сеть и прайс, если у партнёра не заданы. */
  parent?: Rel<BuyerLike>
}

export interface CustomerLike {
  id: ID
  status?: string | null
  segment?: string | null
  buyers?: readonly Rel<unknown>[] | null
}

/** Только условия активного покупателя, привязанного к аккаунту. */
export function buildPriceContext(
  customer: CustomerLike | null | undefined,
  buyer: BuyerLike | null | undefined,
  date: Date = new Date(),
): PriceContext {
  if (customer?.status !== 'active' || !buyer || buyer.isActive === false) return { date }
  const linked = customer.buyers?.some((b) => String(idOf(b)) === String(buyer.id))
  if (!linked) return { date }

  const parent =
    buyer.parent && typeof buyer.parent === 'object' && buyer.parent.isActive !== false ? buyer.parent : null
  return {
    date,
    buyerIds: parent ? [buyer.id, parent.id] : [buyer.id],
    groupId: idOf(buyer.group) ?? idOf(parent?.group),
    priceTypeId: idOf(buyer.priceType) ?? idOf(parent?.priceType),
  }
}
