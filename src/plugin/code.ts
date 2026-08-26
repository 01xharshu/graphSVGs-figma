figma.showUI(__html__, { width: 500, height: 650 });

figma.ui.onmessage = (msg: { type: string; svg: string; title?: string }) => {
  if (msg.type === 'INSERT_CHART') {
    const { svg, title } = msg;
    
    // Create node from SVG string
    const node = figma.createNodeFromSvg(svg);
    node.name = title || 'Chart';
    
    // Place in center of viewport
    const viewportCenter = figma.viewport.center;
    node.x = viewportCenter.x - node.width / 2;
    node.y = viewportCenter.y - node.height / 2;
    
    // Add to current page
    figma.currentPage.appendChild(node);
    
    // Select the new node
    figma.currentPage.selection = [node];
    
    // Notify the user
    figma.notify(`Created ${title} chart`);
  }
};
