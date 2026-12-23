import Link from 'next/link'

import { isSegmentOpen } from '@/lib/segments'
import type { Media, Product } from '@/payload-types'

import { IconCalendar, IconCheck, IconTag, IconTruck } from './components/Icons'
import { ProductGrid } from './components/ProductCard'
import { Shell } from './components/Shell'
import { catalogImage, getCategories, parentId, slotLabel, toCards } from './lib/catalog'
import { getViewer } from './lib/viewer'

export const dynamic = 'force-dynamic'

const SEGMENTS = [
  {
    title: 'Ресторанам, кафе, отелям',
    perks: ['Персональные цены и торги сети', 'Отсрочка платежа', 'Доставка на следующий день'],
    cta: 'Стать клиентом',
    type: 'horeca',
  },
  {
    title: 'Магазинам',
    perks: ['Персональный прайс', 'Отсрочка платежа', 'Поставки по графику'],
    cta: 'Стать клиентом',
    type: 'retail',
  },
  {
    title: 'Крупный опт',
    perks: ['Цены от объёма', 'Доставка или самовывоз', 'Персональный менеджер'],
    cta: 'Обсудить условия',
    type: 'wholesale',
  },
  {
    title: 'Для дома',
    perks: ['Те же продукты, что у ресторанов', 'Заказ от 15 000 ₽', 'Доставка до двери'],
    cta: 'Заказать домой',
    type: 'individual',
  },
]

export default async function HomePage() {
  const viewer = await getViewer()
  const categories = (await getCategories()).filter((c) => !parentId(c))

  const fresh = await viewer.payload.find({
    collection: 'products',
    where: { and: [{ isActive: { not_equals: false } }, { stock: { greater_than: 0 } }] },
    sort: '-updatedAt',
    limit: 10,
    depth: 1,
  })
  const featured = fresh.docs.length ? fresh : await viewer.payload.find({
    collection: 'products',
    where: { and: [{ isActive: { not_equals: false } }, { slug: { in: [
      'tomaty-rozovye-azerbaydzhan-kg-b5ea16b165', 'avokado-hass-kg-bb5c4666dd',
      'bazilik-zelenyy-kg-b7ff5a9f5e', 'griby-shampin-ony-1h3-kg-b599bfabcb',
      'limony-1-18-kg-95ebfdf113', 'yabloki-grenni-smit-srednie-1-13-kg-09fc592129',
      'golubika-125-gr-sht-4935c54b6d', 'klubnika-kg-a7925f9a8b', 'perets-krasnyy-1-5-kg-73828501ea',
      'kartofel-rossiya-kg-e9e9e3e43e',
    ] } }] },
    depth: 1, limit: 10,
  })
  const cards = await toCards(viewer, featured.docs as Product[])

  return (
    <Shell viewer={viewer}>
      <section className="hero">
        <div className="hero-text">
          {viewer.nextSlot && (
            <span className="pill">Ближайшая доставка: {slotLabel(viewer.nextSlot)}</span>
          )}
          <h1>Свежие овощи, фрукты и бакалея для ресторанов и магазинов</h1>
          <p className="lead">
            Выберите продукты для вашего меню. Принимаем заказы круглосуточно.
          </p>
          <div className="row-btns">
            <Link href="/catalog" className="btn btn-primary btn-lg">
              Перейти в каталог
            </Link>
            {!viewer.customer && (
              <Link href="/register" className="btn btn-outline btn-lg">
                Стать клиентом
              </Link>
            )}
          </div>
        </div>
        <div className="hero-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/produce-0.jpg" alt="" aria-hidden="true" width={1400} height={935} />
        </div>
      </section>

      <section aria-label="Условия" className="perks">
        <div className="perk">
          <span className="perk-ico">
            <IconCalendar />
          </span>
          <span>
            <strong>Отсрочка платежа</strong>
            <span className="muted small">Для юрлиц по договору</span>
          </span>
        </div>
        <div className="perk">
          <span className="perk-ico">
            <IconTag />
          </span>
          <span>
            <strong>Персональные цены</strong>
            <span className="muted small">Прайс, торги сети, инд. условия</span>
          </span>
        </div>
        <div className="perk">
          <span className="perk-ico">
            <IconTruck />
          </span>
          <span>
            <strong>Два рейса в день</strong>
            <span className="muted small">Утром и днём, без выходных</span>
          </span>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Каталог</h2>
          <Link href="/catalog">Все товары</Link>
        </div>
        <div className="tiles">
          {categories.map((c) => {
            const img = c.image && typeof c.image === 'object' ? (c.image as Media) : null
            const src = img?.sizes?.card?.url || img?.url || catalogImage(c.slug)
            return (
              <Link
                key={c.id}
                href={`/catalog/${c.slug}`}
                className="tile"
                style={{ background: 'var(--green-soft)' }}
              >
                <span className="tile-title">{c.title}</span>
                {src && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt="" loading="lazy" />
                )}
              </Link>
            )
          })}
        </div>
      </section>

      {cards.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>{fresh.docs.length ? 'В наличии сейчас' : 'Из нашего каталога'}</h2>
            <Link href={fresh.docs.length ? '/catalog?inStock=1' : '/catalog'}>Смотреть все</Link>
          </div>
          <ProductGrid items={cards} />
        </section>
      )}

      <section className="section">
        <h2>Работаем с вами, кем бы вы ни были</h2>
        <div className="segments">
          {SEGMENTS.filter((s) => isSegmentOpen(viewer.settings, s.type)).map((s) => (
            <div key={s.title} className="segment">
              <strong>{s.title}</strong>
              <ul>
                {s.perks.map((perk) => (
                  <li key={perk}>
                    <IconCheck /> {perk}
                  </li>
                ))}
              </ul>
              <Link href={`/register?type=${s.type}`}>{s.cta}</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="section steps-box">
        <h2>Как начать работать</h2>
        <ol className="steps">
          <li>
            <span className="step-num">1</span>
            <strong>Оставьте заявку</strong>
            <span className="muted">Ресторан, магазин, опт или для дома</span>
          </li>
          <li>
            <span className="step-num">2</span>
            <strong>Укажите организацию</strong>
            <span className="muted">По ИНН — менеджер найдёт вас в учёте</span>
          </li>
          <li>
            <span className="step-num">3</span>
            <strong>Получите свои цены</strong>
            <span className="muted">Менеджер назначит прайс и подключит торги</span>
          </li>
          <li>
            <span className="step-num">4</span>
            <strong>Заказывайте онлайн</strong>
            <span className="muted">Круглосуточно, с повтором прошлых заказов</span>
          </li>
        </ol>
      </section>
    </Shell>
  )
}
