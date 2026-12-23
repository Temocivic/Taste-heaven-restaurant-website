import { created, model, text, type Doc, type T } from './base';

export const Hours = model<Doc<T.DayHours>>('Hours', 'opening_hours', {
  weekday: { type: Number, required: true, unique: true, min: 0, max: 6 }, closed: Boolean, open: String, last_seating: String,
});
export const Info = model<Doc<T.RestaurantInfo>>('Info', 'restaurant_info', {
  address: String, city: String, phone: String, email: String, instagram: text(), facebook: text(), x: text(),
  dining_minutes: Number, slot_minutes: Number, auto_confirm_max_party: Number, max_party: Number, booking_window_days: Number, avg_spend: Number, latitude: Number, longitude: Number,
});
export const Offer = model<Doc<T.Offer>>('Offer', 'offers', { title: { type: String, required: true }, title_ar: text(), description: text(), description_ar: text(), valid_until: { type: String, required: true }, active: { type: Boolean, default: true } });
export const Review = model<Doc<T.Review>>('Review', 'reviews', {
  user_id: { type: String, default: null }, author: String, rating: { type: Number, min: 1, max: 5 }, body: String,
  status: { type: String, enum: ['pending', 'approved', 'hidden'], default: 'pending' }, created_at: created,
}, [[{ status: 1, created_at: -1 }]]);
const inbox = { name: String, email: String, status: { type: String, enum: ['new', 'contacted', 'closed'], default: 'new' }, created_at: created };
export const Inquiry = model<Doc<T.EventInquiry>>('Inquiry', 'event_inquiries', { ...inbox, phone: String, event_type: String, date: String, guests: Number, budget: text(), message: text() });
export const Message = model<Doc<T.ContactMessage>>('Message', 'contact_messages', { ...inbox, subject: String, message: String });
export const Subscriber = model<Doc<T.Subscriber>>('Subscriber', 'newsletter_subscribers', { email: { type: String, required: true, unique: true, lowercase: true }, created_at: created });
export const Image = model<{ _id: string; mime: string; data: Buffer; owner: string | null; created_at: Date }>('Image', 'images', { mime: String, data: Buffer, owner: { type: String, default: null }, created_at: created }); // owner set = private photo
