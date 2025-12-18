import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { DataSet, SheetType } from '../types';
import { StatsCard } from './StatsCard';
import { COLORS } from '../constants';
import { getQuickAnalysis } from '../services/geminiService';

interface DashboardProps {
  data: Record<SheetType, DataSet>;
  lastUpdated: Date;
  onRefresh: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ data, lastUpdated, onRefresh }) => {
  const [activeTab, setActiveTab] = useState<SheetType>('LC_WISE');
  const [quickAnalysis, setQuickAnalysis] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);

  const currentData = data[activeTab];
  
  // Sort by total leads for charts
  const topPerformers = [...currentData.rows]
    .sort((a, b) => b.totalLeads - a.totalLeads)
    .slice(0, 15);

  const dispositionData = [
    { name: 'Called', value: currentData.totals.called },
    { name: 'Not Called', value: currentData.totals.notCalled }
  ];

  const handleAnalyze = async () => {
    setAnalyzing(true);
    const result = await getQuickAnalysis(currentData);
    setQuickAnalysis(result);
    setAnalyzing(false);
  };

  const workabilityPercent = currentData.totals.leads > 0 
    ? Math.round((currentData.totals.called / currentData.totals.leads) * 100) 
    : 0;

  // Filter out "Overall" from detailed categories view
  const relevantCategories = currentData.categories.filter(c => c.toLowerCase() !== 'overall');

  // --- KPI Lists ---

  // 1. Critical Backlog (Highest Not Called)
  const topUncalledOffenders = [...currentData.rows]
    .filter(r => r.totalNotCalled > 0)
    .sort((a, b) => b.totalNotCalled - a.totalNotCalled)
    .slice(0, 10);

  // 2. Champions (100% Workability with significant volume)
  const champions = currentData.rows
    .filter(r => r.totalNotCalled === 0 && r.totalLeads > 5)
    .sort((a, b) => b.totalLeads - a.totalLeads);

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-500">
      {/* Controls & Summary */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="bg-slate-900/50 p-1.5 rounded-xl border border-slate-700/50 backdrop-blur-sm">
          {(['LC_WISE', 'TL_WISE', 'NON_LC_WISE'] as SheetType[]).map(tab => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); setQuickAnalysis(''); }}
              className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all duration-300 ${
                activeTab === tab 
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/25 scale-105' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {tab.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
        
        <div className="flex items-center gap-3 bg-slate-900/50 px-4 py-2 rounded-xl border border-slate-700/50">
            <div className="flex flex-col items-end">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                   <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                   Live Sync
                </span>
                <span className="text-xs font-mono text-emerald-400">{lastUpdated.toLocaleTimeString()}</span>
            </div>
            <button 
                onClick={onRefresh} 
                className="p-2 hover:bg-indigo-500/20 rounded-full transition-colors text-indigo-400 hover:text-indigo-300 hover:rotate-180 duration-700"
                title="Refresh Data"
            >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
            </button>
        </div>
      </div>

      {/* AI Analysis Banner */}
      <div className="relative overflow-hidden bg-slate-900 border border-indigo-500/30 rounded-2xl p-0.5 group">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
          <div className="relative bg-slate-900 rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-start gap-4">
                <div className="bg-indigo-500/10 p-3 rounded-xl border border-indigo-500/20 shadow-inner">
                    <svg className="w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                </div>
                <div>
                    <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                        AI Executive Summary
                        {analyzing && <span className="text-xs font-normal text-indigo-400 animate-pulse">Generating insights...</span>}
                    </h3>
                    <p className="text-slate-400 text-sm mt-1 leading-relaxed max-w-2xl">
                        {quickAnalysis || "Tap 'Analyze Now' to have Gemini scan this dataset for critical bottlenecks and performance opportunities."}
                    </p>
                </div>
            </div>
            {!quickAnalysis && (
                <button 
                    onClick={handleAnalyze} 
                    disabled={analyzing}
                    className="whitespace-nowrap px-6 py-3 rounded-xl font-bold text-sm bg-white text-indigo-950 hover:bg-indigo-50 transition-all shadow-[0_0_20px_-5px_rgba(99,102,241,0.3)] hover:scale-105 active:scale-95 disabled:opacity-70 disabled:scale-100"
                >
                    {analyzing ? 'Scanning Data...' : 'Analyze Now'}
                </button>
            )}
          </div>
      </div>

      {/* KPI Cards (Overall) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard 
            title="Total Volume" 
            value={currentData.totals.leads.toLocaleString()} 
            color="text-slate-100"
            subValue="Leads Assigned"
            icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>}
        />
        <StatsCard 
            title="Workability Score" 
            value={`${workabilityPercent}%`} 
            color={workabilityPercent > 80 ? "text-emerald-400" : workabilityPercent > 50 ? "text-amber-400" : "text-rose-400"}
            subValue="Overall Conversion"
            icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
        <StatsCard 
            title="Total Not Called" 
            value={currentData.totals.notCalled.toLocaleString()} 
            color="text-rose-400"
            subValue="Uncalled Leads"
            icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
        <StatsCard 
            title="Team Efficiency" 
            value={Math.round(currentData.totals.leads / (currentData.rows.length || 1)).toLocaleString()} 
            color="text-indigo-400"
            subValue="Avg Leads / Rep"
            icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
        />
      </div>

      {/* Category Breakdown (Horizontal Scroll) */}
      <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest pl-1">Stage Breakdown</h3>
          <div className="overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900">
              <div className="flex gap-4 w-max">
                  {relevantCategories.map((cat, idx) => {
                      const total = currentData.categoryTotals[cat];
                      if (!total) return null;
                      const efficiency = total.leads > 0 ? (total.called / total.leads) * 100 : 0;
                      return (
                          <div key={idx} className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-2xl p-5 w-72 flex-shrink-0 hover:border-indigo-500/30 transition-colors group">
                              <div className="text-slate-300 text-sm font-bold uppercase tracking-wider mb-4 h-10 line-clamp-2 group-hover:text-indigo-300 transition-colors">
                                  {cat}
                              </div>
                              <div className="grid grid-cols-2 gap-4 mb-4">
                                  <div>
                                      <div className="text-2xl font-bold text-white">{total.leads.toLocaleString()}</div>
                                      <div className="text-[10px] text-slate-500 uppercase font-semibold">Total</div>
                                  </div>
                                  <div className="text-right">
                                      <div className="text-2xl font-bold text-rose-400">{total.notCalled.toLocaleString()}</div>
                                      <div className="text-[10px] text-rose-500/70 uppercase font-semibold">Not Called</div>
                                  </div>
                              </div>
                              <div className="space-y-1.5">
                                  <div className="flex justify-between text-xs text-slate-400">
                                      <span>Workability</span>
                                      <span>{Math.round(efficiency)}%</span>
                                  </div>
                                  <div className="w-full bg-slate-700/50 h-2 rounded-full overflow-hidden">
                                      <div 
                                          className={`h-full rounded-full transition-all duration-1000 ${
                                              efficiency > 80 ? 'bg-emerald-500' : efficiency > 50 ? 'bg-amber-500' : 'bg-rose-500'
                                          }`} 
                                          style={{ width: `${efficiency}%` }}
                                      />
                                  </div>
                              </div>
                          </div>
                      );
                  })}
              </div>
          </div>
      </div>

      {/* --- Performance Spotlight Section --- */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* View 1: Top Uncalled (Stage Wise) */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-xl overflow-hidden flex flex-col h-[500px]">
            <div className="p-5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex justify-between items-center sticky top-0 z-20">
              <div className="flex items-center gap-3">
                 <div className="bg-rose-500/10 p-2 rounded-lg text-rose-500">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                 </div>
                 <div>
                    <h4 className="font-bold text-white">Critical Backlog</h4>
                    <p className="text-xs text-slate-400">Reps with highest uncalled volume</p>
                 </div>
              </div>
            </div>
            <div className="overflow-auto flex-1">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-950/50 text-slate-400 sticky top-0 z-10 backdrop-blur-sm">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Rep Name</th>
                    <th className="px-5 py-3 text-right font-bold text-rose-400 bg-rose-500/5 border-b-2 border-rose-500/20">Total Not Called</th>
                    {relevantCategories.slice(0, 3).map((cat, i) => (
                      <th key={i} className="px-5 py-3 text-right font-normal text-xs opacity-70">{cat}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {topUncalledOffenders.map((row, idx) => (
                    <tr key={row.id} className="hover:bg-slate-800/40 transition-colors group">
                      <td className="px-5 py-3 font-medium text-slate-300 group-hover:text-white flex items-center gap-3">
                         <span className="text-xs font-mono text-slate-600 w-4">{idx + 1}</span>
                         {row.lcName ? row.lcName : row.tlName}
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-rose-400 bg-rose-500/5">
                        {row.totalNotCalled.toLocaleString()}
                      </td>
                      {relevantCategories.slice(0, 3).map((cat, i) => (
                        <td key={i} className="px-5 py-3 text-right text-slate-500">
                          {row.metrics[cat]?.notCalled > 0 ? (
                            <span className="text-slate-300 font-medium">{row.metrics[cat].notCalled}</span>
                          ) : '-'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* View 2: Champions */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-xl overflow-hidden flex flex-col h-[500px]">
            <div className="p-5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex justify-between items-center sticky top-0 z-20">
               <div className="flex items-center gap-3">
                 <div className="bg-emerald-500/10 p-2 rounded-lg text-emerald-500">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                 </div>
                 <div>
                    <h4 className="font-bold text-white">100% Workability Champions</h4>
                    <p className="text-xs text-slate-400">Zero uncalled leads (Min 5 leads)</p>
                 </div>
               </div>
               <div className="bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-xs font-bold shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                 {champions.length} Agents
               </div>
            </div>
            <div className="overflow-auto flex-1">
              {champions.length > 0 ? (
                <table className="w-full text-left text-sm whitespace-nowrap">
                   <thead className="bg-slate-950/50 text-slate-400 sticky top-0 z-10 backdrop-blur-sm">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Rep Name</th>
                      <th className="px-5 py-3 text-right">Volume</th>
                      <th className="px-5 py-3 text-right text-emerald-400">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {champions.map((row, idx) => (
                      <tr key={row.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-3 font-medium text-white flex items-center gap-3">
                           <span className="text-xs text-emerald-500/50">★</span>
                           {row.lcName ? row.lcName : row.tlName}
                        </td>
                        <td className="px-5 py-3 text-right text-slate-300">
                          {row.totalLeads.toLocaleString()}
                        </td>
                        <td className="px-5 py-3 text-right text-emerald-400 font-bold text-xs tracking-wider uppercase">
                          All Called
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="flex flex-col items-center justify-center h-full p-8 text-slate-500">
                   <div className="bg-slate-800 p-4 rounded-full mb-4">
                      <svg className="w-8 h-8 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2-2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
                   </div>
                   <p>No champions found yet.</p>
                   <p className="text-xs mt-1 text-slate-600">Every rep has at least one uncalled lead.</p>
                </div>
              )}
            </div>
          </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
          <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-white">Volume vs Workability</h3>
              <div className="flex gap-4 text-xs text-slate-400">
                 <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-emerald-500"></span> Called</div>
                 <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-rose-500"></span> Not Called</div>
              </div>
          </div>
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topPerformers} layout="vertical" margin={{ left: 10, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                <XAxis type="number" stroke="#64748b" tick={{fontSize: 10}} />
                <YAxis 
                    type="category" 
                    dataKey={activeTab === 'TL_WISE' ? 'tlName' : 'lcName'} 
                    width={90} 
                    stroke="#94a3b8" 
                    tickFormatter={(val) => val ? val.substring(0, 12) + (val.length > 12 ? '..' : '') : 'Unknown'} 
                    tick={{fontSize: 11, fill: '#94a3b8'}}
                />
                <RechartsTooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '8px' }}
                    itemStyle={{ fontSize: '12px' }}
                    cursor={{fill: '#334155', opacity: 0.1}}
                />
                <Bar dataKey="totalCalled" stackId="a" fill={COLORS.success} radius={[0, 0, 0, 0]} barSize={12} />
                <Bar dataKey="totalNotCalled" stackId="a" fill={COLORS.error} radius={[0, 4, 4, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col">
          <h3 className="text-lg font-bold text-white mb-2">Overall Disposition</h3>
          <p className="text-sm text-slate-500 mb-6">Ratio of executed calls vs uncalled leads</p>
          <div className="h-[280px] flex-1 flex items-center justify-center relative">
             <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                   <div className="text-3xl font-bold text-white">{currentData.totals.leads.toLocaleString()}</div>
                   <div className="text-xs text-slate-500 uppercase tracking-widest">Total Leads</div>
                </div>
             </div>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={dispositionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={85}
                  outerRadius={110}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                >
                  <Cell fill={COLORS.success} />
                  <Cell fill={COLORS.error} />
                </Pie>
                <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-8 mt-4">
             <div className="text-center">
                <div className="text-2xl font-bold text-emerald-400">{((currentData.totals.called / currentData.totals.leads)*100).toFixed(1)}%</div>
                <div className="text-xs text-slate-500 uppercase">Called</div>
             </div>
             <div className="text-center">
                <div className="text-2xl font-bold text-rose-400">{((currentData.totals.notCalled / currentData.totals.leads)*100).toFixed(1)}%</div>
                <div className="text-xs text-slate-500 uppercase font-bold">Not Called</div>
             </div>
          </div>
        </div>
      </div>

      {/* Detailed Sheet View Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden flex flex-col">
        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/50 backdrop-blur">
            <div>
                <h3 className="text-xl font-bold text-white">Detailed Workability Report</h3>
                <p className="text-sm text-slate-400">Horizontal scroll enabled for {currentData.categories.length} stages</p>
            </div>
            <div className="flex gap-2">
                <span className="px-3 py-1 rounded bg-emerald-500/10 text-emerald-500 text-xs border border-emerald-500/20">High Workability</span>
                <span className="px-3 py-1 rounded bg-rose-500/10 text-rose-500 text-xs border border-rose-500/20">Action Required</span>
            </div>
        </div>
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-400 whitespace-nowrap border-collapse">
                <thead className="bg-slate-950 text-slate-200 uppercase font-bold text-xs tracking-wider">
                    {/* Category Headers */}
                    <tr>
                        <th rowSpan={2} className="px-6 py-4 border-b border-r border-slate-800 sticky left-0 bg-slate-950 z-20 shadow-[4px_0_10px_-2px_rgba(0,0,0,0.5)]">TL Name</th>
                        <th rowSpan={2} className="px-6 py-4 border-b border-r border-slate-800 sticky left-[120px] bg-slate-950 z-20 shadow-[4px_0_10px_-2px_rgba(0,0,0,0.5)] min-w-[200px]">LC Name</th>
                        {currentData.categories.map((cat, i) => (
                            <th key={i} colSpan={cat.toLowerCase() === 'overall' ? 5 : 3} className="px-4 py-2 text-center border-b border-r border-slate-800 text-indigo-300 bg-slate-900">
                                {cat}
                            </th>
                        ))}
                    </tr>
                    {/* Sub-headers */}
                    <tr>
                        {currentData.categories.map((cat, i) => (
                            <React.Fragment key={i}>
                                <th className="px-3 py-3 text-right border-b border-r border-slate-800 bg-slate-900/50 w-24">Leads</th>
                                <th className="px-3 py-3 text-right border-b border-r border-slate-800 bg-slate-900/50 w-24 text-emerald-400">Called</th>
                                <th className="px-3 py-3 text-right border-b border-r border-slate-800 bg-slate-900/50 w-24 text-rose-400">Not Called</th>
                                {cat.toLowerCase() === 'overall' && (
                                    <>
                                        <th className="px-3 py-3 text-right border-b border-r border-slate-800 bg-slate-900/50 min-w-[100px] text-amber-400">Workability</th>
                                        <th className="px-3 py-3 text-right border-b border-r border-slate-800 bg-amber-500/10 min-w-[140px] text-amber-500 font-extrabold border-amber-500/20">
                                            ⚠️ NOT CALLED OPEN
                                        </th>
                                    </>
                                )}
                            </React.Fragment>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                    {currentData.rows.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-800/30 transition-colors group">
                            <td className="px-6 py-4 font-medium text-white sticky left-0 bg-slate-900 z-10 border-r border-slate-800 shadow-[4px_0_10px_-2px_rgba(0,0,0,0.5)] group-hover:bg-slate-800 transition-colors">{row.tlName}</td>
                            <td className="px-6 py-4 sticky left-[120px] bg-slate-900 z-10 border-r border-slate-800 shadow-[4px_0_10px_-2px_rgba(0,0,0,0.5)] group-hover:bg-slate-800 transition-colors">{row.lcName || '-'}</td>
                            {currentData.categories.map((cat, i) => {
                                const metrics = row.metrics[cat];
                                const isOverall = cat.toLowerCase() === 'overall';
                                
                                let notCalledOpenLeads = 0;
                                let workability = 0;
                                
                                if (isOverall) {
                                    const overallNotCalled = metrics?.notCalled || 0;
                                    const lostKey = Object.keys(row.metrics).find(k => k.toLowerCase().includes('lost'));
                                    const lostNotCalled = lostKey ? (row.metrics[lostKey]?.notCalled || 0) : 0;
                                    notCalledOpenLeads = overallNotCalled - lostNotCalled;
                                    workability = metrics?.leads ? Math.round((metrics.called / metrics.leads) * 100) : 0;
                                }

                                if (!metrics) return (
                                    <React.Fragment key={i}>
                                        <td colSpan={isOverall ? 5 : 3} className="px-3 py-4 text-center text-slate-700">-</td>
                                    </React.Fragment>
                                );
                                
                                const cellBg = isOverall && notCalledOpenLeads > 10 ? 'bg-rose-500/10 text-rose-400 font-bold' : '';

                                return (
                                    <React.Fragment key={i}>
                                        <td className="px-3 py-4 text-right border-r border-slate-800 text-slate-300">{metrics.leads || '-'}</td>
                                        <td className="px-3 py-4 text-right border-r border-slate-800 text-emerald-500/70">{metrics.called || '-'}</td>
                                        <td className="px-3 py-4 text-right border-r border-slate-800 text-rose-500/70">{metrics.notCalled || '-'}</td>
                                        {isOverall && (
                                            <>
                                                <td className="px-3 py-4 text-right border-r border-slate-800 font-mono text-slate-300">
                                                    <span className={workability < 50 ? 'text-rose-400' : 'text-emerald-400'}>{workability}%</span>
                                                </td>
                                                <td className={`px-3 py-4 text-right border-r border-slate-800 ${cellBg}`}>
                                                    {notCalledOpenLeads}
                                                </td>
                                            </>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </tr>
                    ))}
                    {/* Footer Row for Totals */}
                    <tr className="bg-slate-950 font-bold text-white border-t-2 border-slate-700">
                        <td className="px-6 py-5 sticky left-0 bg-slate-950 z-20 border-r border-slate-800 shadow-[4px_0_10px_-2px_rgba(0,0,0,0.5)] text-indigo-400">GRAND TOTAL</td>
                        <td className="px-6 py-5 sticky left-[120px] bg-slate-950 z-20 border-r border-slate-800 shadow-[4px_0_10px_-2px_rgba(0,0,0,0.5)]">-</td>
                         {currentData.categories.map((cat, i) => {
                                const totals = currentData.categoryTotals[cat];
                                const isOverall = cat.toLowerCase() === 'overall';
                                
                                let totalNotCalledOpenLeads = 0;
                                let totalWorkability = 0;

                                if (isOverall) {
                                    const overallNotCalled = totals?.notCalled || 0;
                                    const lostKey = currentData.categories.find(k => k.toLowerCase().includes('lost'));
                                    const lostNotCalled = lostKey ? (currentData.categoryTotals[lostKey]?.notCalled || 0) : 0;
                                    totalNotCalledOpenLeads = overallNotCalled - lostNotCalled;
                                    totalWorkability = totals?.leads ? Math.round((totals.called / totals.leads) * 100) : 0;
                                }

                                return (
                                    <React.Fragment key={i}>
                                        <td className="px-3 py-5 text-right border-r border-slate-800">{totals?.leads.toLocaleString()}</td>
                                        <td className="px-3 py-5 text-right border-r border-slate-800 text-emerald-400">{totals?.called.toLocaleString()}</td>
                                        <td className="px-3 py-5 text-right border-r border-slate-800 text-rose-400">{totals?.notCalled.toLocaleString()}</td>
                                        {isOverall && (
                                            <>
                                                <td className="px-3 py-5 text-right border-r border-slate-800 text-amber-400">{totalWorkability}%</td>
                                                <td className="px-3 py-5 text-right border-r border-slate-800 text-amber-500 bg-amber-500/10">
                                                    {totalNotCalledOpenLeads.toLocaleString()}
                                                </td>
                                            </>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                    </tr>
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};