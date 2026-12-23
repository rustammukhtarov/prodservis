import type { CollectionConfig } from 'payload'

import { salesAccess, staffOnly } from '../access'
import { guid1CField } from '../fields/common'

/** Прайсы (виды цен 1С): Прайс 2, Прайс 3, Прайс 4… */
export const PriceTypes: CollectionConfig = {
  slug: 'price-types',
  labels: { singular: 'Прайс', plural: 'Прайсы' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'sort'],
    group: 'Цены',
    description: 'Виды цен из 1С. Прайс назначается покупателю. Без входа цены скрыты.',
  },
  access: { read: staffOnly, create: salesAccess, update: salesAccess, delete: salesAccess },
  defaultSort: 'sort',
  fields: [
    { name: 'title', label: 'Название', type: 'text', required: true },
    {
      name: 'isGuestDefault',
      admin: { hidden: true },
      type: 'checkbox',
      defaultValue: false,
    },
    { name: 'sort', label: 'Порядок', type: 'number', defaultValue: 100 },
    guid1CField,
  ],
}
