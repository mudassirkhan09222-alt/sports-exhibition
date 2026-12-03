export type UserRole = "user" | "admin";

export type EntryType = "free" | "paid";

export type ListingFeeStatus = "unpaid" | "paid" | "whatsapp_pending";

export type EventStatus = "pending" | "approved" | "rejected" | "completed";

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
  has_stalls: boolean;
  listing_fee_amount: number;
  listing_fee_status: ListingFeeStatus;
  status: EventStatus;
  created_at: string;
  stalls?: StallOption[];
}
