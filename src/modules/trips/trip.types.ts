import type { Localized, LocalizedList } from '@/types/common';

/**
 * Trip lifecycle.
 *
 * `UPCOMING`, `ONGOING` and `COMPLETED` are *derived* from the trip's dates so staff
 * never have to move trips between "past" and "upcoming" by hand. `DRAFT` and
 * `CANCELLED` are explicit administrative states and always win over the derived
 * value. See CLAUDE.md §23.6.
 */
export const TRIP_STATUSES = ['DRAFT', 'UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED'] as const;
export type TripStatus = (typeof TRIP_STATUSES)[number];

/** Statuses the admin sets directly; the rest follow from the dates. */
export const MANUAL_TRIP_STATUSES = ['DRAFT', 'CANCELLED'] as const;

/**
 * A trip without fixed dates ("Termin nach Vereinbarung") has nothing to derive a
 * lifecycle from, so the admin also ends it by hand with `COMPLETED`.
 */
export const MANUAL_UNDATED_TRIP_STATUSES = ['DRAFT', 'CANCELLED', 'COMPLETED'] as const;

export const CURRENCIES = ['EUR', 'USD', 'CHF', 'EGP', 'SAR', 'AED'] as const;
export type Currency = (typeof CURRENCIES)[number];

export type TripImage = {
  url: string;
  /** Provider-specific handle, used to delete the original when the trip changes. */
  storageKey: string;
  alt: Localized;
  width: number;
  height: number;
};

export type Trip = {
  id: string;

  title: Localized;
  slug: string;
  shortDescription: Localized;
  description: Localized;

  coverImage: TripImage | null;
  gallery: TripImage[];

  destination: Localized;
  location: Localized;
  meetingPoint: Localized;
  transportation: Localized;

  /**
   * `false` for a trip "by arrangement": no departure or return date. Both dates are
   * then `null`, the site says "Termin nach Vereinbarung", and the status is manual.
   */
  hasFixedDates: boolean;
  startDate: string | null;
  endDate: string | null;
  /** `false`: requests are accepted for as long as the trip is bookable; both dates are `null`. */
  hasReservationWindow: boolean;
  reservationStartDate: string | null;
  reservationEndDate: string | null;

  price: number;
  currency: Currency;
  /** `false`: no seat limit. Capacity and free seats are `null`, never shown and never checked. */
  hasSeatLimit: boolean;
  capacity: number | null;
  availableSeats: number | null;

  status: TripStatus;
  published: boolean;
  featured: boolean;
  displayOrder: number;

  entertainment: LocalizedList;
  includedServices: LocalizedList;
  excludedServices: LocalizedList;
  importantNotes: LocalizedList;
  reservationInformation: Localized;

  createdAt: string;
  updatedAt: string;
};

/**
 * Where the trip sits in its reservation window.
 * `none` means no window was configured, so there is nothing to announce.
 */
export type ReservationState = 'open' | 'not-yet-open' | 'closed' | 'none';

/**
 * A trip plus the values the UI derives rather than stores.
 *
 * These are computed in the service, not in components: they depend on the current
 * time, and a component that reads the clock during render is impure — it can
 * produce a different result on a re-render than it did on the server.
 */
export type TripWithDerived = Trip & {
  effectiveStatus: TripStatus;
  /** `null` when the trip has no fixed dates. */
  durationDays: number | null;
  reservationOpen: boolean;
  reservationState: ReservationState;
  soldOut: boolean;
};

export type TripListFilters = {
  status?: TripStatus;
  published?: boolean;
  featured?: boolean;
  search?: string;
  /** Public listings pass this; the admin listing does not. */
  timeframe?: 'upcoming' | 'past';
};

export type TripSortField = 'startDate' | 'createdAt' | 'displayOrder' | 'price';

export type TripListOptions = TripListFilters & {
  page?: number;
  pageSize?: number;
  sortBy?: TripSortField;
  sortDirection?: 'asc' | 'desc';
};
