/**
 * Seeds site settings, social links and a few German/English trips so the site can be
 * demonstrated and smoke-tested without hand-entering content.
 *
 *   npm run seed            # insert only what is missing
 *   npm run seed -- --reset # delete existing trips/social/settings first
 *
 * Admin accounts are NOT touched — use `npm run create-admin` for those.
 */
import { parseArgs } from 'node:util';
import mongoose from 'mongoose';

const { values } = parseArgs({ options: { reset: { type: 'boolean', default: false } } });

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('\n✖ MONGODB_URI is not set. Copy .env.example to .env.local first.\n');
  process.exit(1);
}

await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
const db = mongoose.connection.db;

const day = (offsetDays) => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date;
};

const L = (de, en) => ({ de, en });
const LL = (de, en) => ({ de, en });

/*
 * Cover images come from Unsplash's CDN, which is allow-listed in next.config.ts.
 * Real content is uploaded through the admin; these exist only so the seeded site
 * has something to render.
 */
const photo = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=70`;

const image = (id, de, en) => ({
  url: photo(id),
  storageKey: `seed/${id}`,
  alt: L(de, en),
  width: 1600,
  height: 1067,
});

const trips = [
  {
    slug: 'nilkreuzfahrt-luxor-assuan',
    title: L('Nilkreuzfahrt von Luxor nach Assuan', 'Nile Cruise from Luxor to Aswan'),
    shortDescription: L(
      'Acht ruhige Tage auf dem Nil mit deutschsprachiger Reiseleitung – Karnak, Tal der Könige, Edfu, Kom Ombo und Philae.',
      'Eight unhurried days on the Nile with a German-speaking guide – Karnak, the Valley of the Kings, Edfu, Kom Ombo and Philae.',
    ),
    description: L(
      'Eine Reise im angenehmen Tempo.\n\nIn Luxor besuchen wir den Karnak-Tempel, den Luxor-Tempel und das Tal der Könige. An Bord eines komfortablen Nilschiffs fahren wir dann gemächlich nach Süden, mit Stopps in Edfu und Kom Ombo. In Assuan erwarten Sie der Philae-Tempel und eine Feluken-Fahrt bei Sonnenuntergang.\n\nDie Ausflüge sind so geplant, dass genügend Pausen bleiben. Ihre Reiseleitung spricht Deutsch und ist während der ganzen Reise für Sie da.',
      'A journey at a comfortable pace.\n\nIn Luxor we visit Karnak, Luxor Temple and the Valley of the Kings. Aboard a comfortable Nile ship we then sail gently south, stopping at Edfu and Kom Ombo. In Aswan, the Temple of Philae and a felucca ride at sunset await.\n\nExcursions are planned with plenty of breaks. Your guide speaks German and is with you for the whole journey.',
    ),
    destination: L('Luxor & Assuan', 'Luxor & Aswan'),
    location: L('Karnak, Tal der Könige, Edfu, Kom Ombo, Philae', 'Karnak, Valley of the Kings, Edfu, Kom Ombo, Philae'),
    meetingPoint: L('Flughafen Luxor – Sie werden am Ausgang abgeholt.', 'Luxor airport – you are met at the exit.'),
    transportation: L(
      'Klimatisierter Reisebus für alle Ausflüge, Nilschiff der gehobenen Mittelklasse.',
      'An air-conditioned coach for every excursion and an upper-mid-range Nile ship.',
    ),
    entertainment: LL(
      ['Führung durch den Karnak-Tempel', 'Besuch im Tal der Könige', 'Feluken-Fahrt in Assuan', 'Abendessen an Deck'],
      ['Guided tour of Karnak Temple', 'Visit to the Valley of the Kings', 'Felucca ride in Aswan', 'Dinner on deck'],
    ),
    includedServices: LL(
      ['7 Nächte an Bord mit Vollpension', 'Deutschsprachige Reiseleitung', 'Alle Eintrittsgelder laut Programm', 'Transfers ab/bis Flughafen'],
      ['7 nights on board, full board', 'German-speaking guide', 'All entrance fees in the programme', 'Airport transfers'],
    ),
    excludedServices: LL(
      ['Internationale Flüge', 'Visum für Ägypten', 'Getränke und Trinkgelder'],
      ['International flights', 'Egyptian visa', 'Drinks and gratuities'],
    ),
    importantNotes: LL(
      ['Ihr Reisepass muss noch mindestens 6 Monate gültig sein.', 'Bequeme Schuhe und eine Kopfbedeckung werden empfohlen.'],
      ['Your passport must be valid for at least six more months.', 'Comfortable shoes and a sun hat are recommended.'],
    ),
    reservationInformation: L(
      'Nach Ihrer Anfrage rufen wir Sie an und besprechen alle Einzelheiten. Verbindlich wird die Reservierung erst nach diesem Gespräch.',
      'After your enquiry we call you to talk through the details. The reservation only becomes binding after that conversation.',
    ),
    coverImage: image('1553913861-c0fddf2619ee', 'Tempel in Luxor', 'The temples of Luxor'),
    gallery: [
      image('1544735716-392fe2489ffa', 'Der Nil bei Assuan', 'The Nile at Aswan'),
      image('1523482580672-f109ba8cb9be', 'Feluke auf dem Nil', 'A felucca on the Nile'),
    ],
    startDate: day(45),
    endDate: day(52),
    reservationStartDate: day(-10),
    reservationEndDate: day(30),
    price: 1490,
    currency: 'EUR',
    capacity: 24,
    availableSeats: 11,
    status: 'UPCOMING',
    published: true,
    featured: true,
    displayOrder: 1,
  },
  {
    slug: 'kairo-und-gizeh',
    title: L('Kairo & die Pyramiden von Gizeh', 'Cairo & the Pyramids of Giza'),
    shortDescription: L(
      'Fünf Tage in Kairo: Pyramiden, Sphinx, Ägyptisches Museum und die Altstadt – mit Hotel in Gehweite zum Nil.',
      'Five days in Cairo: the Pyramids, the Sphinx, the Egyptian Museum and the old city – with a hotel close to the Nile.',
    ),
    description: L(
      'Die großen Klassiker Ägyptens, entspannt erlebt.\n\nWir besuchen die Pyramiden von Gizeh und die Sphinx am frühen Morgen, wenn es noch ruhig und kühl ist. Im Großen Ägyptischen Museum sehen Sie die Schätze des Tutanchamun. Ein Spaziergang durch das islamische Kairo und den Khan-el-Khalili-Basar rundet die Reise ab.',
      'Egypt’s great classics, at an easy pace.\n\nWe visit the Pyramids of Giza and the Sphinx early in the morning, while it is still quiet and cool. At the Grand Egyptian Museum you see the treasures of Tutankhamun. A walk through Islamic Cairo and the Khan el-Khalili bazaar rounds off the trip.',
    ),
    destination: L('Kairo', 'Cairo'),
    location: L('Gizeh, Großes Ägyptisches Museum, Altstadt', 'Giza, Grand Egyptian Museum, old Cairo'),
    meetingPoint: L('Flughafen Kairo – Sie werden am Ausgang abgeholt.', 'Cairo airport – you are met at the exit.'),
    transportation: L('Klimatisierter Kleinbus mit Fahrer.', 'An air-conditioned minibus with driver.'),
    entertainment: LL(
      ['Pyramiden und Sphinx', 'Großes Ägyptisches Museum', 'Khan-el-Khalili-Basar'],
      ['The Pyramids and the Sphinx', 'The Grand Egyptian Museum', 'Khan el-Khalili bazaar'],
    ),
    includedServices: LL(
      ['4 Nächte im 4-Sterne-Hotel mit Frühstück', 'Deutschsprachige Reiseleitung', 'Eintrittsgelder laut Programm'],
      ['Four nights in a four-star hotel with breakfast', 'German-speaking guide', 'Entrance fees in the programme'],
    ),
    excludedServices: LL(['Internationale Flüge', 'Mittag- und Abendessen'], ['International flights', 'Lunch and dinner']),
    importantNotes: LL(
      ['Die Besichtigungen erfordern etwas Gehen auf unebenem Boden.'],
      ['The visits involve some walking on uneven ground.'],
    ),
    reservationInformation: L(
      'Senden Sie uns eine unverbindliche Anfrage – wir melden uns persönlich bei Ihnen.',
      'Send us a no-obligation enquiry – we will get back to you personally.',
    ),
    coverImage: image('1503177119275-0aa32b3a9368', 'Die Pyramiden von Gizeh', 'The Pyramids of Giza'),
    gallery: [
      image('1590133324192-1df305deea6b', 'Wüste bei Gizeh', 'The desert near Giza'),
      image('1560859251-d563a49c5e4a', 'Die Stufenpyramide von Sakkara', 'The Step Pyramid at Saqqara'),
    ],
    startDate: day(70),
    endDate: day(74),
    reservationStartDate: null,
    reservationEndDate: null,
    price: 890,
    currency: 'EUR',
    capacity: 16,
    availableSeats: 16,
    status: 'UPCOMING',
    published: true,
    featured: true,
    displayOrder: 2,
  },
  {
    // A private tour "by arrangement": no fixed dates, no seat limit, no request window.
    slug: 'private-tagestour-gizeh',
    title: L('Private Tagestour zu den Pyramiden', 'Private Day Tour to the Pyramids'),
    shortDescription: L(
      'Ihr persönlicher Ausflug nach Gizeh und Sakkara – an einem Tag Ihrer Wahl, nur für Sie und Ihre Begleitung.',
      'Your own excursion to Giza and Saqqara – on a day of your choice, just for you and your companions.',
    ),
    description: L(
      'Sie bestimmen den Tag, wir kümmern uns um den Rest.\n\nMit eigenem Fahrzeug und deutschsprachiger Reiseleitung besuchen Sie die Pyramiden von Gizeh, die Sphinx und die Stufenpyramide von Sakkara – in Ihrem Tempo und mit so vielen Pausen, wie Sie möchten.',
      'You choose the day, we take care of the rest.\n\nWith your own vehicle and a German-speaking guide you visit the Pyramids of Giza, the Sphinx and the Step Pyramid of Saqqara – at your pace, with as many breaks as you like.',
    ),
    destination: L('Gizeh & Sakkara', 'Giza & Saqqara'),
    location: L('Pyramiden, Sphinx, Stufenpyramide', 'Pyramids, Sphinx, Step Pyramid'),
    meetingPoint: L('Abholung an Ihrem Hotel in Kairo oder Gizeh.', 'Pickup at your hotel in Cairo or Giza.'),
    transportation: L('Privater, klimatisierter Wagen mit Fahrer.', 'Private air-conditioned car with driver.'),
    entertainment: LL(['Pyramiden und Sphinx', 'Stufenpyramide von Sakkara'], ['The Pyramids and the Sphinx', 'The Step Pyramid of Saqqara']),
    includedServices: LL(['Privates Fahrzeug', 'Deutschsprachige Reiseleitung'], ['Private vehicle', 'German-speaking guide']),
    excludedServices: LL(['Eintrittsgelder', 'Mittagessen'], ['Entrance fees', 'Lunch']),
    importantNotes: LL([], []),
    reservationInformation: L('Nennen Sie uns Ihren Wunschtermin – wir bestätigen ihn persönlich.', 'Tell us your preferred date – we confirm it personally.'),
    coverImage: image('1539650116574-8efeb43e2750', 'Die Sphinx vor den Pyramiden', 'The Sphinx in front of the Pyramids'),
    gallery: [],
    hasFixedDates: false,
    startDate: null,
    endDate: null,
    hasReservationWindow: false,
    reservationStartDate: null,
    reservationEndDate: null,
    price: 120,
    currency: 'EUR',
    hasSeatLimit: false,
    capacity: null,
    availableSeats: null,
    status: 'UPCOMING',
    published: true,
    featured: false,
    displayOrder: 3,
  },
  {
    slug: 'alexandria-tagesausflug',
    title: L('Tagesausflug nach Alexandria', 'Day Trip to Alexandria'),
    shortDescription: L(
      'Zitadelle, römisches Theater und die Bibliotheca Alexandrina an einem Tag.',
      'The Citadel, the Roman Theatre and the Bibliotheca Alexandrina in a single day.',
    ),
    description: L(
      'Ein Tag in der alten Hauptstadt am Mittelmeer.\n\nWir besuchten die Zitadelle von Qaitbay, das römische Theater und die moderne Bibliotheca Alexandrina, mit freier Zeit an der Corniche.',
      'A day in the old Mediterranean capital.\n\nWe visited the Citadel of Qaitbay, the Roman Theatre and the modern Bibliotheca Alexandrina, with free time on the Corniche.',
    ),
    destination: L('Alexandria', 'Alexandria'),
    location: L('Zitadelle, römisches Theater, Bibliothek', 'Citadel, Roman Theatre, Library'),
    meetingPoint: L('Abholung am Hotel in Kairo.', 'Hotel pickup in Cairo.'),
    transportation: L('Klimatisierter Kleinbus mit Fahrer.', 'An air-conditioned minibus with driver.'),
    entertainment: LL(['Zitadelle von Qaitbay', 'Fischessen am Meer'], ['The Citadel of Qaitbay', 'Seafood lunch by the sea']),
    includedServices: LL(['Transport', 'Reiseleitung'], ['Transport', 'Guide']),
    excludedServices: LL(['Eintrittsgelder', 'Mahlzeiten'], ['Entrance fees', 'Meals']),
    importantNotes: LL([], []),
    reservationInformation: L('', ''),
    coverImage: image('1568322445389-f64ac2515020', 'Die Küste von Alexandria', 'The Alexandria coastline'),
    gallery: [image('1539768942893-daf53e448371', 'Die Zitadelle von Qaitbay', 'The Citadel of Qaitbay')],
    startDate: day(-40),
    endDate: day(-40),
    reservationStartDate: null,
    reservationEndDate: null,
    price: 95,
    currency: 'EUR',
    capacity: 14,
    availableSeats: 0,
    status: 'COMPLETED',
    published: true,
    featured: false,
    displayOrder: 3,
  },
];

const socialLinks = [
  { platform: 'whatsapp', url: 'https://wa.me/201012752911', label: '', enabled: true, displayOrder: 1 },
];

const settings = {
  key: 'site',
  companyName: L('Agyptenzeitreisen', 'Agyptenzeitreisen'),
  tagline: L('Ägypten entdecken – in Ruhe und gut begleitet', 'Discover Egypt – at ease and well looked after'),
  about: L(
    'Wir planen Reisen durch Ägypten für Gäste, die Wert auf Ruhe, Komfort und persönliche Betreuung legen – mit deutschsprachiger Reiseleitung und klaren Preisen.',
    'We plan journeys through Egypt for guests who value calm, comfort and personal care – with German-speaking guides and clear prices.',
  ),
  whatsappNumber: '+20 101 275 2911',
  whatsappMessage: L('Guten Tag, ich interessiere mich für Ihre Reisen.', 'Hello, I’d like to ask about your trips.'),
  contactPhone: '+20 101 275 2911',
  contactEmail: 'info@agyptenzeitreisen.example',
  address: L('Kairo, Ägypten', 'Cairo, Egypt'),
  workingHours: L('Montag bis Freitag, 9–18 Uhr', 'Monday to Friday, 9 am to 6 pm'),
  mapUrl: '',
  seoTitle: L('', ''),
  seoDescription: L('', ''),
  reservation: {
    mode: 'ALWAYS_OPEN',
    days: [1, 2, 3, 4, 5],
    startTime: '09:00',
    endTime: '18:00',
    timezone: '',
    unavailableMessage: L('', ''),
  },
  // Off until the company enters its real profile addresses.
  reviewPlatforms: {
    tripadvisor: { enabled: false, url: '' },
    holidaycheck: { enabled: false, url: '' },
  },
};

if (values.reset && process.env.NODE_ENV === 'production') {
  console.error('\n✖ --reset deletes trips, social links and settings. Refusing to run it with NODE_ENV=production.\n');
  await mongoose.disconnect();
  process.exit(1);
}

if (values.reset) {
  await Promise.all([
    db.collection('trips').deleteMany({}),
    db.collection('sociallinks').deleteMany({}),
    db.collection('sitesettings').deleteMany({}),
  ]);
  console.log('• Cleared trips, social links and settings');
}

const now = new Date();
let insertedTrips = 0;

for (const trip of trips) {
  const result = await db
    .collection('trips')
    .updateOne(
      { slug: trip.slug },
      { $setOnInsert: { ...trip, createdAt: now, updatedAt: now } },
      { upsert: true },
    );
  if (result.upsertedCount) insertedTrips += 1;
}

let insertedLinks = 0;
for (const link of socialLinks) {
  const result = await db
    .collection('sociallinks')
    .updateOne(
      { platform: link.platform },
      { $setOnInsert: { ...link, createdAt: now, updatedAt: now } },
      { upsert: true },
    );
  if (result.upsertedCount) insertedLinks += 1;
}

await db
  .collection('sitesettings')
  .updateOne({ key: 'site' }, { $setOnInsert: { ...settings, createdAt: now, updatedAt: now } }, { upsert: true });

console.log(`\n✔ Seed complete — ${insertedTrips} trip(s), ${insertedLinks} social link(s), settings ensured.`);
console.log('  Existing documents were left untouched. Use --reset to start clean.\n');

await mongoose.disconnect();
