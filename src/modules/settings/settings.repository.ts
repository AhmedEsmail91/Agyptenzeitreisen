import 'server-only';

import { connectToDatabase } from '@/lib/db/mongoose';
import { toLocalized } from '@/lib/utils/localized';
import { SITE_SETTINGS_KEY, SiteSettingsModel, type SiteSettingsDocument } from './settings.model';
import {
  DEFAULT_RESERVATION_SETTINGS,
  DEFAULT_REVIEW_PLATFORMS,
  type ReservationSettings,
  type ReviewPlatformSettings,
  type SiteSettings,
} from './settings.types';
import type { UpdateSettingsInput } from './settings.schema';

function toReservation(value: SiteSettingsDocument['reservation']): ReservationSettings {
  if (!value) return { ...DEFAULT_RESERVATION_SETTINGS, unavailableMessage: { de: '', en: '' } };

  return {
    mode: value.mode ?? DEFAULT_RESERVATION_SETTINGS.mode,
    days: Array.isArray(value.days) ? [...value.days] : [...DEFAULT_RESERVATION_SETTINGS.days],
    startTime: value.startTime || DEFAULT_RESERVATION_SETTINGS.startTime,
    endTime: value.endTime || DEFAULT_RESERVATION_SETTINGS.endTime,
    timezone: value.timezone ?? '',
    unavailableMessage: toLocalized(value.unavailableMessage),
  };
}

function toReviewPlatforms(value: SiteSettingsDocument['reviewPlatforms']): ReviewPlatformSettings {
  return {
    tripadvisor: {
      enabled: value?.tripadvisor?.enabled ?? DEFAULT_REVIEW_PLATFORMS.tripadvisor.enabled,
      url: value?.tripadvisor?.url ?? '',
    },
    holidaycheck: {
      enabled: value?.holidaycheck?.enabled ?? DEFAULT_REVIEW_PLATFORMS.holidaycheck.enabled,
      url: value?.holidaycheck?.url ?? '',
    },
  };
}

function toSettings(document: SiteSettingsDocument): SiteSettings {
  return {
    id: String(document._id),

    companyName: toLocalized(document.companyName),
    tagline: toLocalized(document.tagline),
    about: toLocalized(document.about),

    whatsappNumber: document.whatsappNumber ?? '',
    whatsappMessage: toLocalized(document.whatsappMessage),

    contactPhone: document.contactPhone ?? '',
    contactEmail: document.contactEmail ?? '',
    notificationEmail: document.notificationEmail ?? '',
    address: toLocalized(document.address),
    workingHours: toLocalized(document.workingHours),
    mapUrl: document.mapUrl ?? '',

    seoTitle: toLocalized(document.seoTitle),
    seoDescription: toLocalized(document.seoDescription),

    reservation: toReservation(document.reservation),
    reviewPlatforms: toReviewPlatforms(document.reviewPlatforms),

    updatedAt: document.updatedAt.toISOString(),
  };
}

export async function findSettings(): Promise<SiteSettings | null> {
  await connectToDatabase();
  const document = await SiteSettingsModel.findOne({ key: SITE_SETTINGS_KEY })
    .lean<SiteSettingsDocument>()
    .exec();
  return document ? toSettings(document) : null;
}

/** Upsert keyed on the singleton key — never creates a second document. */
export async function upsertSettings(input: UpdateSettingsInput): Promise<SiteSettings> {
  await connectToDatabase();

  // Fields the request did not send stay as they are in the database.
  const update = Object.fromEntries(
    Object.entries({ ...input, key: SITE_SETTINGS_KEY }).filter(([, value]) => value !== undefined),
  );

  const document = await SiteSettingsModel.findOneAndUpdate(
    { key: SITE_SETTINGS_KEY },
    { $set: update },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true },
  )
    .lean<SiteSettingsDocument>()
    .exec();

  return toSettings(document);
}
