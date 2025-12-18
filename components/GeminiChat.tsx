import React, { useState, useRef, useEffect } from 'react';
import { sendChatMessage } from '../services/geminiService';
import { DataSet, ChatMessage } from '../types';

interface GeminiChatProps {
  dataContext: DataSet[];
}

export const GeminiChat: React.FC<GeminiChatProps> = ({ dataContext }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init',
      role: 'model',
      text: "Hello! I'm your Gemini AI analyst. I have access to the live dashboard data. Ask me anything about team performance or lead status.",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      // Map ChatMessage to history format for service
      const history = messages.map(m => ({ role: m.role, text: m.text }));
      
      const responseText = await sendChatMessage(history, userMsg.text, dataContext, isThinking);
      
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText || "I couldn't generate a response.",
        timestamp: new Date(),
        isThinking
      };
      
      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: "Sorry, I encountered an error connecting to Gemini.",
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[600px] bg-slate-900 border border-slate-700 rounded-xl overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="material-icons text-indigo-400">psychology</span> {/* Placeholder for icon */}
          <h2 className="font-semibold text-white">Gemini Analyst</h2>
        </div>
        <div className="flex items-center gap-2">
           <label className="flex items-center cursor-pointer">
            <span className="mr-2 text-xs text-slate-400 uppercase font-bold tracking-wider">
              {isThinking ? 'Thinking Mode (Pro)' : 'Fast Mode (Flash)'}
            </span>
            <div className="relative">
              <input type="checkbox" className="sr-only" checked={isThinking} onChange={() => setIsThinking(!isThinking)} />
              <div className={`block w-10 h-6 rounded-full transition-colors ${isThinking ? 'bg-indigo-600' : 'bg-slate-600'}`}></div>
              <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${isThinking ? 'transform translate-x-4' : ''}`}></div>
            </div>
          </label>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-900/50">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl p-4 ${
              msg.role === 'user' 
                ? 'bg-indigo-600 text-white rounded-br-none' 
                : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700'
            }`}>
              {msg.role === 'model' && msg.isThinking && (
                 <div className="mb-2 text-xs text-indigo-300 flex items-center gap-1">
                   <span className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></span>
                   Thought deeply
                 </div>
              )}
              <div className="markdown prose prose-invert text-sm leading-relaxed whitespace-pre-wrap">
                {msg.text}
              </div>
              <span className="text-[10px] opacity-50 block mt-2 text-right">
                {msg.timestamp.toLocaleTimeString()}
              </span>
            </div>
          </div>
        ))}
        {isLoading && (
           <div className="flex justify-start">
             <div className="bg-slate-800 p-4 rounded-2xl rounded-bl-none flex items-center gap-2">
               <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></div>
               <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-75"></div>
               <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-150"></div>
             </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-slate-800 border-t border-slate-700">
        <div className="flex gap-2">
          <input
            type="text"
            className="flex-1 bg-slate-900 text-white border border-slate-600 rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500 transition-colors"
            placeholder="Ask about leads, Tl performance, etc..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={isLoading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};
