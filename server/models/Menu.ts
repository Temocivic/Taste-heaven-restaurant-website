import { model, text, type Doc, type T } from './base';

export const Category = model<Doc<T.Category>>('Category', 'menu_categories', {
  name: { type: String, required: true, unique: true }, name_ar: text(), slug: { type: String, required: true, unique: true }, sort_order: { type: Number, default: 0 },
});
export const MenuItem = model<Doc<T.MenuItem>>('MenuItem', 'menu_items', {
  slug: { type: String, required: true, unique: true }, name: { type: String, required: true }, name_ar: text(), description: text(), description_ar: text(),
  price: { type: Number, required: true, min: 0 }, category_id: { type: String, required: true, ref: 'Category' },
  ingredients: [String], ingredients_ar: [String], dietary: [String], chef_recommended: Boolean, signature: Boolean, chef_special: Boolean,
  available: { type: Boolean, default: true }, image_url: text(), sort_order: { type: Number, default: 0 },
}, [[{ category_id: 1, sort_order: 1 }]]);
export const Table = model<Doc<T.RestaurantTable>>('Table', 'restaurant_tables', {
  label: { type: String, required: true, unique: true }, seats: { type: Number, required: true, min: 1 },
  min_party: { type: Number, default: 1, min: 1 }, area: { type: String, enum: ['main', 'window', 'terrace', 'private'], required: true },
  active: { type: Boolean, default: true },
});
