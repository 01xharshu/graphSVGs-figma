import * as d3 from 'd3';
import type { ChartType, DataPoint } from '../App';

export interface ChartOptions {
  showLegend?: boolean;
  showLabels?: boolean;
  colorScheme?: string;
}

export interface RenderParams {
  type: ChartType;
  data: DataPoint[];
  options: ChartOptions;
  width: number;
  height: number;
}

export function renderChart({ type, data, options, width, height }: RenderParams): SVGSVGElement | null {
  const svg = d3.create('svg')
    .attr('width', width)
    .attr('height', height)
    .attr('viewBox', [0, 0, width, height])
    .attr('style', 'max-width: 100%; height: auto; height: intrinsic; font-family: sans-serif;');

  const margin = { top: 20, right: options.showLegend ? 100 : 20, bottom: 30, left: 40 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const color = d3.scaleOrdinal(d3.schemeTableau10).domain(data.map(d => d.label));

  if (type === 'bar') {
    const x = d3.scaleBand().domain(data.map(d => d.label)).range([margin.left, width - margin.right]).padding(0.1);
    const y = d3.scaleLinear().domain([0, d3.max(data, d => d.value) || 0]).nice().range([height - margin.bottom, margin.top]);

    svg.append('g')
      .attr('fill', 'steelblue')
      .selectAll('rect')
      .data(data)
      .join('rect')
      .attr('x', d => x(d.label) || 0)
      .attr('y', d => y(d.value))
      .attr('height', d => y(0) - y(d.value))
      .attr('width', x.bandwidth())
      .attr('fill', d => color(d.label) as string);

    svg.append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x));

    svg.append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y));

    if (options.showLabels) {
      svg.append('g')
        .attr('fill', 'black')
        .attr('text-anchor', 'middle')
        .selectAll('text')
        .data(data)
        .join('text')
        .attr('x', d => (x(d.label) || 0) + x.bandwidth() / 2)
        .attr('y', d => y(d.value) - 4)
        .text(d => d.value);
    }
  } else if (type === 'line') {
    const x = d3.scalePoint().domain(data.map(d => d.label)).range([margin.left, width - margin.right]);
    const y = d3.scaleLinear().domain([0, d3.max(data, d => d.value) || 0]).nice().range([height - margin.bottom, margin.top]);

    const line = d3.line<DataPoint>()
      .x(d => x(d.label) || 0)
      .y(d => y(d.value));

    svg.append('path')
      .datum(data)
      .attr('fill', 'none')
      .attr('stroke', 'steelblue')
      .attr('stroke-width', 2)
      .attr('d', line);

    svg.append('g')
      .attr('fill', 'white')
      .attr('stroke', 'steelblue')
      .attr('stroke-width', 2)
      .selectAll('circle')
      .data(data)
      .join('circle')
      .attr('cx', d => x(d.label) || 0)
      .attr('cy', d => y(d.value))
      .attr('r', 4);

    svg.append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x));

    svg.append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y));
      
    if (options.showLabels) {
        svg.append('g')
          .attr('fill', 'black')
          .attr('text-anchor', 'middle')
          .selectAll('text')
          .data(data)
          .join('text')
          .attr('x', d => x(d.label) || 0)
          .attr('y', d => y(d.value) - 10)
          .text(d => d.value);
    }

  } else if (type === 'pie' || type === 'donut') {
    const radius = Math.min(innerWidth, innerHeight) / 2;
    const g = svg.append('g').attr('transform', `translate(${width / 2},${height / 2})`);

    const pie = d3.pie<DataPoint>().value(d => d.value).sort(null);
    const path = d3.arc<d3.PieArcDatum<DataPoint>>()
      .outerRadius(radius - 10)
      .innerRadius(type === 'donut' ? radius - 50 : 0);

    const arcs = g.selectAll('.arc')
      .data(pie(data))
      .enter().append('g')
      .attr('class', 'arc');

    arcs.append('path')
      .attr('d', path)
      .attr('fill', d => color(d.data.label) as string)
      .attr('stroke', 'white')
      .style('stroke-width', '2px');

    if (options.showLabels) {
      const labelArc = d3.arc<d3.PieArcDatum<DataPoint>>()
        .outerRadius(radius - 40)
        .innerRadius(radius - 40);

      arcs.append('text')
        .attr('transform', d => `translate(${labelArc.centroid(d)})`)
        .attr('dy', '.35em')
        .attr('text-anchor', 'middle')
        .text(d => d.data.label);
    }
  } else if (type === 'tree') {
    // TreeMap
    const root = d3.hierarchy({ name: 'root', children: data })
      .sum(d => (d as any).value || 0)
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    d3.treemap()
      .size([innerWidth, innerHeight])
      .padding(1)
      .round(true)(root);

    const leaf = svg.selectAll('g')
      .data(root.leaves())
      .join('g')
      .attr('transform', d => `translate(${d.x0 + margin.left},${d.y0 + margin.top})`);

    leaf.append('rect')
      .attr('fill', d => { while (d.depth > 1) d = d.parent!; return color((d.data as any).label) as string; })
      .attr('fill-opacity', 0.6)
      .attr('width', d => d.x1 - d.x0)
      .attr('height', d => d.y1 - d.y0);

    if (options.showLabels) {
      leaf.append('text')
        .attr('x', 3)
        .attr('y', 13)
        .text(d => (d.data as any).label)
        .attr('font-size', '10px')
        .attr('fill', 'white');
    }
  } else if (type === 'stackedBar') {
    // Basic stacked bar
    const groups = Array.from(new Set(data.map(d => d.group || 'Default')));
    const labels = Array.from(new Set(data.map(d => d.label)));
    
    const stackedData = labels.map(label => {
      const obj: any = { label };
      groups.forEach(g => obj[g] = 0);
      data.filter(d => d.label === label).forEach(d => {
        obj[d.group || 'Default'] = d.value;
      });
      return obj;
    });

    const series = d3.stack().keys(groups)(stackedData as any);
    
    const x = d3.scaleBand().domain(labels).range([margin.left, width - margin.right]).padding(0.1);
    const y = d3.scaleLinear().domain([0, d3.max(series, d => d3.max(d, d => d[1])) || 0]).nice().range([height - margin.bottom, margin.top]);
    const groupColor = d3.scaleOrdinal(d3.schemeTableau10).domain(groups);

    svg.append('g')
      .selectAll('g')
      .data(series)
      .join('g')
      .attr('fill', d => groupColor(d.key) as string)
      .selectAll('rect')
      .data(d => d)
      .join('rect')
      .attr('x', d => x((d.data as any).label) || 0)
      .attr('y', d => y(d[1]))
      .attr('height', d => y(d[0]) - y(d[1]))
      .attr('width', x.bandwidth());

    svg.append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x));

    svg.append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y));
      
    // Simple legend for stacked bar
    if (options.showLegend) {
       const legend = svg.append('g')
         .attr('transform', `translate(${width - margin.right + 10}, ${margin.top})`);
         
       groups.forEach((g, i) => {
         const row = legend.append('g').attr('transform', `translate(0, ${i * 20})`);
         row.append('rect').attr('width', 10).attr('height', 10).attr('fill', groupColor(g) as string);
         row.append('text').attr('x', 15).attr('y', 10).text(g).style('font-size', '12px');
       });
    }
  }

  // General Legend
  if (options.showLegend && type !== 'stackedBar') {
    const legendData = type === 'tree' ? data.map(d => d.label) : data.map(d => d.label);
    const legend = svg.append('g')
      .attr('transform', `translate(${width - margin.right + 10}, ${margin.top})`);
      
    legendData.forEach((label, i) => {
      const row = legend.append('g').attr('transform', `translate(0, ${i * 20})`);
      row.append('rect').attr('width', 10).attr('height', 10).attr('fill', color(label) as string);
      row.append('text').attr('x', 15).attr('y', 10).text(label).style('font-size', '12px');
    });
  }

  return svg.node();
}
