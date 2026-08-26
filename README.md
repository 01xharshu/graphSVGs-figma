# Graph SVGs for Figma

Graph SVGs is an offline Figma plugin for building editable SVG charts from typed data or copied spreadsheet tables.

## Features

- 20 chart types, including grouped, stacked, mixed, scatter, waterfall, lollipop, funnel, polar, radial, bubble, and gauge charts
- Live chart-type switching and size presets
- Compact gallery previews with category filters
- Chart-specific controls for bars, lines, areas, points, radial charts, funnels, pyramids, bubbles, and gauges
- Editable categories, series, colors, dimensions, typography, backgrounds, grids, axes, legends, labels, and depth effects
- CSV, Google Sheets, and Excel clipboard import, including quoted CSV fields
- Direct insertion as an editable SVG in the center of the Figma viewport
- Keyboard-accessible metallic interface

## Development

```bash
npm install
npm run dev
```

Validate and build the single-file plugin bundle:

```bash
npx tsc -b --noEmit
npm run lint
npm run build
```

The generated Figma files are written to `dist/`. Import `manifest.json` as a development plugin in Figma.

## Spreadsheet format

Copy a table whose first row contains series names and whose first column contains category names:

```text
Month    North    South
January  42       35
February 51       47
```

The plugin accepts tab-separated spreadsheet data and comma-separated CSV data.
