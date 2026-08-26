<div align="center">
  <img src="./public/community/plugin-icon-128.png" width="96" alt="Graph SVGs plugin icon" />
  <h1>Graph SVGs</h1>
  <p><strong>Build polished, editable charts without leaving Figma.</strong></p>
  <p>Choose a graph, paste your data, customize every important detail, and insert a clean SVG directly onto your canvas.</p>
</div>

![Graph SVGs — 20 chart types and extensive customization](./public/community/community-banner-1920x1080.png)

## Turn data into design-ready charts

Graph SVGs is a chart-building plugin made for product designers, presentation creators, marketers, researchers, and anyone who needs charts that still feel native to their Figma file.

Instead of exporting a flat image from a spreadsheet or rebuilding a graph by hand, you can create the chart inside the plugin and insert it as an editable SVG. Adjust its data, dimensions, colors, labels, geometry, and visual style before it reaches the canvas.

### Why use Graph SVGs?

- **20 chart types** for comparisons, trends, composition, distribution, and dashboards.
- **Editable SVG output** that remains crisp at every size.
- **Live preview** while changing data or appearance.
- **Spreadsheet paste** from Google Sheets, Excel, TSV, or CSV.
- **Chart-specific controls** instead of one generic menu for every graph.
- **Custom colors and styling** for the chart, background, type, axes, grid, and series.
- **No external service required**—the plugin works offline and does not upload your data.

## Use it in Figma

### Install from the Figma Community

1. Open the Graph SVGs listing in the Figma Community.
2. Select **Open in…** or **Install**, depending on your Figma version.
3. Open any Figma Design file.
4. From the toolbar, open **Actions**, search for **Graph SVGs**, and run the plugin.

> Until the Community listing is live, contributors can install the development version using the instructions near the end of this README.

### Create your first chart

1. **Choose a chart type** from the filtered gallery.
2. **Set the canvas size** or choose Standard, Wide, or Square.
3. **Enter data manually** or paste a table from a spreadsheet.
4. **Customize the graph** using the controls created specifically for that chart type.
5. Review the **live output**.
6. Select **Insert into Figma**.

The chart is placed in the center of your current viewport and selected automatically.

## Available charts

| Core | Comparison | Composition | Specialty |
| --- | --- | --- | --- |
| Column | Stacked Column | Pie | Radar |
| Bar | Stacked Bar | Donut | Bubble |
| Line | Column & Line | Sunburst | Gauge |
| Area | Scatter | Polar Area |  |
|  | Lollipop | Radial Bar |  |
|  | Waterfall | Funnel |  |
|  |  | Pyramid |  |

Use the gallery filters to quickly move between **Core**, **Comparison**, **Composition**, and **Specialty** charts.

## Customization

The editor adapts to the chart you select, so you only see controls that actually affect that graph.

### Canvas and display

- Width and height
- Standard, wide, and square presets
- Chart title
- Data labels
- Legend visibility and position
- Axes, grid, and Y-axis title
- Font family
- Optional depth and shadow treatment

### Chart-specific controls

| Chart family | Available controls |
| --- | --- |
| Columns, bars, waterfall | Corner radius and bar spacing |
| Line, area, mixed | Line weight, point size, curve style, and fill opacity |
| Scatter and radar | Point size, line treatment, and radar fill |
| Pie, donut, sunburst | Inner or core radius |
| Polar and radial | Inner radius and radial geometry |
| Bubble | Maximum bubble size |
| Funnel | Neck width and segment gap |
| Pyramid | Segment order and gap |
| Gauge | Maximum value and arc thickness |

### Appearance

- Chart background color
- Text color
- Grid color
- Individual series colors and names
- Per-series hexadecimal color input

## Paste data from Google Sheets or Excel

Arrange your table so the first row contains series names and the first column contains categories:

| Month | North | South |
| --- | ---: | ---: |
| January | 42 | 35 |
| February | 51 | 47 |
| March | 63 | 56 |

Copy the cells, open Graph SVGs, and select **Paste from Google Sheet / Excel**. The plugin converts the first column into categories and each remaining column into a series.

Graph SVGs accepts:

- Google Sheets and Excel clipboard tables
- Tab-separated values (TSV)
- Comma-separated values (CSV)
- Quoted CSV cells, including names that contain commas

## Edit the inserted result

Charts are inserted as SVG layers—not flattened screenshots. In Figma you can:

- Scale the chart without losing quality.
- Ungroup or enter the SVG structure to edit individual elements.
- Change fills, strokes, typography, or effects.
- Place the chart inside components, slides, dashboards, and marketing designs.

## Privacy

Graph SVGs is designed as an offline plugin. Spreadsheet data is processed inside the plugin window and is not sent to an external server.

## Frequently asked questions

<details>
  <summary><strong>Why does my chart use only the first series?</strong></summary>
  <br />
  Composition charts such as Pie, Donut, Funnel, Pyramid, Polar Area, Radial Bar, and Gauge use the first series to define their primary geometry. Cartesian charts can display multiple series.
</details>

<details>
  <summary><strong>Can I use negative values?</strong></summary>
  <br />
  Waterfall charts support positive and negative changes. Most composition charts work best with non-negative values.
</details>

<details>
  <summary><strong>Can I change the chart after inserting it?</strong></summary>
  <br />
  Yes. The inserted result is editable SVG artwork. To regenerate it from different data, reopen the plugin and insert a new version.
</details>

<details>
  <summary><strong>Does the plugin require internet access?</strong></summary>
  <br />
  No. Chart generation and spreadsheet parsing happen locally.
</details>

---

## Development

### Run locally

```bash
npm install
npm run dev
```

### Validate and build

```bash
npx tsc -b --noEmit
npm run lint
npm run build
```

The production plugin bundle is written to `dist/` as a single offline HTML file plus the Figma controller script.

### Install the development plugin

1. Open the Figma desktop app.
2. Go to **Plugins → Development → Import plugin from manifest…**.
3. Select this repository's `manifest.json`.
4. Run **Graph SVGs** from the Development section.

## Community artwork

Upload-ready publishing assets are available in [`public/community`](./public/community):

- `plugin-icon-128.png` — Figma Community plugin icon
- `plugin-icon-512.png` — high-resolution icon for other listings
- `community-banner-1920x1080.png` — Figma Community thumbnail and carousel image
- Master-resolution source PNGs for future derivatives

## Creator

Made with care by [Harsh](https://x.com/heyaharshu).
