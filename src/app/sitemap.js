import { getAllTrips } from "@/lib/trips";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL;

export default async function sitemap() {
  const staticPages = [
    "",
    "/trips",
    "/previous-trips",
    "/about",
    "/contact",
  ];

  const staticUrls = staticPages.flatMap((path) =>
    ["ar", "en"].map((locale) => ({
      url: `${BASE_URL}/${locale}${path}`,
      lastModified: new Date(),
    }))
  );

  const trips = await getAllTrips();

  const tripUrls = trips.flatMap((trip) =>
    ["ar", "en"].map((locale) => ({
      url: `${BASE_URL}/${locale}/trips/${trip.slug}`,
      lastModified: trip.updatedAt
        ? new Date(trip.updatedAt)
        : undefined,
    }))
  );

  return [...staticUrls, ...tripUrls];
}
