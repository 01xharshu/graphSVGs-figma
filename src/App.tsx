import React, { useState, useRef, useEffect } from 'react';
import './App.css';
import { renderChart } from './utils/chartRenderers';

export type ChartType = 
  'column' | 'bar' | 'line' | 'area' | 'spiderweb' | 
  'columnLine' | 'stackedColumn' | 'stackedBar' | 
  'sunburst' | 'donut' | 'pyramid' | 'bubble' | 'speedometer';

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

const ALL_CHART_TYPES: { type: ChartType; label: string }[] = [
  { type: 'column', label: 'Column' },
  { type: 'bar', label: 'Bar' },
  { type: 'line', label: 'Line' },
  { type: 'area', label: 'Area' },
  { type: 'spiderweb', label: 'Spiderweb' },
  { type: 'columnLine', label: 'Column & Line Mix' },
  { type: 'stackedColumn', label: 'Stacked Column' },
  { type: 'stackedBar', label: 'Stacked Bar' },
  { type: 'sunburst', label: 'Sunburst' },
  { type: 'donut', label: 'Donut' },
  { type: 'pyramid', label: 'Pyramid' },
  { type: 'bubble', label: 'Bubble' },
  { type: 'speedometer', label: 'Speedometer' }
];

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
          enable3D: true, 
          barRadius: 2,
          fontFamily: 'Inter'
        },
        width: 180,
        height: 100
      });
      
      if (svgElement) {
        containerRef.current.appendChild(svgElement);
      }
    }
  }, [type]);

  return <div className="card-preview" ref={containerRef}></div>;
};

