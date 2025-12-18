
import React, { useState, useEffect } from 'react';
import { Layout } from './ui';
import { Dashboard } from './Dashboard';
import { GeminiChat, ImageGen } from './ui';
import { fetchAllData } from './services';
import { DataSet, SheetType } from './config';

export default function App() {
  const [view, setView] = useState<'dashboard' | 'chat' | 'creative'>('dashboard');
  const [data, setData] = useState<Record<SheetType, DataSet> | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { setData(await fetchAllData()); }
    catch (e) { console.error("Synchronization failed", e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); const i = setInterval(load, 3600000); return () => clearInterval(i); }, []);

  if (loading && !data) return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-6">
      <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin shadow-2xl shadow-indigo-500/20"></div>
      <div className="flex flex-col items-center">
          <h2 className="text-white font-black text-xl tracking-tighter">LEADSIGHT <span className="text-indigo-500">AI</span></h2>
          <p className="text-slate-500 text-[10px] font-bold tracking-[0.3em] uppercase mt-2 animate-pulse">Initializing Neural Data Engine</p>
      </div>
    </div>
  );

  return (
    <Layout view={view} setView={setView}>
      {view === 'dashboard' && data && <Dashboard data={data} lastUpdated={new Date()} onRefresh={load} />}
      {view === 'chat' && data && <div className="max-w-5xl mx-auto"><GeminiChat data={Object.values(data)} /></div>}
      {view === 'creative' && <div className="max-w-6xl mx-auto"><ImageGen /></div>}
    </Layout>
  );
}
