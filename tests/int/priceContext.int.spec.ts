import { describe, expect, it } from 'vitest'

import { checkMinOrder } from '@/lib/orderRules'
import { buildPriceContext } from '@/lib/pricing/priceContext'
import { resolvePrice } from '@/lib/pricing/resolvePrice'
import { validateInn } from '@/collections/SupplierApplications'

const RETAIL = 25
const base = [
  { priceTypeId: 3, value: 101 },
  { priceTypeId: 4, value: 102 },
  { priceTypeId: RETAIL, value: 120 },
  { priceTypeId: 30, value: 125 },
]
const date = new Date('2026-10-19T10:00:00+03:00')

// Контрагент (сеть 7, Прайс 3) и его партнёр без своих условий.
const counterparty = { id: 100, group: 7, priceType: 3 }
const partner = { id: 101, parent: counterparty }
const restaurant = { id: 1, status: 'active', segment: 'horeca', buyers: [{ id: 101 }, 100] }

describe('buildPriceContext', () => {
  it('гость не получает цену даже при наличии Прайса 30', () => {
    expect(resolvePrice(1, base, buildPriceContext(null, null, date))).toBeNull()
  })

  it('заблокированный клиент не получает условия партнёра', () => {
    expect(buildPriceContext({ ...restaurant, status: 'blocked' }, partner, date)).toEqual({ date })
  })

  it('не наследует цены отключённого контрагента', () => {
    const ctx = buildPriceContext(restaurant, { ...partner, parent: { ...counterparty, isActive: false } }, date)
    expect(ctx.buyerIds).toEqual([101])
    expect(resolvePrice(1, base, ctx)).toBeNull()
  })

  it('клиент на проверке не видит цен', () => {
    const ctx = buildPriceContext({ ...restaurant, status: 'pending' }, partner, date)
    expect(resolvePrice(1, base, ctx)).toBeNull()
  })

  it('партнёр без своих условий берёт сеть и прайс у контрагента', () => {
    const ctx = buildPriceContext(restaurant, partner, date)
    expect(ctx).toMatchObject({ buyerIds: [101, 100], groupId: 7, priceTypeId: 3 })
    expect(resolvePrice(1, base, ctx)).toMatchObject({ price: 101, source: 'price-type' })
  })

  it('свой прайс партнёра важнее прайса контрагента', () => {
    const ctx = buildPriceContext(restaurant, { ...partner, priceType: { id: 4 } }, date)
    expect(ctx.priceTypeId).toBe(4)
  })

  it('чужое юрлицо — без цен', () => {
    const ctx = buildPriceContext(restaurant, { id: 555, priceType: 3 }, date)
    expect(ctx.buyerIds).toBeUndefined()
    expect(resolvePrice(1, base, ctx)).toBeNull()
  })

  it('неактивное в 1С юрлицо — без цен', () => {
    const ctx = buildPriceContext(restaurant, { ...counterparty, isActive: false }, date)
    expect(resolvePrice(1, base, ctx)).toBeNull()
  })

  it('физлицо без назначения не получает общий розничный прайс', () => {
    const ctx = buildPriceContext({ id: 8, status: 'active', segment: 'individual' }, null, date)
    expect(resolvePrice(1, base, ctx)).toBeNull()
  })
})

describe('validateInn', () => {
  it('принимает корректные ИНН юрлица и ИП', () => {
    expect(validateInn('7707083893')).toBe(true)
    expect(validateInn('500100732259')).toBe(true)
  })
  it('отклоняет ошибки', () => {
    expect(validateInn('7707083890')).toBe('Неверный ИНН')
    expect(validateInn('12345')).toBe('ИНН — 10 или 12 цифр')
  })
})

describe('checkMinOrder', () => {
  const s = { segments: { individual: { minOrderSum: 15000 }, horeca: { minOrderSum: 0 } } }
  it('физлицо: корзина 12 400 ₽ — не хватает 2 600 ₽', () => {
    expect(checkMinOrder('individual', 12400, s)).toEqual({ ok: false, minOrderSum: 15000, missing: 2600 })
  })
  it('физлицо: ровно 15 000 ₽ — можно оформить', () => {
    expect(checkMinOrder('individual', 15000, s).ok).toBe(true)
  })
  it('ресторан без ограничения', () => {
    expect(checkMinOrder('horeca', 500, s).ok).toBe(true)
  })
})
