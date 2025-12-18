
import React, { useState, useRef, useEffect } from 'react';
import { DataSet, ChatMessage, COLORS } from './config';
import { sendChatMessage, editImage } from './services';

export const StatsCard = ({ title, value, subValue, icon, color = "text-white" }: any) => (
  <div className="bg-slate-850 border border-slate-700 rounded-xl p-6 shadow-lg hover:shadow-indigo-500/10 transition-all">
    <div className="flex justify-between items-start">
      <div>
        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">{title}</p>
        <h3 className={`text-3xl font-bold mt-2 ${color}`}>{value}</h3>
        {subValue && <p className="text-slate-500 text-xs mt-1">{subValue}</p>}
      </div>
      {icon && <div className="p-3 bg-slate-800 rounded-lg text-slate-300 shadow-inner">{icon}</div>}
    </div>
  </div>
);

export const GeminiChat = ({ data }: { data: DataSet[] }) => {
  const [msgs, setMsgs] = useState<ChatMessage[]>([{ id: '1', role: 'model', text: "Hello! I'm your Gemini AI analyst. I can deep-dive into the live workability data. How can I help?", timestamp: new Date() }]);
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
      setMsgs(prev => [...prev, { id: Date.now().toString(), role: 'model', text: res || "I couldn't generate a response.", timestamp: new Date(), isThinking: pro }]);
    } catch(e) {
      setMsgs(prev => [...prev, { id: 'err', role: 'model', text: "Connection error. Please check your API key.", timestamp: new Date() }]);
    } finally { setLoading(false); }
  };

  return (
    <div className="flex flex-col h-[650px] bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      <div className="p-5 bg-slate-800 border-b border-slate-700 flex justify-between items-center">
        <div className="flex items-center gap-3">
            <span className="material-icons text-indigo-400">psychology</span>
            <h2 className="font-bold text-white tracking-tight">AI Data Analyst</h2>
        </div>
        <button onClick={() => setPro(!pro)} className={`text-[10px] font-bold px-4 py-1.5 rounded-full border transition-all ${pro?'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-500/30':'text-slate-500 border-slate-700'}`}>
            {pro ? 'GEMINI 3 PRO (THINKING)' : 'GEMINI 3 FLASH (SPEED)'}
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-900/50">
        {msgs.map(m => (
          <div key={m.id} className={`flex ${m.role==='user'?'justify-end':'justify-start'}`}>
            <div className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed ${m.role==='user'?'bg-indigo-600 text-white shadow-lg':'bg-slate-850 text-slate-200 border border-slate-700 shadow-sm'}`}>
              <div className="whitespace-pre-wrap markdown">{m.text}</div>
              <div className="text-[9px] opacity-40 mt-2 text-right">{m.timestamp.toLocaleTimeString()}</div>
            </div>
          </div>
        ))}
        {loading && <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold animate-pulse"><span className="material-icons text-sm">auto_awesome</span> Analyzing datasets...</div>}
        <div ref={endRef}/>
      </div>
      <div className="p-5 bg-slate-800 border-t border-slate-700 flex gap-3">
        <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-5 py-3 text-sm text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="Ask about TL performance, bottleneck stages..."/>
        <button onClick={send} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-lg shadow-indigo-600/20 active:scale-95 transition-all">SEND</button>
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
    <div className="bg-slate-900 p-8 rounded-2xl border border-slate-800 space-y-8 shadow-2xl">
      <div className="flex items-center gap-4">
          <div className="p-3 bg-pink-500/10 rounded-xl border border-pink-500/20"><span className="material-icons text-pink-500 text-3xl">palette</span></div>
          <div>
              <h2 className="text-2xl font-black text-white tracking-tight">Creative Studio</h2>
              <p className="text-slate-400 text-sm font-medium">Use Gemini 2.5 Flash Image to transform dashboard captures.</p>
          </div>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div onClick={()=>fileRef.current.click()} className="group relative border-2 border-dashed border-slate-700 hover:border-pink-500 rounded-2xl min-h-[300px] flex flex-col items-center justify-center cursor-pointer overflow-hidden bg-slate-950 transition-all">
            {img ? <img src={img} className="max-h-full w-full object-contain"/> : (
                <div className="text-center p-8 group-hover:scale-110 transition-transform">
                    <span className="material-icons text-5xl text-slate-700 mb-4 group-hover:text-pink-500">cloud_upload</span>
                    <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Upload Screenshot</p>
                </div>
            )}
            <input type="file" ref={fileRef} className="hidden" onChange={e => {const f = e.target.files?.[0]; if(f){const r=new FileReader(); r.onload=()=>setImg(r.result as string); r.readAsDataURL(f);}}}/>
          </div>
          <div className="space-y-2">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Transformation Instruction</p>
              <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-5 py-4 text-sm focus:ring-2 focus:ring-pink-500 outline-none transition-all h-32 resize-none" placeholder="e.g. 'Turn this into a futuristic cyberpunk UI with glowing holograms'"/>
          </div>
          <button onClick={handleEdit} disabled={loading||!img} className="w-full bg-gradient-to-r from-pink-600 to-purple-600 py-4 rounded-xl font-black text-white shadow-xl shadow-pink-600/20 hover:scale-[1.02] active:scale-95 disabled:opacity-50 transition-all">{loading ? 'AI IS PAINTING...' : 'GENERATE ART'}</button>
        </div>
        <div className="border border-slate-800 rounded-2xl min-h-[400px] bg-slate-950 flex flex-col items-center justify-center overflow-hidden relative group">
          {res ? (
              <>
                <img src={res} className="max-h-full object-contain shadow-2xl"/>
                <a href={res} download="creative_report.png" className="absolute bottom-6 right-6 bg-white text-black px-6 py-3 rounded-full font-bold text-sm shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity">DOWNLOAD PNG</a>
              </>
          ) : (
              <div className="text-center p-12">
                  <span className="material-icons text-6xl text-slate-850 mb-4">image</span>
                  <p className="text-slate-700 font-bold">Generative preview will appear here</p>
              </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const Layout = ({ children, view, setView }: any) => (
  <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col lg:flex-row font-sans">
    <aside className="w-full lg:w-72 bg-slate-900 border-r border-slate-800 flex flex-col p-6 space-y-8 lg:h-screen lg:sticky lg:top-0">
      <div className="flex items-center gap-3 p-2 bg-slate-850 rounded-2xl shadow-inner">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center font-black text-xl shadow-lg shadow-indigo-600/40">L</div>
          <h1 className="text-xl font-black tracking-tighter">LEADSIGHT <span className="text-indigo-500">AI</span></h1>
      </div>
      <nav className="flex-1 space-y-3">
        {[
            { id: 'dashboard', label: 'DASHBOARD', icon: 'grid_view' },
            { id: 'chat', label: 'AI ANALYST', icon: 'auto_awesome' },
            { id: 'creative', label: 'CREATIVE', icon: 'palette' }
        ].map(v => (
          <button key={v.id} onClick={() => setView(v.id as any)} className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-bold text-sm transition-all group ${view===v.id?'bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 scale-105':'text-slate-500 hover:text-white hover:bg-slate-800'}`}>
            <span className={`material-icons text-xl ${view===v.id?'text-white':'group-hover:text-indigo-400'}`}>{v.icon}</span> {v.label}
          </button>
        ))}
      </nav>
      <div className="p-4 bg-slate-950/50 rounded-2xl border border-slate-800 text-[10px] text-slate-600 font-bold uppercase tracking-widest leading-relaxed">
          Proprietary Intelligence Engine<br/>Powered by Google Gemini 3
      </div>
    </aside>
    <main className="flex-1 p-6 lg:p-12 overflow-y-auto">{children}</main>
  </div>
);
