export const SPORT_CATEGORIES = [
  "Athletics",
  "Cricket",
  "Football",
  "Badminton",
  "Basketball",
  "Tennis",
  "Fitness & Bodybuilding",
  "Martial Arts",
  "Cycling",
  "Esports",
  "Multi-Sport",
  "Other",
] as const;

export const BASE_LISTING_FEE = 25;
export const STALL_LISTING_SURCHARGE = 25;

export function calculateListingFee(hasStalls: boolean): number {
  return hasStalls ? BASE_LISTING_FEE + STALL_LISTING_SURCHARGE : BASE_LISTING_FEE;
}

export const SUPPORT_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "923001234567";

export const SUPPORT_PHONE_DISPLAY =
  process.env.NEXT_PUBLIC_SUPPORT_PHONE || "+92 300 123 4567";

export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "hello@sportsexpo.local";

export const DEFAULT_COVER_BY_SPORT: Record<string, string> = {
  Athletics: "/covers/athletics.svg",
  Cricket: "/covers/cricket.svg",
  Football: "/covers/football.svg",
  Badminton: "/covers/badminton.svg",
};

export function getCoverImageUrl(
  coverImage: string | null | undefined,
  sportCategory?: string
): string {
  const trimmed = coverImage?.trim();
  if (trimmed) return trimmed;
  if (sportCategory && DEFAULT_COVER_BY_SPORT[sportCategory]) {
    return DEFAULT_COVER_BY_SPORT[sportCategory];
  }
  return "/covers/default.svg";
}

export function buildWhatsAppListingUrl(eventId: number, title: string, feeAmount: number): string {
  const text = `Hello SportsExpo Admin, I would like to confirm the listing fee ($${feeAmount.toFixed(
    2
  )}) for Event #${eventId}: "${title}".`;
  return `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/**
 * Strips non-digit characters for wa.me links. Returns null if no valid phone digits exist.
 */
export function formatWhatsAppDigits(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return null;
  return digits;
}

/**
 * Builds a wa.me inquiry link targeting the EVENT ORGANIZER's phone number.
 * Returns null when the organizer has not provided a phone number.
 */
export function buildOrganizerStallWhatsAppUrl(params: {
  organizerPhone: string | null | undefined;
  eventTitle: string;
  city: string;
  stallName?: string;
  stallPrice?: number;
}): string | null {
  const digits = formatWhatsAppDigits(params.organizerPhone);
  if (!digits) return null;

  const stallClause = params.stallName
    ? ` specifically regarding the "${params.stallName}" stall option${
        params.stallPrice !== undefined ? ` ($${Number(params.stallPrice).toFixed(2)})` : ""
      }`
    : " regarding exhibitor stall availability and booking details";

  const message = `Hello! I am inquiring about "${params.eventTitle}" (${params.city}) listed on SportsExpo,${stallClause}. Could you please share availability and next steps?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds a pre-filled WhatsApp booking message directed to the event organizer's phone.
 * Returns null if the organizer has not provided a valid phone number.
 */
export function buildOrganizerBookingWhatsAppUrl(params: {
  organizerPhone: string | null | undefined;
  bookingReference: string;
  eventTitle: string;
  stallName: string;
  quantity: number;
  totalAmount: number;
  attendeeName: string;
  attendeePhone: string;
  attendeeEmail?: string | null;
}): string | null {
  const digits = formatWhatsAppDigits(params.organizerPhone);
  if (!digits) return null;

  const lines = [
    `Hello! I would like to complete my stall booking on SportsExpo.`,
    `Booking Ref: ${params.bookingReference}`,
    `Event: ${params.eventTitle}`,
    `Stall Tier: ${params.stallName}`,
    `Quantity: ${params.quantity}`,
    `Total Amount: $${Number(params.totalAmount).toFixed(2)}`,
    `Exhibitor Name: ${params.attendeeName}`,
    `Phone: ${params.attendeePhone}`,
  ];
  if (params.attendeeEmail) {
    lines.push(`Email: ${params.attendeeEmail}`);
  }
  lines.push(`Please share payment confirmation details and stall assignment.`);

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

/**
 * Builds a pre-filled WhatsApp ticket booking message directed to the event organizer's phone.
 * Returns null if the organizer has not provided a valid phone number.
 */
export function buildOrganizerTicketWhatsAppUrl(params: {
  organizerPhone: string | null | undefined;
  bookingReference: string;
  eventTitle: string;
  unitPrice: number;
  quantity: number;
  totalAmount: number;
  attendeeName: string;
  attendeePhone: string;
  attendeeEmail?: string | null;
}): string | null {
  const digits = formatWhatsAppDigits(params.organizerPhone);
  if (!digits) return null;

  const lines = [
    `Hello! I would like to complete my event ticket booking on SportsExpo.`,
    `Booking Ref: ${params.bookingReference}`,
    `Event: ${params.eventTitle}`,
    `Ticket Type: Event Admission Ticket ($${Number(params.unitPrice).toFixed(2)} each)`,
    `Quantity: ${params.quantity}`,
    `Total Amount: $${Number(params.totalAmount).toFixed(2)}`,
    `Attendee Name: ${params.attendeeName}`,
    `Phone: ${params.attendeePhone}`,
  ];
  if (params.attendeeEmail) {
    lines.push(`Email: ${params.attendeeEmail}`);
  }
  lines.push(`Please share payment details to confirm my tickets.`);

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}
