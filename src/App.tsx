import React, { useState, useRef, useEffect } from 'react';
import './App.css';
import { renderChart } from './utils/chartRenderers';

export type ChartType = 'bar' | 'line' | 'stackedBar' | 'pie' | 'donut' | 'tree';

export interface DataPoint {
  label: string;
  value: number;
  group?: string; // For stacked bar
}

function App() {
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [data, setData] = useState<DataPoint[]>([
    { label: 'Jan', value: 30, group: 'A' },
    { label: 'Feb', value: 80, group: 'A' },
    { label: 'Mar', value: 45, group: 'B' },
    { label: 'Apr', value: 60, group: 'B' },
    { label: 'May', value: 20, group: 'A' },
  ]);
  const [showLegend, setShowLegend] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [colorScheme, setColorScheme] = useState('schemeCategory10');
  
  const svgContainerRef = useRef<HTMLDivElement>(null);

  // Re-render chart when data or options change
  useEffect(() => {
    if (svgContainerRef.current) {
      svgContainerRef.current.innerHTML = ''; // Clear previous chart
      const svgElement = renderChart({
        type: chartType,
        data,
        options: { showLegend, showLabels, colorScheme },
        width: 400,
        height: 300
      });
      if (svgElement) {
        svgContainerRef.current.appendChild(svgElement);
      }
    }
  }, [chartType, data, showLegend, showLabels, colorScheme]);

  const handleInsert = () => {
    if (!svgContainerRef.current) return;
    const svgElement = svgContainerRef.current.querySelector('svg');
    if (!svgElement) return;

    // Serialize SVG to string
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);

    // Send to Figma
    parent.postMessage(
      {
        pluginMessage: {
          type: 'INSERT_CHART',
          svg: svgString,
          title: `${chartType} chart`
        }
      },
      '*'
    );
  };

  const addDataPoint = () => {
    setData([...data, { label: `Item ${data.length + 1}`, value: 10 }]);
  };

  const updateDataPoint = (index: number, field: keyof DataPoint, value: string | number) => {
    const newData = [...data];
    newData[index] = { ...newData[index], [field]: field === 'value' ? Number(value) : value };
    setData(newData);
  };

  const removeDataPoint = (index: number) => {
    setData(data.filter((_, i) => i !== index));
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>Graph SVGs</h1>
      </header>
      
      <div className="controls">
        <div className="control-group">
          <label>Chart Type</label>
          <select value={chartType} onChange={(e) => setChartType(e.target.value as ChartType)}>
            <option value="bar">Bar Chart</option>
            <option value="line">Line Chart</option>
            <option value="stackedBar">Stacked Bar Chart</option>
            <option value="pie">Pie Chart</option>
            <option value="donut">Donut Chart</option>
            <option value="tree">Tree Map</option>
          </select>
        </div>

        <div className="control-group row">
          <label className="checkbox-label">
            <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} />
            Show Labels
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={showLegend} onChange={(e) => setShowLegend(e.target.checked)} />
            Show Legend
          </label>
        </div>
      </div>

      <div className="data-table">
        <h3>Data</h3>
        <div className="data-rows">
          {data.map((row, i) => (
            <div key={i} className="data-row">
              <input 
                type="text" 
                value={row.label} 
                onChange={(e) => updateDataPoint(i, 'label', e.target.value)} 
                placeholder="Label"
              />
              <input 
                type="number" 
                value={row.value} 
                onChange={(e) => updateDataPoint(i, 'value', e.target.value)} 
                placeholder="Value"
              />
              {chartType === 'stackedBar' && (
                <input 
                  type="text" 
                  value={row.group || ''} 
                  onChange={(e) => updateDataPoint(i, 'group', e.target.value)} 
                  placeholder="Group"
                />
              )}
              <button onClick={() => removeDataPoint(i)} className="remove-btn">✕</button>
            </div>
          ))}
        </div>
        <button onClick={addDataPoint} className="add-btn">+ Add Row</button>
      </div>

      <div className="preview">
        <h3>Preview</h3>
        <div className="svg-container" ref={svgContainerRef}></div>
      </div>

      <div className="actions">
        <button className="primary-btn" onClick={handleInsert}>Insert into Figma</button>
      </div>
    </div>
  );
}

export default App;
