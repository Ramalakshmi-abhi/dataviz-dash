import React, { useState, useCallback } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { 
  Upload as UploadIcon, FileSpreadsheet, X, Check, 
  Table as TableIcon, Sparkles, BarChart3, LineChart, PieChart, 
  ChevronRight, Info
} from 'lucide-react';

const Upload = ({ onDataLoaded }) => {
  const [file, setFile] = useState(null);
  const [previewData, setPreviewData] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [processedData, setProcessedData] = useState([]);

  const analyzeData = (data) => {
    if (!data || data.length === 0) return [];
    const keys = Object.keys(data[0]);
    const types = {};
    
    keys.forEach(key => {
      const values = data.slice(0, 100).map(d => d[key]).filter(v => v !== null && v !== undefined);
      const isNumeric = values.every(v => !isNaN(Number(v)) && typeof v !== 'boolean' && v !== '');
      const isDate = values.every(v => !isNaN(Date.parse(v)) && isNaN(Number(v)));
      
      if (isNumeric) types[key] = 'numeric';
      else if (isDate) types[key] = 'date';
      else types[key] = 'categorical';
    });

    const numericCols = Object.keys(types).filter(k => types[k] === 'numeric');
    const categoricalCols = Object.keys(types).filter(k => types[k] === 'categorical');
    const dateCols = Object.keys(types).filter(k => types[k] === 'date');

    const recs = [];
    
    // Categorical vs Numeric -> Bar Chart
    if (categoricalCols.length > 0 && numericCols.length > 0) {
      recs.push({
        type: 'bar',
        xAxis: categoricalCols[0],
        yAxis: [numericCols[0]],
        title: `${numericCols[0]} by ${categoricalCols[0]}`,
        icon: <BarChart3 className="h-5 w-5" />
      });
    }

    // Date vs Numeric -> Line Chart
    if (dateCols.length > 0 && numericCols.length > 0) {
      recs.push({
        type: 'line',
        xAxis: dateCols[0],
        yAxis: [numericCols[0]],
        title: `${numericCols[0]} Trend Over Time`,
        icon: <LineChart className="h-5 w-5" />
      });
    } else if (numericCols.length > 1) {
      recs.push({
        type: 'line',
        xAxis: keys[0],
        yAxis: [numericCols[1]],
        title: `${numericCols[1]} Sequential Trend`,
        icon: <LineChart className="h-5 w-5" />
      });
    }

    // Categorical vs Numeric (limited unique values) -> Pie Chart
    if (categoricalCols.length > 0 && numericCols.length > 0) {
      const uniqueVals = new Set(data.slice(0, 100).map(d => d[categoricalCols[0]])).size;
      if (uniqueVals <= 10) {
        recs.push({
          type: 'pie',
          xAxis: categoricalCols[0],
          yAxis: [numericCols[0]],
          title: `${numericCols[0]} Composition`,
          icon: <PieChart className="h-5 w-5" />
        });
      }
    }

    setSuggestions(recs);
  };

  const processResults = (data) => {
    if (data.length > 0) {
      setHeaders(Object.keys(data[0]));
      setPreviewData(data.slice(0, 5));
      setProcessedData(data);
      analyzeData(data);
      setLoading(false);
    } else {
      setError('No valid data found in file.');
      setLoading(false);
    }
  };

  const parseCSV = (file) => {
    setLoading(true);
    setError('');
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => processResults(results.data),
      error: (err) => {
        setError('Error parsing CSV: ' + err.message);
        setLoading(false);
      }
    });
  };

  const parseExcel = (file) => {
    setLoading(true);
    setError('');
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet);
        processResults(json);
      } catch (err) {
        setError('Error parsing Excel: ' + err.message);
        setLoading(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const onFileChange = (e) => {
    const selectedFile = e.target.files[0];
    handleFile(selectedFile);
  };

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    const fileName = selectedFile.name.toLowerCase();
    
    if (fileName.endsWith('.csv')) {
      parseCSV(selectedFile);
    } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      parseExcel(selectedFile);
    } else {
      setError('Please upload a valid CSV or Excel file.');
      setFile(null);
    }
  };

  const onDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    handleFile(droppedFile);
  };

  const handleConfirm = () => {
    onDataLoaded(processedData, suggestions);
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-6 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div 
        className={`relative border-2 border-dashed rounded-3xl p-16 transition-all duration-500 flex flex-col items-center justify-center space-y-6 cursor-pointer overflow-hidden group
          ${isDragging ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-900/20 scale-[1.02]' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 hover:border-primary-400 hover:shadow-2xl hover:shadow-primary-100/30'}`}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => document.getElementById('file-upload').click()}
      >
        {/* Decorative background circle */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary-50 rounded-full blur-3xl opacity-50 group-hover:bg-primary-100 transition-colors"></div>
        
        <input 
          id="file-upload" 
          type="file" 
          accept=".csv,.xlsx,.xls" 
          className="hidden" 
          onChange={onFileChange} 
        />
        
        <div className="relative">
          <div className="bg-primary-100 p-6 rounded-2xl shadow-inner group-hover:scale-110 transition-transform duration-500">
            <UploadIcon className="h-12 w-12 text-primary-600" />
          </div>
          <div className="absolute -bottom-2 -right-2 bg-white p-1.5 rounded-lg shadow-md">
            <FileSpreadsheet className="h-5 w-5 text-green-500" />
          </div>
        </div>
        
        <div className="text-center relative z-10">
          <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
            {file ? file.name : 'Drop your dataset here'}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium max-w-sm">
            Support for <span className="text-primary-600 dark:text-primary-400 font-bold">CSV</span> and <span className="text-green-600 dark:text-emerald-400 font-bold">Excel</span>. Maximize your insights with smart analysis.
          </p>
        </div>

        {loading && (
          <div className="absolute inset-0 bg-white/90 backdrop-blur-md flex flex-col items-center justify-center space-y-4">
            <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="font-bold text-primary-600 animate-pulse">Analyzing patterns...</span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center space-x-3 text-red-600 animate-in fade-in zoom-in duration-300">
          <div className="bg-red-100 p-2 rounded-lg">
            <X className="h-5 w-5 flex-shrink-0" />
          </div>
          <span className="text-sm font-bold">{error}</span>
        </div>
      )}

      {previewData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
          {/* Data Table Preview */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-black/50 overflow-hidden flex flex-col">
            <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/20">
              <div className="flex items-center space-x-3">
                <div className="bg-slate-200 dark:bg-slate-800 p-2 rounded-lg">
                  <TableIcon className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                </div>
                <div>
                  <h4 className="font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider text-xs">Data Structure</h4>
                  <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase">{headers.length} Columns Detected</p>
                </div>
              </div>
              <div className="flex items-center space-x-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-[10px] font-black uppercase tracking-widest">
                <Check className="h-3 w-3" /> <span>Verified</span>
              </div>
            </div>
            
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-sm">
                <thead className="bg-white text-slate-500 font-black border-b border-slate-100">
                  <tr>
                    {headers.map((header, idx) => (
                      <th key={idx} className="px-8 py-4 whitespace-nowrap uppercase tracking-widest text-[10px]">{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewData.map((row, rowIdx) => (
                    <tr key={rowIdx} className="hover:bg-primary-50/30 transition-colors group">
                      {headers.map((header, colIdx) => (
                        <td key={colIdx} className="px-8 py-4 text-slate-600 whitespace-nowrap font-medium group-hover:text-primary-700">
                          {row[header]?.toString() || '-'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Smart Suggestions */}
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-indigo-600 to-primary-700 rounded-3xl p-8 text-white shadow-xl shadow-primary-200 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:scale-125 transition-transform duration-700">
                <Sparkles className="h-16 w-16" />
              </div>
              <div className="relative z-10 space-y-4">
                <div className="flex items-center space-x-2">
                  <Sparkles className="h-5 w-5 text-amber-300" />
                  <h4 className="font-extrabold text-lg">Smart Suggestions</h4>
                </div>
                <p className="text-indigo-100 text-sm font-medium leading-relaxed">
                  Our engine analyzed your data and found these key visualizations to get you started.
                </p>
                
                <div className="space-y-3 mt-4">
                  {suggestions.map((sug, idx) => (
                    <div key={idx} className="flex items-center space-x-3 bg-white/10 hover:bg-white/20 p-4 rounded-2xl border border-white/10 transition-all cursor-default">
                      <div className="bg-white/20 p-2 rounded-xl">
                        {sug.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold leading-none">{sug.type.toUpperCase()} CHART</p>
                        <p className="text-[10px] text-indigo-200 font-medium truncate mt-1">{sug.title}</p>
                      </div>
                    </div>
                  ))}
                  {suggestions.length === 0 && (
                    <div className="flex items-center space-x-2 bg-white/10 p-4 rounded-2xl border border-white/10">
                      <Info className="h-4 w-4 text-indigo-300" />
                      <p className="text-xs font-medium">Add more data for better suggestions</p>
                    </div>
                  )}
                </div>

                <button 
                  onClick={handleConfirm}
                  className="w-full mt-6 py-4 bg-white text-primary-600 rounded-2xl font-black text-sm shadow-lg hover:shadow-2xl hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center space-x-2 group"
                >
                  <span>Build Dashboard</span>
                  <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex space-x-3">
              <Info className="h-5 w-5 text-amber-500 flex-shrink-0" />
              <p className="text-xs text-amber-800 font-semibold leading-relaxed">
                Tip: You can always customize these charts or add new ones manually once the dashboard is ready.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Upload;

