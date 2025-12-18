import { GoogleGenAI, Type } from "@google/genai";
import { DataSet } from '../types';

const getAi = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API_KEY not found in environment variables");
    // Return a dummy object to prevent crash, but calls will fail gracefully
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

// 1. Chat Bot (Reasoning/Thinking)
export const sendChatMessage = async (
  history: { role: string; text: string }[],
  latestMessage: string,
  contextData: DataSet[],
  useThinking: boolean = false
) => {
  const ai = getAi();
  if (!ai) throw new Error("API Key missing");

  // Summarize context to save tokens, but keep essential info
  const contextSummary = contextData.map(ds => {
    // Top 10 rows summary
    const topRows = ds.rows.slice(0, 10).map(r => 
      `${r.tlName} (${r.lcName || 'N/A'}): ${r.totalLeads} leads, ${r.totalCalled} called`
    ).join('\n');
    
    // Categories summary
    const catSummary = ds.categories.map(cat => 
        `- ${cat}: ${ds.categoryTotals[cat]?.leads || 0} leads`
    ).join('\n');

    return `
    Dataset: ${ds.name}
    Overall Total Leads: ${ds.totals.leads}
    Overall Called: ${ds.totals.called}
    
    Category Breakdown:
    ${catSummary}

    Top 10 Individual Rows Data:
    ${topRows}
    ... (more rows exist)
    `;
  }).join('\n\n');

  const systemInstruction = `
    You are an AI analyst for a Lead Workability Dashboard.
    You have access to 3 datasets: LC Wise, Non LC Wise, and TL Wise.
    
    Current Data Context:
    ${contextSummary}

    Answer the user's questions based on this data. Be concise, professional, and insightful.
    If the user asks for specific category details (like "Fresh Leads 3 Days" or "Fresh DNP"), use the Category Breakdown provided.
    Format your response with Markdown.
  `;

  const model = useThinking ? 'gemini-3-pro-preview' : 'gemini-3-flash-preview';
  const config: any = {
    systemInstruction,
  };

  if (useThinking) {
    config.thinkingConfig = { thinkingBudget: 32768 }; // Max for pro
  }

  // Gemini SDK chat history format map
  const contents = [
    ...history.map(h => ({
      role: h.role,
      parts: [{ text: h.text }]
    })),
    {
      role: 'user',
      parts: [{ text: latestMessage }]
    }
  ];

  try {
    const response = await ai.models.generateContent({
      model,
      contents,
      config
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Chat Error:", error);
    throw error;
  }
};

// 2. Fast Analysis (Flash Lite)
export const getQuickAnalysis = async (dataset: DataSet) => {
  const ai = getAi();
  if (!ai) throw new Error("API Key missing");

  // Include category details in prompt
  const catDetails = dataset.categories.map(cat => 
    `${cat}: ${dataset.categoryTotals[cat]?.leads || 0} leads`
  ).join(', ');

  const prompt = `
    Analyze this dataset: ${dataset.name}.
    Overall Leads: ${dataset.totals.leads}.
    Overall Called: ${dataset.totals.called}.
    
    Category Breakdown: ${catDetails}
    
    Identify the single biggest bottleneck (e.g., high accumulation in Fresh Leads or DNP) and one positive highlight.
    Keep it under 3 sentences. use gemini-flash-lite-latest model.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Quick Analysis Error:", error);
    return "Could not generate analysis at this time.";
  }
};

// 3. Image Editing (Flash Image)
export const editImage = async (base64Image: string, prompt: string) => {
  const ai = getAi();
  if (!ai) throw new Error("API Key missing");

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png', // Assuming PNG for canvas exports usually
              data: base64Image
            }
          },
          { text: prompt }
        ]
      }
    });

    // Extract image from response
    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
                return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            }
        }
    }
    return null;
  } catch (error) {
    console.error("Gemini Image Edit Error:", error);
    throw error;
  }
};