function App() {
  const [currentView, setCurrentView] = useState<'gallery' | 'editor'>('gallery');
  const [chartType, setChartType] = useState<ChartType>('column');
  
  const [width, setWidth] = useState(650);
  const [height, setHeight] = useState(400);
  const [barRadius, setBarRadius] = useState(4);
  const [chartTitle, setChartTitle] = useState('Chart title');
  
  const [showLabels, setShowLabels] = useState(false);
  const [showLegend, setShowLegend] = useState(true);
  const [showYAxisTitle, setShowYAxisTitle] = useState(false);
  const [enable3D, setEnable3D] = useState(true);
  const [fontFamily, setFontFamily] = useState('Inter');

  const [categories, setCategories] = useState<string[]>(['Category 1', 'Category 2', 'Category 3', 'Category 4', 'Category 5', 'Category 6']);
  const [series, setSeries] = useState<SeriesItem[]>([
    { id: '1', name: 'Item 1', color: '#6f58e9', values: [53, 71, 64, 26, 24, 47] },
    { id: '2', name: 'Item 2', color: '#94d13d', values: [51, 36, 58, 57, 32, 44] }
  ]);
  
  const svgContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentView === 'editor' && svgContainerRef.current) {
      svgContainerRef.current.innerHTML = ''; 
      const svgElement = renderChart({
        type: chartType,
        data: { categories, series },
        options: { 
          showLegend, 
          showLabels, 
          showYAxisTitle, 
          enable3D, 
          title: chartTitle,
          barRadius,
          fontFamily
        },
        width,
        height
      });
      if (svgElement) {
        svgContainerRef.current.appendChild(svgElement);
      }
    }
  }, [currentView, chartType, width, height, barRadius, chartTitle, showLabels, showLegend, showYAxisTitle, enable3D, fontFamily, categories, series]);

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
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) return;

      // Parse TSV (Google Sheets / Excel default) or CSV
      const delimiter = text.includes('\t') ? '\t' : ',';
      const rows = text.trim().split('\n').map(row => row.split(delimiter).map(cell => cell.trim()));

      if (rows.length < 2 || rows[0].length < 2) return;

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
    } catch {
      // Clipboard API may not be available in all Figma plugin contexts
      alert('Could not read clipboard. Please copy data from your spreadsheet and try again.');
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

  return (
    <div className="app-container">
      {currentView === 'gallery' && (
        <div className="gallery-view">
          <h1>Select a Chart Type</h1>
          <div className="gallery-grid">
            {ALL_CHART_TYPES.map(chart => (
              <div key={chart.type} className="chart-card" onClick={() => selectChart(chart.type)}>
                <ChartCardPreview type={chart.type} />
                <h4>{chart.label}</h4>
              </div>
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
            <h1 style={{ margin: 0, fontSize: '18px' }}>Editing: {ALL_CHART_TYPES.find(c => c.type === chartType)?.label}</h1>
          </div>
          
          <div className="section-panel">
            <div className="control-group row">
              <div className="input-group">
                <label>Chart width</label>
                <input type="number" value={width} onChange={e => setWidth(Number(e.target.value))} />
              </div>
              <div className="input-group">
                <label>Chart Height</label>
                <input type="number" value={height} onChange={e => setHeight(Number(e.target.value))} />
              </div>
            </div>
            <div className="control-group row">
              <div className="input-group">
                <label>Bar radius</label>
                <input type="number" value={barRadius} onChange={e => setBarRadius(Number(e.target.value))} />
              </div>
            </div>
            <div className="control-group row">
              <div className="input-group" style={{ flex: 1 }}>
                <label>Chart title</label>
                <input type="text" value={chartTitle} onChange={e => setChartTitle(e.target.value)} />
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
            <div className="control-group row">
               <label className="checkbox-label">
                 <div className="switch">
                    <input type="checkbox" checked={showLegend} onChange={e => setShowLegend(e.target.checked)} />
                    <span className="slider"></span>
                 </div>
                 Show legend
               </label>
            </div>
            <div className="control-group row">
               <label className="checkbox-label">
                 <div className="switch">
                    <input type="checkbox" checked={showYAxisTitle} onChange={e => setShowYAxisTitle(e.target.checked)} />
                    <span className="slider"></span>
                 </div>
                 Show yAxis title
               </label>
            </div>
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
                <label>FontFamily</label>
                <select value={fontFamily} onChange={e => setFontFamily(e.target.value)}>
                  <option value="Inter">Inter</option>
                  <option value="Roboto">Roboto</option>
                  <option value="sans-serif">Sans-serif</option>
                </select>
              </div>
            </div>
          </div>

          <div className="import-bar">
            <button className="import-btn" onClick={handlePasteFromClipboard}>
              📋 Paste from Google Sheet / Excel
            </button>
          </div>

          <div className="data-table-container section-panel">
            <div className="data-section">
              <h3>BARS (Series)</h3>
              {series.map(s => (
                <div key={s.id} className="data-row">
                  <input type="color" value={s.color} onChange={e => handleSeriesChange(s.id, 'color', e.target.value)} style={{ width: '40px', padding: 0 }} />
                  <input type="text" value={s.color} onChange={e => handleSeriesChange(s.id, 'color', e.target.value)} style={{ width: '80px' }} />
                  <input type="text" value={s.name} onChange={e => handleSeriesChange(s.id, 'name', e.target.value)} />
                  <button className="remove-btn" onClick={() => removeSeries(s.id)}>✕</button>
                </div>
              ))}
              <button className="add-btn" onClick={addSeries}>+ Add more item</button>
            </div>

            <div className="data-section">
              <h3>CATEGORIES</h3>
              <div className="data-row" style={{ paddingBottom: '4px' }}>
                <span style={{ width: '50%', fontSize: '12px', fontWeight: 'bold' }}>Name</span>
                <span style={{ width: '50%', fontSize: '12px', fontWeight: 'bold' }}>Value (comma separated)</span>
              </div>
              {categories.map((cat, i) => {
                const valuesStr = series.map(s => s.values[i] || 0).join(', ');
                return (
                  <div key={i} className="data-row">
                    <input type="text" value={cat} onChange={e => handleCategoryChange(i, e.target.value)} style={{ width: '50%' }} />
                    <input type="text" value={valuesStr} onChange={e => handleValuesChange(i, e.target.value)} style={{ width: '50%' }} />
                    <button className="remove-btn" onClick={() => removeCategory(i)}>✕</button>
                  </div>
                );
              })}
              <button className="add-btn" onClick={addCategory}>+ Add more category</button>
            </div>
          </div>

          <div className="section-panel" style={{ background: '#fff' }}>
            <div className="svg-container" ref={svgContainerRef}></div>
          </div>

          <div>
            <button className="primary-btn" onClick={handleInsert}>Insert into Figma</button>
          </div>
        </div>
      )}

      {/* Global Footer */}
      <footer className="global-footer">
        Made with ❤️ by <a href="https://x.com/heyaharshu" target="_blank" rel="noopener noreferrer">Harsh</a>
      </footer>
    </div>
  );
}

export default App;
