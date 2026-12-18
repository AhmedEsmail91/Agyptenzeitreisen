# Brand assets

## The Agyptenzeitreisen logo

The eyes and the ankh are traced as vectors from the company's artwork, in its two colours
(CLAUDE.md §13, §33). The name is written as one word, "ÄgyptenZeitreisen", set in Cinzel Bold
(large Ä and Z, the rest in small capitals) and converted to outlines, so no font is needed to
display it.

| File | Use |
| --- | --- |
| `agyptenzeitreisen-logo.svg` | Full logo with lettering, light backgrounds (footer, about page, hero) |
| `agyptenzeitreisen-logo-light.svg` | Full logo for navy backgrounds |
| `agyptenzeitreisen-logo-compact.svg` | Same lockup with smaller symbols, so the name reads at header size |
| `agyptenzeitreisen-logo-compact-light.svg` | Compact logo for navy backgrounds |
| `agyptenzeitreisen-mark.svg` | Eyes and ankh only, beside the company name in type |
| `agyptenzeitreisen-mark-light.svg` | Mark for navy backgrounds (admin sidebar, login) |
| `agyptenzeitreisen-logo.png` | 2000 × 883 transparent PNG of the full logo (JSON-LD, e-mail, documents) |

Colours, after the company's reference artwork: eyes and "Zeitreisen" `primary #fe5b02`, ankh and
"Ägypten" `secondary #042370`; on navy the ankh and "Ägypten" turn `cream #fff4ec`. The
favicon (`src/app/icon.svg`) is the orange ankh on navy.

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
