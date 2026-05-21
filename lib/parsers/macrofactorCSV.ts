export interface MacroFactorRow {
  date: string;
  weight?: number;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  fiber?: number;
  steps?: number;
}

export interface ParseResult {
  rows: MacroFactorRow[];
  errors: string[];
  dateRange: { start: string; end: string } | null;
}

// Column header aliases — case-insensitive, order-independent
const COLUMN_MAP: Record<string, keyof MacroFactorRow> = {
  date: "date",
  weight: "weight",
  calories: "calories",
  "energy (kcal)": "calories",
  kcal: "calories",
  protein: "protein",
  "protein (g)": "protein",
  carbohydrates: "carbs",
  carbs: "carbs",
  "carbohydrates (g)": "carbs",
  fat: "fat",
  "fat (g)": "fat",
  fiber: "fiber",
  "fiber (g)": "fiber",
  steps: "steps",
};

export function parseMacroFactorCSV(csvText: string): ParseResult {
  const lines = csvText.trim().split(/\r?\n/);
  const errors: string[] = [];
  const rows: MacroFactorRow[] = [];

  if (lines.length < 2) {
    return { rows, errors: ["File appears empty or has no data rows."], dateRange: null };
  }

  const headerLine = lines[0];
  const rawHeaders = headerLine.split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  const colIndices: Partial<Record<keyof MacroFactorRow, number>> = {};

  rawHeaders.forEach((header, i) => {
    const mapped = COLUMN_MAP[header.toLowerCase()];
    if (mapped && colIndices[mapped] === undefined) {
      colIndices[mapped] = i;
    }
  });

  if (colIndices.date === undefined) {
    return { rows, errors: ["Could not find a Date column in the CSV."], dateRange: null };
  }

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const cells = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const dateRaw = cells[colIndices.date!];
    if (!dateRaw) continue;

    // Parse various date formats: YYYY-MM-DD, MM/DD/YYYY, DD/MM/YYYY
    let dateStr: string;
    const isoMatch = dateRaw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const slashMatch = dateRaw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);

    if (isoMatch) {
      dateStr = dateRaw.substring(0, 10);
    } else if (slashMatch) {
      dateStr = `${slashMatch[3]}-${slashMatch[1].padStart(2, "0")}-${slashMatch[2].padStart(2, "0")}`;
    } else {
      errors.push(`Row ${i + 1}: unrecognised date format "${dateRaw}"`);
      continue;
    }

    const row: MacroFactorRow = { date: dateStr };
    (["weight", "calories", "protein", "carbs", "fat", "fiber", "steps"] as const).forEach(
      (field) => {
        const idx = colIndices[field];
        if (idx !== undefined && cells[idx]) {
          const val = parseFloat(cells[idx]);
          if (!isNaN(val)) row[field] = val;
        }
      }
    );

    rows.push(row);
  }

  rows.sort((a, b) => a.date.localeCompare(b.date));
  const dateRange =
    rows.length > 0
      ? { start: rows[0].date, end: rows[rows.length - 1].date }
      : null;

  return { rows, errors, dateRange };
}
