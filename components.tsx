
import React, { useState, useRef, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { DataSet, SheetType, COLORS, ChatMessage } from './config';
import { getQuickAnalysis, sendChatMessage, editImage } from './services';

export const StatsCard = ({ title, value, subValue, icon, color = "text-white" }: any) => (
  <div className="bg-slate-850 border border-slate-700 rounded-xl p-6 shadow-lg">
    <div className="flex justify-between items-start">
      <div>
        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">{title}</p>
        <h3 className={`text-3xl font-bold mt-2 ${color}`}>{value}</h3>
        {subValue && <p className="text-slate-500 text-xs mt-1">{subValue}</p>}
      </div>
      {icon && <div className="p-3 bg-slate-800 rounded-lg text-slate-300">{icon}</div>}
    </div>
  </div>
);

export const Dashboard = ({ data, lastUpdated, onRefresh }: { data: Record<SheetType, DataSet>, lastUpdated: Date, onRefresh: () => void }) => {
  const [tab, setTab] = useState<SheetType>('LC_WISE');
  const [analysis, setAnalysis] = useState('');
  const [loading, setLoading] = useState(false);
  const cur = data[tab];
  const top = [...cur.rows].sort((a,b) => b.totalLeads - a.totalLeads).slice(0,10);
  const pie = [{ name: 'Called', value: cur.totals.called }, { name: 'Not Called', value: cur.totals.notCalled }];

  const runAnalysis = async () => { setLoading(true); setAnalysis(await getQuickAnalysis(cur)); setLoading(false); };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-slate-900/50 p-2 rounded-xl border border-slate-800">
        <div className="flex gap-2">
          {(['LC_WISE', 'TL_WISE', 'NON_LC_WISE'] as SheetType[]).map(t => (
            <button key={t} onClick={() => {setTab(t); setAnalysis('');}} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${tab===t?'bg-indigo-600 text-white shadow-lg':'text-slate-400 hover:bg-slate-800'}`}>{t.replace('_',' ')}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 px-3 text-emerald-400 text-xs font-mono">
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"/> {lastUpdated.toLocaleTimeString()}
          <button onClick={onRefresh} className="ml-2 text-slate-400 hover:text-white"><span className="material-icons text-sm">refresh</span></button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatsCard title="Total Leads" value={cur.totals.leads.toLocaleString()} />
        <StatsCard title="Workability" value={`${Math.round((cur.totals.called/cur.totals.leads)*100)}%`} color="text-emerald-400" />
        <StatsCard title="Not Called" value={cur.totals.notCalled.toLocaleString()} color="text-rose-400" />
        <StatsCard title="Avg Load" value={Math.round(cur.totals.leads/cur.rows.length)} color="text-indigo-400" />
      </div>

      <div className="bg-slate-900 border border-indigo-500/30 rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="material-icons text-indigo-400 text-3xl">bolt</span>
          <div>
            <h4 className="font-bold text-white">AI Executive Insights</h4>
            <p className="text-slate-400 text-sm">{analysis || "Ready to scan for bottlenecks..."}</p>
          </div>
        </div>
        {!analysis && <button onClick={runAnalysis} disabled={loading} className="bg-white text-indigo-950 px-6 py-2 rounded-lg font-bold text-sm hover:bg-indigo-50">{loading ? 'Thinking...' : 'Analyze Now'}</button>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 h-80">
          <h5 className="text-white font-bold mb-4">Top Volume Distribution</h5>
          <ResponsiveContainer><BarChart data={top} layout="vertical"><XAxis type="number" hide/><YAxis type="category" dataKey={tab==='TL_WISE'?'tlName':'lcName'} width={80} tick={{fontSize:10, fill:'#64748b'}}/><Tooltip contentStyle={{backgroundColor:'#0f172a', border:'none'}}/><Bar dataKey="totalCalled" stackId="a" fill={COLORS.success}/><Bar dataKey="totalNotCalled" stackId="a" fill={COLORS.error}/></BarChart></ResponsiveContainer>
        </div>
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 h-80">
          <h5 className="text-white font-bold mb-4">Overall Workability Ratio</h5>
          <ResponsiveContainer><PieChart><Pie data={pie} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" stroke="none"><Cell fill={COLORS.success}/><Cell fill={COLORS.error}/></Pie><Tooltip/></PieChart></ResponsiveContainer>
          <div className="text-center text-xs text-slate-500 uppercase tracking-widest mt-2">Called vs Not Called</div>
        </div>
      </div>
    </div>
  );
};

export const GeminiChat = ({ data }: { data: DataSet[] }) => {
  const [msgs, setMsgs] = useState<ChatMessage[]>([{ id: '1', role: 'model', text: "Ready to analyze the live leads data. What's on your mind?", timestamp: new Date() }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [pro, setPro] = useState(false);
  const endRef = useRef<any>(null);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), [msgs]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: new Date() };
    setMsgs(prev => [...prev, userMsg]); setInput(''); setLoading(true);
    try {
      const res = await sendChatMessage(msgs, userMsg.text, data, pro);
      setMsgs(prev => [...prev, { id: Date.now().toString(), role: 'model', text: res || "No response.", timestamp: new Date(), isThinking: pro }]);
    } finally { setLoading(false); }
  };

  return (
    <div className="flex flex-col h-[600px] bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
      <div className="p-4 bg-slate-800 border-b border-slate-700 flex justify-between items-center">
        <h2 className="font-bold flex items-center gap-2"><span className="material-icons text-indigo-400">auto_awesome</span> AI Analyst</h2>
        <button onClick={() => setPro(!pro)} className={`text-[10px] font-bold px-3 py-1 rounded-full border transition-all ${pro?'bg-indigo-500 border-indigo-400 text-white':'text-slate-500 border-slate-700'}`}>{pro ? 'PRO MODE' : 'FLASH MODE'}</button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {msgs.map(m => (
          <div key={m.id} className={`flex ${m.role==='user'?'justify-end':'justify-start'}`}>
            <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${m.role==='user'?'bg-indigo-600 text-white':'bg-slate-800 text-slate-200 border border-slate-700'}`}>
              <div className="whitespace-pre-wrap">{m.text}</div>
            </div>
          </div>
        ))}
        {loading && <div className="animate-pulse text-indigo-400 text-xs">Gemini is thinking...</div>}
        <div ref={endRef}/>
      </div>
      <div className="p-4 bg-slate-800 border-t border-slate-700 flex gap-2">
        <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm outline-none focus:border-indigo-500" placeholder="Ask about team performance..."/>
        <button onClick={send} className="bg-indigo-600 px-4 py-2 rounded-lg font-bold text-sm">SEND</button>
      </div>
    </div>
  );
};

