export type UserRole = "user" | "admin";

export type EntryType = "free" | "paid";

export type ListingFeeStatus = "unpaid" | "paid" | "whatsapp_pending";

export type EventStatus = "pending" | "approved" | "rejected" | "completed";

export type BookingType = "stall" | "ticket";

export type BookingPaymentMethod = "whatsapp" | "online";

export type BookingPaymentStatus = "whatsapp_pending" | "paid" | "cancelled";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface StallOption {
  id: number;
  event_id: number;
  name_or_size: string;
  price: number;
  total_qty: number;
  available_qty: number;
}

export interface EventImageRecord {
  id: number;
  event_id: number;
  image_url: string;
  sort_order: number;
  created_at: string;
}

export interface EventRecord {
  id: number;
  organizer_id: number;
  organizer_name?: string;
  organizer_email?: string;
  organizer_phone?: string | null;
  title: string;
  sport_category: string;
  start_datetime: string;
  end_datetime: string;
  city: string;
  venue: string;
  map_link: string | null;
  description: string;
  cover_image: string | null;
  images?: EventImageRecord[];
  entry_type: EntryType;
  ticket_price: number;
  ticket_capacity: number | null;
  tickets_available: number | null;
  has_stalls: boolean;
  listing_fee_amount: number;
  listing_fee_status: ListingFeeStatus;
  status: EventStatus;
  created_at: string;
  stalls?: StallOption[];
}

export interface BookingRecord {
  id: number;
  booking_reference: string;
  booking_type: BookingType;
  event_id: number;
  stall_option_id: number | null;
  user_id: number | null;
  attendee_name: string;
  attendee_phone: string;
  attendee_email: string | null;
  quantity: number;
  unit_price: number;
  total_amount: number;
  payment_method: BookingPaymentMethod;
  payment_status: BookingPaymentStatus;
  assigned_stall_code: string | null;
  assigned_location: string | null;
  organizer_notes: string | null;
  created_at: string;
  confirmed_at: string | null;
  event_title?: string;
  event_city?: string;
  event_venue?: string;
  event_start_datetime?: string;
  stall_name?: string | null;
  organizer_name?: string;
  organizer_phone?: string | null;
}
