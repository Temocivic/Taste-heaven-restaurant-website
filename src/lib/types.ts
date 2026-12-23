export type Dietary = 'vegetarian' | 'vegan' | 'gluten-free' | 'dairy-free' | 'pescatarian' | 'contains-nuts';
export const DIETARY: Dietary[] = ['vegetarian', 'vegan', 'gluten-free', 'dairy-free', 'pescatarian', 'contains-nuts'];

export interface Category { id: string; name: string; name_ar: string; slug: string; sort_order: number; }
export interface MenuItem {
  id: string; slug: string; name: string; name_ar: string; description: string; description_ar: string; price: number; category_id: string;
  ingredients: string[]; ingredients_ar: string[]; dietary: Dietary[]; chef_recommended: boolean; signature: boolean;
  chef_special: boolean; available: boolean; image_url: string; sort_order: number;
}
export type Seating = 'any' | 'main' | 'window' | 'terrace' | 'private';
export const SEATING_LABEL: Record<Seating, string> = {
  any: 'No preference', main: 'Main dining room', window: 'Window table', terrace: 'Terrace', private: 'Private salon',
};
export interface RestaurantTable { id: string; label: string; seats: number; min_party: number; area: Exclude<Seating, 'any'>; active: boolean; }
export type ReservationStatus = 'pending' | 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'rejected' | 'no_show';
export const ACTIVE_STATUSES: ReservationStatus[] = ['pending', 'confirmed', 'seated'];
export interface Reservation {
  id: string; code: string; user_id: string | null; table_id: string;
  date: string; time: string; party_size: number; seating: Seating;
  name: string; email: string; phone: string; occasion: string; requests: string; lang: Lang;
  status: ReservationStatus; bill_total: number | null; created_at: string; duration_minutes?: number;
}
export interface BookingInput {
  date: string; time: string; party_size: number; seating: Seating;
  name: string; email: string; phone: string; occasion: string; requests: string; lang?: Lang;
}
export type ChangeInput = Pick<BookingInput, 'date' | 'time' | 'party_size' | 'seating' | 'requests'>;
export interface DayHours { weekday: number; closed: boolean; open: string; last_seating: string; }
export interface RestaurantInfo {
  address: string; city: string; phone: string; email: string;
  instagram: string; facebook: string; x: string;
  dining_minutes: number; slot_minutes: number; auto_confirm_max_party: number; max_party: number;
  booking_window_days: number; avg_spend: number; latitude: number; longitude: number;
}
export type Forecast = { available: false } | { available: true; max: number; min: number; rain: number; terrace: boolean };
export interface Offer { id: string; title: string; title_ar: string; description: string; description_ar: string; valid_until: string; active: boolean; }
export type ReviewStatus = 'pending' | 'approved' | 'hidden';
export interface Review { id: string; user_id: string | null; author: string; rating: number; body: string; status: ReviewStatus; created_at: string; }
export type InquiryStatus = 'new' | 'contacted' | 'closed';
export interface EventInquiry {
  id: string; name: string; email: string; phone: string; event_type: string; date: string;
  guests: number; budget: string; message: string; status: InquiryStatus; created_at: string;
}
export interface ContactMessage { id: string; name: string; email: string; subject: string; message: string; status: InquiryStatus; created_at: string; }
export interface Subscriber { id: string; email: string; created_at: string; }
export type Lang = 'en' | 'ar';
export interface Profile { id: string; email: string; role: 'customer' | 'admin'; avatar_url: string; full_name: string; phone: string; dietary_notes: string; marketing: boolean; created_at: string; }
export interface User { id: string; email: string; isAdmin: boolean; profile: Profile; }
