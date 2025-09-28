const TreemapLayout = require('./standalone-treemap.js');

// Example usage in Node.js
function demonstrateTreemapLayout() {
    console.log('🌳 Standalone Treemap Layout Demo\n');

    const layout = new TreemapLayout();

    // Example 1: Simple numeric array
    console.log('📊 Example 1: Simple Numbers');
    console.log('Input:', [15, 6, 6, 5, 4, 3, 2, 2, 1]);
    
    const simpleResult = layout.compute(
        [15, 6, 6, 5, 4, 3, 2, 2, 1],
        { width: 400, height: 300 }
    );
    
    console.log('Output rectangles:');
    simpleResult.forEach((rect, i) => {
        console.log(`  ${i}: x=${rect.x.toFixed(1)}, y=${rect.y.toFixed(1)}, w=${rect.width.toFixed(1)}, h=${rect.height.toFixed(1)}, value=${rect.value}`);
    });
    console.log('');

    // Example 2: Stock portfolio data
    console.log('📈 Example 2: Financial Portfolio');
    const portfolioData = [
        { symbol: 'AAPL', value: 50000, sector: 'Technology' },
        { symbol: 'MSFT', value: 45000, sector: 'Technology' },
        { symbol: 'GOOGL', value: 30000, sector: 'Technology' },
        { symbol: 'JPM', value: 25000, sector: 'Financial' },
        { symbol: 'JNJ', value: 20000, sector: 'Healthcare' },
        { symbol: 'XOM', value: 15000, sector: 'Energy' }
    ];
    
    console.log('Input data:');
    portfolioData.forEach(stock => {
        console.log(`  ${stock.symbol}: $${stock.value.toLocaleString()} (${stock.sector})`);
    });

    const portfolioResult = layout.compute(
        portfolioData,
        { width: 600, height: 400 },
        { valueKey: 'value' }
    );

    console.log('\nOutput rectangles:');
    portfolioResult.forEach((rect, i) => {
        const stock = rect.data;
        console.log(`  ${stock.symbol}: ${rect.width.toFixed(0)}x${rect.height.toFixed(0)} at (${rect.x.toFixed(0)}, ${rect.y.toFixed(0)}) - $${stock.value.toLocaleString()}`);
    });
    console.log('');

    // Example 3: Custom container positioning
    console.log('🎯 Example 3: Custom Container Position');
    const customResult = layout.compute(
        [{ name: 'A', revenue: 100 }, { name: 'B', revenue: 50 }, { name: 'C', revenue: 25 }],
        { x: 100, y: 50, width: 300, height: 200 },
        { valueKey: 'revenue' }
    );

    console.log('Rectangles with offset container:');
    customResult.forEach(rect => {
        console.log(`  ${rect.data.name}: (${rect.x.toFixed(1)}, ${rect.y.toFixed(1)}) ${rect.width.toFixed(1)}x${rect.height.toFixed(1)}`);
    });

    return { simpleResult, portfolioResult, customResult };
}

// Canvas/Image generation example (requires canvas package: npm install canvas)
function generateTreemapImage(data, filename = 'treemap.png') {
    try {
        const { createCanvas } = require('canvas');
        const fs = require('fs');
        
        const canvas = createCanvas(800, 600);
        const ctx = canvas.getContext('2d');
        
        // Clear canvas
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, 800, 600);
        
        const layout = new TreemapLayout();
        const rectangles = layout.compute(data, { width: 800, height: 600 });
        
        // Draw rectangles
        rectangles.forEach((rect, i) => {
            // Color based on value
            const hue = (i * 137.5) % 360;
            ctx.fillStyle = `hsl(${hue}, 70%, 50%)`;
            ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
            
            // Add border
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 2;
            ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
            
            // Add text if rectangle is large enough
            if (rect.width > 40 && rect.height > 20) {
                ctx.fillStyle = 'white';
                ctx.font = '12px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(
                    rect.value.toString(),
                    rect.x + rect.width / 2,
                    rect.y + rect.height / 2
                );
            }
        });
        
        // Save to file
        const buffer = canvas.toBuffer('image/png');
        fs.writeFileSync(filename, buffer);
        console.log(`🖼️  Generated treemap image: ${filename}`);
        
    } catch (error) {
        console.log('⚠️  Canvas package not available. Install with: npm install canvas');
        console.log('   This is optional - the treemap layout still works without it.');
    }
}

// JSON export example
function exportTreemapData(data, container, filename = 'treemap-data.json') {
    const fs = require('fs');
    const layout = new TreemapLayout();
    const rectangles = layout.compute(data, container);
    
    const output = {
        metadata: {
            timestamp: new Date().toISOString(),
            container,
            dataCount: data.length
        },
        data: rectangles.map(rect => ({
            x: Math.round(rect.x * 100) / 100,
            y: Math.round(rect.y * 100) / 100,
            width: Math.round(rect.width * 100) / 100,
            height: Math.round(rect.height * 100) / 100,
            value: rect.value,
            area: Math.round(rect.area * 100) / 100,
            originalData: rect.data
        }))
    };
    
    fs.writeFileSync(filename, JSON.stringify(output, null, 2));
    console.log(`💾 Exported treemap data to: ${filename}`);
    return output;
}

// Run demonstrations
if (require.main === module) {
    console.log('Running standalone treemap demonstrations...\n');
    
    const results = demonstrateTreemapLayout();
    
    // Generate image (if canvas is available)
    generateTreemapImage([15, 6, 6, 5, 4, 3, 2, 2, 1]);
    
    // Export data
    const portfolioData = [
        { symbol: 'AAPL', value: 50000 },
        { symbol: 'MSFT', value: 45000 },
        { symbol: 'GOOGL', value: 30000 }
    ];
    exportTreemapData(portfolioData, { width: 400, height: 300 });
    
    console.log('\n✅ All demonstrations completed!');
}

module.exports = {
    demonstrateTreemapLayout,
    generateTreemapImage,
    exportTreemapData
};