# Brand assets

## The Agyptenzeitreisen logo

Redrawn as vectors from the company's business card and recoloured to the site palette
(CLAUDE.md §13, §33). The eyes are mirror images, the lettering is set in Cinzel and converted
to outlines, so no font is needed to display it.

| File | Use |
| --- | --- |
| `agyptenzeitreisen-logo.svg` | Full logo with lettering, light backgrounds (footer, about page, hero) |
| `agyptenzeitreisen-logo-light.svg` | Full logo for night-blue backgrounds |
| `agyptenzeitreisen-mark.svg` | Eyes and ankh only, beside the company name (header, menus) |
| `agyptenzeitreisen-mark-light.svg` | Mark for night-blue backgrounds (admin sidebar, login) |
| `agyptenzeitreisen-logo.png` | 2000 × 893 transparent PNG of the full logo (JSON-LD, e-mail, documents) |

Colours: eyes and "ÄGYPTEN" `secondary #243556`, ankh and "ZEITREISEN" `primary #b1652a`; on
dark surfaces `cream #fbf1e6` and `primary-light #e8a96c`. The favicon (`src/app/icon.svg`)
is the ankh in light copper on night blue.

The paths and sizes are configured in `SITE.logo` (`src/config/site.ts`). If the original
artwork becomes available, replace the files under the same names and update the `width` /
`height` there if the proportions change. The aspect ratio is preserved everywhere; the logo
is never stretched.

## `logo.png` — belongs to the previous brand

The badge of the project's previous brand, "Twin for Travel". It is **not** used and must not be
shown as the Agyptenzeitreisen logo.

## `og-image.png` — optional

1200×630 social sharing card, referenced by `SITE.ogImage`. Replace it with an
Agyptenzeitreisen card when one exists; until then it still shows the previous artwork.
