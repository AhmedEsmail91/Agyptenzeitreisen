import 'server-only';

import type { QueryFilter } from 'mongoose';

import { connectToDatabase } from '@/lib/db/mongoose';
import type { Paginated } from '@/types/common';
import { ReservationRequestModel, type ReservationRequestDocument } from './reservation.model';
import type { ReservationListOptions, ReservationRequest, ReservationStatus } from './reservation.types';

function toReservation(document: ReservationRequestDocument): ReservationRequest {
  return {
    id: String(document._id),
    tripId: document.trip ? String(document.trip) : null,
    tripSlug: document.tripSlug ?? '',
    tripTitle: document.tripTitle ?? '',
    name: document.name,
    email: document.email ?? '',
    phone: document.phone,
    travellers: document.travellers,
    preferredDate: document.preferredDate ?? '',
    message: document.message ?? '',
    locale: document.locale ?? 'de',
    status: document.status,
    adminNote: document.adminNote ?? '',
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
}

export type NewReservationData = Omit<
  ReservationRequest,
  'id' | 'tripId' | 'status' | 'adminNote' | 'createdAt' | 'updatedAt'
> & { tripId: string | null };

export async function insertReservation(data: NewReservationData): Promise<ReservationRequest> {
  await connectToDatabase();
  const { tripId, ...rest } = data;
  const document = await ReservationRequestModel.create({ ...rest, trip: tripId });
  return toReservation(document.toObject() as ReservationRequestDocument);
}

export async function findReservations(options: ReservationListOptions): Promise<Paginated<ReservationRequest>> {
  await connectToDatabase();

  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? 25;

  // Typed assignment only — the status is an enum value validated by the controller.
  const filter: QueryFilter<ReservationRequestDocument> = {};
  if (options.status) filter.status = options.status;

  const [documents, total] = await Promise.all([
    ReservationRequestModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean<ReservationRequestDocument[]>()
      .exec(),
    ReservationRequestModel.countDocuments(filter).exec(),
  ]);

  return {
    items: documents.map(toReservation),
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function updateReservationById(
  id: string,
  data: { status?: ReservationStatus; adminNote?: string },
): Promise<ReservationRequest | null> {
  await connectToDatabase();
  if (!isObjectId(id)) return null;

  const update: Record<string, unknown> = {};
  if (data.status !== undefined) update.status = data.status;
  if (data.adminNote !== undefined) update.adminNote = data.adminNote;

  const document = await ReservationRequestModel.findByIdAndUpdate(
    id,
    { $set: update },
    { returnDocument: 'after', runValidators: true },
  )
    .lean<ReservationRequestDocument>()
    .exec();

  return document ? toReservation(document) : null;
}

export async function countReservationsByStatus(): Promise<Record<ReservationStatus | 'total', number>> {
  await connectToDatabase();

  const groups = await ReservationRequestModel.aggregate<{ _id: ReservationStatus; count: number }>([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]).exec();

  const counts = { NEW: 0, CONTACTED: 0, CONFIRMED: 0, DECLINED: 0, CANCELLED: 0, total: 0 };
  for (const group of groups) {
    counts[group._id] = group.count;
    counts.total += group.count;
  }
  return counts;
}

function isObjectId(value: string): boolean {
  return /^[a-f0-9]{24}$/i.test(value);
}
