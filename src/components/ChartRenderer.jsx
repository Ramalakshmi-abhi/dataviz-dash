import React, { useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, ComposedChart
} from 'recharts';
import { LayoutDashboard } from 'lucide-react';

const COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#6366f1', '#ec4899', '#14b8a6'];
const DARK_COLORS = ['#a78bfa', '#60a5fa', '#34d399', '#fbbf24', '#f87171', '#818cf8', '#f472b6', '#2dd4bf'];

const ChartRenderer = ({ type, data, config, isDarkMode = false }) => {
  const { xAxis, yAxis, title, chartColor } = config;
  const activeColors = isDarkMode ? DARK_COLORS : COLORS;

  // SMART DATA PROCESSOR: Detects if Y-axis is categorical and counts frequencies if needed
  const processed = useMemo(() => {
    if (!data || data.length === 0) return { displayData: [], isAggregated: false };

    const firstYKey = yAxis?.[0];
    if (!firstYKey) return { displayData: data, isAggregated: false };

    // Sample check for numeric data
    const sampleVal = data.find(d => d[firstYKey] !== undefined && d[firstYKey] !== null)?.[firstYKey];
    const isNumeric = !isNaN(parseFloat(sampleVal)) && isFinite(sampleVal);

    if (!isNumeric && type !== 'table') {
      // Aggregate: Group by X-axis and count occurrences of the selected Y-axis category
      // Or if X and Y are same, just count frequencies of that column
      const counts = data.reduce((acc, item) => {
        const xVal = item[xAxis] || 'Unknown';
        acc[xVal] = (acc[xVal] || 0) + 1;
        return acc;
      }, {});

      const aggregatedData = Object.entries(counts).map(([label, count]) => ({
        [xAxis]: label,
        [firstYKey]: count,
      })).sort((a, b) => b[firstYKey] - a[firstYKey]).slice(0, 40); // Increased limit slightly for wide view

      return { displayData: aggregatedData, isAggregated: true };
    }

    // Even for non-aggregated data, we should slice for better visibility in charts
    const slicedData = data.slice(0, 40);

    return { displayData: slicedData, isAggregated: false };
  }, [data, xAxis, yAxis, type]);


  if (!data || data.length === 0) return (
    <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 space-y-2">
      <div className="animate-pulse bg-slate-100 dark:bg-slate-800 p-4 rounded-full">
        <LayoutDashboard className="h-10 w-10 opacity-20" />
      </div>
      <p className="text-sm font-bold uppercase tracking-wider">No data to Visualize</p>
    </div>
  );

  const { displayData, isAggregated } = processed;
  const gridStroke = isDarkMode ? '#1e293b' : '#f1f5f9';
  const textColor = isDarkMode ? '#94a3b8' : '#64748b';
  const tooltipStyle = isDarkMode 
    ? { backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.5)', padding: '12px' }
    : { backgroundColor: '#ffffff', border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' };

  const renderChart = () => {
    switch (type) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
            <BarChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey={xAxis} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: textColor, fontWeight: 600 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: textColor, fontWeight: 600 }} />
              <Tooltip 
                contentStyle={tooltipStyle}
                cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc', radius: 4 }}
              />
              <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
              {yAxis.map((y, idx) => (
                <Bar 
                  key={`bar-${y || idx}`} 
                  dataKey={y} 
                  fill={chartColor || activeColors[idx % activeColors.length]} 
                  radius={[6, 6, 0, 0]} 
                  animationDuration={0}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        );
      
      case 'line':
        return (
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
            <LineChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey={xAxis} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: textColor, fontWeight: 600 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: textColor, fontWeight: 600 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
              {yAxis.map((y, idx) => (
                <Line 
                  key={`line-${y || idx}`} 
                  type="monotone" 
                  dataKey={y} 
                  stroke={chartColor || activeColors[idx % activeColors.length]} 
                  strokeWidth={3} 
                  dot={{ r: 4, strokeWidth: 2, fill: isDarkMode ? '#0f172a' : '#fff', stroke: chartColor || activeColors[idx % activeColors.length] }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                  animationDuration={0}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        );

      case 'area':
        return (
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
            <AreaChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                {yAxis.map((y, idx) => (
                  <linearGradient key={`grad-${idx}`} id={`color-${idx}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chartColor || activeColors[idx % activeColors.length]} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={chartColor || activeColors[idx % activeColors.length]} stopOpacity={0}/>
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey={xAxis} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: textColor, fontWeight: 600 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: textColor, fontWeight: 600 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
              {yAxis.map((y, idx) => (
                <Area 
                  key={`area-${y || idx}`} 
                  type="monotone" 
                  dataKey={y} 
                  stroke={chartColor || activeColors[idx % activeColors.length]} 
                  fillOpacity={1} 
                  fill={`url(#color-${idx})`} 
                  strokeWidth={3}
                  animationDuration={0}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        );

      case 'pie':
        const pieData = isAggregated ? displayData.map(d => ({ name: d[xAxis], value: d[yAxis[0]] })) : data.slice(0, 10).map((item, idx) => ({
          name: item[xAxis],
          value: parseFloat(item[yAxis[0]]) || 0
        }));

        return (
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
                animationDuration={0}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={activeColors[index % activeColors.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend verticalAlign="bottom" height={36} layout="horizontal" iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
            </PieChart>
          </ResponsiveContainer>
        );

      case 'table':
        return (
          <div className="h-full overflow-auto custom-scrollbar">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="sticky top-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 z-10 transition-colors">
                <tr>
                  <th className="px-4 py-3 font-bold text-slate-500 uppercase tracking-widest text-[10px]">{xAxis}</th>
                  {yAxis.map((y, idx) => (
                    <th key={`th-${y}-${idx}`} className="px-4 py-3 font-bold text-slate-500 uppercase tracking-widest text-[10px]">{y}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800 scroll-smooth">
                {data.slice(0, 50).map((row, idx) => (
                  <tr key={`tr-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-bold text-xs">{row[xAxis]}</td>
                    {yAxis.map((y, yIdx) => (
                      <td key={`td-${y}-${yIdx}`} className="px-4 py-3 text-slate-600 dark:text-slate-400 font-medium text-xs">{row[y]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      default:
        return <div className="text-slate-400 dark:text-slate-500 text-xs font-bold uppercase italic">Unsupported chart type</div>;
    }
  };

  return (
    <div className="h-full w-full relative">
      {isAggregated && (
        <div className="absolute top-0 right-10 z-20">
          <span className="bg-primary-500/10 text-primary-500 text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter">
            Smart Count Mode
          </span>
        </div>
      )}
      {renderChart()}
    </div>
  );
};

export default ChartRenderer;


