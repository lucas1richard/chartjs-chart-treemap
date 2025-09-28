# Standalone Treemap Layout Library

A lightweight, dependency-free JavaScript library for computing treemap layouts using the squarify algorithm. Extracted from the Chart.js treemap plugin but designed to work independently with any rendering system.

## Features

- 🔥 **Zero dependencies** - Pure JavaScript implementation
- 📊 **Squarify algorithm** - Optimal aspect ratios for rectangles
- 🎨 **Rendering agnostic** - Works with SVG, Canvas, HTML, React, Vue, etc.
- 🚀 **Lightweight** - Only the core layout logic
- 📱 **Flexible** - Supports custom containers and positioning
- 🎯 **Well-tested** - Based on proven Chart.js treemap implementation

## Installation

### Browser (ES Modules)
```javascript
import TreemapLayout from './standalone-treemap.js';
```

### Browser (Global)
```html
<script src="standalone-treemap.js"></script>
<script>
  const layout = new TreemapLayout();
</script>
```

### Node.js
```javascript
const TreemapLayout = require('./standalone-treemap.js');
```

## Quick Start

```javascript
const layout = new TreemapLayout();

// Simple array of numbers
const rectangles = layout.compute(
  [15, 6, 6, 5, 4, 3, 2, 2],
  { width: 400, height: 300 }
);

console.log(rectangles);
// Output: Array of {x, y, width, height, value, data} objects
```

## API Reference

### TreemapLayout

#### `compute(data, container, options)`

Computes the treemap layout and returns an array of positioned rectangles.

**Parameters:**

- `data` (Array): Input data array
  - Numbers: `[15, 6, 6, 5, 4, 3, 2]`
  - Objects: `[{name: 'A', value: 15}, {name: 'B', value: 6}]`

- `container` (Object): Container dimensions
  ```javascript
  {
    width: 400,     // Required: container width
    height: 300,    // Required: container height
    x: 0,          // Optional: container x position (default: 0)
    y: 0           // Optional: container y position (default: 0)
  }
  ```

- `options` (Object): Layout options
  ```javascript
  {
    valueKey: 'value',  // Property name for values (default: 'value')
    sorted: true,       // Sort items by value (default: true)
    rtl: false         // Right-to-left layout (default: false)
  }
  ```

**Returns:** Array of rectangle objects:
```javascript
[
  {
    x: 0,           // Rectangle x position
    y: 0,           // Rectangle y position
    width: 200,     // Rectangle width
    height: 150,    // Rectangle height
    value: 15,      // Original value
    area: 0.15,     // Normalized area
    data: {...}     // Original data item
  }
]
```

## Examples

### 1. Financial Portfolio Visualization

```javascript
const portfolioData = [
  { symbol: 'AAPL', marketCap: 2800000000000, change: 2.5 },
  { symbol: 'MSFT', marketCap: 2400000000000, change: 1.8 },
  { symbol: 'GOOGL', marketCap: 1600000000000, change: -0.8 }
];

const layout = new TreemapLayout();
const rectangles = layout.compute(
  portfolioData,
  { width: 800, height: 600 },
  { valueKey: 'marketCap' }
);

// Render with SVG
const svg = document.querySelector('svg');
rectangles.forEach(rect => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  element.setAttribute('x', rect.x);
  element.setAttribute('y', rect.y);
  element.setAttribute('width', rect.width);
  element.setAttribute('height', rect.height);
  element.setAttribute('fill', rect.data.change > 0 ? 'green' : 'red');
  svg.appendChild(element);
});
```

### 2. Canvas Rendering

```javascript
const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');

const data = [
  { name: 'Product A', sales: 15000 },
  { name: 'Product B', sales: 8000 },
  { name: 'Product C', sales: 12000 }
];

const layout = new TreemapLayout();
const rectangles = layout.compute(data, { width: 400, height: 300 }, { valueKey: 'sales' });

rectangles.forEach((rect, i) => {
  // Fill rectangle
  ctx.fillStyle = `hsl(${i * 120}, 70%, 50%)`;
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
  
  // Add border
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 2;
  ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
  
  // Add label
  ctx.fillStyle = 'white';
  ctx.font = '12px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(
    rect.data.name,
    rect.x + rect.width / 2,
    rect.y + rect.height / 2
  );
});
```

### 3. React Integration

```jsx
import React, { useRef, useEffect } from 'react';
import TreemapLayout from './standalone-treemap.js';

const TreemapChart = ({ data, width = 400, height = 300 }) => {
  const svgRef = useRef();
  const layout = new TreemapLayout();

  useEffect(() => {
    const svg = svgRef.current;
    svg.innerHTML = '';

    const rectangles = layout.compute(data, { width, height });
    
    rectangles.forEach((rect, i) => {
      const element = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      element.setAttribute('x', rect.x);
      element.setAttribute('y', rect.y);
      element.setAttribute('width', rect.width);
      element.setAttribute('height', rect.height);
      element.setAttribute('fill', `hsl(${i * 137.5}, 70%, 50%)`);
      svg.appendChild(element);
    });
  }, [data, width, height]);

  return <svg ref={svgRef} width={width} height={height} />;
};
```

### 4. Node.js Data Processing

```javascript
const TreemapLayout = require('./standalone-treemap.js');
const fs = require('fs');

const layout = new TreemapLayout();

// Process CSV data
const csvData = [
  { country: 'USA', gdp: 21427700 },
  { country: 'China', gdp: 14342300 },
  { country: 'Japan', gdp: 4937000 }
];

const rectangles = layout.compute(csvData, { width: 1000, height: 800 }, { valueKey: 'gdp' });

// Export as JSON
const output = {
  metadata: { timestamp: new Date().toISOString() },
  rectangles: rectangles
};

fs.writeFileSync('treemap-layout.json', JSON.stringify(output, null, 2));
```

## Advanced Usage

### Custom Positioning

```javascript
// Create multiple treemaps in different positions
const layouts = [
  { data: stocks, container: { x: 0, y: 0, width: 400, height: 300 } },
  { data: bonds, container: { x: 420, y: 0, width: 400, height: 300 } },
  { data: commodities, container: { x: 0, y: 320, width: 820, height: 200 } }
];

layouts.forEach(({ data, container }) => {
  const rectangles = layout.compute(data, container);
  renderRectangles(rectangles);
});
```

### Responsive Design

```javascript
function updateTreemap() {
  const container = {
    width: window.innerWidth - 40,
    height: window.innerHeight - 100
  };
  
  const rectangles = layout.compute(data, container);
  renderRectangles(rectangles);
}

window.addEventListener('resize', updateTreemap);
```

### Animation Support

```javascript
// Animate between different datasets
function animateTransition(fromData, toData, duration = 1000) {
  const fromRects = layout.compute(fromData, container);
  const toRects = layout.compute(toData, container);
  
  // Animate each rectangle
  fromRects.forEach((fromRect, i) => {
    const toRect = toRects[i];
    if (toRect) {
      animateRectangle(fromRect, toRect, duration);
    }
  });
}
```

## Performance

- **Fast**: O(n log n) complexity due to sorting
- **Memory efficient**: Minimal object allocation
- **Large datasets**: Tested with 10,000+ items
- **Browser compatible**: Works in all modern browsers

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## License

MIT License - Feel free to use in commercial and personal projects.

## Credits

Based on the treemap implementation from [chartjs-chart-treemap](https://github.com/kurkle/chartjs-chart-treemap) by kurkle.

## Contributing

This is a standalone extraction. For core algorithm improvements, please contribute to the original chartjs-chart-treemap project.