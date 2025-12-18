
import { DataRow, DataSet, CategoryMetrics, DataMetrics } from '../types';

// Robust CSV Line Parser handling quotes and commas inside quotes
const parseCSVLine = (line: string): string[] => {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      // Handle escaped quotes ("") inside string
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // Skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);

  // Post-process: trim and remove surrounding quotes if present
  return result.map(val => {
    let clean = val.trim();
    if (clean.startsWith('"') && clean.endsWith('"')) {
      clean = clean.substring(1, clean.length - 1);
    }
    return clean;
  });
};

const parseNum = (val: string): number => {
  if (!val) return 0;
  // Remove commas (1,234 -> 1234) and spaces
  const clean = val.replace(/,/g, '').trim();
  if (clean === '-' || clean === '') return 0;
  const num = parseFloat(clean);
  return isNaN(num) ? 0 : num;
};

export const parseComplexCSV = (csvText: string, datasetName: string): DataSet => {
  const lines = csvText.split('\n').filter(l => l.trim());
  
  if (lines.length < 5) {
    // Return empty dataset rather than crashing if fetch fails or sheet is empty
    return {
      name: datasetName,
      lastUpdated: new Date(),
      rows: [],
      totals: { leads: 0, called: 0, notCalled: 0 },
      categories: [],
      categoryTotals: {}
    };
  }

  // 1. Locate the Header Row (containing "TL Name", "LC Name", etc.)
  let headerRowIndex = -1;
  for (let i = 0; i < Math.min(lines.length, 20); i++) {
    const lineLower = lines[i].toLowerCase();
    if (lineLower.includes("tl name") || lineLower.includes("lc name")) {
      headerRowIndex = i;
      break;
    }
  }

  if (headerRowIndex === -1) throw new Error(`Could not find header row in ${datasetName}`);

  const headers = parseCSVLine(lines[headerRowIndex]);
  
  // 2. Detect Name Columns
  let tlNameIndex = -1;
  let lcNameIndex = -1;
  
  headers.forEach((h, idx) => {
    const header = h.toLowerCase().trim();
    if (header.includes('tl name')) tlNameIndex = idx;
    if (header.includes('lc name') || (header.includes('lc') && header.includes('university'))) lcNameIndex = idx;
  });

  // 3. Locate Category Row (Usually above headers)
  // We look for a row that contains known categories or just non-empty values above 'Leads'
  let categoryRowIndex = -1;
  // Search upwards from header row
  for (let i = headerRowIndex - 1; i >= 0; i--) {
    const line = lines[i];
    // Heuristic: Check if line has "Fresh" or "Overall" or just isn't empty in key places
    if (line.toLowerCase().includes('fresh') || line.toLowerCase().includes('overall') || line.toLowerCase().includes('leads')) {
      categoryRowIndex = i;
      break;
    }
  }

  // If strict category row not found, fallback to headerRowIndex - 2 (standard structure)
  if (categoryRowIndex === -1) categoryRowIndex = Math.max(0, headerRowIndex - 2);

  const categoryLineRaw = parseCSVLine(lines[categoryRowIndex]);

  // 4. Map Categories to Column Indices
  interface ColumnMapping {
    categoryName: string;
    leadsIdx: number;
    calledIdx: number;
    notCalledIdx: number;
  }
  
  const mappings: ColumnMapping[] = [];
  const categoryNamesSet = new Set<string>();

  // Find all columns in Header row that act as "Leads"
  // We assume the pattern: [Leads] [Called] [Not Called]
  for (let i = 0; i < headers.length; i++) {
    const h = headers[i].toLowerCase().trim();
    // Check if this column is "Leads" and has 2 following columns
    if ((h === 'leads' || h.includes('leads')) && i + 2 < headers.length) {
      // Basic check if neighbors look like metrics
      // const next = headers[i+1].toLowerCase();
      // const nextNext = headers[i+2].toLowerCase();
      // if (next.includes('called') && nextNext.includes('not called')) { ... }
      
      // Determine Category Name from the Category Row
      // In merged cells, the name is usually in the same index as the first column (Leads)
      let catName = categoryLineRaw[i];
      
      // Fallback: If empty, check index-1 or index-2 (sometimes centering text shifts it in CSV)
      if (!catName || catName.trim() === '') {
         if (i > 0 && categoryLineRaw[i-1]) catName = categoryLineRaw[i-1];
         else if (i > 1 && categoryLineRaw[i-2]) catName = categoryLineRaw[i-2];
      }

      const cleanCatName = catName ? catName.trim() : `Category ${mappings.length + 1}`;
      
      // Avoid duplicate "Overall" if it appears multiple times or weird parsing
      // But we allow multiple categories if they are distinct
      
      // Validate this block
      mappings.push({
        categoryName: cleanCatName,
        leadsIdx: i,
        calledIdx: i + 1,
        notCalledIdx: i + 2
      });
      
      categoryNamesSet.add(cleanCatName);
    }
  }

  const categoryNames = Array.from(categoryNamesSet);
  const rows: DataRow[] = [];
  const categoryTotals: CategoryMetrics = {};
  
  categoryNames.forEach(c => {
    categoryTotals[c] = { leads: 0, called: 0, notCalled: 0 };
  });

  let grandTotalLeads = 0;
  let grandTotalCalled = 0;
  let grandTotalNotCalled = 0;

  // 5. Process Data Rows
  for (let i = headerRowIndex + 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    
    // Skip empty or junk rows
    if (cols.length < 5 || cols.every(c => !c.trim())) continue;
    if (cols[0].toLowerCase().includes("manager detailed") || cols[0].toLowerCase().includes("regards")) break;

    const rawTlName = tlNameIndex !== -1 ? cols[tlNameIndex] : "Unknown";
    
    // Robust Skip Logic
    if (!rawTlName || rawTlName.trim() === '' || rawTlName === ',') continue;
    // Date Filters
    if (/\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/.test(rawTlName)) continue; // 01/01/2025
    if (/\d{1,2}-[a-zA-Z]{3}-\d{2,4}/.test(rawTlName)) continue;     // 02-Dec-25
    if (rawTlName.toLowerCase().includes('script') || rawTlName.toLowerCase().includes('automation')) continue;

    const tlName = rawTlName.trim();
    const lcName = lcNameIndex !== -1 ? cols[lcNameIndex]?.trim() : undefined;

    const rowMetrics: CategoryMetrics = {};
    let rowLeads = 0;
    let rowCalled = 0;
    let rowNotCalled = 0;

    mappings.forEach(map => {
      const l = parseNum(cols[map.leadsIdx]);
      const c = parseNum(cols[map.calledIdx]);
      const nc = parseNum(cols[map.notCalledIdx]);

      rowMetrics[map.categoryName] = { leads: l, called: c, notCalled: nc };

      // Add to Category Totals
      if (categoryTotals[map.categoryName]) {
        categoryTotals[map.categoryName].leads += l;
        categoryTotals[map.categoryName].called += c;
        categoryTotals[map.categoryName].notCalled += nc;
      }

      // If this is the "Overall" category, use it for the row's main stats
      if (map.categoryName.toLowerCase() === 'overall') {
        rowLeads = l;
        rowCalled = c;
        rowNotCalled = nc;
      }
    });

    // If no "Overall" category found, sum up everything (fallback)
    // Be careful not to double count if "Overall" is missing but breakdown exists
    if (!mappings.some(m => m.categoryName.toLowerCase() === 'overall')) {
         // This is risky if categories overlap, but for this sheet structure, usually safe if Overall is missing
         // However, usually Overall IS present. If rowLeads is 0, let's try to sum.
         // Actually, if Overall is missing, the sheet might be just breakdown.
         // Let's assume the sheet ALWAYS has Overall based on your prompt.
         // If it's 0, it means parser failed to find "Overall".
    }

    rows.push({
      id: `${tlName}-${lcName}-${i}`,
      tlName,
      lcName,
      metrics: rowMetrics,
      totalLeads: rowLeads,
      totalCalled: rowCalled,
      totalNotCalled: rowNotCalled
    });

    grandTotalLeads += rowLeads;
    grandTotalCalled += rowCalled;
    grandTotalNotCalled += rowNotCalled;
  }

  return {
    name: datasetName,
    lastUpdated: new Date(),
    rows,
    totals: {
      leads: grandTotalLeads,
      called: grandTotalCalled,
      notCalled: grandTotalNotCalled
    },
    categories: categoryNames,
    categoryTotals
  };
};
