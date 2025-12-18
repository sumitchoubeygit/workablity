import React, { useState, useRef } from 'react';
import { editImage } from '../services/geminiService';

export const ImageGen: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setGeneratedImage(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEdit = async () => {
    if (!selectedImage || !prompt) return;
    setIsProcessing(true);
    try {
        // Strip the data:image/png;base64, prefix for the API
        const base64Data = selectedImage.split(',')[1];
        const result = await editImage(base64Data, prompt);
        if (result) {
            setGeneratedImage(result);
        }
    } catch (e) {
        alert("Failed to generate image. Please try again.");
    } finally {
        setIsProcessing(false);
    }
  };

  return (
    <div className="bg-slate-850 rounded-xl border border-slate-700 p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-pink-500/20 rounded-lg">
                <svg className="w-6 h-6 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            </div>
            <div>
                <h2 className="text-xl font-bold text-white">Nano Banana Creative Studio</h2>
                <p className="text-slate-400 text-sm">Edit dashboards or images with Gemini 2.5 Flash Image</p>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Input Section */}
            <div className="space-y-4">
                <div 
                    className="border-2 border-dashed border-slate-600 rounded-xl p-8 flex flex-col items-center justify-center min-h-[300px] cursor-pointer hover:border-indigo-500 transition-colors bg-slate-900/50"
                    onClick={() => fileInputRef.current?.click()}
                >
                    {selectedImage ? (
                        <img src={selectedImage} alt="Original" className="max-h-[300px] object-contain rounded-lg" />
                    ) : (
                        <div className="text-center">
                            <p className="text-slate-400 mb-2">Click to upload an image</p>
                            <span className="text-xs text-slate-500">Supports PNG, JPG</span>
                        </div>
                    )}
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleFileChange} 
                    />
                </div>
                
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-300">Magic Prompt</label>
                    <div className="flex gap-2">
                        <input 
                            type="text" 
                            className="flex-1 bg-slate-900 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-pink-500 focus:border-transparent outline-none"
                            placeholder="e.g., 'Make it look like a cyberpunk hologram' or 'Add a cat'"
                            value={prompt}
                            onChange={e => setPrompt(e.target.value)}
                        />
                        <button 
                            onClick={handleEdit}
                            disabled={!selectedImage || !prompt || isProcessing}
                            className={`px-6 py-2 rounded-lg font-bold text-white transition-all ${
                                !selectedImage || !prompt || isProcessing 
                                ? 'bg-slate-700 cursor-not-allowed' 
                                : 'bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 shadow-lg shadow-pink-500/20'
                            }`}
                        >
                            {isProcessing ? 'Magic...' : 'Generate'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Output Section */}
            <div className="border border-slate-700 rounded-xl p-4 bg-slate-900 flex items-center justify-center min-h-[300px] relative overflow-hidden">
                {generatedImage ? (
                    <div className="relative group w-full h-full flex items-center justify-center">
                         <img src={generatedImage} alt="Generated" className="max-h-[400px] object-contain rounded-lg shadow-2xl" />
                         <a 
                           href={generatedImage} 
                           download="nano_banana_edit.png"
                           className="absolute bottom-4 right-4 bg-white text-black px-4 py-2 rounded-full font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            Download
                         </a>
                    </div>
                ) : (
                    <div className="text-center text-slate-500">
                        {isProcessing ? (
                             <div className="flex flex-col items-center">
                                <div className="w-12 h-12 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                                <p>Nano Banana is working...</p>
                             </div>
                        ) : (
                            <p>Generative result will appear here</p>
                        )}
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};
