import 'server-only';

import type { QueryFilter, SortOrder } from 'mongoose';

import { connectToDatabase } from '@/lib/db/mongoose';
import { toLocalized, toLocalizedList } from '@/lib/utils/localized';
import { TripModel, type TripDocument } from './trip.model';
import type { Trip, TripListOptions } from './trip.types';
import type { Paginated } from '@/types/common';

/**
 * Every Mongoose query for trips lives here. Services and components never touch
 * the model directly, and nothing above this file receives a Mongoose document —
 * repositories return plain, serialisable objects. CLAUDE.md §6.
 */

function toTrip(document: TripDocument): Trip {
  return {
    id: String(document._id),

    title: toLocalized(document.title),
    slug: document.slug,
    shortDescription: toLocalized(document.shortDescription),
    description: toLocalized(document.description),

    coverImage: document.coverImage
      ? {
          url: document.coverImage.url,
          storageKey: document.coverImage.storageKey,
          alt: toLocalized(document.coverImage.alt),
          width: document.coverImage.width,
          height: document.coverImage.height,
        }
      : null,
    gallery: (document.gallery ?? []).map((image) => ({
      url: image.url,
      storageKey: image.storageKey,
      alt: toLocalized(image.alt),
      width: image.width,
      height: image.height,
    })),

    destination: toLocalized(document.destination),
    location: toLocalized(document.location),
    meetingPoint: toLocalized(document.meetingPoint),
    transportation: toLocalized(document.transportation),

    hasFixedDates: document.hasFixedDates !== false,
    startDate: document.startDate?.toISOString() ?? null,
    endDate: document.endDate?.toISOString() ?? null,
    hasReservationWindow:
      document.hasReservationWindow ?? Boolean(document.reservationStartDate || document.reservationEndDate),
    reservationStartDate: document.reservationStartDate?.toISOString() ?? null,
    reservationEndDate: document.reservationEndDate?.toISOString() ?? null,

    price: document.price,
    currency: document.currency,
    hasSeatLimit: document.hasSeatLimit !== false,
    capacity: document.capacity ?? null,
    availableSeats: document.availableSeats ?? null,

    status: document.status,
    published: document.published,
    featured: document.featured,
    displayOrder: document.displayOrder,

    entertainment: toList(document.entertainment),
    includedServices: toList(document.includedServices),
    excludedServices: toList(document.excludedServices),
    importantNotes: toList(document.importantNotes),
    reservationInformation: toLocalized(document.reservationInformation),

    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
}

const toList = toLocalizedList;

/**
 * Builds a typed filter. User input only ever reaches this function as scalars that
 * are assigned to known fields — never spread into the query object — so a crafted
 * value cannot inject an operator. CLAUDE.md §16.
 */
function buildFilter(options: TripListOptions, now: Date): QueryFilter<TripDocument> {
  const filter: QueryFilter<TripDocument> = {};

  if (options.published !== undefined) filter.published = options.published;
  if (options.featured !== undefined) filter.featured = options.featured;
  if (options.status) filter.status = options.status;

  // Each condition group is its own `$and` entry, so the timeframe and the search
  // can both use `$or` without one overwriting the other.
  const and: QueryFilter<TripDocument>[] = [];

  if (options.timeframe === 'upcoming') {
    // Trips "by arrangement" have no end date and stay upcoming until ended by hand.
    and.push({ $or: [{ endDate: { $gte: now } }, { endDate: null }] });
    filter.status = { $nin: ['DRAFT', 'CANCELLED', 'COMPLETED'] };
  } else if (options.timeframe === 'past') {
    and.push({ $or: [{ endDate: { $lt: now } }, { status: 'COMPLETED' }] });
    filter.status = { $ne: 'DRAFT' };
  }

  if (options.search) {
    // Escaped so a search for "a.b" cannot become a wildcard pattern.
    const pattern = new RegExp(escapeRegExp(options.search), 'i');
    and.push({ $or: [
      { 'title.de': pattern },
      { 'title.en': pattern },
      { 'destination.de': pattern },
      { 'destination.en': pattern },
      { slug: pattern },
    ] });
  }

  if (and.length > 0) filter.$and = and;
  return filter;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function findTrips(options: TripListOptions): Promise<Paginated<Trip>> {
  await connectToDatabase();

  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? 20;
  const filter = buildFilter(options, new Date());

  const sort: Record<string, SortOrder> = {
    [options.sortBy ?? 'createdAt']: options.sortDirection === 'asc' ? 1 : -1,
  };
  // Stable ordering when the primary sort key ties.
  if (!('_id' in sort)) sort._id = -1;

  /*
   * Sorting by date: MongoDB puts `null` first, which would list every trip "by
   * arrangement" before the dated ones. A computed flag sorts them last instead,
   * in both directions.
   */
  const byDate = (options.sortBy ?? 'createdAt') === 'startDate';
  const skip = (page - 1) * pageSize;

  const [documents, total] = await Promise.all([
    byDate
      ? TripModel.aggregate<TripDocument>([
          { $match: filter },
          { $addFields: { _undated: { $cond: [{ $eq: [{ $ifNull: ['$startDate', null] }, null] }, 1, 0] } } },
          { $sort: { _undated: 1, ...sort } },
          { $skip: skip },
          { $limit: pageSize },
          { $project: { _undated: 0 } },
        ]).exec()
      : TripModel.find(filter).sort(sort).skip(skip).limit(pageSize).lean<TripDocument[]>().exec(),
    TripModel.countDocuments(filter).exec(),
  ]);

  return {
    items: documents.map(toTrip),
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function findTripBySlug(slug: string): Promise<Trip | null> {
  await connectToDatabase();
  const document = await TripModel.findOne({ slug }).lean<TripDocument>().exec();
  return document ? toTrip(document) : null;
}

export async function findTripById(id: string): Promise<Trip | null> {
  await connectToDatabase();
  if (!isObjectId(id)) return null;
  const document = await TripModel.findById(id).lean<TripDocument>().exec();
  return document ? toTrip(document) : null;
}

export async function slugExists(slug: string, excludeId?: string): Promise<boolean> {
  await connectToDatabase();
  const filter: QueryFilter<TripDocument> = { slug };
  if (excludeId && isObjectId(excludeId)) filter._id = { $ne: excludeId };
  return (await TripModel.exists(filter).exec()) !== null;
}

export async function insertTrip(data: Partial<TripDocument>): Promise<Trip> {
  await connectToDatabase();
  const document = await TripModel.create(data);
  return toTrip(document.toObject() as TripDocument);
}

export async function updateTripById(
  id: string,
  data: Partial<TripDocument>,
): Promise<Trip | null> {
  await connectToDatabase();
  if (!isObjectId(id)) return null;

  const document = await TripModel.findByIdAndUpdate(
    id,
    { $set: data },
    { returnDocument: 'after', runValidators: true },
  )
    .lean<TripDocument>()
    .exec();

  return document ? toTrip(document) : null;
}

export async function deleteTripById(id: string): Promise<Trip | null> {
  await connectToDatabase();
  if (!isObjectId(id)) return null;
  const document = await TripModel.findByIdAndDelete(id).lean<TripDocument>().exec();
  return document ? toTrip(document) : null;
}

/** Powers the admin dashboard's summary cards with one round trip. */
export async function countTripsByStatus(): Promise<Record<string, number>> {
  await connectToDatabase();

  const [byStatus, featured, published] = await Promise.all([
    TripModel.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]).exec(),
    TripModel.countDocuments({ featured: true }).exec(),
    TripModel.countDocuments({ published: true }).exec(),
  ]);

  const counts: Record<string, number> = { featured, published };
  let total = 0;

  for (const entry of byStatus) {
    counts[entry._id] = entry.count;
    total += entry.count;
  }

  counts.total = total;
  return counts;
}

function isObjectId(value: string): boolean {
  return /^[a-f0-9]{24}$/i.test(value);
}
