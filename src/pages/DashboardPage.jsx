import React, { useState, useEffect, useRef } from 'react';
import { db, auth } from '../firebase/config';
import { 
  collection, addDoc, getDocs, query, where, updateDoc, doc, 
  getDoc, onSnapshot, deleteDoc 
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { useNavigate, useParams } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Dashboard from '../components/Dashboard';
import Upload from '../components/Upload';
import { 
  Save, Share2, Download, LogOut, LayoutDashboard, Plus, 
  Trash2, ChevronDown, List, Zap, Loader2, ExternalLink, 
  Moon, Sun, RefreshCw, FileJson, Copy, CheckCircle2, History, LayoutPanelTop
} from 'lucide-react';
import domtoimage from 'dom-to-image-more';
import { jsPDF } from 'jspdf';

const DashboardPage = ({ isSharedView = false }) => {
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [data, setData] = useState([]);
  const [widgets, setWidgets] = useState([]);
  const [layout, setLayout] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState(isSharedView ? 'dashboard' : 'upload');
  const [currentDashboardId, setCurrentDashboardId] = useState(id || null);
  const [dashboardName, setDashboardName] = useState('New Insight Dashboard');
  const [savedDashboards, setSavedDashboards] = useState([]);
  const [showSavedList, setShowSavedList] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const dashboardRef = useRef(null);
  const navigate = useNavigate();

  // Theme Sync
  useEffect(() => {
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  // LOCAL PERSISTENCE: Save/Load Drafts that survive refresh
  useEffect(() => {
    if (!loading && !currentDashboardId && !isSharedView) {
      if (data.length > 0 || widgets.length > 0) {
        const draft = { data: data.slice(0, 500), widgets, layout, name: dashboardName };
        localStorage.setItem('dashboard_draft', JSON.stringify(draft));
      }
    }
  }, [data, widgets, layout, dashboardName, loading, currentDashboardId]);

  useEffect(() => {
    const savedDraft = localStorage.getItem('dashboard_draft');
    if (savedDraft && !id && !isSharedView) {
      try {
        const { data: d, widgets: w, layout: l, name: n } = JSON.parse(savedDraft);
        setData(d || []);
        setWidgets(w || []);
        setLayout(l || []);
        setDashboardName(n || 'Recovered Session');
        setActiveTab('dashboard');
      } catch (e) {
        console.error("Draft recovery failed", e);
      }
    }
  }, [id, isSharedView]);

  // Auth & Real-time Archives Retrieval
  useEffect(() => {
    let archivesUnsubscribe = () => {};
    
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        // Explicitly fetch archives once to ensure immediate UI feedback
        fetchSavedDashboards(currentUser.uid);
        
        if (!isSharedView) {
          // LIVE ARCHIVE BRIDGE: Synchronize all projects in real-time
          const q = query(collection(db, 'dashboards'), where('uid', '==', currentUser.uid));
          archivesUnsubscribe = onSnapshot(q, (querySnapshot) => {
            const docs = querySnapshot.docs.map(doc => {
              const data = doc.data();
              return {
                id: doc.id,
                ...data,
                updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt)
              };
            });
            setSavedDashboards(docs.sort((a,b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
          }, (err) => console.error("Cloud Error:", err));
        }
      } else if (!isSharedView && !id) {
        // Only navigate away if we aren't already loading a specific shared/private dashboard
        // This prevents race conditions during page refresh
        navigate('/');
      }
    });

    if (id || isSharedView) {
      loadSpecificDashboard(id);
    } else {
      setLoading(false);
    }

    return () => {
      unsubscribe();
      archivesUnsubscribe();
    };
  }, [id, isSharedView, navigate]);

  // Real-time listener for current dashboard
  useEffect(() => {
    if (!currentDashboardId) return;

    const unsub = onSnapshot(doc(db, 'dashboards', currentDashboardId), (doc) => {
      if (doc.exists()) {
        const dash = doc.data();
        // Only update if not the user who just saved (to avoid jitter)
        // But for simplicity in this demo, we'll just update
        setWidgets(dash.widgets || []);
        setLayout(dash.layout || []);
        setDashboardName(dash.name || 'Untitled');
        if (dash.data) setData(dash.data);
      }
    });

    return () => unsub();
  }, [currentDashboardId]);

  const fetchSavedDashboards = async (uid) => {
    try {
      const q = query(collection(db, 'dashboards'), where('uid', '==', uid));
      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(doc => {
        const data = doc.data();
        // Standardize Firestore Timestamp to JS Date
        return {
          id: doc.id,
          ...data,
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt)
        };
      });
      setSavedDashboards(docs);
    } catch (error) {
      console.error("Error fetching dashboards: ", error);
    }
  };

  const loadSpecificDashboard = async (dashId) => {
    try {
      const docRef = doc(db, 'dashboards', dashId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const dash = docSnap.data();
        setWidgets(dash.widgets);
        setLayout(dash.layout);
        setData(dash.data);
        setDashboardName(dash.name);
        setCurrentDashboardId(dashId);
        setActiveTab('dashboard');
      } else {
        alert("Dashboard not found!");
        navigate('/dashboard');
      }
    } catch (err) {
      console.error("Error loading dashboard:", err);
      setError("Failed to load dashboard. Access might be restricted.");
    } finally {
      setLoading(false);
    }
  };

  const handleDataLoaded = (parsedData, suggestedWidgets = []) => {
    setData(parsedData);
    setActiveTab('dashboard');
    
    if (suggestedWidgets.length > 0 && widgets.length === 0) {
      const newWidgets = suggestedWidgets.map((sug, idx) => ({
        id: 'widget-' + Date.now() + idx,
        type: sug.type,
        title: sug.title,
        config: { xAxis: sug.xAxis, yAxis: sug.yAxis, chartColor: null }
      }));
      setWidgets(newWidgets);
      // FULL WIDTH BY DEFAULT (12 columns)
      const newLayout = newWidgets.map((w, idx) => ({
        i: w.id, x: 0, y: idx * 6, w: 12, h: 6
      }));
      setLayout(newLayout);
    }
  };

  const addWidget = (type) => {
    const keys = Object.keys(data[0] || {});
    const xAxis = keys[0] || 'x';
    const yAxis = [keys[1] || keys[0]];

    const newWidget = {
      id: 'widget-' + Date.now(),
      type: type,
      title: `${type.charAt(0).toUpperCase() + type.slice(1)} Analysis`,
      config: { xAxis, yAxis, chartColor: null }
    };

    setWidgets([...widgets, newWidget]);
    
    // Dynamically calculate the bottom-most position to prevent overlapping
    let maxY = 0;
    layout.forEach(l => {
      if (l.y + l.h > maxY) maxY = l.y + l.h;
    });

    // DEFAULT TO FULL WIDTH & LARGER HEIGHT
    setLayout([...layout, { i: newWidget.id, x: 0, y: maxY, w: 12, h: 6 }]);
  };



  const removeWidget = (id) => {
    setWidgets(widgets.filter(w => w.id !== id));
    setLayout(layout.filter(l => l.i !== id));
  };

  const updateWidget = (id, updates) => {
    setWidgets(widgets.map(w => w.id === id ? { ...w, ...updates } : w));
  };

  const sanitizeForFirestore = (obj) => {
    return JSON.parse(JSON.stringify(obj, (k, v) => (v === undefined ? null : v)));
  };

  const saveDashboard = async () => {
    if (!user) {
      alert("Please log in to sync your dashboard to the cloud!");
      return;
    }
    if (isSharedView) return;
    
    // EMPTY STATE PROTECTION
    if (data.length === 0 && widgets.length === 0) {
      const proceed = window.confirm("Your dashboard is currently empty (no data or charts). Do you still want to save this blank version?");
      if (!proceed) return;
    }

    setSaving(true);
    try {
      const dashboardData = sanitizeForFirestore({
        uid: user.uid,
        name: dashboardName,
        // Lightweight Snapshot: Only save the core visualization settings
        data: data.slice(0, 500), 
        widgets,
        layout,
        updatedAt: new Date(), // Local fallback for speed
        isPublic: true 
      });

      if (currentDashboardId) {
        await updateDoc(doc(db, 'dashboards', currentDashboardId), dashboardData);
      } else {
        const docRef = await addDoc(collection(db, 'dashboards'), dashboardData);
        setCurrentDashboardId(docRef.id);
        navigate(`/dashboard/${docRef.id}`);
      }
      fetchSavedDashboards(user.uid);
      alert('Dashboard synced with cloud!');
    } catch (err) {
      console.error("Sync Error:", err);
      alert('Sync failed: ' + (err.code === 'permission-denied' 
        ? 'Permission Denied. Please check your Firestore Security Rules.' 
        : err.message));
    } finally {
      setSaving(false);
      // HARD RESET: Guarantees button recovered even if Firebase takes too long
      setTimeout(() => {
        setSaving(false);
        setExportMenuOpen(false);
      }, 500);
    }
  };

  const deleteDashboard = async (dashId, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this dashboard?")) return;
    try {
      await deleteDoc(doc(db, 'dashboards', dashId));
      if (currentDashboardId === dashId) {
        setCurrentDashboardId(null);
        setWidgets([]);
        setData([]);
        navigate('/dashboard');
      }
      fetchSavedDashboards(user.uid);
    } catch (err) {
      alert("Delete failed.");
    }
  };

  const exportAsImage = async () => {
    if (!dashboardRef.current) return;
    setSaving(true);
    setExportMenuOpen(false);
    try {
      await new Promise(r => setTimeout(r, 600));
      const node = dashboardRef.current;
      
      // SUPERIOR BLOB ENGINE: Direct binary generation
      const blob = await domtoimage.toBlob(node, {
        bgcolor: isDarkMode ? '#0f172a' : '#f8fafc',
        width: 1440,
        height: node.offsetHeight + 100, // Extra padding
        filter: (el) => {
          if (el.tagName === 'LINK' && el.rel === 'stylesheet' && el.href.includes('googleapis')) return false;
          if (el.classList?.contains('drag-handle')) return false;
          return true;
        }
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeName = dashboardName.replace(/[/\\?%*:|"<>]/g, '-').trim();
      link.download = `${safeName || 'dashboard'}.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setTimeout(() => URL.revokeObjectURL(url), 200);
    } catch (err) {
      console.error("Export Error:", err);
      alert("Download failed. Please refresh the page and try again.");
    } finally {
      setSaving(false);
    }
  };

  const exportAsPDF = async () => {
    if (!dashboardRef.current) return;
    setSaving(true);
    setExportMenuOpen(false);
    try {
      await new Promise(r => setTimeout(r, 500));
      const node = dashboardRef.current;
      const clone = node.cloneNode(true);
      
      clone.style.width = '1440px';
      clone.style.height = 'auto';
      clone.style.position = 'fixed';
      clone.style.top = '-9999px';
      clone.style.left = '-9999px';
      clone.style.backgroundColor = isDarkMode ? '#0f172a' : '#f8fafc';
      clone.style.padding = '60px';
      
      document.body.appendChild(clone);

      const dataUrl = await domtoimage.toPng(clone, {
        bgcolor: isDarkMode ? '#0f172a' : '#f8fafc',
        width: 1440,
        height: clone.offsetHeight,
        filter: (el) => {
          if (el.tagName === 'LINK' && el.rel === 'stylesheet' && el.href.includes('googleapis')) return false;
          if (el.classList?.contains('drag-handle')) return false;
          return true;
        }
      });
      
      const height = clone.offsetHeight;
      document.body.removeChild(clone);
      
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [1440, height]
      });
      
      pdf.addImage(dataUrl, 'PNG', 0, 0, 1440, height);
      const safeName = dashboardName.replace(/[/\\?%*:|"<>]/g, '-');

      // Use Blob for PDF as well to ensure consistent naming
      const pdfBlob = pdf.output('blob');
      const url = URL.createObjectURL(pdfBlob);
      
      const link = document.createElement('a');
      link.download = `${safeName || 'dashboard'}.pdf`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setTimeout(() => URL.revokeObjectURL(url), 100);
    } catch (err) {
      console.error("PDF Export Error:", err);
      alert("PDF Export failed.");
    } finally {
      setSaving(false);
    }
  };

  const shareDashboard = () => {
    if (!currentDashboardId) {
      alert("Save your dashboard first to get a shareable link!");
      return;
    }
    const url = `${window.location.origin}/share/${currentDashboardId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const TEMPLATES = {
    sales: {
      name: "Q4 Sales Performance",
      widgets: [
        { id: 't1', type: 'bar', title: 'Revenue by Region', config: { xAxis: 'Region', yAxis: ['Revenue'] } },
        { id: 't2', type: 'line', title: 'Monthly Growth', config: { xAxis: 'Month', yAxis: ['Growth'] } },
        { id: 't3', type: 'pie', title: 'Category Share', config: { xAxis: 'Category', yAxis: ['Units'] } }
      ],
      layout: [
        { i: 't1', x: 0, y: 0, w: 8, h: 4 },
        { i: 't2', x: 8, y: 0, w: 4, h: 4 },
        { i: 't3', x: 0, y: 4, w: 6, h: 4 }
      ]
    },
    students: {
      name: "Student Academic Report",
      widgets: [
        { id: 's1', type: 'area', title: 'Grade Distribution', config: { xAxis: 'Subject', yAxis: ['AverageScore'] } },
        { id: 's2', type: 'bar', title: 'Attendance by Class', config: { xAxis: 'Class', yAxis: ['Attendance'] } }
      ],
      layout: [
        { i: 's1', x: 0, y: 0, w: 12, h: 4 },
        { i: 's2', x: 0, y: 4, w: 6, h: 4 }
      ]
    }
  };

  const loadTemplate = (type) => {
    const template = TEMPLATES[type];
    setDashboardName(template.name);
    setWidgets(template.widgets);
    setLayout(template.layout);
    // Note: Template needs some data to look good. We'll show an alert.
    alert(`Template "${template.name}" loaded! Please upload your data to see the charts.`);
    setActiveTab('upload');
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 transition-colors">
        <div className="relative">
          <div className="h-24 w-24 border-8 border-primary-100 dark:border-slate-800 rounded-full"></div>
          <div className="absolute top-0 h-24 w-24 border-8 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
        <p className="mt-8 font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest text-sm animate-pulse">Initializing Visualization Pipeline</p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isDarkMode ? 'dark bg-slate-950' : 'bg-slate-50'} flex flex-col transition-colors duration-500`}>
      {/* Dynamic Navbar */}
      <nav className="h-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 px-8 flex items-center justify-between sticky top-0 z-[100] transition-all">
        <div className="flex items-center space-x-6">
          <div 
            className="group bg-gradient-to-br from-primary-600 to-indigo-700 p-2.5 rounded-2xl shadow-primary hover:rotate-6 transition-all cursor-pointer"
            onClick={() => navigate('/')}
          >
            <LayoutDashboard className="h-6 w-6 text-white" />
          </div>
          <div className="flex flex-col">
            <input 
              value={dashboardName}
              onChange={(e) => setDashboardName(e.target.value)}
              disabled={isSharedView}
              className="bg-transparent border-none focus:ring-0 font-black text-slate-800 dark:text-slate-100 text-lg p-0 w-64 placeholder:text-slate-300"
              placeholder="Analysis Name..."
            />
            <div className="flex items-center space-x-2">
               <span className="text-[10px] font-black text-primary-500 uppercase tracking-widest">v2.0 PRO</span>
               <div className="h-1 w-1 rounded-full bg-slate-300"></div>
               <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest">
                {isSharedView ? 'Public View-Only' : (currentDashboardId ? 'Cloud Synced' : 'Local Draft')}
               </span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          {!isSharedView && (
            <div className="hidden lg:flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl mr-4 border border-slate-200 dark:border-slate-700 shadow-inner">
              <button 
                onClick={() => setActiveTab('upload')}
                className={`px-5 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'upload' ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-md' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                Data
              </button>
              <button 
                onClick={() => setActiveTab('dashboard')}
                className={`px-5 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'dashboard' ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-md' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                Canvas
              </button>
            </div>
          )}

          <div className="flex items-center space-x-3">
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-3 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl border border-slate-200 dark:border-slate-700 hover:scale-110 active:rotate-12 transition-all shadow-sm"
            >
              {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {!isSharedView && (
              <div className="relative">
                <button 
                  onClick={() => setShowSavedList(!showSavedList)}
                  className={`p-3 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all ${showSavedList ? 'ring-2 ring-primary-500' : ''}`}
                  title="My Projects"
                >
                  <History className="h-5 w-5" />
                </button>
                
                {showSavedList && (
                  <div className="absolute top-full right-0 mt-4 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl z-[100] py-6 overflow-hidden animate-in fade-in slide-in-from-top-4">
                    <h3 className="px-6 pb-4 font-black text-slate-800 dark:text-slate-100 border-b border-slate-50 dark:border-slate-800 text-xs uppercase tracking-widest flex items-center justify-between">
                      Cloud Archives
                      <RefreshCw className="h-3 w-3 animate-spin-slow cursor-pointer" onClick={() => fetchSavedDashboards(user.uid)} />
                    </h3>
                    <div className="max-h-80 overflow-y-auto custom-scrollbar p-2 mt-2">
                      {savedDashboards.length > 0 ? savedDashboards.map(dash => (
                        <div 
                          key={dash.id}
                          onClick={() => { loadSpecificDashboard(dash.id); setShowSavedList(false); }}
                          className={`w-full group rounded-2xl p-4 hover:bg-primary-50 dark:hover:bg-slate-800 transition-all cursor-pointer flex items-center justify-between
                            ${currentDashboardId === dash.id ? 'bg-primary-50/50 dark:bg-slate-800/50 border-primary-200 dark:border-primary-900/50' : 'border-transparent'}`}
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-black text-slate-800 dark:text-slate-100 truncate group-hover:text-primary-600">{dash.name}</span>
                            <div className="flex items-center space-x-2 mt-1">
                              <span className="text-[9px] text-slate-400 font-bold uppercase">
                                {dash.data?.length || 0} ROWS
                              </span>
                              <div className="h-1 w-1 rounded-full bg-slate-300"></div>
                              <span className="text-[9px] text-primary-500 font-bold uppercase">
                                {dash.widgets?.length || 0} CHARTS
                              </span>
                            </div>
                            <span className="text-[9px] text-slate-400 font-medium uppercase mt-1">
                              {dash.updatedAt instanceof Date 
                                ? dash.updatedAt.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) 
                                : 'Draft Version'}
                            </span>
                          </div>
                          <button 
                            onClick={(e) => deleteDashboard(dash.id, e)}
                            className="p-2 opacity-0 group-hover:opacity-100 hover:bg-red-100 hover:text-red-600 rounded-xl transition-all"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )) : (
                        <div className="px-6 py-8 text-center bg-slate-50 dark:bg-slate-800/50 rounded-2xl mx-2">
                          <FileJson className="h-8 w-8 text-slate-200 mx-auto mb-2" />
                          <p className="text-[10px] text-slate-400 font-bold uppercase">No records found</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!isSharedView && (
              <div className="relative group">
                <button 
                  className="p-3 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all flex items-center space-x-2"
                  title="Templates"
                >
                  <LayoutPanelTop className="h-5 w-5" />
                  <span className="text-[10px] font-black uppercase tracking-widest hidden xl:inline">Templates</span>
                </button>
                <div className="absolute top-full right-0 mt-4 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl z-[120] py-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                  <button onClick={() => loadTemplate('sales')} className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400">
                    Sales Dashboard
                  </button>
                  <button onClick={() => loadTemplate('students')} className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400">
                    Student Report
                  </button>
                </div>
              </div>
            )}

            <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 mx-1"></div>

            {!isSharedView && (
              <button 
                onClick={saveDashboard}
                disabled={saving}
                className="px-6 py-3 bg-gradient-to-br from-primary-600 to-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-primary hover:shadow-2xl hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 flex items-center space-x-2"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                <span className="hidden md:inline">Sync Cloud</span>
              </button>
            )}

            <div className="relative">
              <button 
                onClick={() => setExportMenuOpen(!exportMenuOpen)}
                className="p-3 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl hover:border-primary-500 transition-all shadow-sm"
              >
                <Download className="h-5 w-5" />
              </button>
              {exportMenuOpen && (
                <div className="absolute top-full right-0 mt-4 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl z-[110] py-3 animate-in fade-in zoom-in-95">
                  <button onClick={exportAsImage} className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 flex items-center space-x-3">
                    <Download className="h-4 w-4" /> <span>Download PNG</span>
                  </button>
                  <button onClick={exportAsPDF} className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 flex items-center space-x-3">
                    <CheckCircle2 className="h-4 w-4" /> <span>Export PDF PRO</span>
                  </button>
                </div>
              )}
            </div>

            {!isSharedView && (
              <button 
                onClick={() => { auth.signOut(); navigate('/'); }}
                className="p-3 text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-all"
              >
                <LogOut className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      </nav>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Workspace - Ultra Wide Canvas */}
        <main className="flex-1 overflow-y-auto transition-all duration-500 p-8 lg:p-12 relative overflow-x-hidden">
          {activeTab === 'upload' ? (
            <div className="w-full space-y-16 py-12">
              <div className="text-center space-y-4 max-w-2xl mx-auto">
                <div className="inline-block px-3 py-1 bg-primary-50 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 text-[10px] font-black uppercase tracking-widest rounded-full mb-4">
                  Powered by Recharts™
                </div>
                <h2 className={`text-5xl font-black tracking-tighter leading-tight ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                  Design Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-indigo-400">Digital Intelligence</span>
                </h2>
                <p className={`text-lg font-medium leading-relaxed ${isDarkMode ? 'text-slate-200' : 'text-slate-500'}`}>
                  The most advanced way to turn raw spreadsheet data into interactive, beautiful, and shareable dashboard reports.
                </p>
              </div>
              <Upload onDataLoaded={handleDataLoaded} />
            </div>
          ) : (
            <div className="w-full pb-32" ref={dashboardRef}>
              <div className="flex items-center justify-between mb-12 bg-white dark:bg-slate-900 p-8 rounded-[40px] border border-slate-200 dark:border-slate-800 shadow-slate transition-all">
                <div className="space-y-1">
                  <h2 className="text-4xl font-black text-slate-800 dark:text-slate-100 tracking-tight">{dashboardName}</h2>
                  <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest text-xs flex items-center">
                    <Zap className="h-3 w-3 text-amber-500 mr-2" /> Live Analytics Engine • {data.length} Records Detected
                  </p>
                </div>
                <div className="flex -space-x-3 items-center">
                  <div className="w-10 h-10 rounded-full bg-primary-100 border-2 border-white dark:border-slate-800 flex items-center justify-center text-[10px] font-black text-primary-700">UV</div>
                  <div className="w-10 h-10 rounded-full bg-emerald-100 border-2 border-white dark:border-slate-800 flex items-center justify-center text-[10px] font-black text-emerald-700">AD</div>
                  <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-white dark:border-slate-800 flex items-center justify-center text-[10px] font-black text-slate-500">+4</div>
                </div>
              </div>

              {widgets.length > 0 ? (
                <div className="animate-in fade-in zoom-in-95 duration-700">
                  <Dashboard 
                    widgets={widgets} 
                    layout={layout} 
                    data={data} 
                    isDarkMode={isDarkMode}
                    onLayoutChange={handleLayoutChange} 
                    onRemoveWidget={removeWidget}
                    onUpdateWidget={updateWidget}
                    isEditing={!isSharedView}
                  />
                </div>
              ) : (
                <div className="h-[500px] flex flex-col items-center justify-center text-slate-400 space-y-8 bg-white dark:bg-slate-900 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[50px] shadow-inner transition-all group">
                   <div className="relative">
                      <div className="bg-slate-50 dark:bg-slate-800 p-10 rounded-full group-hover:scale-110 transition-transform duration-700">
                        <Zap className="h-20 w-20 text-slate-200 dark:text-slate-700 animate-pulse" />
                      </div>
                      <div className="absolute -bottom-2 -right-2 bg-primary-500 p-3 rounded-2xl text-white shadow-xl shadow-primary-200 animate-bounce">
                        <Plus className="h-6 w-6" />
                      </div>
                   </div>
                  <div className="text-center space-y-2">
                    <h3 className="font-black text-slate-800 dark:text-slate-100 text-2xl tracking-tight">Zero Visuals Detected</h3>
                    <p className="text-sm font-medium dark:text-slate-500">Initialize your insight engine by adding widgets from the library.</p>
                  </div>
                  {!isSharedView && (
                    <button 
                      onClick={() => {
                        setActiveTab('dashboard');
                        setSidebarOpen(true);
                      }}
                      className="group relative px-10 py-5 bg-indigo-600 dark:bg-white text-white dark:text-slate-900 rounded-3xl font-black text-sm uppercase tracking-widest shadow-2xl hover:scale-105 active:scale-95 transition-all overflow-hidden"
                    >
                      <span className="relative z-10 flex items-center">
                        <Zap className="h-4 w-4 mr-2" /> Start Composing
                      </span>
                      <div className="absolute inset-0 bg-primary-600 translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </main>

        {activeTab === 'dashboard' && !isSharedView && (
          <div className={`fixed top-20 right-0 h-[calc(100vh-5rem)] z-[150] transition-all duration-500 transform ${sidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
            <Sidebar 
              onAddComponent={addWidget} 
              sidebarOpen={sidebarOpen} 
              setSidebarOpen={setSidebarOpen} 
              isDarkMode={isDarkMode}
            />
          </div>
        )}
      </div>

      {loading && (
        <div className="fixed inset-0 bg-white/40 dark:bg-slate-900/40 backdrop-blur-3xl z-[200] flex items-center justify-center">
          <div className="flex flex-col items-center space-y-6">
            <div className="relative">
              <div className="h-20 w-20 border-4 border-primary-100 dark:border-slate-800 rounded-full animate-ping opacity-20"></div>
              <div className="absolute inset-0 h-20 w-20 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
            <p className="font-black text-primary-600 dark:text-primary-400 tracking-[0.3em] text-[10px] uppercase animate-pulse">Syncing Global State</p>
          </div>
        </div>
      )}
    </div>
  );

  function handleLayoutChange(newLayout) {
    // Prevent infinite loop: only update if something actually changed and enforce w: 12
    const wideLayout = newLayout.map(item => ({ ...item, w: 12 }));
    
    // Simple comparison to prevent re-triggering if already normalized
    const isDifferent = JSON.stringify(wideLayout) !== JSON.stringify(layout);
    if (isDifferent) {
      setLayout(wideLayout);
    }
  }


};

export default DashboardPage;

