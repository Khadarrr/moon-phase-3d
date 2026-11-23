# Lunar Observatory

An interactive 3D Moon viewer with live phase information, a date scrubber,
zodiac display, and an expanded birth chart.

## Birth chart and privacy

Birth chart calculations use the open-source
[Astronomy Engine](https://github.com/cosinekitty/astronomy) package already
installed with the app. It computes the Sun, Moon, and planetary positions on
the device; birth dates and times are not sent to a third-party API and no API
key is required. Geocentric planetary placements use the tropical zodiac, with
major aspects shown with their angular orbs and plain-language descriptions. A
zodiac wheel plots planetary glyphs and the strongest aspect lines. The chart
also summarizes element and modality patterns across its ten planetary
placements, which are weighted equally. Planet entries identify retrograde
motion and traditional sign rulers; the chart also includes the interpolated
north/south lunar node axis. An unknown birth time defaults to noon in the
browser's local timezone.
Moonrise and moonset are shown for London. Rising signs and houses are not
calculated.
Astrology descriptions are traditional symbolic interpretations, not scientific
or medical guidance.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production checks:

```bash
npm run lint
npm run build
```
