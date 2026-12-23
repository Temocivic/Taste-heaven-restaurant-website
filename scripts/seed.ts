/** Loads the starting menu, tables, hours and restaurant details. Safe to run twice: existing entries are left alone. */
import mongoose from 'mongoose';
import * as seed from '../src/lib/seed';
import { config } from '../server/config/env';
import { connect } from '../server/config/db';
import { Category, Hours, Info, MenuItem, Offer, Table } from '../server/models';

await connect(config.mongoUri);
if (await Info.exists({ _id: '1' })) {
  const previousPrices = new Map(Object.entries({
    'heaven-garden': [22, 260, 780], 'velvet-pumpkin-veloute': [18, 240, 670], 'cured-beef-aged-parmesan': [26, 280, 900], 'oysters-on-ice': [28, 290, 950],
    'rack-of-lamb': [58], 'honey-lacquered-duck': [52], 'wild-mushroom-black-truffle': [44, 370, 1410],
    'glazed-salmon': [46, 380, 1460], 'butter-poached-lobster': [72], 'sea-bass-with-spring-asparagus': [54], 'gratinated-scallops': [38, 330, 1240],
    'sea-bass-with-spring-asparagus': [54], 'heaven-fire-ribeye': [86], 'charred-sirloin-garden-leaves': [62], 'grilled-lamb-chops': [56],
    'truffle-fettuccine': [39, 345, 1270], 'lobster-tagliatelle': [48, 390, 1520], 'san-marzano-rigatoni': [29, 295, 980],
    'heaven-tiramisu': [18, 240, 670], 'dark-chocolate-heart': [21, 255, 750], 'citrus-olive-oil': [16, 230, 610],
    'rosemary-citrus-cooler': [12, 210, 500], 'strawberry-rose-cooler': [12, 210, 500], 'blood-orange-presse': [11, 205, 470],
  }));
  await MenuItem.bulkWrite(seed.MENU.flatMap(({ id, price }) => {
    const previous = previousPrices.get(id);
    return previous === undefined ? [] : [{ updateOne: { filter: { _id: id, price: { $in: previous } }, update: { $set: { price } } } }];
  }));
  const underpricedItems = await MenuItem.find({ price: { $lt: 460 } }).select('_id price').lean();
  await MenuItem.bulkWrite(underpricedItems.map(({ _id, price }) => ({
    updateOne: { filter: { _id, price }, update: { $set: { price: Math.max(460, Math.round(200 + (price - 10) * 5)) } } },
  })));
  console.log('Updated legacy menu prices to EGP. Prices already above the minimum were left unchanged.');
} else {
  const load = async (model: mongoose.Model<any>, rows: Record<string, unknown>[]) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    await model.bulkWrite(rows.map(({ id, ...row }) => ({ updateOne: { filter: { _id: id as string }, update: { $setOnInsert: row }, upsert: true } })));
  };
  await load(Category, seed.CATEGORIES as never);
  await load(MenuItem, seed.MENU as never);
  await load(Table, seed.TABLES as never);
  await load(Hours, seed.HOURS.map((h) => ({ id: String(h.weekday), ...h })));
  await load(Offer, seed.OFFERS as never);
  await load(Info, [{ id: '1', ...seed.INFO }]); // last, so an interrupted run can simply be repeated
  console.log(`Loaded ${seed.MENU.length} menu items, ${seed.TABLES.length} tables and opening hours.`);
}
await mongoose.disconnect();
