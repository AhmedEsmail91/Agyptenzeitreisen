import 'server-only';

import { Schema } from 'mongoose';

import type { Localized, LocalizedList } from '@/types/common';

/**
 * The bilingual field shape used across every content model.
 *
 * `_id: false` keeps these as plain embedded objects rather than sub-documents with
 * their own identifiers — they are values, not entities.
 */
export function localizedField(options: { required?: boolean; maxLength?: number } = {}) {
  const { required = false, maxLength } = options;

  const stringField = {
    type: String,
    trim: true,
    default: '',
    ...(maxLength ? { maxlength: maxLength } : {}),
  };

  return {
    type: new Schema<Localized>(
      { de: stringField, en: stringField },
      { _id: false, versionKey: false },
    ),
    required,
    default: (): Localized => ({ de: '', en: '' }),
  };
}

export function localizedListField(options: { maxItemLength?: number } = {}) {
  const { maxItemLength = 300 } = options;

  const listField = {
    type: [{ type: String, trim: true, maxlength: maxItemLength }],
    default: (): string[] => [],
  };

  return {
    type: new Schema<LocalizedList>(
      { de: listField, en: listField },
      { _id: false, versionKey: false },
    ),
    default: (): LocalizedList => ({ de: [], en: [] }),
  };
}

/**
 * Shared serialisation options.
 *
 * Deliberately does *not* rename `_id` to `id`: the repositories are the mapping
 * layer, and a transform that strips `_id` here would silently break them. Keeping
 * one place that shapes the domain object avoids that whole class of bug.
 */
export const baseSerialisation = {
  virtuals: false,
  versionKey: false,
} as const;
