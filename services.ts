
import { GoogleGenAI } from "@google/genai";
import { DataRow, DataSet, CategoryMetrics, SheetType, SHEET_URLS } from './config';

const parseCSVLine = (line: string): string[] => {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
      else { inQuotes = !inQuotes; }
    } else if (char === ',' && !inQuotes) { result.push(current); current = ''; }
    else { current += char; }
  }
  result.push(current);
  return result.map(val => {
    let clean = val.trim();
    if (clean.startsWith('"') && clean.endsWith('"')) clean = clean.substring(1, clean.length - 1);
    return clean;
  });
};

const parseNum = (val: string): number => {
  if (!val) return 0;
  const clean = val.replace(/,/g, '').trim();
  const num = parseFloat(clean);
  return isNaN(num) ? 0 : num;
};

export const parseComplexCSV = (csvText: string, datasetName: string): DataSet => {
  const lines = csvText.split('\n').filter(l => l.trim());
  if (lines.length < 3) return { name: datasetName, lastUpdated: new Date(), rows: [], totals: { leads: 0, called: 0, notCalled: 0 }, categories: [], categoryTotals: {} };

  // 1. Identify Header & Category Rows
  let headerRowIndex = -1;
  for (let i = 0; i < Math.min(lines.length, 30); i++) {
    const lower = lines[i].toLowerCase();
    if (lower.includes("leads") && (lower.includes("called") || lower.includes("not called"))) { 
      headerRowIndex = i; 
      break; 
    }
  }
  if (headerRowIndex === -1) headerRowIndex = 0;

  const headers = parseCSVLine(lines[headerRowIndex]);
  const categoryRowIndex = Math.max(0, headerRowIndex - 1);
  const totalsRowIndex = Math.max(0, headerRowIndex - 1); // Often the totals are in the same line or above categories in some exports
  
  // Actually, in the screenshot, the totals are in the row BETWEEN the category names and the "Leads/Called" labels
  // But CSVs often merge these. Let's look for a row that looks like it has high numbers.
  let grandTotalsLine = parseCSVLine(lines[Math.max(0, headerRowIndex - 1)]);
  let categoriesLine = parseCSVLine(lines[Math.max(0, headerRowIndex - 2)]);

  // Detect Column Indexes for Names
  let tlNameIndex = headers.findIndex(h => h.toLowerCase().includes('tl name') || h.toLowerCase().includes('manager'));
  let lcNameIndex = headers.findIndex(h => h.toLowerCase().includes('lc name') || h.toLowerCase().includes('university') || h.toLowerCase().includes('rep name'));

  const mappings: any[] = [];
  for (let i = 0; i < headers.length; i++) {
    const h = headers[i].toLowerCase().trim();
    if (h.includes('leads') && i + 2 < headers.length) {
      let catName = "";
      // Look back for the merged cell label
      for (let j = 0; j <= 4; j++) {
        const idx = i - j;
        if (idx < 0) break;
        if (categoriesLine[idx] && categoriesLine[idx].trim()) {
          catName = categoriesLine[idx].trim();
          break;
        }
      }
      if (!catName) catName = `Stage ${mappings.length + 1}`;
      
      mappings.push({ 
        categoryName: catName, 
        leadsIdx: i, 
        calledIdx: i + 1, 
        notCalledIdx: i + 2 
      });
    }
  }

  const rows: DataRow[] = [];
  const categoryTotals: CategoryMetrics = {};
  const categoryNames = mappings.map(m => m.categoryName);
  categoryNames.forEach(c => categoryTotals[c] = { leads: 0, called: 0, notCalled: 0 });

  let grandLeads = 0, grandCalled = 0, grandNotCalled = 0;

  for (let i = headerRowIndex + 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.length < 3) continue;
    
    const firstCol = cols[0]?.toLowerCase() || "";
    if (firstCol.includes("grand total") || firstCol.includes("regards")) break;

    const tlName = tlNameIndex !== -1 ? (cols[tlNameIndex]?.trim() || "") : "";
    const lcName = lcNameIndex !== -1 ? (cols[lcNameIndex]?.trim() || "") : "";
    
    if (!tlName && !lcName) continue;
    if (/\d{1,2}[\/\-]\d{1,2}/.test(tlName)) continue; // Skip dates

    const rowMetrics: CategoryMetrics = {};
    let rowL = 0, rowC = 0, rowNC = 0;
    let primaryMapping = mappings.find(m => m.categoryName.toLowerCase().includes('overall')) || mappings[0];

    mappings.forEach(map => {
      const l = parseNum(cols[map.leadsIdx]);
      const c = parseNum(cols[map.calledIdx]);
      const nc = parseNum(cols[map.notCalledIdx]);
      
      rowMetrics[map.categoryName] = { leads: l, called: c, notCalled: nc };
      categoryTotals[map.categoryName].leads += l;
      categoryTotals[map.categoryName].called += c;
      categoryTotals[map.categoryName].notCalled += nc;

      if (map === primaryMapping) { rowL = l; rowC = c; rowNC = nc; }
    });

    if (rowL > 0 || rowC > 0 || rowNC > 0) {
      rows.push({ 
        id: `${tlName}-${lcName}-${i}`, 
        tlName: tlName || "Team", 
        lcName: lcName || undefined, 
        metrics: rowMetrics, 
        totalLeads: rowL, 
        totalCalled: rowC, 
        totalNotCalled: rowNC 
      });
      grandLeads += rowL; grandCalled += rowC; grandNotCalled += rowNC;
    }
  }

  return { 
    name: datasetName, 
    lastUpdated: new Date(), 
    rows, 
    totals: { leads: grandLeads, called: grandCalled, notCalled: grandNotCalled }, 
    categories: categoryNames, 
    categoryTotals 
  };
};

export const fetchAllData = async (): Promise<Record<SheetType, DataSet>> => {
  const [lc, nlc, tl] = await Promise.all([
    fetch(SHEET_URLS.LC_WISE).then(r => r.text()),
    fetch(SHEET_URLS.NON_LC_WISE).then(r => r.text()),
    fetch(SHEET_URLS.TL_WISE).then(r => r.text())
  ]);
  return {
    LC_WISE: parseComplexCSV(lc, 'Lead Workability LC Wise'),
    NON_LC_WISE: parseComplexCSV(nlc, 'Lead Workability Non LC Wise'),
    TL_WISE: parseComplexCSV(tl, 'Lead Workability TL Wise')
  };
};

export const sendChatMessage = async (history: any[], msg: string, data: DataSet[], useThinking: boolean) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const response = await ai.models.generateContent({
    model: useThinking ? 'gemini-3-pro-preview' : 'gemini-3-flash-preview',
    contents: [...history.map(h => ({ role: h.role, parts: [{ text: h.text }] })), { role: 'user', parts: [{ text: msg }] }],
    config: { systemInstruction: "Lead Analyst Bot. Answer based on current sheet data.", thinkingConfig: useThinking ? { thinkingBudget: 32768 } : undefined }
  });
  return response.text;
};

export const getQuickAnalysis = async (ds: DataSet) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const res = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `Analyze: ${ds.totals.leads} leads, ${ds.totals.called} called. 1 win, 1 bottleneck in 2 sentences.`
  });
  return res.text;
};

export const editImage = async (base64: string, prompt: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const res = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: { parts: [{ inlineData: { mimeType: 'image/png', data: base64 } }, { text: prompt }] }
  });
  const part = res.candidates?.[0]?.content?.parts.find(p => p.inlineData);
  return part ? `data:image/png;base64,${part.inlineData.data}` : null;
};
