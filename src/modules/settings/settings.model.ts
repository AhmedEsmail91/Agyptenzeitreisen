import 'server-only';

import { Schema, model, models, type Model, type Types } from 'mongoose';

import { baseSerialisation, localizedField } from '@/lib/db/schema-helpers';
import type { Localized } from '@/types/common';
import { RESERVATION_MODES, type ReservationMode } from './reservation-availability';

/**
 * A singleton document, pinned by `key: 'site'` with a unique index, so a stray
 * insert can never create a second settings row.
 */
export const SITE_SETTINGS_KEY = 'site';

export type ReservationSettingsDocument = {
  mode: ReservationMode;
  days: number[];
  startTime: string;
  endTime: string;
  timezone: string;
  unavailableMessage: Localized;
};

export type ReviewPlatformDocument = { enabled: boolean; url: string };

export type SiteSettingsDocument = {
  _id: Types.ObjectId;
  key: string;

  companyName: Localized;
  tagline: Localized;
  about: Localized;

  whatsappNumber: string;
  whatsappMessage: Localized;

  contactPhone: string;
  contactEmail: string;
  notificationEmail?: string;
  address: Localized;
  workingHours: Localized;
  mapUrl: string;

  seoTitle: Localized;
  seoDescription: Localized;

  /** Absent on documents saved before the section existed; the repository defaults it. */
  reservation?: ReservationSettingsDocument;
  reviewPlatforms?: { tripadvisor?: ReviewPlatformDocument; holidaycheck?: ReviewPlatformDocument };

  createdAt: Date;
  updatedAt: Date;
};

const reservationSettingsSchema = new Schema<ReservationSettingsDocument>(
  {
    mode: { type: String, enum: RESERVATION_MODES, default: 'ALWAYS_OPEN', required: true },
    days: { type: [{ type: Number, min: 1, max: 7 }], default: () => [1, 2, 3, 4, 5] },
    startTime: { type: String, default: '09:00', match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    endTime: { type: String, default: '18:00', match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    timezone: { type: String, default: '', trim: true, maxlength: 64 },
    unavailableMessage: localizedField({ maxLength: 500 }),
  },
  { _id: false, versionKey: false },
);

const reviewPlatformSchema = new Schema<ReviewPlatformDocument>(
  {
    enabled: { type: Boolean, default: false },
    url: { type: String, default: '', trim: true, maxlength: 500 },
  },
  { _id: false, versionKey: false },
);

const settingsSchema = new Schema<SiteSettingsDocument>(
  {
    key: { type: String, required: true, default: SITE_SETTINGS_KEY },

    companyName: localizedField({ maxLength: 120 }),
    tagline: localizedField({ maxLength: 200 }),
    about: localizedField({ maxLength: 3000 }),

    whatsappNumber: { type: String, default: '', trim: true, maxlength: 32 },
    whatsappMessage: localizedField({ maxLength: 300 }),

    contactPhone: { type: String, default: '', trim: true, maxlength: 32 },
    contactEmail: { type: String, default: '', trim: true, lowercase: true, maxlength: 254 },
    notificationEmail: { type: String, default: '', trim: true, lowercase: true, maxlength: 254 },
    address: localizedField({ maxLength: 300 }),
    workingHours: localizedField({ maxLength: 200 }),
    mapUrl: { type: String, default: '', trim: true, maxlength: 500 },

    seoTitle: localizedField({ maxLength: 120 }),
    seoDescription: localizedField({ maxLength: 300 }),

    reservation: { type: reservationSettingsSchema, default: undefined },
    reviewPlatforms: {
      type: new Schema(
        { tripadvisor: reviewPlatformSchema, holidaycheck: reviewPlatformSchema },
        { _id: false, versionKey: false },
      ),
      default: undefined,
    },
  },
  { timestamps: true, toJSON: baseSerialisation, toObject: baseSerialisation },
);

settingsSchema.index({ key: 1 }, { unique: true });

export const SiteSettingsModel: Model<SiteSettingsDocument> =
  (models.SiteSettings as Model<SiteSettingsDocument>) ??
  model<SiteSettingsDocument>('SiteSettings', settingsSchema);
