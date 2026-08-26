import * as d3 from 'd3';
import type { ChartType, ChartData } from '../App';

let chartInstance = 0;

export interface ChartOptions {
  showLegend?: boolean;
  showLabels?: boolean;
  showYAxisTitle?: boolean;
  enable3D?: boolean;
  title?: string;
  barRadius?: number;
  fontFamily?: string;
  preview?: boolean;
  showAxes?: boolean;
  showGrid?: boolean;
  backgroundColor?: string;
  textColor?: string;
  gridColor?: string;
  legendPosition?: 'right' | 'bottom';
  lineWidth?: number;
  pointSize?: number;
  areaOpacity?: number;
  barPadding?: number;
  donutHole?: number;
  curve?: 'smooth' | 'straight' | 'step';
  bubbleMaxSize?: number;
  gaugeMax?: number;
  gaugeThickness?: number;
  funnelNeck?: number;
  segmentGap?: number;
  pyramidOrder?: 'ascending' | 'descending' | 'original';
}

export interface RenderParams {
  type: ChartType;
  data: ChartData;
  options: ChartOptions;
  width: number;
  height: number;
}

export function renderChart({ type, data, options, width, height }: RenderParams): SVGSVGElement | null {
  const chartId = `chart-${++chartInstance}`;
  const shadowId = `${chartId}-shadow`;
  const formatValue = d3.format('~g');
  const isPreview = options.preview === true;
  const textColor = isPreview ? '#aab3b8' : (options.textColor || '#374151');
  const gridColor = isPreview ? '#30383d' : (options.gridColor || '#e5e7eb');
  const legendPosition = options.legendPosition || 'right';
  const svg = d3.create('svg')
    .attr('width', width)
    .attr('height', height)
    .attr('viewBox', [0, 0, width, height])
    .attr('role', 'img')
    .attr('aria-label', `${options.title || type} chart`)
    .attr('color', textColor)
    .attr('style', `max-width: 100%; height: auto; font-family: ${options.fontFamily || 'sans-serif'}; color: ${textColor};`);

  svg.append('title').text(options.title || `${type} chart`);

  if (!isPreview && options.backgroundColor && options.backgroundColor !== 'transparent') {
    svg.append('rect').attr('width', width).attr('height', height).attr('fill', options.backgroundColor);
  }

  // Setup basic dimensions
  const margin = isPreview
    ? { top: 8, right: 8, bottom: 8, left: 8 }
    : {
        top: 44,
        right: options.showLegend && legendPosition === 'right' ? 132 : 30,
        bottom: options.showLegend && legendPosition === 'bottom' ? 86 : 50,
        left: 60
      };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  // Render Title
  if (options.title) {
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', 20)
      .attr('text-anchor', 'middle')
      .style('font-size', '16px')
      .style('font-weight', 'bold')
      .style('fill', textColor)
      .text(options.title);
  }

  // Defs for 3D/shadows
  const defs = svg.append('defs');
  const filter = defs.append('filter').attr('id', shadowId).attr('x', '-20%').attr('y', '-20%').attr('width', '140%').attr('height', '140%');
  filter.append('feDropShadow').attr('dx', '2').attr('dy', '4').attr('stdDeviation', '3').attr('flood-opacity', '0.3');
  
  const apply3D = (sel: any) => options.enable3D ? sel.attr('filter', `url(#${shadowId})`) : sel;

  const categories = data.categories;
  const series = data.series;
  
  if (categories.length === 0 || series.length === 0) return svg.node();

  // Helper for legend
  const drawLegend = () => {
    if (!options.showLegend || isPreview) return;
    const isBottom = legendPosition === 'bottom';
    const legend = svg.append('g').attr('transform', isBottom
      ? `translate(${margin.left}, ${height - 32})`
      : `translate(${width - margin.right + 20}, ${margin.top})`);
    series.forEach((s, i) => {
      const g = legend.append('g').attr('transform', isBottom ? `translate(${i * 104}, 0)` : `translate(0, ${i * 25})`);
      g.append('rect').attr('width', 14).attr('height', 14).attr('fill', s.color).attr('rx', 3);
      g.append('text').attr('x', 22).attr('y', 12).text(s.name).style('font-size', '12px').style('fill', textColor);
    });
  };

  // ----------------------------------------------------
  // CHART RENDERING LOGIC
  // ----------------------------------------------------

  const chartGroup = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);
  const showAxes = options.showAxes !== false;
  const showGrid = options.showGrid !== false && !isPreview;
  const lineCurve = options.curve === 'straight' ? d3.curveLinear : options.curve === 'step' ? d3.curveStepAfter : d3.curveMonotoneX;

  const styleAxis = (axisGroup: any, keepDomain: boolean) => {
    axisGroup.attr('color', textColor);
    axisGroup.selectAll('.domain').attr('stroke', gridColor).attr('display', keepDomain ? null : 'none');
    axisGroup.selectAll('.tick line').attr('stroke', gridColor).attr('opacity', showGrid ? 0.72 : 0.55);
    axisGroup.selectAll('.tick text').attr('fill', textColor).style('font-size', '11px');
  };

  const drawBottomAxis = (scale: any, grid = false) => {
    if (!showAxes && !showGrid && !isPreview) return;
    const axis = d3.axisBottom(scale);
    if (isPreview) axis.tickFormat(() => '').tickSize(0).tickSizeOuter(0);
    else if (!showAxes) axis.tickFormat(() => '');
    if (grid && showGrid) axis.tickSize(-innerHeight);
    const group = chartGroup.append('g').attr('transform', `translate(0,${innerHeight})`).call(axis);
    styleAxis(group, showAxes || isPreview);
  };

  const drawLeftAxis = (scale: any, grid = false) => {
    if (!showAxes && !showGrid && !isPreview) return;
    const axis = d3.axisLeft(scale);
    if (isPreview) axis.tickFormat(() => '').tickSize(0).tickSizeOuter(0);
    else if (!showAxes) axis.tickFormat(() => '');
    if (grid && showGrid) axis.tickSize(-innerWidth);
    const group = chartGroup.append('g').call(axis);
    styleAxis(group, showAxes || isPreview);
  };

  if (type === 'column' || type === 'bar') {
    const isColumn = type === 'column';
    const x = d3.scaleBand().domain(categories).range(isColumn ? [0, innerWidth] : [0, innerHeight]).padding(Math.min(0.7, (options.barPadding ?? 20) / 100));
    
    // Grouped layout scale
    const xSub = d3.scaleBand().domain(series.map(s => s.id)).range([0, x.bandwidth()]).padding(0.05);
    
    const maxVal = d3.max(series, s => d3.max(s.values)) || 0;
    const y = d3.scaleLinear().domain([0, maxVal]).nice().range(isColumn ? [innerHeight, 0] : [0, innerWidth]);

    const groups = chartGroup.selectAll('g.cat')
      .data(categories)
      .join('g')
      .attr('class', 'cat')
      .attr('transform', d => isColumn ? `translate(${x(d)},0)` : `translate(0,${x(d)})`);

    const rects = groups.selectAll('rect')
      .data((_cat, i) => series.map(s => ({ key: s.id, value: s.values[i] || 0, color: s.color })))
      .join('rect')
      .attr('fill', d => d.color)
      .attr('rx', options.barRadius || 0);
      
    if (isColumn) {
      rects.attr('x', d => xSub(d.key) || 0)
        .attr('y', d => y(d.value))
        .attr('width', xSub.bandwidth())
        .attr('height', d => innerHeight - y(d.value));
        
      drawBottomAxis(x);
      drawLeftAxis(y, true);
    } else {
      rects.attr('y', d => xSub(d.key) || 0)
        .attr('x', 0)
        .attr('height', xSub.bandwidth())
        .attr('width', d => y(d.value));
        
      drawBottomAxis(y, true);
      drawLeftAxis(x);
    }
    if (options.showLabels) {
      groups.selectAll('text.value-label')
        .data((_cat, i) => series.map(s => ({ key: s.id, value: s.values[i] || 0 })))
        .join('text')
        .attr('class', 'value-label')
        .attr('x', d => isColumn ? (xSub(d.key) || 0) + xSub.bandwidth() / 2 : y(d.value) + 5)
        .attr('y', d => isColumn ? y(d.value) - 6 : (xSub(d.key) || 0) + xSub.bandwidth() / 2)
        .attr('dy', isColumn ? null : '0.35em')
        .attr('text-anchor', isColumn ? 'middle' : 'start')
        .style('font-size', '10px')
        .style('font-weight', '600')
        .style('fill', textColor)
        .text(d => formatValue(d.value));
    }
    apply3D(rects);
    drawLegend();
  }
  else if (type === 'waterfall') {
    const source = series[0];
    const padding = Math.min(0.7, (options.barPadding ?? 20) / 100);
    const x = d3.scaleBand().domain(categories).range([0, innerWidth]).padding(padding);
    let runningTotal = 0;
    const items = categories.map((category, i) => {
      const value = source?.values[i] || 0;
      const start = runningTotal;
      runningTotal += value;
      return { category, value, start, end: runningTotal };
    });
    const extentValues = [0, ...items.flatMap(item => [item.start, item.end])];
    const y = d3.scaleLinear()
      .domain([d3.min(extentValues) || 0, d3.max(extentValues) || 1])
      .nice()
      .range([innerHeight, 0]);

    chartGroup.append('g').selectAll('line.connector')
      .data(items.slice(0, -1))
      .join('line')
      .attr('class', 'connector')
      .attr('x1', d => (x(d.category) || 0) + x.bandwidth())
      .attr('x2', (_d, i) => x(items[i + 1].category) || 0)
      .attr('y1', d => y(d.end))
      .attr('y2', d => y(d.end))
      .attr('stroke', gridColor)
      .attr('stroke-dasharray', '3 3');

    const bars = chartGroup.append('g').selectAll('rect')
      .data(items)
      .join('rect')
      .attr('x', d => x(d.category) || 0)
      .attr('y', d => y(Math.max(d.start, d.end)))
      .attr('width', x.bandwidth())
      .attr('height', d => Math.max(1, Math.abs(y(d.start) - y(d.end))))
      .attr('rx', options.barRadius || 0)
      .attr('fill', d => d.value >= 0 ? (source?.color || '#6f58e9') : '#ef6b67');
    apply3D(bars);
    if (options.showLabels && !isPreview) {
      chartGroup.append('g').selectAll('text')
        .data(items)
        .join('text')
        .attr('x', d => (x(d.category) || 0) + x.bandwidth() / 2)
        .attr('y', d => y(Math.max(d.start, d.end)) - 6)
        .attr('text-anchor', 'middle')
        .style('font-size', '10px')
        .style('font-weight', '700')
        .style('fill', textColor)
        .text(d => `${d.value > 0 ? '+' : ''}${formatValue(d.value)}`);
    }
    drawBottomAxis(x);
    drawLeftAxis(y, true);
    drawLegend();
  }
  else if (type === 'lollipop') {
    const x = d3.scaleBand().domain(categories).range([0, innerWidth]).padding(Math.min(0.7, (options.barPadding ?? 20) / 100));
    const xSub = d3.scalePoint().domain(series.map(s => s.id)).range([x.bandwidth() * 0.25, x.bandwidth() * 0.75]);
    const maxVal = d3.max(series, s => d3.max(s.values)) || 1;
    const y = d3.scaleLinear().domain([0, maxVal]).nice().range([innerHeight, 0]);
    series.forEach(s => {
      const points = categories.map((category, i) => ({ category, value: s.values[i] || 0 }));
      chartGroup.append('g').selectAll('line')
        .data(points)
        .join('line')
        .attr('x1', d => (x(d.category) || 0) + (xSub(s.id) || x.bandwidth() / 2))
        .attr('x2', d => (x(d.category) || 0) + (xSub(s.id) || x.bandwidth() / 2))
        .attr('y1', y(0))
        .attr('y2', d => y(d.value))
        .attr('stroke', s.color)
        .attr('stroke-width', options.lineWidth ?? 3)
        .attr('opacity', 0.72);
      const dots = chartGroup.append('g').selectAll('circle')
        .data(points)
        .join('circle')
        .attr('cx', d => (x(d.category) || 0) + (xSub(s.id) || x.bandwidth() / 2))
        .attr('cy', d => y(d.value))
        .attr('r', Math.max(3, options.pointSize ?? 6))
        .attr('fill', s.color)
        .attr('stroke', options.backgroundColor || '#fff')
        .attr('stroke-width', 2);
      apply3D(dots);
    });
    drawBottomAxis(x);
    drawLeftAxis(y, true);
    drawLegend();
  }
  else if (type === 'stackedColumn' || type === 'stackedBar') {
    const isColumn = type === 'stackedColumn';
    const stack = d3.stack<any>().keys(series.map(s => s.id));
    
    // transform data
    const stackData = categories.map((cat, i) => {
      const obj: any = { category: cat };
      series.forEach(s => { obj[s.id] = s.values[i] || 0; });
      return obj;
    });
    const stacked = stack(stackData);
    const maxVal = d3.max(stacked, layer => d3.max(layer, d => d[1])) || 0;

    const x = d3.scaleBand().domain(categories).range(isColumn ? [0, innerWidth] : [0, innerHeight]).padding(Math.min(0.7, (options.barPadding ?? 20) / 100));
    const y = d3.scaleLinear().domain([0, maxVal]).nice().range(isColumn ? [innerHeight, 0] : [0, innerWidth]);

    const layers = chartGroup.selectAll('g.layer')
      .data(stacked)
      .join('g')
      .attr('class', 'layer')
      .attr('fill', (_d, i) => series[i].color);

    const rects = layers.selectAll('rect')
      .data(d => d)
      .join('rect')
      .attr('rx', options.barRadius || 0);

    if (isColumn) {
      rects.attr('x', d => x(d.data.category as string) || 0)
        .attr('y', d => y(d[1]))
        .attr('height', d => y(d[0]) - y(d[1]))
        .attr('width', x.bandwidth());
        
      drawBottomAxis(x);
      drawLeftAxis(y, true);
    } else {
      rects.attr('y', d => x(d.data.category as string) || 0)
        .attr('x', d => y(d[0]))
        .attr('height', x.bandwidth())
        .attr('width', d => y(d[1]) - y(d[0]));
        
      drawBottomAxis(y, true);
      drawLeftAxis(x);
    }
    if (options.showLabels) {
      layers.selectAll('text.value-label')
        .data(d => d)
        .join('text')
        .attr('class', 'value-label')
        .attr('x', d => isColumn ? (x(d.data.category as string) || 0) + x.bandwidth() / 2 : y((d[0] + d[1]) / 2))
        .attr('y', d => isColumn ? y((d[0] + d[1]) / 2) : (x(d.data.category as string) || 0) + x.bandwidth() / 2)
        .attr('dy', '0.35em')
        .attr('text-anchor', 'middle')
        .style('display', d => isColumn
          ? (Math.abs(y(d[0]) - y(d[1])) < 14 ? 'none' : null)
          : (Math.abs(y(d[1]) - y(d[0])) < 20 ? 'none' : null))
        .style('font-size', '9px')
        .style('font-weight', '700')
        .style('fill', '#fff')
        .text(d => formatValue(d[1] - d[0]));
    }
    apply3D(rects);
    drawLegend();
  }
  else if (type === 'line' || type === 'area' || type === 'columnLine') {
    const x = d3.scalePoint().domain(categories).range([0, innerWidth]).padding(0.5);
    const xBand = d3.scaleBand().domain(categories).range([0, innerWidth]).padding(0.2);
    
    const maxVal = d3.max(series, s => d3.max(s.values)) || 0;
    const y = d3.scaleLinear().domain([0, maxVal]).nice().range([innerHeight, 0]);

    if (type === 'columnLine' && series.length > 0) {
      // First series as column
      const s0 = series[0];
      const bars = chartGroup.append('g').selectAll('rect')
        .data(categories)
        .join('rect')
        .attr('x', d => xBand(d) || 0)
        .attr('y', (_d, i) => y(s0.values[i] || 0))
        .attr('width', xBand.bandwidth())
        .attr('height', (_d, i) => innerHeight - y(s0.values[i] || 0))
        .attr('fill', s0.color)
        .attr('rx', options.barRadius || 0);
      apply3D(bars);
      if (options.showLabels) {
        chartGroup.append('g').selectAll('text')
          .data(categories)
          .join('text')
          .attr('x', d => (xBand(d) || 0) + xBand.bandwidth() / 2)
          .attr('y', (_d, i) => y(s0.values[i] || 0) - 6)
          .attr('text-anchor', 'middle')
          .style('font-size', '10px')
          .style('font-weight', '600')
          .style('fill', textColor)
          .text((_d, i) => formatValue(s0.values[i] || 0));
      }
    }

    const startIdx = type === 'columnLine' ? 1 : 0;
    for (let i = startIdx; i < series.length; i++) {
      const s = series[i];
      const currentX = type === 'columnLine' ? (d: string) => (xBand(d) || 0) + xBand.bandwidth()/2 : (d: string) => x(d) || 0;
      
      if (type === 'area') {
        const area = d3.area<string>()
          .x(d => currentX(d))
          .y0(innerHeight)
          .y1((_d, idx) => y(s.values[idx] || 0))
          .curve(lineCurve);
        
        const path = chartGroup.append('path')
          .datum(categories)
          .attr('fill', s.color)
          .attr('fill-opacity', (options.areaOpacity ?? 40) / 100)
          .attr('d', area);
        if(options.enable3D) path.attr('filter', `url(#${shadowId})`);
      }

      const line = d3.line<string>()
        .x(d => currentX(d))
        .y((_d, idx) => y(s.values[idx] || 0))
        .curve(lineCurve);

      const path = chartGroup.append('path')
        .datum(categories)
        .attr('fill', 'none')
        .attr('stroke', s.color)
        .attr('stroke-width', options.lineWidth ?? 3)
        .attr('d', line);
      apply3D(path);

      const dots = chartGroup.append('g').selectAll('circle')
        .data(categories)
        .join('circle')
        .attr('cx', d => currentX(d))
        .attr('cy', (_d, idx) => y(s.values[idx] || 0))
        .attr('r', options.pointSize ?? 5)
        .attr('fill', '#fff')
        .attr('stroke', s.color)
        .attr('stroke-width', 2);
      apply3D(dots);
      if (options.showLabels) {
        chartGroup.append('g').selectAll('text')
          .data(categories)
          .join('text')
          .attr('x', d => currentX(d))
          .attr('y', (_d, idx) => y(s.values[idx] || 0) - 10)
          .attr('text-anchor', 'middle')
          .style('font-size', '10px')
          .style('font-weight', '600')
          .style('fill', s.color)
          .text((_d, idx) => formatValue(s.values[idx] || 0));
      }
    }
    
    drawBottomAxis(type === 'columnLine' ? xBand : x);
    drawLeftAxis(y, true);
    drawLegend();
  }
  else if (type === 'scatter') {
    const x = d3.scaleLinear().domain([0, Math.max(1, categories.length - 1)]).range([0, innerWidth]);
    const maxVal = d3.max(series, s => d3.max(s.values)) || 1;
    const y = d3.scaleLinear().domain([0, maxVal]).nice().range([innerHeight, 0]);
    series.forEach((s, seriesIndex) => {
      const points = categories.map((category, i) => ({ category, index: i, value: s.values[i] || 0 }));
      const dots = chartGroup.append('g').selectAll('circle')
        .data(points)
        .join('circle')
        .attr('cx', d => x(d.index) + (seriesIndex - (series.length - 1) / 2) * Math.min(8, innerWidth / 80))
        .attr('cy', d => y(d.value))
        .attr('r', options.pointSize ?? 6)
        .attr('fill', s.color)
        .attr('fill-opacity', 0.78)
        .attr('stroke', options.backgroundColor || '#fff')
        .attr('stroke-width', 1.5);
      apply3D(dots);
      if (options.showLabels && !isPreview) {
        chartGroup.append('g').selectAll('text')
          .data(points)
          .join('text')
          .attr('x', d => x(d.index))
          .attr('y', d => y(d.value) - (options.pointSize ?? 6) - 4)
          .attr('text-anchor', 'middle')
          .style('font-size', '9px')
          .style('font-weight', '700')
          .style('fill', s.color)
          .text(d => formatValue(d.value));
      }
    });
    if (showAxes || showGrid || isPreview) {
      const axis = d3.axisBottom(x)
        .ticks(Math.min(categories.length, isPreview ? 0 : 6))
        .tickFormat(value => categories[Math.max(0, Math.min(categories.length - 1, Math.round(Number(value))))] || '');
      if (isPreview) axis.tickFormat(() => '').tickSize(0).tickSizeOuter(0);
      const group = chartGroup.append('g').attr('transform', `translate(0,${innerHeight})`).call(axis);
      styleAxis(group, showAxes || isPreview);
    }
    drawLeftAxis(y, true);
    drawLegend();
  }
  else if (type === 'donut' || type === 'pie' || type === 'sunburst' || type === 'speedometer' || type === 'radialBar' || type === 'polarArea') {
    const cx = innerWidth / 2;
    const cy = innerHeight / 2;
    const radius = Math.min(innerWidth, innerHeight) / 2;
    
    const g = chartGroup.append('g').attr('transform', `translate(${cx}, ${type==='speedometer' ? cy + radius/2 : cy})`);
    
    if (type === 'donut' || type === 'pie') {
      const pieData = categories.map((cat, i) => ({
        label: cat,
        value: series[0] ? series[0].values[i] || 0 : 0
      }));
      const pie = d3.pie<any>().value(d => d.value).sort(null);
      const innerRadius = type === 'pie' ? 0 : radius * ((options.donutHole ?? 60) / 100);
      const arc = d3.arc<any>().innerRadius(innerRadius).outerRadius(radius);
      const slices = pie(pieData);
      
      const colorScale = d3.scaleOrdinal(d3.schemeTableau10).domain(categories);

      const arcs = g.selectAll('path')
        .data(slices)
        .join('path')
        .attr('d', arc)
        .attr('fill', d => colorScale(d.data.label) as string)
        .attr('stroke', '#fff')
        .attr('stroke-width', 2);
      apply3D(arcs);
      if (options.showLabels) {
        g.selectAll('text.value-label')
          .data(slices.filter(d => d.endAngle - d.startAngle > 0.25))
          .join('text')
          .attr('class', 'value-label')
          .attr('transform', d => `translate(${arc.centroid(d)})`)
          .attr('text-anchor', 'middle')
          .attr('dy', '0.35em')
          .style('font-size', '10px')
          .style('font-weight', '700')
          .style('fill', '#fff')
          .text(d => formatValue(d.data.value));
      }

      // Legend
      if (options.showLegend) {
        const legend = svg.append('g').attr('transform', `translate(${width - margin.right + 20}, ${margin.top})`);
        categories.forEach((cat, i) => {
          const row = legend.append('g').attr('transform', `translate(0, ${i * 25})`);
          row.append('rect').attr('width', 14).attr('height', 14).attr('fill', colorScale(cat) as string).attr('rx', 3);
          row.append('text').attr('x', 22).attr('y', 12).text(cat).style('font-size', '12px').style('fill', textColor);
        });
      }
    } else if (type === 'polarArea') {
      const values = categories.map((cat, i) => ({ label: cat, value: Math.max(0, series[0]?.values[i] || 0) }));
      const maxValue = d3.max(values, d => d.value) || 1;
      const radiusScale = d3.scaleSqrt().domain([0, maxValue]).range([radius * 0.12, radius]);
      const angle = (Math.PI * 2) / Math.max(1, values.length);
      const colorScale = d3.scaleOrdinal(d3.schemeTableau10).domain(categories);
      const arcs = g.selectAll('path')
        .data(values)
        .join('path')
        .attr('d', (d, i) => d3.arc()({
          innerRadius: radius * ((options.donutHole ?? 0) / 100),
          outerRadius: radiusScale(d.value),
          startAngle: i * angle,
          endAngle: (i + 1) * angle,
          padAngle: 0.025
        }))
        .attr('fill', d => colorScale(d.label) as string)
        .attr('stroke', options.backgroundColor || '#fff')
        .attr('stroke-width', 2);
      apply3D(arcs);
      if (options.showLabels && !isPreview) {
        g.selectAll('text.polar-label')
          .data(values)
          .join('text')
          .attr('class', 'polar-label')
          .attr('x', (d, i) => radiusScale(d.value) * 0.68 * Math.sin((i + 0.5) * angle))
          .attr('y', (d, i) => -radiusScale(d.value) * 0.68 * Math.cos((i + 0.5) * angle))
          .attr('text-anchor', 'middle')
          .attr('dy', '0.35em')
          .style('fill', '#fff')
          .style('font-size', '10px')
          .style('font-weight', '700')
          .text(d => formatValue(d.value));
      }
    } else if (type === 'radialBar') {
      const values = categories.map((cat, i) => ({ label: cat, value: Math.max(0, series[0]?.values[i] || 0) }));
      const maxValue = d3.max(values, d => d.value) || 1;
      const innerFloor = radius * ((options.donutHole ?? 20) / 100);
      const ringStep = (radius - innerFloor) / Math.max(values.length + 0.35, 1);
      const colorScale = d3.scaleOrdinal(d3.schemeTableau10).domain(categories);
      values.forEach((item, i) => {
        const outer = radius - i * ringStep;
        const inner = Math.max(innerFloor, outer - ringStep * 0.68);
        const baseArc = d3.arc()({ innerRadius: inner, outerRadius: outer, startAngle: -Math.PI / 2, endAngle: Math.PI * 1.5 });
        const valueArc = d3.arc()({ innerRadius: inner, outerRadius: outer, startAngle: -Math.PI / 2, endAngle: -Math.PI / 2 + (Math.PI * 2 * item.value / maxValue) });
        g.append('path').attr('d', baseArc).attr('fill', gridColor).attr('opacity', 0.42);
        const path = g.append('path').attr('d', valueArc).attr('fill', colorScale(item.label) as string);
        apply3D(path);
      });
    } else if (type === 'speedometer') {
      // Speedometer
      const val = series[0] ? series[0].values[0] || 0 : 0;
      const maxVal = options.gaugeMax || 100;
      
      const gaugeInnerRadius = radius * (1 - (options.gaugeThickness ?? 30) / 100);
      const arc = d3.arc<any>()
        .innerRadius(gaugeInnerRadius)
        .outerRadius(radius)
        .startAngle(-Math.PI / 2)
        .endAngle(Math.PI / 2);
        
      g.append('path')
        .datum({})
        .attr('d', arc)
        .attr('fill', '#e5e7eb');
      
      const ratio = Math.max(0, Math.min(maxVal > 0 ? val / maxVal : 0, 1));
      const fgArc = d3.arc<any>()
        .innerRadius(gaugeInnerRadius)
        .outerRadius(radius)
        .startAngle(-Math.PI / 2)
        .endAngle(-Math.PI / 2 + (Math.PI * ratio));
        
      const fgPath = g.append('path')
        .datum({})
        .attr('d', fgArc)
        .attr('fill', series[0]?.color || '#3b82f6');
      apply3D(fgPath);
      
      // Needle
      const angle = -90 + (180 * ratio);
      const needle = g.append('g').attr('transform', `rotate(${angle})`);
      needle.append('path')
        .attr('d', `M -5 0 L 0 ${-radius * 0.85} L 5 0 Z`)
        .attr('fill', '#374151');
      needle.append('circle').attr('r', 10).attr('fill', '#374151');
      apply3D(needle);
      
      g.append('text')
        .attr('y', 30)
        .attr('text-anchor', 'middle')
        .style('font-size', '24px')
        .style('font-weight', 'bold')
        .text(val);
    } else if (type === 'sunburst') {
      // Mock Sunburst by placing categories inside and series outside
      // A real sunburst needs hierarchical data, here we build a flat 2-level hierarchy
      const colorScale = d3.scaleOrdinal(d3.schemeTableau10).domain(categories);
      const coreRadius = radius * ((options.donutHole ?? 50) / 100);
      
      const pie1 = d3.pie<any>().value(1).sort(null);
      const arc1 = d3.arc<any>().innerRadius(0).outerRadius(coreRadius);
      
      g.selectAll('.arc1')
        .data(pie1(categories))
        .join('path')
        .attr('class', 'arc1')
        .attr('d', arc1)
        .attr('fill', d => colorScale(d.data) as string)
        .attr('stroke', '#fff');

      const pie2Data: Array<{ cat: string; series: string; val: number; color: string }> = [];
      categories.forEach((cat, i) => {
        series.forEach(s => {
          pie2Data.push({ cat, series: s.name, val: s.values[i] || 0, color: s.color });
        });
      });
      const pie2 = d3.pie<any>().value(d => Math.max(0.1, d.val)).sort(null);
      const arc2 = d3.arc<any>().innerRadius(coreRadius).outerRadius(radius);
      
      g.selectAll('.arc2')
        .data(pie2(pie2Data))
        .join('path')
        .attr('class', 'arc2')
        .attr('d', arc2)
        .attr('fill', d => d.data.color)
        .attr('stroke', '#fff');

      if (options.showLabels) {
        g.selectAll('text.sunburst-label')
          .data(pie1(categories))
          .join('text')
          .attr('class', 'sunburst-label')
          .attr('transform', d => `translate(${arc1.centroid(d)})`)
          .attr('text-anchor', 'middle')
          .attr('dy', '0.35em')
          .style('font-size', '9px')
          .style('font-weight', '700')
          .style('fill', '#fff')
          .text(d => d.data);
      }
        
      drawLegend();
    }
  }
  else if (type === 'spiderweb') {
    // Radar Chart
    const cx = innerWidth / 2;
    const cy = innerHeight / 2;
    const radius = Math.min(innerWidth, innerHeight) / 2 * (isPreview ? 0.86 : 0.82);
    
    const g = chartGroup.append('g').attr('transform', `translate(${cx}, ${cy})`);
    
    const numAxes = categories.length;
    const angleSlice = (Math.PI * 2) / numAxes;
    const rScale = d3.scaleLinear().range([0, radius]).domain([0, d3.max(series, s => d3.max(s.values)) || 100]);
    
    // Axes
    const axisGrid = g.append('g');
    [0.25, 0.5, 0.75, 1].forEach(fac => {
      axisGrid.append('circle')
        .attr('r', radius * fac)
        .attr('fill', 'none')
        .attr('stroke', '#e5e7eb');
    });
    
    categories.forEach((cat, i) => {
      const angle = i * angleSlice - Math.PI / 2;
      axisGrid.append('line')
        .attr('x1', 0).attr('y1', 0)
        .attr('x2', rScale(rScale.domain()[1]) * Math.cos(angle))
        .attr('y2', rScale(rScale.domain()[1]) * Math.sin(angle))
        .attr('stroke', '#e5e7eb');
        
      if (!isPreview) {
        axisGrid.append('text')
          .attr('x', rScale(rScale.domain()[1] * 1.15) * Math.cos(angle))
          .attr('y', rScale(rScale.domain()[1] * 1.15) * Math.sin(angle))
          .text(cat)
          .attr('text-anchor', 'middle')
          .attr('alignment-baseline', 'middle')
          .style('font-size', '11px')
          .style('fill', textColor);
      }
    });
    
    const radarLine = d3.lineRadial<any>()
      .angle((_d, i) => i * angleSlice)
      .radius(d => rScale(d.value))
      .curve(d3.curveLinearClosed);
      
    series.forEach(s => {
      const dData = s.values.map((v, i) => ({ axis: categories[i], value: v }));
      
      const path = g.append('path')
        .datum(dData)
        .attr('d', radarLine)
        .attr('stroke', s.color)
        .attr('stroke-width', options.lineWidth ?? 3)
        .attr('fill', s.color)
        .attr('fill-opacity', (options.areaOpacity ?? 30) / 100);
      apply3D(path);
      if ((options.pointSize ?? 5) > 0) {
        g.append('g').selectAll('circle')
          .data(dData)
          .join('circle')
          .attr('cx', (d, i) => rScale(d.value) * Math.sin(i * angleSlice))
          .attr('cy', (d, i) => -rScale(d.value) * Math.cos(i * angleSlice))
          .attr('r', options.pointSize ?? 5)
          .attr('fill', s.color)
          .attr('stroke', options.backgroundColor || '#fff')
          .attr('stroke-width', 1.5);
      }
      if (options.showLabels) {
        g.append('g').selectAll('text')
          .data(dData)
          .join('text')
          .attr('x', (d, i) => rScale(d.value) * Math.sin(i * angleSlice))
          .attr('y', (d, i) => -rScale(d.value) * Math.cos(i * angleSlice) - 7)
          .attr('text-anchor', 'middle')
          .style('font-size', '9px')
          .style('font-weight', '700')
          .style('fill', s.color)
          .text(d => formatValue(d.value));
      }
    });
    
    drawLegend();
  }
  else if (type === 'bubble') {
    // We treat categories as the X axis, value as Y, but we need a 3rd dimension for bubble size.
    // If we only have 1 series, we use it for Y, maybe random or index for bubble.
    // Standard bubble chart in this data struct: 
    // We'll plot each data point. X = category, Y = value, R = value (normalized)
    
    const x = d3.scalePoint().domain(categories).range([0, innerWidth]).padding(0.5);
    const maxVal = d3.max(series, s => d3.max(s.values)) || 0;
    const y = d3.scaleLinear().domain([0, maxVal]).nice().range([innerHeight, 0]);
    const rScale = d3.scaleSqrt().domain([0, maxVal]).range([2, options.bubbleMaxSize ?? 25]);
    
    series.forEach(s => {
      const bubbles = chartGroup.append('g').selectAll('circle')
        .data(s.values)
        .join('circle')
        .attr('cx', (_d, i) => x(categories[i]) || 0)
        .attr('cy', d => y(d))
        .attr('r', d => rScale(d))
        .attr('fill', s.color)
        .attr('opacity', 0.7)
        .attr('stroke', '#fff')
        .attr('stroke-width', 1);
      apply3D(bubbles);
      if (options.showLabels) {
        chartGroup.append('g').selectAll('text')
          .data(s.values)
          .join('text')
          .attr('x', (_d, i) => x(categories[i]) || 0)
          .attr('y', d => y(d))
          .attr('dy', '0.35em')
          .attr('text-anchor', 'middle')
          .style('font-size', '9px')
          .style('font-weight', '700')
          .style('fill', '#fff')
          .text(d => formatValue(d));
      }
    });
    
    drawBottomAxis(x);
    drawLeftAxis(y, true);
    drawLegend();
  }
  else if (type === 'funnel') {
    const source = series[0];
    const items = categories.map((category, i) => ({
      category,
      value: Math.max(0, source?.values[i] || 0)
    }));
    const maxValue = d3.max(items, d => d.value) || 1;
    const widthScale = d3.scaleLinear().domain([0, maxValue]).range([innerWidth * ((options.funnelNeck ?? 18) / 100), innerWidth]);
    const segmentHeight = innerHeight / Math.max(1, items.length);
    const segmentGap = options.segmentGap ?? 4;
    const colorScale = d3.scaleOrdinal(d3.schemeTableau10).domain(categories);
    const paths = chartGroup.append('g').selectAll('path')
      .data(items)
      .join('path')
      .attr('d', (d, i) => {
        const topWidth = widthScale(d.value);
        const nextWidth = i === items.length - 1 ? topWidth * 0.76 : widthScale(items[i + 1].value);
        const top = i * segmentHeight + segmentGap / 2;
        const bottom = (i + 1) * segmentHeight - segmentGap / 2;
        return `M ${(innerWidth - topWidth) / 2} ${top} L ${(innerWidth + topWidth) / 2} ${top} L ${(innerWidth + nextWidth) / 2} ${bottom} L ${(innerWidth - nextWidth) / 2} ${bottom} Z`;
      })
      .attr('fill', d => colorScale(d.category) as string)
      .attr('stroke', options.backgroundColor || '#fff')
      .attr('stroke-width', 1.5);
    apply3D(paths);
    if (options.showLabels && !isPreview) {
      chartGroup.append('g').selectAll('text')
        .data(items)
        .join('text')
        .attr('x', innerWidth / 2)
        .attr('y', (_d, i) => i * segmentHeight + segmentHeight / 2)
        .attr('dy', '0.35em')
        .attr('text-anchor', 'middle')
        .style('font-size', '11px')
        .style('font-weight', '700')
        .style('fill', '#fff')
        .text(d => `${d.category} · ${formatValue(d.value)}`);
    }
  }
  else if (type === 'pyramid') {
    // Using horizontal centered stacked bars for pyramid
    // We only use the first series for a simple pyramid.
    const s = series[0];
    if (s) {
      const originalItems = categories.map((cat, i) => ({ cat, val: s.values[i] || 0 }));
      const dataItems = options.pyramidOrder === 'original'
        ? originalItems
        : [...originalItems].sort((a, b) => options.pyramidOrder === 'descending' ? b.val - a.val : a.val - b.val);
      const maxVal = d3.max(dataItems, d => d.val) || 0;
      
      const bandHeight = innerHeight / Math.max(1, dataItems.length);
      const y = d3.scaleBand().domain(dataItems.map(d => d.cat)).range([0, innerHeight]).padding(Math.min(0.6, (options.segmentGap ?? 4) / Math.max(1, bandHeight)));
      const x = d3.scaleLinear().domain([0, maxVal]).range([0, innerWidth / 2]);
      
      const colorScale = d3.scaleOrdinal(d3.schemeTableau10).domain(categories);

      const cx = innerWidth / 2;
      const rects = chartGroup.append('g').selectAll('rect')
        .data(dataItems)
        .join('rect')
        .attr('x', d => cx - x(d.val))
        .attr('y', d => y(d.cat) || 0)
        .attr('width', d => x(d.val) * 2)
        .attr('height', y.bandwidth())
        .attr('fill', d => colorScale(d.cat) as string);
      
      apply3D(rects);
      
      // Labels
      if (options.showLabels) {
        chartGroup.append('g').selectAll('text')
          .data(dataItems)
          .join('text')
          .attr('x', cx)
          .attr('y', d => (y(d.cat) || 0) + y.bandwidth() / 2)
          .attr('dy', '0.35em')
          .attr('text-anchor', 'middle')
          .style('fill', '#fff')
          .style('font-weight', 'bold')
          .text(d => `${d.cat} (${d.val})`);
      }
    }
  }

  // Draw Y Axis Title
  if (options.showYAxisTitle && showAxes && (type === 'column' || type === 'bar' || type === 'line' || type === 'area' || type === 'columnLine' || type === 'stackedColumn' || type === 'stackedBar' || type === 'bubble' || type === 'scatter' || type === 'waterfall' || type === 'lollipop')) {
    svg.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('y', 15)
      .attr('x', 0 - (height / 2))
      .attr('dy', '1em')
      .style('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', 'bold')
      .style('fill', textColor)
      .text('Values');
  }

  return svg.node();
}