export const ImageGen = () => {
  const [img, setImg] = useState<string|null>(null);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<string|null>(null);
  const fileRef = useRef<any>(null);

  const handleEdit = async () => {
    if (!img || !prompt) return; setLoading(true);
    const edited = await editImage(img.split(',')[1], prompt);
    setRes(edited); setLoading(false);
  };

  return (
    <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 space-y-6">
      <div className="flex items-center gap-3"><span className="material-icons text-pink-500">brush</span><h2 className="text-xl font-bold">Creative Studio</h2></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div onClick={()=>fileRef.current.click()} className="border-2 border-dashed border-slate-700 rounded-xl h-64 flex items-center justify-center cursor-pointer overflow-hidden bg-slate-950">
            {img ? <img src={img} className="max-h-full object-contain"/> : <span className="text-slate-500">Upload Dashboard Screenshot</span>}
            <input type="file" ref={fileRef} className="hidden" onChange={e => {const f = e.target.files?.[0]; if(f){const r=new FileReader(); r.onload=()=>setImg(r.result as string); r.readAsDataURL(f);}}}/>
          </div>
          <input value={prompt} onChange={e=>setPrompt(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 text-sm" placeholder="e.g. 'Turn into a neon futuristic report'"/>
          <button onClick={handleEdit} disabled={loading||!img} className="w-full bg-pink-600 py-3 rounded-lg font-bold shadow-lg shadow-pink-600/20">{loading?'Magic in progress...':'Generate Visual'}</button>
        </div>
        <div className="border border-slate-800 rounded-xl h-96 bg-slate-950 flex items-center justify-center overflow-hidden">
          {res ? <img src={res} className="max-h-full object-contain"/> : <span className="text-slate-700">AI result will appear here</span>}
        </div>
      </div>
    </div>
  );
};

export const Layout = ({ children, view, setView }: any) => (
  <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col md:flex-row font-sans">
    <aside className="w-full md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col p-4 space-y-6">
      <div className="flex items-center gap-2 p-2"><div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center font-bold">L</div><h1 className="text-xl font-black">LEADSIGHT</h1></div>
      <nav className="space-y-2">
        {['dashboard','chat','creative'].map(v => (
          <button key={v} onClick={() => setView(v)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${view===v?'bg-indigo-600 text-white shadow-lg':'text-slate-500 hover:text-white hover:bg-slate-800'}`}>
            <span className="material-icons text-sm">{v==='dashboard'?'grid_view':v==='chat'?'forum':'palette'}</span> {v.toUpperCase()}
          </button>
        ))}
      </nav>
      <div className="mt-auto p-4 text-[10px] text-slate-600 font-bold border-t border-slate-800">LEADSIGHT AI DASHBOARD V2.5</div>
    </aside>
    <main className="flex-1 p-6 md:p-10 overflow-y-auto">{children}</main>
  </div>
);
