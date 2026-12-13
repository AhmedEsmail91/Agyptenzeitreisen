# Brand assets

## `logo.png` — belongs to the previous brand

The `logo.png` committed here is the badge of the project's previous brand, "Twin for Travel"
(a JPEG with a black background). It is **not** used by the site any more: presenting it as
the Agyptenzeitreisen logo would be wrong, and inventing a new logo was out of scope.

Until a real logo exists, `src/components/ui/Logo.tsx` draws a small, neutral placeholder
pictogram (a pyramid under a sun in a night-blue circle) beside the company name set in type.
The favicon (`src/app/icon.svg`) uses the same mark.

### Adding the real logo

1. Put the file here, e.g. `public/brand/agyptenzeitreisen-logo.png` (PNG or SVG, ideally with a
   transparent background, since it sits on white).
2. In `src/config/site.ts`, set `SITE.logo` to `{ src, width, height }` with the file's real
   pixel size. The aspect ratio is preserved everywhere; the logo is never stretched.
3. Optionally replace `src/app/icon.svg` with a favicon derived from it.

Nothing else needs changing.

## `og-image.png` — optional

1200×630 social sharing card, referenced by `SITE.ogImage`. Replace it with an
Agyptenzeitreisen card when one exists; until then it still shows the previous artwork.
