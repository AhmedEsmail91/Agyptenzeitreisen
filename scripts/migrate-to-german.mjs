/**
 * One-off migration from the Arabic/English site to German/English.
 *
 *   npm run migrate:german            # dry run: reports what would change, writes nothing
 *   npm run migrate:german -- --apply # performs the migration
 *
 * What it does, in order:
 *   1. Backs up `trips` and `sitesettings` to `trips_backup_pre_de` and
 *      `sitesettings_backup_pre_de` (only if those backups don't exist yet, so a
 *      second run never overwrites the original copy).
 *   2. Adds an empty German value (`de: ''`, or `[]` for lists) to every bilingual
 *      field that has none. Existing English text is untouched, and the site falls
 *      back to it until German is written in the dashboard.
 *   3. Leaves every Arabic value (`ar`) where it is. Nothing is deleted.
 *   4. Drops the old text index on the Arabic trip fields (it is no longer used).
 *   5. Renames the company from "Twin for Travel" (or an empty name) to
 *      "Agyptenzeitreisen".
 *
 * Idempotent: running it twice changes nothing the second time. Reservation and
 * review-platform settings need no migration — the application reads missing
 * values as their defaults (reservations always open, review links off).
 */
import { parseArgs } from 'node:util';
import mongoose from 'mongoose';

const { values } = parseArgs({ options: { apply: { type: 'boolean', default: false } } });
const APPLY = values.apply;

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('\n✖ MONGODB_URI is not set. Copy .env.example to .env.local first.\n');
  process.exit(1);
}

const NEW_NAME = 'Agyptenzeitreisen';
const OLD_NAMES = new Set(['twin for travel', 'توين للسياحة', '']);

const TRIP_TEXT = [
  'title',
  'shortDescription',
  'description',
  'destination',
  'location',
  'meetingPoint',
  'transportation',
  'reservationInformation',
];
const TRIP_LISTS = ['entertainment', 'includedServices', 'excludedServices', 'importantNotes'];
const SETTINGS_TEXT = [
  'companyName',
  'tagline',
  'about',
  'whatsappMessage',
  'address',
  'workingHours',
  'seoTitle',
  'seoDescription',
];

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const hasText = (value) => (Array.isArray(value) ? value.length > 0 : typeof value === 'string' && value.trim() !== '');

/** Collects `$set` paths for one bilingual value; also notes Arabic-only content. */
function planLocalized(path, value, empty, set, arabicOnly) {
  if (!isObject(value)) {
    // Missing entirely: create the whole shape.
    set[path] = { de: empty, en: empty };
    return;
  }
  if (!('de' in value)) set[`${path}.de`] = empty;
  if (!('en' in value)) set[`${path}.en`] = empty;
  if (hasText(value.ar) && !hasText(value.de) && !hasText(value.en)) arabicOnly.push(path);
}

await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
const db = mongoose.connection.db;

console.log(`\n${APPLY ? '▶ Applying' : '◇ Dry run —'} migration to German/English on "${db.databaseName}"\n`);

/* 1. Backups -------------------------------------------------------------- */
const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));

for (const name of ['trips', 'sitesettings']) {
  const backup = `${name}_backup_pre_de`;
  if (!existing.has(name)) {
    console.log(`• ${name}: collection does not exist, nothing to back up`);
  } else if (existing.has(backup)) {
    console.log(`• ${name}: backup ${backup} already exists — kept as is`);
  } else if (APPLY) {
    const docs = await db.collection(name).find({}).toArray();
    if (docs.length > 0) await db.collection(backup).insertMany(docs);
    console.log(`• ${name}: backed up ${docs.length} document(s) to ${backup}`);
  } else {
    const count = await db.collection(name).countDocuments();
    console.log(`• ${name}: would back up ${count} document(s) to ${backup}`);
  }
}

/* 2. Trips ---------------------------------------------------------------- */
let tripsChanged = 0;
const arabicOnlyReport = [];

for await (const trip of db.collection('trips').find({})) {
  const set = {};
  const arabicOnly = [];

  for (const field of TRIP_TEXT) planLocalized(field, trip[field], '', set, arabicOnly);
  for (const field of TRIP_LISTS) planLocalized(field, trip[field], [], set, arabicOnly);
  if (isObject(trip.coverImage)) planLocalized('coverImage.alt', trip.coverImage.alt, '', set, arabicOnly);
  if (Array.isArray(trip.gallery)) {
    trip.gallery.forEach((image, index) => {
      if (isObject(image)) planLocalized(`gallery.${index}.alt`, image.alt, '', set, arabicOnly);
    });
  }

  if (arabicOnly.length > 0) arabicOnlyReport.push({ slug: trip.slug, fields: arabicOnly });
  if (Object.keys(set).length === 0) continue;

  tripsChanged += 1;
  if (APPLY) await db.collection('trips').updateOne({ _id: trip._id }, { $set: set });
}
console.log(`• trips: ${APPLY ? 'added' : 'would add'} German fields to ${tripsChanged} trip(s)`);

/* 3. Settings ------------------------------------------------------------- */
const settings = await db.collection('sitesettings').findOne({ key: 'site' });
if (settings) {
  const set = {};
  const arabicOnly = [];
  for (const field of SETTINGS_TEXT) planLocalized(field, settings[field], '', set, arabicOnly);

  const name = settings.companyName ?? {};
  const currentName = String(name.en || name.de || name.ar || '').trim().toLowerCase();
  if (OLD_NAMES.has(currentName)) {
    set.companyName = { ...(isObject(name) ? name : {}), de: NEW_NAME, en: NEW_NAME };
    delete set['companyName.de'];
    delete set['companyName.en'];
  }

  if (arabicOnly.length > 0) arabicOnlyReport.push({ slug: '(site settings)', fields: arabicOnly });
  if (Object.keys(set).length > 0) {
    if (APPLY) await db.collection('sitesettings').updateOne({ _id: settings._id }, { $set: set });
    console.log(`• settings: ${APPLY ? 'updated' : 'would update'} ${Object.keys(set).join(', ')}`);
  } else {
    console.log('• settings: already migrated');
  }
} else {
  console.log('• settings: no settings document yet — the app uses its defaults');
}

/* 4. Old text index ------------------------------------------------------- */
if (existing.has('trips')) {
  const indexes = await db.collection('trips').indexes();
  // Text indexes keep their fields under `weights` (the key is `_fts`), so check both.
  const arabicIndexes = indexes.filter((index) =>
    [...Object.keys(index.key ?? {}), ...Object.keys(index.weights ?? {})].some((key) => key.endsWith('.ar')),
  );
  for (const index of arabicIndexes) {
    if (APPLY) await db.collection('trips').dropIndex(index.name);
    console.log(`• trips: ${APPLY ? 'dropped' : 'would drop'} index ${index.name}`);
  }
  if (arabicIndexes.length === 0) console.log('• trips: no Arabic indexes left');
}

/* Report ------------------------------------------------------------------ */
if (arabicOnlyReport.length > 0) {
  console.log('\n⚠ These fields only have Arabic text. It is kept in the database, but the');
  console.log('  site will show nothing for them until German or English is entered:');
  for (const entry of arabicOnlyReport) console.log(`    ${entry.slug}: ${entry.fields.join(', ')}`);
}

console.log(APPLY ? '\n✔ Migration complete.\n' : '\nNothing was written. Run again with --apply to migrate.\n');
await mongoose.disconnect();
