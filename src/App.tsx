import { useState, useRef, useEffect } from 'react';
import './App.css';
import { renderChart } from './utils/chartRenderers';

export type ChartType = 
  'column' | 'bar' | 'line' | 'area' | 'spiderweb' | 
  'columnLine' | 'stackedColumn' | 'stackedBar' | 
  'sunburst' | 'donut' | 'pyramid' | 'bubble' | 'speedometer' |
  'pie' | 'scatter' | 'waterfall' | 'funnel' | 'radialBar' |
  'polarArea' | 'lollipop';

type ChartCategory = 'All' | 'Core' | 'Comparison' | 'Composition' | 'Specialty';

export interface SeriesItem {
  id: string;
  name: string;
  color: string;
  values: number[]; // index matches category index
}

export interface ChartData {
  categories: string[];
  series: SeriesItem[];
}

const defaultColors = ['#6f58e9', '#94d13d', '#3ba0ff', '#f0a33a', '#e84d8a'];
const INITIAL_CATEGORIES = ['Category 1', 'Category 2', 'Category 3', 'Category 4', 'Category 5', 'Category 6'];
const INITIAL_SERIES: SeriesItem[] = [
  { id: '1', name: 'Item 1', color: '#6f58e9', values: [53, 71, 64, 26, 24, 47] },
  { id: '2', name: 'Item 2', color: '#94d13d', values: [51, 36, 58, 57, 32, 44] }
];

const clampDimension = (value: number, min: number, max: number, fallback: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

const parseDelimitedRows = (input: string): string[][] => {
  const delimiter = input.includes('\t') ? '\t' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    const next = input[i + 1];

    if (char === '"' && quoted && next === '"') {
      cell += '"';
      i++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      row.push(cell.trim());
      cell = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && next === '\n') i++;
      row.push(cell.trim());
      if (row.some(value => value.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }

  row.push(cell.trim());
  if (row.some(value => value.length > 0)) rows.push(row);
  return rows;
};

const ALL_CHART_TYPES: { type: ChartType; label: string; category: Exclude<ChartCategory, 'All'> }[] = [
  { type: 'column', label: 'Column', category: 'Core' },
  { type: 'bar', label: 'Bar', category: 'Core' },
  { type: 'line', label: 'Line', category: 'Core' },
  { type: 'area', label: 'Area', category: 'Core' },
  { type: 'pie', label: 'Pie', category: 'Core' },
  { type: 'donut', label: 'Donut', category: 'Core' },
  { type: 'stackedColumn', label: 'Stacked Column', category: 'Comparison' },
  { type: 'stackedBar', label: 'Stacked Bar', category: 'Comparison' },
  { type: 'columnLine', label: 'Column & Line', category: 'Comparison' },
  { type: 'scatter', label: 'Scatter', category: 'Comparison' },
  { type: 'lollipop', label: 'Lollipop', category: 'Comparison' },
  { type: 'waterfall', label: 'Waterfall', category: 'Comparison' },
  { type: 'sunburst', label: 'Sunburst', category: 'Composition' },
  { type: 'polarArea', label: 'Polar Area', category: 'Composition' },
  { type: 'radialBar', label: 'Radial Bar', category: 'Composition' },
  { type: 'funnel', label: 'Funnel', category: 'Composition' },
  { type: 'pyramid', label: 'Pyramid', category: 'Composition' },
  { type: 'spiderweb', label: 'Radar', category: 'Specialty' },
  { type: 'bubble', label: 'Bubble', category: 'Specialty' },
  { type: 'speedometer', label: 'Gauge', category: 'Specialty' }
];

const CHART_CATEGORIES: ChartCategory[] = ['All', 'Core', 'Comparison', 'Composition', 'Specialty'];

// Helper to generate a mini chart preview
const ChartCardPreview = ({ type }: { type: ChartType }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.innerHTML = '';
      const mockData: ChartData = {
        categories: ['A', 'B', 'C', 'D'],
        series: [
          { id: '1', name: 'S1', color: '#6f58e9', values: [30, 50, 20, 80] },
          { id: '2', name: 'S2', color: '#94d13d', values: [40, 20, 60, 40] }
        ]
      };
      
      const svgElement = renderChart({
        type,
        data: mockData,
        options: { 
          showLegend: false, 
          showLabels: false, 
          showYAxisTitle: false, 
          enable3D: false,
          barRadius: 2,
          fontFamily: 'Inter',
          preview: true
        },
        width: 180,
        height: 100
      });
      
      if (svgElement) {
        containerRef.current.appendChild(svgElement);
      }
    }
  }, [type]);

  return <div className="card-preview" aria-hidden="true" ref={containerRef}></div>;
};

