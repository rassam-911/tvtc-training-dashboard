export type Row = Record<string, string>;

export interface ParsedCsv {
  headers: string[];
  rows: Row[];
  /** Raw cells preserve the source column positions (A, B, ... P). */
  rawRows: string[][];
}

function stripBom(text: string) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function detectDelimiter(lines: string[]): string {
  const candidates = [",", ";", "\t", "|"];
  let best = ",";
  let bestColumns = 1;
  for (const c of candidates) {
    const columns = lines
      .slice(0, 15)
      .reduce((max, line) => Math.max(max, splitLine(line, c).length), 1);
    if (columns > bestColumns) {
      bestColumns = columns;
      best = c;
    }
  }
  return best;
}

function splitLine(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((v) => v.trim());
}

/** Splits raw CSV text into logical lines, honouring quoted newlines. */
function toLines(text: string): string[] {
  const lines: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cur += '""';
        i++;
        continue;
      }
      inQuotes = !inQuotes;
      cur += ch;
      continue;
    }
    if (!inQuotes && (ch === "\n" || ch === "\r")) {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      lines.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.length) lines.push(cur);
  return lines.filter((l) => l.trim().length > 0);
}

export function parseCsv(text: string): ParsedCsv {
  const lines = toLines(stripBom(text));
  if (!lines.length) return { headers: [], rows: [], rawRows: [] };

  // Official exports can start with undelimited report-title rows. Inspect the
  // same range used to locate the header instead of trusting the first line.
  const delimiter = detectDelimiter(lines);
  const allCells = lines.map((l) => splitLine(l, delimiter));

  // Some official reports have title rows above the real header.
  // The header row is the first row with the most non-empty cells.
  let headerIndex = 0;
  let maxCells = 0;
  for (let i = 0; i < Math.min(allCells.length, 15); i++) {
    const filled = (allCells[i] ?? []).filter((c) => c !== "").length;
    if (filled > maxCells) {
      maxCells = filled;
      headerIndex = i;
    }
  }

  const headers = (allCells[headerIndex] ?? []).map((h, i) => (h === "" ? `col_${i}` : h));
  const rows: Row[] = [];
  const rawRows: string[][] = [];
  for (let i = headerIndex + 1; i < allCells.length; i++) {
    const cells = allCells[i] ?? [];
    if (cells.every((c) => c === "")) continue;
    rawRows.push(cells);
    const row: Row = {};
    headers.forEach((h, idx) => {
      row[h] = cells[idx] ?? "";
    });
    rows.push(row);
  }
  return { headers, rows, rawRows };
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("تعذر قراءة الملف"));
    reader.onload = () => {
      const buf = reader.result as ArrayBuffer;
      let text = new TextDecoder("utf-8").decode(buf);
      // Fallback for Windows-1256 encoded Arabic exports.
      if (text.includes("\uFFFD")) {
        try {
          text = new TextDecoder("windows-1256").decode(buf);
        } catch {
          /* keep utf-8 result */
        }
      }
      resolve(text);
    };
    reader.readAsArrayBuffer(file);
  });
}
