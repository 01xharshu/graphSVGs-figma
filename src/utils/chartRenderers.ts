import * as d3 from 'd3';
import type { ChartType, ChartData } from '../App';

export interface ChartOptions {
  showLegend?: boolean;
  showLabels?: boolean;
  showYAxisTitle?: boolean;
  enable3D?: boolean;
  title?: string;
  barRadius?: number;
  fontFamily?: string;
}

export interface RenderParams {
  type: ChartType;
  data: ChartData;
  options: ChartOptions;
  width: number;
  height: number;
}

export function renderChart({ type, data, options, width, height }: RenderParams): SVGSVGElement | null {
  const svg = d3.create('svg')
    .attr('width', width)
    .attr('height', height)
    .attr('viewBox', [0, 0, width, height])
    .attr('style', `max-width: 100%; height: auto; font-family: ${options.fontFamily || 'sans-serif'};`);

  // Setup basic dimensions
  const margin = { top: 40, right: options.showLegend ? 120 : 30, bottom: 50, left: 60 };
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
      .text(options.title);
  }

  // Defs for 3D/shadows
  const defs = svg.append('defs');
  const filter = defs.append('filter').attr('id', 'drop-shadow').attr('x', '-20%').attr('y', '-20%').attr('width', '140%').attr('height', '140%');
  filter.append('feDropShadow').attr('dx', '2').attr('dy', '4').attr('stdDeviation', '3').attr('flood-opacity', '0.3');
  
  const apply3D = (sel: any) => options.enable3D ? sel.attr('filter', 'url(#drop-shadow)') : sel;

  const categories = data.categories;
  const series = data.series;
  
  if (categories.length === 0 || series.length === 0) return svg.node();

  // Helper for legend
  const drawLegend = () => {
    if (!options.showLegend) return;
    const legend = svg.append('g').attr('transform', `translate(${width - margin.right + 20}, ${margin.top})`);
    series.forEach((s, i) => {
      const g = legend.append('g').attr('transform', `translate(0, ${i * 25})`);
      g.append('rect').attr('width', 14).attr('height', 14).attr('fill', s.color).attr('rx', 3);
      g.append('text').attr('x', 22).attr('y', 12).text(s.name).style('font-size', '12px').style('fill', '#333');
    });
  };

  // ----------------------------------------------------
  // CHART RENDERING LOGIC
  // ----------------------------------------------------

  const chartGroup = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  if (type === 'column' || type === 'bar') {
    const isColumn = type === 'column';
    const x = d3.scaleBand().domain(categories).range(isColumn ? [0, innerWidth] : [0, innerHeight]).padding(0.2);
    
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
      .data((cat, i) => series.map(s => ({ key: s.id, value: s.values[i] || 0, color: s.color })))
      .join('rect')
      .attr('fill', d => d.color)
      .attr('rx', options.barRadius || 0);
      
    if (isColumn) {
      rects.attr('x', d => xSub(d.key) || 0)
        .attr('y', d => y(d.value))
        .attr('width', xSub.bandwidth())
        .attr('height', d => innerHeight - y(d.value));
        
      chartGroup.append('g').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x));
      chartGroup.append('g').call(d3.axisLeft(y));
    } else {
      rects.attr('y', d => xSub(d.key) || 0)
        .attr('x', 0)
        .attr('height', xSub.bandwidth())
        .attr('width', d => y(d.value));
        
      chartGroup.append('g').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(y));
      chartGroup.append('g').call(d3.axisLeft(x));
    }
    apply3D(rects);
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

    const x = d3.scaleBand().domain(categories).range(isColumn ? [0, innerWidth] : [0, innerHeight]).padding(0.2);
    const y = d3.scaleLinear().domain([0, maxVal]).nice().range(isColumn ? [innerHeight, 0] : [0, innerWidth]);

    const layers = chartGroup.selectAll('g.layer')
      .data(stacked)
      .join('g')
      .attr('class', 'layer')
      .attr('fill', (d, i) => series[i].color);

    const rects = layers.selectAll('rect')
      .data(d => d)
      .join('rect')
      .attr('rx', options.barRadius || 0);

    if (isColumn) {
      rects.attr('x', d => x(d.data.category as string) || 0)
        .attr('y', d => y(d[1]))
        .attr('height', d => y(d[0]) - y(d[1]))
        .attr('width', x.bandwidth());
        
      chartGroup.append('g').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x));
      chartGroup.append('g').call(d3.axisLeft(y));
    } else {
      rects.attr('y', d => x(d.data.category as string) || 0)
        .attr('x', d => y(d[0]))
        .attr('height', x.bandwidth())
        .attr('width', d => y(d[1]) - y(d[0]));
        
      chartGroup.append('g').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(y));
      chartGroup.append('g').call(d3.axisLeft(x));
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
        .attr('y', (d, i) => y(s0.values[i] || 0))
        .attr('width', xBand.bandwidth())
        .attr('height', (d, i) => innerHeight - y(s0.values[i] || 0))
        .attr('fill', s0.color)
        .attr('rx', options.barRadius || 0);
      apply3D(bars);
    }

    const startIdx = type === 'columnLine' ? 1 : 0;
    for (let i = startIdx; i < series.length; i++) {
      const s = series[i];
      const currentX = type === 'columnLine' ? (d: string) => (xBand(d) || 0) + xBand.bandwidth()/2 : (d: string) => x(d) || 0;
      
      if (type === 'area') {
        const area = d3.area<string>()
          .x(d => currentX(d))
          .y0(innerHeight)
          .y1((d, idx) => y(s.values[idx] || 0));
        
        const path = chartGroup.append('path')
          .datum(categories)
          .attr('fill', s.color)
          .attr('fill-opacity', 0.4)
          .attr('d', area);
        if(options.enable3D) path.attr('filter', 'url(#drop-shadow)');
      }

      const line = d3.line<string>()
        .x(d => currentX(d))
        .y((d, idx) => y(s.values[idx] || 0))
        .curve(d3.curveMonotoneX);

      const path = chartGroup.append('path')
        .datum(categories)
        .attr('fill', 'none')
        .attr('stroke', s.color)
        .attr('stroke-width', 3)
        .attr('d', line);
      apply3D(path);

      const dots = chartGroup.append('g').selectAll('circle')
        .data(categories)
        .join('circle')
        .attr('cx', d => currentX(d))
        .attr('cy', (d, idx) => y(s.values[idx] || 0))
        .attr('r', 5)
        .attr('fill', '#fff')
        .attr('stroke', s.color)
        .attr('stroke-width', 2);
      apply3D(dots);
    }
    
    chartGroup.append('g').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(type === 'columnLine' ? xBand : x));
    chartGroup.append('g').call(d3.axisLeft(y));
    drawLegend();
  }
  else if (type === 'donut' || type === 'sunburst' || type === 'speedometer') {
    const cx = innerWidth / 2;
    const cy = innerHeight / 2;
    const radius = Math.min(innerWidth, innerHeight) / 2;
    
    const g = chartGroup.append('g').attr('transform', `translate(${cx}, ${type==='speedometer' ? cy + radius/2 : cy})`);
    
    if (type === 'donut') {
      const pieData = categories.map((cat, i) => ({
        label: cat,
        value: series[0] ? series[0].values[i] || 0 : 0
      }));
      const pie = d3.pie<any>().value(d => d.value).sort(null);
      const arc = d3.arc<any>().innerRadius(radius * 0.6).outerRadius(radius);
      
      const colorScale = d3.scaleOrdinal(d3.schemeTableau10).domain(categories);

      const arcs = g.selectAll('path')
        .data(pie(pieData))
        .join('path')
        .attr('d', arc)
        .attr('fill', d => colorScale(d.data.label) as string)
        .attr('stroke', '#fff')
        .attr('stroke-width', 2);
      apply3D(arcs);

      // Legend
      if (options.showLegend) {
        const legend = svg.append('g').attr('transform', `translate(${width - margin.right + 20}, ${margin.top})`);
        categories.forEach((cat, i) => {
          const row = legend.append('g').attr('transform', `translate(0, ${i * 25})`);
          row.append('rect').attr('width', 14).attr('height', 14).attr('fill', colorScale(cat) as string).attr('rx', 3);
          row.append('text').attr('x', 22).attr('y', 12).text(cat).style('font-size', '12px').style('fill', '#333');
        });
      }
    } else if (type === 'speedometer') {
      // Speedometer
      const val = series[0] ? series[0].values[0] || 0 : 0;
      const maxVal = d3.max(series[0]?.values || [100]) || 100;
      
      const arc = d3.arc<any>()
        .innerRadius(radius * 0.7)
        .outerRadius(radius)
        .startAngle(-Math.PI / 2)
        .endAngle(Math.PI / 2);
        
      g.append('path')
        .datum({})
        .attr('d', arc)
        .attr('fill', '#e5e7eb');
      
      const ratio = Math.min(val / maxVal, 1);
      const fgArc = d3.arc<any>()
        .innerRadius(radius * 0.7)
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
      
      const pie1 = d3.pie<any>().value(1).sort(null);
      const arc1 = d3.arc<any>().innerRadius(0).outerRadius(radius * 0.5);
      
      g.selectAll('.arc1')
        .data(pie1(categories))
        .join('path')
        .attr('class', 'arc1')
        .attr('d', arc1)
        .attr('fill', d => colorScale(d.data) as string)
        .attr('stroke', '#fff');

      const pie2Data = [];
      categories.forEach((cat, i) => {
        series.forEach(s => {
          pie2Data.push({ cat, series: s.name, val: s.values[i] || 0, color: s.color });
        });
      });
      const pie2 = d3.pie<any>().value(d => Math.max(0.1, d.val)).sort(null);
      const arc2 = d3.arc<any>().innerRadius(radius * 0.5).outerRadius(radius);
      
      g.selectAll('.arc2')
        .data(pie2(pie2Data))
        .join('path')
        .attr('class', 'arc2')
        .attr('d', arc2)
        .attr('fill', d => d.data.color)
        .attr('stroke', '#fff');
        
      drawLegend();
    }
  }
  else if (type === 'spiderweb') {
    // Radar Chart
    const cx = innerWidth / 2;
    const cy = innerHeight / 2;
    const radius = Math.min(innerWidth, innerHeight) / 2;
    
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
        
      axisGrid.append('text')
        .attr('x', rScale(rScale.domain()[1] * 1.15) * Math.cos(angle))
        .attr('y', rScale(rScale.domain()[1] * 1.15) * Math.sin(angle))
        .text(cat)
        .attr('text-anchor', 'middle')
        .attr('alignment-baseline', 'middle')
        .style('font-size', '11px')
        .style('fill', '#6b7280');
    });
    
    const radarLine = d3.lineRadial<any>()
      .angle((d, i) => i * angleSlice)
      .radius(d => rScale(d.value))
      .curve(d3.curveLinearClosed);
      
    series.forEach(s => {
      const dData = s.values.map((v, i) => ({ axis: categories[i], value: v }));
      
      const path = g.append('path')
        .datum(dData)
        .attr('d', radarLine)
        .attr('stroke', s.color)
        .attr('stroke-width', 2)
        .attr('fill', s.color)
        .attr('fill-opacity', 0.3);
      apply3D(path);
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
    const rScale = d3.scaleSqrt().domain([0, maxVal]).range([2, 25]); // max radius 25
    
    series.forEach(s => {
      const bubbles = chartGroup.append('g').selectAll('circle')
        .data(s.values)
        .join('circle')
        .attr('cx', (d, i) => x(categories[i]) || 0)
        .attr('cy', d => y(d))
        .attr('r', d => rScale(d))
        .attr('fill', s.color)
        .attr('opacity', 0.7)
        .attr('stroke', '#fff')
        .attr('stroke-width', 1);
      apply3D(bubbles);
    });
    
    chartGroup.append('g').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x));
    chartGroup.append('g').call(d3.axisLeft(y));
    drawLegend();
  }
  else if (type === 'pyramid') {
    // Using horizontal centered stacked bars for pyramid
    // We only use the first series for a simple pyramid.
    const s = series[0];
    if (s) {
      const dataItems = categories.map((cat, i) => ({ cat, val: s.values[i] || 0 })).sort((a,b) => a.val - b.val); // Sort to make pyramid shape
      const maxVal = d3.max(dataItems, d => d.val) || 0;
      
      const y = d3.scaleBand().domain(dataItems.map(d => d.cat)).range([0, innerHeight]).padding(0.1);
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
  if (options.showYAxisTitle && (type === 'column' || type === 'bar' || type === 'line' || type === 'area' || type === 'columnLine' || type === 'stackedColumn' || type === 'stackedBar' || type === 'bubble')) {
    svg.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('y', 15)
      .attr('x', 0 - (height / 2))
      .attr('dy', '1em')
      .style('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', 'bold')
      .text('Values');
  }

  return svg.node();
}
