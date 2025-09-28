import React, { useRef, useEffect, useState } from 'react';
import TreemapLayout from './standalone-treemap.js';

const TreemapComponent = ({ 
  data, 
  width = 600, 
  height = 400, 
  valueKey = 'value',
  colorScheme = 'default',
  onRectClick = null,
  className = ''
}) => {
  const svgRef = useRef(null);
  const [layout] = useState(() => new TreemapLayout());

  const getColor = (item, index) => {
    if (colorScheme === 'performance' && item.change !== undefined) {
      const intensity = Math.min(Math.abs(item.change) / 3, 1);
      return item.change > 0 
        ? `rgba(0, 150, 0, ${0.4 + intensity * 0.6})`
        : `rgba(200, 0, 0, ${0.4 + intensity * 0.6})`;
    } else if (colorScheme === 'category' && item.category) {
      const colors = {
        'Technology': '#3498db',
        'Financial': '#e74c3c',
        'Healthcare': '#2ecc71',
        'Energy': '#f39c12',
        'Consumer': '#9b59b6'
      };
      return colors[item.category] || '#95a5a6';
    } else {
      // Default: rainbow based on index
      const hue = (index * 137.5) % 360;
      return `hsl(${hue}, 70%, 50%)`;
    }
  };

  useEffect(() => {
    if (!svgRef.current || !data || data.length === 0) return;

    const svg = svgRef.current;
    svg.innerHTML = ''; // Clear previous content

    const rectangles = layout.compute(
      data,
      { width, height },
      { valueKey, sorted: true }
    );

    rectangles.forEach((rect, index) => {
      // Create rectangle
      const rectElement = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rectElement.setAttribute('x', rect.x);
      rectElement.setAttribute('y', rect.y);
      rectElement.setAttribute('width', rect.width);
      rectElement.setAttribute('height', rect.height);
      rectElement.setAttribute('fill', getColor(rect.data, index));
      rectElement.setAttribute('stroke', 'white');
      rectElement.setAttribute('stroke-width', '2');
      rectElement.style.cursor = onRectClick ? 'pointer' : 'default';
      rectElement.style.transition = 'opacity 0.2s ease';

      // Add interactions
      rectElement.addEventListener('mouseenter', () => {
        rectElement.style.opacity = '0.8';
      });
      
      rectElement.addEventListener('mouseleave', () => {
        rectElement.style.opacity = '1';
      });

      if (onRectClick) {
        rectElement.addEventListener('click', () => {
          onRectClick(rect.data, rect);
        });
      }

      svg.appendChild(rectElement);

      // Add text label if rectangle is large enough
      if (rect.width > 60 && rect.height > 30) {
        const textElement = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        textElement.setAttribute('x', rect.x + rect.width / 2);
        textElement.setAttribute('y', rect.y + rect.height / 2);
        textElement.setAttribute('text-anchor', 'middle');
        textElement.setAttribute('dominant-baseline', 'middle');
        textElement.setAttribute('fill', 'white');
        textElement.setAttribute('font-size', '12');
        textElement.setAttribute('font-weight', 'bold');
        textElement.style.pointerEvents = 'none';

        let label = rect.data.name || rect.data.symbol || rect.data.product || rect.value;
        if (typeof label !== 'string') label = String(label);
        
        // Truncate long labels
        if (label.length > 8) {
          label = label.substring(0, 8) + '...';
        }

        textElement.textContent = label;
        svg.appendChild(textElement);
      }
    });
  }, [data, width, height, valueKey, colorScheme, onRectClick, layout]);

  return (
    <div className={className}>
      <svg 
        ref={svgRef}
        width={width}
        height={height}
        style={{ border: '1px solid #ddd', display: 'block' }}
      />
    </div>
  );
};

// Example usage component
const TreemapDemo = () => {
  const [selectedData, setSelectedData] = useState('stocks');
  const [selectedItem, setSelectedItem] = useState(null);

  const stockData = [
    { name: 'AAPL', value: 280000, change: 2.5, category: 'Technology' },
    { name: 'MSFT', value: 240000, change: 1.8, category: 'Technology' },
    { name: 'GOOGL', value: 160000, change: -0.8, category: 'Technology' },
    { name: 'JPM', value: 120000, change: 1.9, category: 'Financial' },
    { name: 'JNJ', value: 80000, change: 0.5, category: 'Healthcare' },
    { name: 'XOM', value: 60000, change: 3.2, category: 'Energy' }
  ];

  const salesData = [
    { product: 'Laptops', value: 150000, category: 'Technology' },
    { product: 'Phones', value: 230000, category: 'Technology' },
    { product: 'Books', value: 35000, category: 'Consumer' },
    { product: 'Games', value: 65000, category: 'Consumer' },
    { product: 'Furniture', value: 85000, category: 'Consumer' }
  ];

  const portfolioData = [
    { name: 'Stocks', value: 500000, category: 'Financial' },
    { name: 'Bonds', value: 200000, category: 'Financial' },
    { name: 'Real Estate', value: 150000, category: 'Financial' },
    { name: 'Cash', value: 50000, category: 'Financial' }
  ];

  const currentData = {
    stocks: stockData,
    sales: salesData,
    portfolio: portfolioData
  }[selectedData];

  const colorScheme = selectedData === 'stocks' ? 'performance' : 'category';

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h2>React Treemap Component Demo</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <label>Select Dataset: </label>
        <select 
          value={selectedData} 
          onChange={(e) => setSelectedData(e.target.value)}
          style={{ marginLeft: '10px', padding: '5px' }}
        >
          <option value="stocks">Stock Portfolio</option>
          <option value="sales">Sales Data</option>
          <option value="portfolio">Portfolio Allocation</option>
        </select>
      </div>

      <TreemapComponent
        data={currentData}
        width={700}
        height={500}
        valueKey="value"
        colorScheme={colorScheme}
        onRectClick={(item, rect) => setSelectedItem(item)}
        className="treemap-container"
      />

      {selectedItem && (
        <div style={{
          marginTop: '20px',
          padding: '15px',
          border: '1px solid #ddd',
          borderRadius: '5px',
          backgroundColor: '#f9f9f9'
        }}>
          <h3>Selected Item</h3>
          <pre>{JSON.stringify(selectedItem, null, 2)}</pre>
          <button 
            onClick={() => setSelectedItem(null)}
            style={{ marginTop: '10px', padding: '5px 10px' }}
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
};

export { TreemapComponent, TreemapDemo };
export default TreemapComponent;