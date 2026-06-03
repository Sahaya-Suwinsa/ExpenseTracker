'use client';

import { useState } from 'react';

// Curated colors for categories
const CATEGORY_COLORS = {
  'Food': '#f59e0b', // Amber
  'Local Travel': '#3b82f6', // Blue
  'Train/Flight': '#8b5cf6', // Purple
  'Hotel': '#06b6d4', // Cyan
  'Miscellaneous': '#ec4899' // Pink
};

const DEFAULT_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

export default function VisualCharts({ categoryBreakdown = [], monthlyTrends = [] }) {
  const [hoveredSlice, setHoveredSlice] = useState(null);
  const [hoveredBar, setHoveredBar] = useState(null);

  // --- 1. Donut Chart Math & Rendering ---
  const validCategoryBreakdown = categoryBreakdown.filter(item => item.value > 0);
  const donutTotal = validCategoryBreakdown.reduce((sum, item) => sum + item.value, 0);

  // Circle properties
  const radius = 50;
  const circumference = 2 * Math.PI * radius; // ~314.159
  let cumulativePercent = 0;

  const donutSlices = validCategoryBreakdown.map((item, idx) => {
    const value = item.value;
    const percent = (value / donutTotal) * 100;
    const strokeDash = `${(percent * circumference) / 100} ${circumference}`;
    
    // Rotate slices cumulatively
    const strokeOffset = circumference - ((cumulativePercent * circumference) / 100);
    cumulativePercent += percent;

    const color = CATEGORY_COLORS[item.name] || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];

    return {
      name: item.name,
      value,
      percent,
      strokeDash,
      strokeOffset,
      color
    };
  });

  // --- 2. Bar Chart Math & Rendering ---
  const barChartHeight = 180;
  const barChartWidth = 400;
  const barPadding = 40;
  const graphHeight = barChartHeight - barPadding * 2;
  const graphWidth = barChartWidth - barPadding * 2;

  const maxAmount = Math.max(...monthlyTrends.map(t => t.amount), 100);
  
  const barElements = monthlyTrends.map((t, idx) => {
    const numBars = monthlyTrends.length;
    const colWidth = graphWidth / numBars;
    const barWidth = Math.max(colWidth * 0.6, 12);
    
    const x = barPadding + idx * colWidth + (colWidth - barWidth) / 2;
    const barHeight = (t.amount / maxAmount) * graphHeight;
    const y = barChartHeight - barPadding - barHeight;

    // Formatting YYYY-MM into MMM (e.g., '2026-05' -> 'May 2026')
    const parts = t.month.split('-');
    let monthLabel = t.month;
    if (parts.length === 2) {
      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1);
      monthLabel = d.toLocaleDateString([], { month: 'short' });
    }

    return {
      month: t.month,
      label: monthLabel,
      amount: t.amount,
      x,
      y,
      width: barWidth,
      height: barHeight
    };
  });

  // Create grid Y-ticks
  const yTicks = [0, maxAmount / 2, maxAmount];

  return (
    <div className="charts-grid">
      {/* Category Donut Card */}
      <div className="card chart-card">
        <h3>Expenses by Category</h3>
        {donutTotal === 0 ? (
          <div className="chart-wrapper" style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            No approved expenses recorded yet.
          </div>
        ) : (
          <div className="chart-wrapper">
            <svg width="180" height="180" viewBox="0 0 140 140" style={{ transform: 'rotate(-90deg)' }}>
              {/* Background grey circle */}
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="transparent"
                stroke="var(--border-color)"
                strokeWidth="16"
              />
              {/* Pie slices */}
              {donutSlices.map((slice, idx) => (
                <circle
                  key={idx}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth="16"
                  strokeDasharray={slice.strokeDash}
                  strokeDashoffset={slice.strokeOffset}
                  strokeLinecap="round"
                  style={{
                    transition: 'stroke-width 0.2s, opacity 0.2s',
                    cursor: 'pointer',
                    opacity: hoveredSlice && hoveredSlice !== slice.name ? 0.6 : 1
                  }}
                  onMouseEnter={() => setHoveredSlice(slice.name)}
                  onMouseLeave={() => setHoveredSlice(null)}
                />
              ))}
            </svg>

            {/* Donut Legend */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginLeft: '1.5rem', flex: 1, fontSize: '0.8rem' }}>
              {donutSlices.map((slice, idx) => (
                <div 
                  key={idx} 
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'space-between',
                    fontWeight: hoveredSlice === slice.name ? '600' : 'normal',
                    opacity: hoveredSlice && hoveredSlice !== slice.name ? 0.6 : 1,
                    cursor: 'pointer'
                  }}
                  onMouseEnter={() => setHoveredSlice(slice.name)}
                  onMouseLeave={() => setHoveredSlice(null)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '20px', backgroundColor: slice.color }}></div>
                    <span>{slice.name}</span>
                  </div>
                  <span style={{ color: 'var(--text-muted)' }}>
                    ${slice.value.toFixed(2)} ({slice.percent.toFixed(0)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Monthly Timeline Card */}
      <div className="card chart-card">
        <h3>Monthly Expense Trend</h3>
        {monthlyTrends.length === 0 ? (
          <div className="chart-wrapper" style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            No history recorded.
          </div>
        ) : (
          <div className="chart-wrapper" style={{ flexDirection: 'column' }}>
            <svg 
              width="100%" 
              height="180" 
              viewBox={`0 0 ${barChartWidth} ${barChartHeight}`}
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Horizontal grid lines & Y labels */}
              {yTicks.map((tick, idx) => {
                const y = barPadding + graphHeight - (tick / maxAmount) * graphHeight;
                return (
                  <g key={idx}>
                    <line
                      x1={barPadding}
                      y1={y}
                      x2={barChartWidth - barPadding}
                      y2={y}
                      stroke="var(--border-color)"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={barPadding - 10}
                      y={y + 4}
                      fill="var(--text-muted)"
                      fontSize="9"
                      textAnchor="end"
                      fontWeight="500"
                    >
                      ${Math.round(tick)}
                    </text>
                  </g>
                );
              })}

              {/* Bars */}
              {barElements.map((bar, idx) => (
                <g key={idx}>
                  {/* Bar */}
                  <rect
                    x={bar.x}
                    y={bar.y}
                    width={bar.width}
                    height={bar.height}
                    fill={hoveredBar === bar.month ? 'var(--primary-hover)' : 'var(--primary)'}
                    rx="4"
                    style={{ transition: 'fill 0.2s, y 0.2s, height 0.2s', cursor: 'pointer' }}
                    onMouseEnter={() => setHoveredBar(bar.month)}
                    onMouseLeave={() => setHoveredBar(null)}
                  />
                  {/* X Axis Labels */}
                  <text
                    x={bar.x + bar.width / 2}
                    y={barChartHeight - barPadding + 16}
                    fill="var(--text-muted)"
                    fontSize="9.5"
                    fontWeight="600"
                    textAnchor="middle"
                  >
                    {bar.label}
                  </text>
                </g>
              ))}

              {/* Axis lines */}
              <line
                x1={barPadding}
                y1={barChartHeight - barPadding}
                x2={barChartWidth - barPadding}
                y2={barChartHeight - barPadding}
                stroke="var(--border-color)"
                strokeWidth="1.5"
              />
            </svg>

            {/* Active bar details overlay */}
            <div style={{ height: '24px', fontSize: '0.8rem', fontWeight: '600', color: 'var(--primary)', marginTop: '0.25rem', textAlign: 'center' }}>
              {hoveredBar ? (
                <span>
                  {hoveredBar}: Spent ${monthlyTrends.find(t => t.month === hoveredBar)?.amount.toFixed(2)}
                </span>
              ) : (
                <span style={{ color: 'var(--text-muted)', fontWeight: 'normal' }}>
                  Hover bars to view monthly totals
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
