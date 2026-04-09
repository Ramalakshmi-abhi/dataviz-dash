import React from 'react';
import { 
  BarChart3, LineChart, PieChart, Table as TableIcon, 
  LayoutPanelLeft, Plus, ChevronLeft, ChevronRight, 
  AreaChart, Sparkles, Zap, Layout
} from 'lucide-react';

const Sidebar = ({ onAddComponent, sidebarOpen, setSidebarOpen, isDarkMode }) => {
  const components = [
    { type: 'bar', name: 'Bar Chart', icon: BarChart3, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20', hover: 'hover:border-blue-300' },
    { type: 'line', name: 'Line Chart', icon: LineChart, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20', hover: 'hover:border-emerald-300' },
    { type: 'area', name: 'Area Chart', icon: AreaChart, color: 'text-indigo-500', bg: 'bg-indigo-50 dark:bg-indigo-900/20', hover: 'hover:border-indigo-300' },
    { type: 'pie', name: 'Pie Chart', icon: PieChart, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20', hover: 'hover:border-amber-300' },
    { type: 'table', name: 'Data Table', icon: TableIcon, color: 'text-slate-500', bg: 'bg-slate-50 dark:bg-slate-800', hover: 'hover:border-slate-300' },
  ];

  return (
    <div className="fixed right-0 top-20 bottom-0 z-[150] flex pointer-events-none">
      <div className="relative flex items-center h-full pointer-events-auto">
        <button 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className={`absolute left-0 -translate-x-1/2 h-14 w-14 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex items-center justify-center text-slate-500 hover:text-primary-600 hover:border-primary-300 transition-all group active:scale-90 z-[160]
            ${sidebarOpen ? 'rotate-0' : 'translate-x-[-100%]'}`}
        >
          {sidebarOpen ? <ChevronRight className="group-hover:translate-x-0.5 transition-transform" /> : <LayoutPanelLeft className="h-6 w-6 text-primary-500 animate-pulse" />}
        </button>
      </div>

      <aside 
        className={`h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 transition-all duration-500 shadow-2xl overflow-hidden pointer-events-auto
          ${sidebarOpen ? 'w-80' : 'w-0'}`}
      >

      <div className="p-8 h-full flex flex-col space-y-8 overflow-y-auto custom-scrollbar">
        <div className="space-y-1">
          <div className="flex items-center space-x-3 text-slate-800 dark:text-slate-100">
            <Layout className="h-5 w-5 text-primary-500" />
            <h2 className="font-extrabold text-lg tracking-tight">Widget Library</h2>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Craft Your Experience</p>
        </div>

        <div className="grid grid-cols-1 gap-4 overflow-y-visible pr-2">
          {components.map((comp) => (
            <div 
              key={comp.type}
              className={`group flex items-center justify-between p-5 bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-[24px] cursor-pointer transition-all hover:shadow-xl hover:shadow-primary-100 dark:hover:shadow-none hover:-translate-y-1 active:scale-95 ${comp.hover}`}
              onClick={() => onAddComponent(comp.type)}
            >
              <div className="flex items-center space-x-5">
                <div className={`${comp.bg} p-3.5 rounded-2xl border border-transparent group-hover:rotate-6 transition-all duration-500`}>
                  <comp.icon className={`h-6 w-6 ${comp.color}`} />
                </div>
                <div>
                  <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 uppercase tracking-widest leading-none">{comp.name}</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase mt-1.5 opacity-60">Ready to sync</p>
                </div>
              </div>
              
              <div className="h-10 w-10 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-300 flex items-center justify-center opacity-0 group-hover:opacity-100 group-hover:bg-primary-600 group-hover:text-white transition-all shadow-lg shadow-primary-200 dark:shadow-none">
                <Plus className="h-5 w-5" />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-auto space-y-6">
          <div className="p-6 bg-gradient-to-br from-primary-600 to-indigo-700 rounded-[32px] text-white shadow-xl shadow-primary-200 dark:shadow-none relative overflow-hidden">
            <Sparkles className="absolute -top-4 -right-4 h-16 w-16 opacity-10 rotate-12" />
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] mb-2 text-primary-200">Pro Recommendation</h4>
            <p className="text-xs font-bold leading-relaxed">
              Use <span className="text-amber-300">Area Charts</span> for time-series data to visualize cumulative volume trends.
            </p>
          </div>
          
          <div className="p-6 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-[32px]">
            <div className="flex items-center space-x-2 text-slate-400 mb-3">
               <Zap className="h-4 w-4" />
               <span className="text-[10px] font-black uppercase tracking-widest">Editor Hint</span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase leading-loose">
              Resizing is fluid. Click "Sync Cloud" to persist layout changes across all your devices.
            </p>
          </div>
        </div>
      </div>
    </aside>
  </div>
);
};

export default Sidebar;

