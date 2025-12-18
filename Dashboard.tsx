
import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { DataSet, SheetType, COLORS } from './config';
import { StatsCard } from './ui';
import { getQuickAnalysis } from './services';

type SortConfig = { key: 'ncOpen' | 'totalLeads' | 'tlName' | 'lcName'; direction: 'asc' | 'desc' } | null;

export const Dashboard = ({ data, lastUpdated, onRefresh }: { data: Record<SheetType, DataSet>, lastUpdated: Date, onRefresh: () => void }) => {
  const [tab, setTab] = useState<SheetType>('LC_WISE');
  const [analysis, setAnalysis] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'ncOpen', direction: 'desc' });

  const cur = data[tab] || { totals: { leads: 0, called: 0, notCalled: 0 }, rows: [], categories: [], categoryTotals: {} };
  
  // Pre-calculate derived metrics for efficient sorting
  const rowsWithDerived = useMemo(() => {
    return cur.rows.map(row => {
      const overallCatKey = Object.keys(row.metrics).find(k => k.toLowerCase().includes('overall')) || '';
      const lostCatKey = Object.keys(row.metrics).find(k => k.toLowerCase().includes('lost')) || '';
      
      const overallNC = row.metrics[overallCatKey]?.notCalled || 0;
      const lostNC = lostCatKey ? (row.metrics[lostCatKey]?.notCalled || 0) : 0;
      const ncOpen = overallNC - lostNC;

      return { 
        ...row, 
        ncOpen,
        overallKey: overallCatKey,
        lostKey: lostCatKey
      };
    });
  }, [cur.rows]);

  // Sorting logic
  const sortedRows = useMemo(() => {
    let sortableItems = [...rowsWithDerived];
    if (sortConfig !== null) {
      sortableItems.sort((a: any, b: any) => {
        const aVal = a[sortConfig.key];
        const bVal = b[sortConfig.key];
        
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [rowsWithDerived, sortConfig]);

  const leadTotal = cur.totals.leads || 1; 
  const workPercent = Math.round(((cur.totals.called || 0) / leadTotal) * 100);
  const backlogPercent = Math.round(((cur.totals.notCalled || 0) / leadTotal) * 100);

  const top = [...cur.rows].sort((a, b) => b.totalLeads - a.totalLeads).slice(0, 15);

  const requestSort = (key: 'ncOpen' | 'totalLeads' | 'tlName' | 'lcName') => {
    let direction: 'asc' | 'desc' = 'desc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };

  const handleAnalyze = async () => { 
    setAnalyzing(true); 
    try { setAnalysis(await getQuickAnalysis(cur)); } catch(e) { setAnalysis("Neural scan completed."); }
    setAnalyzing(false); 
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      {/* View Switcher */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="bg-slate-900 p-1.5 rounded-2xl border border-slate-800 shadow-xl flex gap-1">
          {(['LC_WISE', 'TL_WISE', 'NON_LC_WISE'] as SheetType[]).map(t => (
            <button key={t} onClick={() => {setTab(t); setAnalysis(''); setSortConfig({ key: 'ncOpen', direction: 'desc' });}} className={`px-6 py-3 rounded-xl text-xs font-black transition-all ${tab===t?'bg-indigo-600 text-white shadow-lg':'text-slate-400 hover:text-white hover:bg-slate-800'}`}>{t.replace('_',' ')}</button>
          ))}
        </div>
        <div className="flex items-center gap-4 bg-slate-900 px-5 py-3 rounded-2xl border border-slate-800 shadow-lg font-mono text-emerald-400 text-sm">
          <div className="flex flex-col items-end"><span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Live Data</span>{lastUpdated.toLocaleTimeString()}</div>
          <button onClick={onRefresh} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-full transition-colors text-indigo-400"><span className="material-icons">refresh</span></button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatsCard title="Total Assigned" value={(cur.totals.leads || 0).toLocaleString()} />
        <StatsCard title="Workability" value={`${workPercent}%`} color={workPercent > 75 ? "text-emerald-400" : "text-amber-400"} />
        <StatsCard title="Not Called" value={(cur.totals.notCalled || 0).toLocaleString()} color="text-rose-400" />
        <StatsCard title="Unique Agents" value={cur.rows.length} color="text-indigo-400" />
      </div>

      {/* AI Summary Banner */}
      <div className="bg-slate-900 border border-indigo-500/30 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
        <div className="flex items-start gap-4">
          <div className="bg-indigo-500/10 p-3 rounded-xl text-indigo-400"><span className="material-icons text-3xl">psychology</span></div>
          <div>
            <h3 className="text-lg font-black text-white">Neural Dashboard Insights</h3>
            <p className="text-slate-400 text-sm mt-1">{analysis || "Request an instant AI summary of current workability trends."}</p>
          </div>
        </div>
        {!analysis && <button onClick={handleAnalyze} disabled={analyzing} className="bg-white text-indigo-950 px-8 py-3 rounded-xl font-black text-sm hover:scale-105 transition-all shadow-xl">{analyzing ? 'Thinking...' : 'ANALYZE NOW'}</button>}
      </div>

      {/* Master Data Table */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden">
        <div className="p-6 border-b border-slate-800 bg-slate-950/30 flex justify-between items-center">
          <h4 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">LEAD WORKABILITY {tab.replace('_',' ')}</h4>
          {sortConfig && (
            <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">
              Sorted by: {sortConfig.key === 'ncOpen' ? 'Open NC' : sortConfig.key} ({sortConfig.direction})
            </div>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap border-collapse">
            <thead className="bg-slate-950 text-slate-200">
              {/* Row 1: Category Names */}
              <tr className="bg-slate-800/40 text-center">
                <th rowSpan={3} className="px-6 py-5 border-b border-r border-slate-800 sticky left-0 bg-slate-950 z-30 font-black text-xs min-w-[140px] shadow-2xl text-left">TL NAME</th>
                <th rowSpan={3} className="px-6 py-5 border-b border-r border-slate-800 sticky left-[140px] bg-slate-950 z-30 font-black text-xs min-w-[200px] shadow-2xl text-left">REPRESENTATIVE</th>
                {cur.categories.map((cat, idx) => (
                  <th key={idx} colSpan={cat.toLowerCase().includes('overall') ? 5 : 3} className="px-4 py-3 border-b border-r border-slate-800 text-indigo-300 font-black text-[11px] uppercase tracking-wider bg-slate-900/50">
                    {cat}
                  </th>
                ))}
              </tr>
              {/* Row 2: Category Grand Totals */}
              <tr className="bg-slate-900">
                {cur.categories.map((cat, idx) => {
                  const t = cur.categoryTotals[cat];
                  const isOverall = cat.toLowerCase().includes('overall');
                  return (
                    <React.Fragment key={idx}>
                      <th className="px-4 py-3 text-right text-sm font-black text-white border-b border-slate-800">{t?.leads || 0}</th>
                      <th className="px-4 py-3 text-right text-sm font-black text-white border-b border-slate-800">{t?.called || 0}</th>
                      <th className="px-4 py-3 text-right text-sm font-black text-white border-b border-slate-800">{t?.notCalled || 0}</th>
                      {isOverall && <><th className="border-b border-slate-800"></th><th className="border-b border-r border-slate-800"></th></>}
                    </React.Fragment>
                  );
                })}
              </tr>
              {/* Row 3: Metric Labels */}
              <tr className="bg-slate-950/80">
                {cur.categories.map((cat, idx) => {
                  const isOverall = cat.toLowerCase().includes('overall');
                  return (
                    <React.Fragment key={idx}>
                      <th className="px-4 py-3 text-right text-[9px] font-black text-slate-500 uppercase border-b border-slate-800">Leads</th>
                      <th className="px-4 py-3 text-right text-[9px] font-black text-slate-500 uppercase border-b border-slate-800">Called</th>
                      <th className="px-4 py-3 text-right text-[9px] font-black text-slate-500 uppercase border-b border-slate-800">Not Called</th>
                      {isOverall && (
                        <>
                          <th 
                            onClick={() => requestSort('ncOpen')}
                            className={`px-4 py-3 text-right text-[9px] font-black uppercase border-b border-slate-800 cursor-pointer select-none transition-all hover:bg-slate-800 ${sortConfig?.key === 'ncOpen' ? 'text-amber-400 bg-amber-500/5' : 'text-slate-500'}`}
                          >
                            <div className="flex items-center justify-end gap-1">
                              Not Called Open Leads
                              {sortConfig?.key === 'ncOpen' && (
                                <span className="material-icons text-[12px]">{sortConfig.direction === 'desc' ? 'arrow_downward' : 'arrow_upward'}</span>
                              )}
                            </div>
                          </th>
                          <th className="px-4 py-3 text-right text-[9px] font-black text-indigo-500 uppercase border-b border-r border-slate-800">Score</th>
                        </>
                      )}
                    </React.Fragment>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {sortedRows.map(row => {
                return (
                  <tr key={row.id} className="hover:bg-slate-800/40 transition-colors group">
                    <td className="px-6 py-4 font-bold text-slate-500 sticky left-0 bg-slate-950 z-20 border-r border-slate-800 group-hover:bg-slate-800">{row.tlName}</td>
                    <td className="px-6 py-4 font-black text-white sticky left-[140px] bg-slate-950 z-20 border-r border-slate-800 group-hover:bg-slate-800">{row.lcName || '-'}</td>
                    {cur.categories.map((cat, idx) => {
                      const m = row.metrics[cat];
                      const isOverall = cat.toLowerCase().includes('overall');
                      const eff = m && m.leads > 0 ? Math.round((m.called / m.leads) * 100) : 0;
                      
                      return (
                        <React.Fragment key={idx}>
                          <td className="px-4 py-4 text-right text-slate-300 font-mono border-l border-slate-800/20">{m?.leads || 0}</td>
                          <td className="px-4 py-4 text-right text-emerald-500/70 font-mono">{m?.called || 0}</td>
                          <td className={`px-4 py-4 text-right font-mono ${m?.notCalled > 0 ? 'text-rose-500' : 'text-slate-600'}`}>{m?.notCalled || 0}</td>
                          {isOverall && (
                            <>
                              <td className={`px-4 py-4 text-right font-black transition-all ${sortConfig?.key === 'ncOpen' ? 'bg-amber-500/10' : 'bg-amber-500/5'} ${row.ncOpen > 0 ? 'text-amber-400' : 'text-slate-700'}`}>
                                {row.ncOpen}
                              </td>
                              <td className={`px-4 py-4 text-right font-black border-r border-slate-800 ${eff > 80 ? 'text-emerald-400' : 'text-amber-500'}`}>{eff}%</td>
                            </>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Visual Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 shadow-2xl h-[450px]">
          <h5 className="text-white font-black uppercase tracking-widest text-xs mb-8">Team Volume Distribution</h5>
          <ResponsiveContainer>
            <BarChart data={top} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false}/>
              <XAxis type="number" hide/>
              <YAxis type="category" dataKey={tab==='TL_WISE'?'tlName':'lcName'} width={100} tick={{fontSize:10, fill:'#64748b', fontWeight:'bold'}}/>
              <RechartsTooltip contentStyle={{backgroundColor:'#0f172a', border:'none', borderRadius:'12px'}}/>
              <Bar dataKey="totalCalled" stackId="a" fill={COLORS.success} barSize={12} />
              <Bar dataKey="totalNotCalled" stackId="a" fill={COLORS.error} barSize={12} radius={[0,6,6,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 shadow-2xl h-[450px] flex flex-col items-center justify-center">
          <h5 className="text-white font-black uppercase tracking-widest text-xs mb-4 w-full text-left">Overall Disposition Ratio</h5>
          <div className="flex-1 w-full relative">
            <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
              <div className="text-4xl font-black text-white">{(cur.totals.leads || 0).toLocaleString()}</div>
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Total Leads</div>
            </div>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={[{name:'Called', value:cur.totals.called},{name:'Not Called', value:cur.totals.notCalled}]} innerRadius={85} outerRadius={110} paddingAngle={8} dataKey="value" stroke="none">
                  <Cell fill={COLORS.success}/><Cell fill={COLORS.error}/>
                </Pie>
                <RechartsTooltip/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
