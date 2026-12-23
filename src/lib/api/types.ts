import type * as T from '../types';

export interface Tables {
  menu_items: T.MenuItem; menu_categories: T.Category; reservations: T.Reservation; profiles: T.Profile;
  restaurant_tables: T.RestaurantTable; opening_hours: T.DayHours; restaurant_info: T.RestaurantInfo; offers: T.Offer;
  reviews: T.Review; event_inquiries: T.EventInquiry; contact_messages: T.ContactMessage; newsletter_subscribers: T.Subscriber;
}
export type TableName = keyof Tables;

export type InquiryInput = Omit<T.EventInquiry, 'id' | 'status' | 'created_at'>;
export type MessageInput = Omit<T.ContactMessage, 'id' | 'status' | 'created_at'>;

export interface Api {
  config(): Promise<{ emailEnabled: boolean }>;
  getUser(): Promise<T.User | null>;
  onAuthChange(cb: () => void): () => void;
  signUp(input: { email: string; password: string; full_name: string; phone: string }): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  changePassword(current: string, next: string): Promise<void>;
  resetPassword(token: string, password: string): Promise<void>;
  updateProfile(patch: Partial<Pick<T.Profile, 'full_name' | 'phone' | 'dietary_notes' | 'marketing'>>): Promise<void>;
  uploadPhoto(file: File): Promise<string>;
  deleteAccount(password: string): Promise<void>;

  categories(): Promise<T.Category[]>;
  menu(): Promise<T.MenuItem[]>;
  info(): Promise<T.RestaurantInfo>;
  hours(): Promise<T.DayHours[]>;
  offers(): Promise<T.Offer[]>;
  reviews(): Promise<T.Review[]>;
  weather(date: string): Promise<T.Forecast>;

  slots(date: string, party: number, seating: T.Seating, own?: { code: string; email: string }): Promise<string[]>;
  book(input: T.BookingInput): Promise<T.Reservation>;
  findReservation(code: string, email: string): Promise<T.Reservation | null>;
  myReservations(): Promise<T.Reservation[]>;
  changeReservation(code: string, email: string, change: T.ChangeInput): Promise<T.Reservation>;
  cancelReservation(code: string, email: string): Promise<T.Reservation>;

  subscribe(email: string): Promise<void>;
  sendInquiry(input: InquiryInput): Promise<void>;
  sendMessage(input: MessageInput): Promise<void>;
  submitReview(rating: number, body: string): Promise<void>;

  /** Admin only. The server checks the role on every request. */
  admin: {
    list<K extends TableName>(table: K): Promise<Tables[K][]>;
    /** One page, searched and filtered by the database. */
    page<K extends TableName>(table: K, query: Record<string, string | number>): Promise<{ rows: Tables[K][]; total: number }>;
    insert<K extends TableName>(table: K, row: Partial<Tables[K]>): Promise<void>;
    update<K extends TableName>(table: K, key: string | number, patch: Partial<Tables[K]>): Promise<void>;
    remove(table: TableName, key: string | number): Promise<void>;
    uploadImage(file: File): Promise<string>;
  };
}

export const BOOKING_ERRORS: Record<string, string> = {
  SLOT_TAKEN: 'That time has just been taken. Please choose another.',
  SLOT_INVALID: 'That date and time is not open for booking.',
  TOO_MANY: 'This email already has three upcoming reservations. Cancel one or call us.',
  NOT_FOUND: 'No reservation matches that reference and email.',
  NOT_CHANGEABLE: 'This reservation can no longer be changed online.',
};
