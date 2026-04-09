import React, { useState, useMemo } from 'react';
import { Responsive as ResponsiveGridLayout } from 'react-grid-layout';
import ChartRenderer from './ChartRenderer';
import { 
  Trash2, Move, Settings, MoreHorizontal, Maximize2, Minimize2, 
  Search, Filter, X, ChevronDown, Download, Palette, Type, BarChart3, 
  LineChart, PieChart, AreaChart, Table as TableIcon
} from 'lucide-react';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

const Dashboard = ({ widgets, layout, onLayoutChange, onRemoveWidget, data, onUpdateWidget, isEditing = true, isDarkMode = false }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSettings, setActiveSettings] = useState(null);
  const [activeFilters, setActiveFilters] = useState({
    Department: '',
    Year: '',
    Gender: ''
  });

  const filteredData = useMemo(() => {
    if (!data) return [];
    return data.filter(row => {
      const matchesSearch = Object.values(row).some(v => 
        String(v).toLowerCase().includes(searchTerm.toLowerCase())
      );
      
      const matchesDept = !activeFilters.Department || String(row.Department) === activeFilters.Department;
      const matchesYear = !activeFilters.Year || String(row.Year) === activeFilters.Year;
      const matchesGender = !activeFilters.Gender || String(row.Gender) === activeFilters.Gender;
      
      return matchesSearch && matchesDept && matchesYear && matchesGender;
    });
  }, [data, searchTerm, activeFilters]);

  const columns = useMemo(() => Object.keys(data[0] || {}), [data]);

  const createWidget = (type) => {
    const keys = Object.keys(data[0] || {});
    const xAxis = keys[0] || 'x';
    
    // SMART AXIS PICKER: Look for the first numeric column for Y-axis
    let yAxisCandidate = keys[1] || keys[0];
    if (data.length > 0) {
      const numericCol = keys.find((k, i) => {
        if (i === 0) return false; // Skip X-axis
        const val = data[0][k];
        return !isNaN(parseFloat(val)) && isFinite(val);
      });
      if (numericCol) yAxisCandidate = numericCol;
    }
    
    const yAxis = [yAxisCandidate];

    const newWidget = {
      id: 'widget-' + Date.now(),
      type: type,
      title: `${yAxisCandidate} Analysis`,
      config: { xAxis, yAxis, chartColor: null }
    };
    return newWidget;
  };

  const chartTypes = [
    { id: 'bar', icon: <BarChart3 className="h-4 w-4" />, label: 'Bar' },
    { id: 'line', icon: <LineChart className="h-4 w-4" />, label: 'Line' },
    { id: 'area', icon: <AreaChart className="h-4 w-4" />, label: 'Area' },
    { id: 'pie', icon: <PieChart className="h-4 w-4" />, label: 'Pie' },
    { id: 'table', icon: <TableIcon className="h-4 w-4" />, label: 'Table' },
  ];

  const getWidgetContent = (widget) => {
    const isSettingsOpen = activeSettings === widget.id;

    return (
      <div className="h-full w-full flex flex-col bg-white dark:bg-slate-900 transition-colors border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:shadow-slate-200/50 dark:hover:shadow-black/50 group/card">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-50 dark:border-slate-800/50">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="cursor-move text-slate-300 hover:text-primary-500 transition-colors drag-handle p-1 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg">
              <Move className="h-4 w-4" />
            </div>
            {isEditing ? (
              <input 
                type="text" 
                value={widget.title}
                onChange={(e) => onUpdateWidget(widget.id, { title: e.target.value })}
                className="font-black text-slate-800 dark:text-slate-100 bg-transparent border-none focus:ring-0 text-sm truncate outline-none w-full uppercase tracking-tight"
              />
            ) : (
              <span className="font-black text-slate-800 dark:text-slate-100 text-sm truncate uppercase tracking-tight">{widget.title}</span>
            )}
          </div>
          
          <div className="flex items-center space-x-1 opacity-0 group-hover/card:opacity-100 transition-opacity">
            {isEditing && (
              <>
                <button 
                  onClick={() => onLayoutChange([{ ...layout.find(l => l.i === widget.id), w: 12 }])}
                  className="p-1.5 text-slate-400 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-slate-800 rounded-lg transition-all"
                  title="Full Width"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
                <button 
                  onClick={() => setActiveSettings(isSettingsOpen ? null : widget.id)}
                  className={`p-1.5 rounded-lg transition-all ${isSettingsOpen ? 'bg-primary-100 text-primary-600' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                >
                  <Settings className="h-4 w-4" />
                </button>
                <button 
                  onClick={() => onRemoveWidget(widget.id)}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Content Area */}
        <div className="relative flex-1 p-6 min-h-0">
          {isSettingsOpen && (
            <div className="absolute inset-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm p-6 overflow-y-auto custom-scrollbar animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between mb-6">
                <h4 className="font-black text-xs uppercase tracking-widest text-primary-600">Chart Settings</h4>
                <button onClick={() => setActiveSettings(null)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full">
                  <X className="h-4 w-4 text-slate-400" />
                </button>
              </div>

              <div className="space-y-6">
                {/* Type Selection */}
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Chart Type</label>
                  <div className="grid grid-cols-5 gap-2">
                    {chartTypes.map(t => (
                      <button 
                        key={t.id}
                        onClick={() => {
                          const isDefaultTitle = chartTypes.some(ct => 
                            widget.title.toLowerCase() === `${ct.label} Analysis`.toLowerCase()
                          );
                          const updates = { type: t.id };
                          if (isDefaultTitle) {
                            updates.title = `${t.label} Analysis`;
                          }
                          onUpdateWidget(widget.id, updates);
                        }}
                        className={`flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-all
                          ${widget.type === t.id ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-600' : 'border-slate-100 dark:border-slate-800 text-slate-400 hover:border-slate-200'}`}
                      >
                        {t.icon}
                        <span className="text-[8px] font-bold mt-1 uppercase leading-none">{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Axis Configuration */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">X-Axis (Category)</label>
                    <select 
                      value={widget.config.xAxis}
                      onChange={(e) => onUpdateWidget(widget.id, { config: { ...widget.config, xAxis: e.target.value } })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500"
                    >
                      {columns.map(key => <option key={key} value={key}>{key}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Y-Axis (Metrics)</label>
                    <select 
                      multiple
                      value={widget.config.yAxis}
                      onChange={(e) => {
                        const values = Array.from(e.target.selectedOptions, option => option.value);
                        onUpdateWidget(widget.id, { config: { ...widget.config, yAxis: values } });
                      }}
                      className="w-full h-24 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 p-2"
                    >
                      {columns.map(key => <option key={key} value={key}>{key}</option>)}
                    </select>
                    <p className="text-[8px] text-slate-400 mt-1 font-medium italic">* Ctrl+Click to select multiple</p>
                  </div>
                </div>

                {/* Color Selection */}
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3 text-center">Brand Color</label>
                  <div className="flex justify-center space-x-2">
                    {['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#f43f5e'].map(color => (
                        <button 
                          key={color}
                          onClick={() => onUpdateWidget(widget.id, { config: { ...widget.config, chartColor: color } })}
                          className={`w-6 h-6 rounded-full transition-all border-2 ${widget.config.chartColor === color ? 'border-slate-800 scale-125 ring-2 ring-primary-200' : 'border-transparent'}`}
                          style={{ backgroundColor: color }}
                        />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 w-full relative h-[450px]">
            <div className="absolute inset-0 px-6 py-4">
              <ChartRenderer 
                type={widget.type} 
                data={filteredData} 
                config={widget.config} 
                isDarkMode={isDarkMode}
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full space-y-10 animate-in fade-in duration-700 pb-20 px-8">
      {/* Precision Sync Container: Ensures Header and Charts match exactly */}
      <div className="max-w-7xl mx-auto w-full space-y-8">
        
        {/* Global Toolbar - Aligned to max-w-7xl */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-200 dark:border-slate-800 shadow-sm transition-all w-full flex flex-wrap items-center gap-6">
          <div className="relative group/search flex-1 min-w-[200px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search data..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-none rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 transition-all font-sans"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {[
              { key: 'Department', options: ['CSE', 'IT', 'ECE', 'EEE', 'MECH'] },
              { key: 'Year', options: ['1st', '2nd', '3rd', '4th'] },
              { key: 'Gender', options: ['Male', 'Female'] }
            ].map((f) => (
              <div key={f.key} className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-800/50 px-4 py-2 rounded-2xl border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all">
                <span className="text-[10px] font-black uppercase text-slate-400">{f.key}</span>
                <select 
                  value={activeFilters[f.key]}
                  onChange={(e) => setActiveFilters({...activeFilters, [f.key]: e.target.value})}
                  className="bg-transparent border-none text-[10px] font-black uppercase tracking-tight text-slate-700 dark:text-slate-300 focus:ring-0 cursor-pointer min-w-[80px]"
                >
                  <option value="">ALL</option>
                  {f.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
            ))}

            {(activeFilters.Department || activeFilters.Year || activeFilters.Gender || searchTerm) && (
              <button 
                onClick={() => {
                  setActiveFilters({ Department: '', Year: '', Gender: '' });
                  setSearchTerm('');
                }}
                className="p-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-2xl transition-all"
                title="Reset Filters"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          
          <div className="ml-auto text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-xl">
             Matched: <span className="text-primary-500">{filteredData.length}</span>
          </div>
        </div>

        {/* Chart Grid - Perfectly Symmetrical with Toolbar */}
        <div className="w-full">
          {filteredData.length > 0 ? (
            <ResponsiveGridLayout
              className="layout"
              layouts={{ lg: layout, md: layout, sm: layout }}
              breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
              cols={{ lg: 12, md: 12, sm: 6, xs: 4, xxs: 2 }}
              rowHeight={100}
              draggableHandle=".drag-handle"
              onLayoutChange={(currentLayout) => {
                const isSignificant = JSON.stringify(currentLayout) !== JSON.stringify(layout);
                if (isSignificant) onLayoutChange(currentLayout);
              }}
              margin={[0, 32]}
              containerPadding={[0, 0]}
              useCSSTransforms={true}
            >
              {widgets.map((widget) => (
                <div key={widget.id} className="w-full">
                  {getWidgetContent(widget)}
                </div>
              ))}
            </ResponsiveGridLayout>
          ) : (
            <div className="h-[400px] bg-white dark:bg-slate-900/50 rounded-[40px] border-2 border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center space-y-4 animate-in fade-in zoom-in-95 duration-500">
              <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-full">
                <Search className="h-10 w-10 text-slate-300" />
              </div>
              <div className="text-center">
                <h3 className="font-black text-slate-800 dark:text-slate-100 text-xl">No Records Match This View</h3>
                <p className="text-sm text-slate-400 font-medium">Try adjusting your filters or clearing your search.</p>
              </div>
              <button 
                onClick={() => {
                  setActiveFilters({ Department: '', Year: '', Gender: '' });
                  setSearchTerm('');
                }}
                className="px-6 py-2 bg-primary-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

