import type { Locale } from '@/i18n/routing';

/**
 * Reservation requests.
 *
 * A request is a customer's *enquiry* to reserve — not a booking. Nothing is paid,
 * no seat is held automatically. Staff work through the inbox in the dashboard and
 * move each request through these states by hand, exactly as they handled WhatsApp
 * enquiries before; seat counts on the trip are still adjusted manually.
 */
export const RESERVATION_STATUSES = ['NEW', 'CONTACTED', 'CONFIRMED', 'DECLINED', 'CANCELLED'] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export type ReservationRequest = {
  id: string;

  /** `null` for a general enquiry that isn't about one specific trip. */
  tripId: string | null;
  tripSlug: string;
  /** Snapshot of the trip title at submission time, so the inbox stays readable if the trip is renamed or deleted. */
  tripTitle: string;

  name: string;
  email: string;
  phone: string;
  travellers: number;
  /** `yyyy-MM-dd`, general enquiries only. */
  preferredDate: string;
  message: string;
  /** The site language the customer used — staff reply in it. */
  locale: Locale;

  status: ReservationStatus;
  /** Internal note, never shown to the customer. */
  adminNote: string;

  createdAt: string;
  updatedAt: string;
};

export type ReservationListOptions = {
  status?: ReservationStatus;
  page?: number;
  pageSize?: number;
};