function App() {
  const [currentView, setCurrentView] = useState<'gallery' | 'editor'>('gallery');
  const [chartType, setChartType] = useState<ChartType>('column');
  const [galleryCategory, setGalleryCategory] = useState<ChartCategory>('All');
  
  const [width, setWidth] = useState(650);
  const [height, setHeight] = useState(400);
  const [barRadius, setBarRadius] = useState(4);
  const [chartTitle, setChartTitle] = useState('Chart title');
  
  const [showLabels, setShowLabels] = useState(false);
  const [showLegend, setShowLegend] = useState(true);
  const [showYAxisTitle, setShowYAxisTitle] = useState(false);
  const [enable3D, setEnable3D] = useState(true);
  const [fontFamily, setFontFamily] = useState('Inter');
  const [showAxes, setShowAxes] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [backgroundColor, setBackgroundColor] = useState('#ffffff');
  const [textColor, setTextColor] = useState('#374151');
  const [gridColor, setGridColor] = useState('#e5e7eb');
  const [legendPosition, setLegendPosition] = useState<'right' | 'bottom'>('right');
  const [lineWidth, setLineWidth] = useState(3);
  const [pointSize, setPointSize] = useState(5);
  const [areaOpacity, setAreaOpacity] = useState(40);
  const [barPadding, setBarPadding] = useState(20);
  const [donutHole, setDonutHole] = useState(60);
  const [curve, setCurve] = useState<'smooth' | 'straight' | 'step'>('smooth');
  const [bubbleMaxSize, setBubbleMaxSize] = useState(25);
  const [gaugeMax, setGaugeMax] = useState(100);
  const [gaugeThickness, setGaugeThickness] = useState(30);
  const [funnelNeck, setFunnelNeck] = useState(18);
  const [segmentGap, setSegmentGap] = useState(4);
  const [pyramidOrder, setPyramidOrder] = useState<'ascending' | 'descending' | 'original'>('ascending');
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const [categories, setCategories] = useState<string[]>(INITIAL_CATEGORIES);
  const [series, setSeries] = useState<SeriesItem[]>(INITIAL_SERIES);
  const supportsLegend = !['speedometer', 'pyramid', 'funnel', 'polarArea', 'radialBar'].includes(chartType);
  
  const svgContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentView === 'editor' && svgContainerRef.current) {
      svgContainerRef.current.innerHTML = ''; 
      const svgElement = renderChart({
        type: chartType,
        data: { categories, series },
        options: { 
          showLegend: supportsLegend && showLegend,
          showLabels, 
          showYAxisTitle, 
          enable3D, 
          title: chartTitle,
          barRadius,
          fontFamily,
          showAxes,
          showGrid,
          backgroundColor,
          textColor,
          gridColor,
          legendPosition,
          lineWidth,
          pointSize,
          areaOpacity,
          barPadding,
          donutHole,
          curve,
          bubbleMaxSize,
          gaugeMax,
          gaugeThickness,
          funnelNeck,
          segmentGap,
          pyramidOrder
        },
        width,
        height
      });
      if (svgElement) {
        svgContainerRef.current.appendChild(svgElement);
      }
    }
  }, [currentView, chartType, width, height, barRadius, chartTitle, showLabels, showLegend, showYAxisTitle, enable3D, fontFamily, showAxes, showGrid, backgroundColor, textColor, gridColor, legendPosition, lineWidth, pointSize, areaOpacity, barPadding, donutHole, curve, bubbleMaxSize, gaugeMax, gaugeThickness, funnelNeck, segmentGap, pyramidOrder, supportsLegend, categories, series]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const handleInsert = () => {
    if (!svgContainerRef.current) return;
    const svgElement = svgContainerRef.current.querySelector('svg');
    if (!svgElement) return;

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);

    parent.postMessage(
      {
        pluginMessage: {
          type: 'INSERT_CHART',
          svg: svgString,
          title: chartTitle || 'Chart'
        }
      },
      '*'
    );
    setNotice({ kind: 'success', message: 'Chart sent to Figma.' });
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) return;

      const rows = parseDelimitedRows(text.trim());

      if (rows.length < 2 || rows[0].length < 2) {
        setNotice({ kind: 'error', message: 'Copy a table with a header row and at least one data row.' });
        return;
      }

      // First row = headers: first cell ignored, rest are series names
      const seriesNames = rows[0].slice(1);
      const newCategories: string[] = [];
      const seriesValues: number[][] = seriesNames.map(() => []);

      for (let r = 1; r < rows.length; r++) {
        newCategories.push(rows[r][0] || `Category ${r}`);
        for (let s = 0; s < seriesNames.length; s++) {
          seriesValues[s].push(Number(rows[r][s + 1]) || 0);
        }
      }

      const newSeries: SeriesItem[] = seriesNames.map((name, i) => ({
        id: Date.now().toString() + i,
        name,
        color: defaultColors[i % defaultColors.length],
        values: seriesValues[i]
      }));

      setCategories(newCategories);
      setSeries(newSeries);
      setNotice({ kind: 'success', message: `Imported ${newCategories.length} categories and ${newSeries.length} series.` });
    } catch {
      setNotice({ kind: 'error', message: 'Clipboard access failed. Copy the sheet again and retry.' });
    }
  };

  const selectChart = (type: ChartType) => {
    setChartType(type);
    setCurrentView('editor');
  };

  const handleCategoryChange = (index: number, val: string) => {
    const newCats = [...categories];
    newCats[index] = val;
    setCategories(newCats);
  };

  const addCategory = () => {
    setCategories([...categories, `Category ${categories.length + 1}`]);
    setSeries(series.map(s => ({ ...s, values: [...s.values, 0] })));
  };

  const removeCategory = (index: number) => {
    setCategories(categories.filter((_, i) => i !== index));
    setSeries(series.map(s => ({
      ...s,
      values: s.values.filter((_, i) => i !== index)
    })));
  };

  const handleSeriesChange = (id: string, field: 'name' | 'color', val: string) => {
    setSeries(series.map(s => s.id === id ? { ...s, [field]: val } : s));
  };

  const handleValuesChange = (catIndex: number, valuesStr: string) => {
    // Parse comma separated values to series
    const parts = valuesStr.split(',').map(s => s.trim());
    setSeries(series.map((s, sIdx) => {
      const valStr = parts[sIdx];
      const val = valStr ? Number(valStr) : 0;
      const newVals = [...s.values];
      newVals[catIndex] = isNaN(val) ? 0 : val;
      return { ...s, values: newVals };
    }));
  };

  const addSeries = () => {
    const newSeries: SeriesItem = {
      id: Date.now().toString(),
      name: `Item ${series.length + 1}`,
      color: defaultColors[series.length % defaultColors.length],
      values: categories.map(() => 0)
    };
    setSeries([...series, newSeries]);
  };

  const removeSeries = (id: string) => {
    setSeries(series.filter(s => s.id !== id));
  };

  const resetData = () => {
    setCategories([...INITIAL_CATEGORIES]);
    setSeries(INITIAL_SERIES.map(item => ({ ...item, values: [...item.values] })));
    setNotice({ kind: 'success', message: 'Sample data restored.' });
  };

  const visibleChartTypes = galleryCategory === 'All'
    ? ALL_CHART_TYPES
    : ALL_CHART_TYPES.filter(chart => chart.category === galleryCategory);

  const isBarChart = ['column', 'bar', 'stackedColumn', 'stackedBar', 'columnLine', 'waterfall', 'lollipop'].includes(chartType);
  const isLineChart = ['line', 'area', 'columnLine', 'scatter', 'spiderweb', 'lollipop'].includes(chartType);
  const supportsLineWeight = ['line', 'area', 'columnLine', 'spiderweb', 'lollipop'].includes(chartType);
  const supportsPoints = ['line', 'area', 'columnLine', 'scatter', 'spiderweb', 'lollipop'].includes(chartType);
  const supportsCurve = ['line', 'area', 'columnLine'].includes(chartType);
  const supportsAreaOpacity = ['area', 'spiderweb'].includes(chartType);
  const isRadialChart = ['donut', 'pie', 'sunburst', 'polarArea', 'radialBar'].includes(chartType);
  const isBubbleChart = chartType === 'bubble';
  const isGaugeChart = chartType === 'speedometer';
  const isFunnelChart = chartType === 'funnel';
  const isPyramidChart = chartType === 'pyramid';
  const hasAxes = ['column', 'bar', 'line', 'area', 'columnLine', 'stackedColumn', 'stackedBar', 'bubble', 'scatter', 'waterfall', 'lollipop'].includes(chartType);

  return (
    <div className="app-container">
      {currentView === 'gallery' && (
        <div className="gallery-view">
          <div className="hero-plate">
            <div className="brand-mark" aria-hidden="true">
              <span></span><span></span><span></span>
            </div>
            <div>
              <p className="eyebrow">Graph SVGs · chart foundry</p>
              <h1>Choose a chart format</h1>
              <p className="hero-copy">Select a precision-built starting point, then tune the data and finish.</p>
            </div>
          </div>
          <div className="gallery-filters" aria-label="Chart categories">
            {CHART_CATEGORIES.map(category => (
              <button
                key={category}
                className={galleryCategory === category ? 'active' : ''}
                aria-pressed={galleryCategory === category}
                onClick={() => setGalleryCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
          <div className="gallery-grid">
            {visibleChartTypes.map(chart => (
              <button key={chart.type} className="chart-card" onClick={() => selectChart(chart.type)} aria-label={`Create ${chart.label} chart`}>
                <ChartCardPreview type={chart.type} />
                <h4>{chart.label}</h4>
              </button>
            ))}
          </div>
        </div>
      )}

      {currentView === 'editor' && (
        <div className="editor-view">
          <div className="header-bar">
            <button className="back-btn" onClick={() => setCurrentView('gallery')}>
              ← Back to Gallery
            </button>
            <div className="editor-title">
              <span className="status-light" aria-hidden="true"></span>
              <div>
                <p className="eyebrow">Workbench</p>
                <h1>Editing: {ALL_CHART_TYPES.find(c => c.type === chartType)?.label}</h1>
              </div>
            </div>
            <label className="type-picker">
              <span>Chart type</span>
              <select aria-label="Chart type" value={chartType} onChange={e => setChartType(e.target.value as ChartType)}>
                {ALL_CHART_TYPES.map(chart => <option key={chart.type} value={chart.type}>{chart.label}</option>)}
              </select>
            </label>
          </div>
          
          <div className="section-panel">
            <h3>Canvas & display</h3>
            <div className="control-group row">
              <div className="input-group">
                <label htmlFor="chart-width">Chart width</label>
                <input id="chart-width" type="number" min="320" max="2000" value={width} onChange={e => setWidth(Number(e.target.value))} onBlur={() => setWidth(clampDimension(width, 320, 2000, 650))} />
              </div>
              <div className="input-group">
                <label htmlFor="chart-height">Chart height</label>
                <input id="chart-height" type="number" min="240" max="1600" value={height} onChange={e => setHeight(Number(e.target.value))} onBlur={() => setHeight(clampDimension(height, 240, 1600, 400))} />
              </div>
            </div>
            <div className="preset-row" aria-label="Chart size presets">
              <button onClick={() => { setWidth(650); setHeight(400); }}>Standard</button>
              <button onClick={() => { setWidth(800); setHeight(450); }}>Wide</button>
              <button onClick={() => { setWidth(600); setHeight(600); }}>Square</button>
            </div>
            <div className="control-group row">
              <div className="input-group" style={{ flex: 1 }}>
                <label htmlFor="chart-title">Chart title</label>
                <input id="chart-title" type="text" value={chartTitle} onChange={e => setChartTitle(e.target.value)} />
              </div>
            </div>
            
            <div className="control-group row" style={{ marginTop: '16px' }}>
               <label className="checkbox-label">
                 <div className="switch">
                    <input type="checkbox" checked={showLabels} onChange={e => setShowLabels(e.target.checked)} />
                    <span className="slider"></span>
                 </div>
                 Show data labels
               </label>
            </div>
            {supportsLegend && <div className="control-group row">
               <label className="checkbox-label">
                 <div className="switch">
                    <input type="checkbox" checked={showLegend} onChange={e => setShowLegend(e.target.checked)} />
                    <span className="slider"></span>
                 </div>
                 Show legend
               </label>
            </div>}
            {hasAxes && <div className="control-group row">
               <label className="checkbox-label">
                 <div className="switch">
                    <input type="checkbox" checked={showYAxisTitle} onChange={e => setShowYAxisTitle(e.target.checked)} />
                    <span className="slider"></span>
                 </div>
                 Show yAxis title
               </label>
            </div>}
            {hasAxes && <div className="toggle-grid">
              <label className="checkbox-label">
                <div className="switch">
                  <input type="checkbox" checked={showAxes} onChange={e => setShowAxes(e.target.checked)} />
                  <span className="slider"></span>
                </div>
                Show axes
              </label>
              <label className="checkbox-label">
                <div className="switch">
                  <input type="checkbox" checked={showGrid} onChange={e => setShowGrid(e.target.checked)} />
                  <span className="slider"></span>
                </div>
                Show grid
              </label>
            </div>}
            <div className="control-group row">
               <label className="checkbox-label">
                 <div className="switch">
                    <input type="checkbox" checked={enable3D} onChange={e => setEnable3D(e.target.checked)} />
                    <span className="slider"></span>
                 </div>
                 Enable 3D
               </label>
            </div>
            <div className="control-group row">
              <div className="input-group">
                <label htmlFor="font-family">Font family</label>
                <select id="font-family" value={fontFamily} onChange={e => setFontFamily(e.target.value)}>
                  <option value="Inter">Inter</option>
                  <option value="Roboto">Roboto</option>
                  <option value="sans-serif">Sans-serif</option>
                </select>
              </div>
            </div>
            {supportsLegend && showLegend && <div className="control-group row">
              <div className="input-group">
                <label htmlFor="legend-position">Legend</label>
                <select id="legend-position" value={legendPosition} onChange={e => setLegendPosition(e.target.value as 'right' | 'bottom')}>
                  <option value="right">Right</option>
                  <option value="bottom">Bottom</option>
                </select>
              </div>
            </div>}
          </div>

          <div className="section-panel custom-panel">
            <div className="section-heading-row">
              <h3>{ALL_CHART_TYPES.find(c => c.type === chartType)?.label} controls</h3>
              <span className="panel-badge">Custom menu</span>
            </div>

            {isBarChart && <div className="custom-controls-grid">
              <label className="range-control">
                <span>Corner radius <output>{barRadius}px</output></span>
                <input type="range" min="0" max="32" value={barRadius} onChange={e => setBarRadius(Number(e.target.value))} />
              </label>
              <label className="range-control">
                <span>Bar spacing <output>{barPadding}%</output></span>
                <input type="range" min="0" max="60" value={barPadding} onChange={e => setBarPadding(Number(e.target.value))} />
              </label>
            </div>}

            {isLineChart && <div className="custom-controls-grid">
              {supportsLineWeight && <label className="range-control">
                <span>Line weight <output>{lineWidth}px</output></span>
                <input type="range" min="1" max="12" value={lineWidth} onChange={e => setLineWidth(Number(e.target.value))} />
              </label>}
              {supportsPoints && <label className="range-control">
                <span>Point size <output>{pointSize}px</output></span>
                <input type="range" min="0" max="14" value={pointSize} onChange={e => setPointSize(Number(e.target.value))} />
              </label>}
              {supportsCurve && <label className="select-control">
                <span>Curve</span>
                <select value={curve} onChange={e => setCurve(e.target.value as 'smooth' | 'straight' | 'step')}>
                  <option value="smooth">Smooth</option>
                  <option value="straight">Straight</option>
                  <option value="step">Step</option>
                </select>
              </label>}
              {supportsAreaOpacity && <label className="range-control">
                <span>Fill opacity <output>{areaOpacity}%</output></span>
                <input type="range" min="5" max="100" value={areaOpacity} onChange={e => setAreaOpacity(Number(e.target.value))} />
              </label>}
            </div>}

            {isRadialChart && <div className="custom-controls-grid">
              {chartType !== 'pie' && <label className="range-control">
                <span>{chartType === 'sunburst' ? 'Core radius' : 'Inner radius'} <output>{donutHole}%</output></span>
                <input type="range" min="0" max="85" value={donutHole} onChange={e => setDonutHole(Number(e.target.value))} />
              </label>}
              <p className="control-hint">Radial charts use the first series for segment values and category colors.</p>
            </div>}

            {isBubbleChart && <div className="custom-controls-grid">
              <label className="range-control">
                <span>Maximum dot size <output>{bubbleMaxSize}px</output></span>
                <input type="range" min="8" max="60" value={bubbleMaxSize} onChange={e => setBubbleMaxSize(Number(e.target.value))} />
              </label>
            </div>}

            {isGaugeChart && <div className="custom-controls-grid">
              <label className="range-control">
                <span>Gauge maximum <output>{gaugeMax}</output></span>
                <input type="range" min="10" max="1000" step="10" value={gaugeMax} onChange={e => setGaugeMax(Number(e.target.value))} />
              </label>
              <label className="range-control">
                <span>Arc thickness <output>{gaugeThickness}%</output></span>
                <input type="range" min="10" max="60" value={gaugeThickness} onChange={e => setGaugeThickness(Number(e.target.value))} />
              </label>
            </div>}

            {isFunnelChart && <div className="custom-controls-grid">
              <label className="range-control">
                <span>Neck width <output>{funnelNeck}%</output></span>
                <input type="range" min="5" max="80" value={funnelNeck} onChange={e => setFunnelNeck(Number(e.target.value))} />
              </label>
              <label className="range-control">
                <span>Segment gap <output>{segmentGap}px</output></span>
                <input type="range" min="0" max="16" value={segmentGap} onChange={e => setSegmentGap(Number(e.target.value))} />
              </label>
            </div>}

            {isPyramidChart && <div className="custom-controls-grid">
              <label className="select-control">
                <span>Segment order</span>
                <select value={pyramidOrder} onChange={e => setPyramidOrder(e.target.value as 'ascending' | 'descending' | 'original')}>
                  <option value="ascending">Small to large</option>
                  <option value="descending">Large to small</option>
                  <option value="original">Data order</option>
                </select>
              </label>
              <label className="range-control">
                <span>Segment gap <output>{segmentGap}px</output></span>
                <input type="range" min="0" max="16" value={segmentGap} onChange={e => setSegmentGap(Number(e.target.value))} />
              </label>
            </div>}

            {!isBarChart && !isLineChart && !isRadialChart && !isBubbleChart && !isGaugeChart && !isFunnelChart && !isPyramidChart &&
              <p className="control-hint">This chart uses category order and the first series to define its geometry.</p>}
          </div>

          <div className="section-panel appearance-panel">
            <h3>Appearance</h3>
            <div className="color-control-grid">
              <label><span>Background</span><input type="color" value={backgroundColor} onChange={e => setBackgroundColor(e.target.value)} /></label>
              <label><span>Text</span><input type="color" value={textColor} onChange={e => setTextColor(e.target.value)} /></label>
              {hasAxes && <label><span>Grid</span><input type="color" value={gridColor} onChange={e => setGridColor(e.target.value)} /></label>}
            </div>
          </div>

          <div className="import-bar">
            <button className="import-btn" onClick={handlePasteFromClipboard}>
              📋 Paste from Google Sheet / Excel
            </button>
          </div>

          <div className="data-table-container section-panel">
            <div className="data-section">
              <div className="section-heading-row">
                <h3>Series</h3>
                <button className="text-btn" onClick={resetData}>Reset sample</button>
              </div>
              {series.map(s => (
                <div key={s.id} className="data-row">
                  <input aria-label={`${s.name} color picker`} className="color-well" type="color" value={s.color} onChange={e => handleSeriesChange(s.id, 'color', e.target.value)} />
                  <input aria-label={`${s.name} hex color`} className="color-value" type="text" value={s.color} onChange={e => handleSeriesChange(s.id, 'color', e.target.value)} />
                  <input aria-label="Series name" type="text" value={s.name} onChange={e => handleSeriesChange(s.id, 'name', e.target.value)} />
                  <button aria-label={`Remove ${s.name}`} className="remove-btn" disabled={series.length === 1} onClick={() => removeSeries(s.id)}>✕</button>
                </div>
              ))}
              <button className="add-btn" onClick={addSeries}>+ Add more item</button>
            </div>

            <div className="data-section">
              <h3>CATEGORIES</h3>
              <div className="data-row data-header">
                <span>Name</span>
                <span>Value (comma separated)</span>
              </div>
              {categories.map((cat, i) => {
                const valuesStr = series.map(s => s.values[i] || 0).join(', ');
                return (
                  <div key={i} className="data-row">
                    <input aria-label={`Category ${i + 1} name`} type="text" value={cat} onChange={e => handleCategoryChange(i, e.target.value)} style={{ width: '50%' }} />
                    <input aria-label={`Values for ${cat}`} inputMode="decimal" type="text" value={valuesStr} onChange={e => handleValuesChange(i, e.target.value)} style={{ width: '50%' }} />
                    <button aria-label={`Remove ${cat}`} className="remove-btn" disabled={categories.length === 1} onClick={() => removeCategory(i)}>✕</button>
                  </div>
                );
              })}
              <button className="add-btn" onClick={addCategory}>+ Add more category</button>
            </div>
          </div>

          <div className="section-panel preview-panel">
            <div className="preview-label"><span></span> Live output</div>
            <div className="svg-container" ref={svgContainerRef}></div>
          </div>

          <div className="action-bar">
            <span>{categories.length} categories · {series.length} series · {width}×{height}</span>
            <button className="primary-btn" onClick={handleInsert}>Insert into Figma</button>
          </div>
        </div>
      )}

      {/* Global Footer */}
      <footer className="global-footer">
        Made with ❤️ by <a href="https://x.com/heyaharshu" target="_blank" rel="noopener noreferrer">Harsh</a>
      </footer>
      {notice && <div className={`notice ${notice.kind}`} role="status">{notice.message}</div>}
    </div>
  );
}

export default App;
