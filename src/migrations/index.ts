import * as packs from './20261223_220000_botanica_packs';
import * as botanica from './20261223_210000_botanica';
import * as migration_20261015_122220_initial from './20261015_122220_initial';
import * as migration_20261027_062454_delivery_slots from './20261027_062454_delivery_slots';
import * as migration_20261027_075905_notify_emails from './20261027_075905_notify_emails';
import * as migration_20261101_060236_manual_exchange from './20261101_060236_manual_exchange';
import * as migration_20261106_080218_segments_open from './20261106_080218_segments_open';

import * as maxContact from './20261125_120000_max_contact';

import * as catalog from './20261223_160000_catalog';

import * as details from './20261223_190000_product_details';

import * as more from './20261223_200000_more_photos';

export const migrations = [
  {
    up: migration_20261015_122220_initial.up,
    down: migration_20261015_122220_initial.down,
    name: '20261015_122220_initial',
  },
  {
    up: migration_20261027_062454_delivery_slots.up,
    down: migration_20261027_062454_delivery_slots.down,
    name: '20261027_062454_delivery_slots',
  },
  {
    up: migration_20261027_075905_notify_emails.up,
    down: migration_20261027_075905_notify_emails.down,
    name: '20261027_075905_notify_emails',
  },
  {
    up: migration_20261101_060236_manual_exchange.up,
    down: migration_20261101_060236_manual_exchange.down,
    name: '20261101_060236_manual_exchange',
  },
  {
    up: migration_20261106_080218_segments_open.up,
    down: migration_20261106_080218_segments_open.down,
    name: '20261106_080218_segments_open'
  },
  { up: maxContact.up, down: maxContact.down, name: '20261125_120000_max_contact' },
  { up: catalog.up, down: catalog.down, name: '20261223_160000_catalog' },
  { up: details.up, down: details.down, name: '20261223_190000_product_details' },
  { up: more.up, down: more.down, name: '20261223_200000_more_photos' },
  { up: botanica.up, down: botanica.down, name: '20261223_210000_botanica' },
  { up: packs.up, down: packs.down, name: '20261223_220000_botanica_packs' },
];
