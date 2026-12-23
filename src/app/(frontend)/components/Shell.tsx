import type { Viewer } from '../lib/viewer'
import { Footer, Header } from './Chrome'
import { IconInfo } from './Icons'

/** Общая обёртка страницы витрины: шапка, предупреждения о статусе, подвал. */
export function Shell({ viewer, query, children }: { viewer: Viewer; query?: string; children: React.ReactNode }) {
  const { customer } = viewer
  return (
    <>
      <Header viewer={viewer} query={query} />
      {customer && customer.status !== 'active' && (
        <div className="wrap">
          <p className="notice notice-warn">
            <IconInfo />
            {customer.status === 'blocked'
              ? 'Доступ к заказам приостановлен. Свяжитесь с вашим менеджером.'
              : 'Ваша заявка на проверке: менеджер привяжет организацию и назначит цены.'}
          </p>
        </div>
      )}
      <main className="wrap main">{children}</main>
      <Footer viewer={viewer} />
    </>
  )
}
