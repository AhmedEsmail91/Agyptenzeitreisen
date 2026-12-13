import 'server-only';

import { Schema, model, models, type Model, type Types } from 'mongoose';

import { LOCALES, type Locale } from '@/i18n/routing';
import { baseSerialisation } from '@/lib/db/schema-helpers';
import { RESERVATION_STATUSES, type ReservationStatus } from './reservation.types';

export type ReservationRequestDocument = {
  _id: Types.ObjectId;

  trip: Types.ObjectId | null;
  tripSlug: string;
  tripTitle: string;

  name: string;
  email: string;
  phone: string;
  travellers: number;
  preferredDate: string;
  message: string;
  locale: Locale;

  status: ReservationStatus;
  adminNote: string;

  createdAt: Date;
  updatedAt: Date;
};

const reservationRequestSchema = new Schema<ReservationRequestDocument>(
  {
    trip: { type: Schema.Types.ObjectId, ref: 'Trip', default: null },
    tripSlug: { type: String, default: '', trim: true, maxlength: 90 },
    tripTitle: { type: String, default: '', trim: true, maxlength: 200 },

    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, default: '', trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, required: true, trim: true, maxlength: 32 },
    travellers: { type: Number, required: true, min: 1, max: 50 },
    preferredDate: { type: String, default: '', trim: true, maxlength: 10 },
    message: { type: String, default: '', trim: true, maxlength: 2000 },
    locale: { type: String, enum: LOCALES, default: 'de' },

    status: { type: String, enum: RESERVATION_STATUSES, default: 'NEW', required: true },
    adminNote: { type: String, default: '', trim: true, maxlength: 2000 },
  },
  { timestamps: true, toJSON: baseSerialisation, toObject: baseSerialisation },
);

// The inbox: newest first, optionally narrowed to one status.
reservationRequestSchema.index({ status: 1, createdAt: -1 });
reservationRequestSchema.index({ createdAt: -1 });

export const ReservationRequestModel: Model<ReservationRequestDocument> =
  (models.ReservationRequest as Model<ReservationRequestDocument>) ??
  model<ReservationRequestDocument>('ReservationRequest', reservationRequestSchema);
