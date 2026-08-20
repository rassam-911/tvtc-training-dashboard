import type { ParsedCsv, Row } from "./csv";

const norm = (s: string) =>
  s
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const PRESENT_WORDS = ["حاضر", "حضور", "present", "نعم", "yes", "تم", "منفذ", "مسجل", "مكتمل"];
const ABSENT_WORDS = ["غائب", "غياب", "absent", "لا", "no", "لم", "غير منفذ", "غير مسجل"];

function findColumn(
  headers: string[],
  keywords: string[],
  exclude: (string | null)[] = [],
): string | null {
  const skip = new Set(exclude.filter(Boolean) as string[]);
  // Prefer an exact normalized header. Partial matching alone can incorrectly
  // select "التحضير المسجل" for "إجمالي التحضير" depending on column order.
  for (const kw of keywords) {
    const found = headers.find((h) => !skip.has(h) && norm(h) === norm(kw));
    if (found) return found;
  }
  for (const kw of keywords) {
    const found = headers.find((h) => !skip.has(h) && norm(h).includes(norm(kw)));
    if (found) return found;
  }
  return null;
}

function toNumber(value: string | undefined): number | null {
  if (!value) return null;
  const cleaned = value
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[٬,]/g, "")
    .replace(/٫/g, ".")
    .replace(/[^0-9.\-]/g, "");
  if (cleaned === "" || cleaned === "-" || cleaned === ".") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function isTruthyCell(value: string | undefined): boolean {
  if (value === undefined) return false;
  const v = norm(value);
  if (v === "") return false;
  if (ABSENT_WORDS.some((w) => v.includes(norm(w))) && !PRESENT_WORDS.some((w) => v === norm(w)))
    return false;
  if (PRESENT_WORDS.some((w) => v.includes(norm(w)))) return true;
  const n = toNumber(value);
  if (n !== null) return n > 0;
  return false;
}

function sumColumn(rows: Row[], col: string | null): number | null {
  if (!col) return null;
  let sum = 0;
  let seen = 0;
  for (const r of rows) {
    const n = toNumber(r[col]);
    if (n !== null) {
      sum += n;
      seen++;
    }
  }
  return seen ? sum : null;
}

function countTruthy(rows: Row[], col: string | null): number | null {
  if (!col) return null;
  return rows.filter((r) => isTruthyCell(r[col])).length;
}

function uniqueCount(rows: Row[], col: string | null): number | null {
  if (!col) return null;
  const set = new Set<string>();
  for (const r of rows) {
    const v = (r[col] ?? "").trim();
    if (v) set.add(v);
  }
  return set.size || null;
}

export interface ProgramCount {
  name: string;
  count: number;
}

/** ST06: continuing trainees report */
export interface ContinuingStats {
  totalTrainees: number;
  programs: number;
  sections: number;
  departments: number;
  byProgram: ProgramCount[];
  sectionsByProgram: ProgramCount[];
}

/** S009: attendance & preparation report */
export interface AttendanceStats {
  totalPreparation: number;
  registeredPreparation: number;
  /** نسبة حضور المتدربين = التحضير المسجل ÷ إجمالي التحضير */
  attendanceRate: number;
  totalSections: number;
  executedSections: number;
  executionRate: number;
}


const pct = (part: number, total: number) => (total > 0 ? (part / total) * 100 : 0);

export function analyzeSt06(csv: ParsedCsv): ContinuingStats {
  const { headers, rows } = csv;
  const idCol = findColumn(headers, [
    "الرقم التدريبي",
    "رقم المتدرب",
    "هوية المتدرب",
    "رقم الهوية",
    "المتدرب",
    "trainee",
    "student",
  ]);
  const programCol = findColumn(headers, ["البرنامج", "التخصص", "برنامج", "program", "major"]);
  const sectionCol = findColumn(headers, ["الشعبه", "الشعبة", "رقم الشعبه", "section"]);
  const deptCol = findColumn(headers, [
    "القسم التدريبي",
    "القسم",
    "الاقسام",
    "department",
    "dept",
  ]);
  const countCol = findColumn(headers, ["عدد المتدربين", "المستمرين", "عدد المستمرين"]);

  const sumTrainees = sumColumn(rows, countCol);
  const totalTrainees = sumTrainees ?? uniqueCount(rows, idCol) ?? rows.length;

  const byProgramMap = new Map<string, number>();
  if (programCol) {
    for (const r of rows) {
      const p = (r[programCol] ?? "").trim();
      if (!p) continue;
      const inc = countCol ? (toNumber(r[countCol]) ?? 0) : 1;
      byProgramMap.set(p, (byProgramMap.get(p) ?? 0) + inc);
    }
  }
  const byProgram = [...byProgramMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const sectionsMap = new Map<string, Set<string>>();
  if (programCol && sectionCol) {
    for (const r of rows) {
      const p = (r[programCol] ?? "").trim();
      const sec = (r[sectionCol] ?? "").trim();
      if (!p || !sec) continue;
      const set = sectionsMap.get(p) ?? new Set<string>();
      set.add(sec);
      sectionsMap.set(p, set);
    }
  }
  const sectionsByProgram = [...sectionsMap.entries()]
    .map(([name, set]) => ({ name, count: set.size }))
    .sort((a, b) => b.count - a.count);

  return {
    totalTrainees,
    sectionsByProgram,
    programs: uniqueCount(rows, programCol) ?? 0,
    sections: uniqueCount(rows, sectionCol) ?? 0,
    departments: uniqueCount(rows, deptCol) ?? 0,
    byProgram,
  };
}

export function analyzeS009(csv: ParsedCsv): AttendanceStats {
  const { headers, rows, rawRows } = csv;
  const totalPrepCol = findColumn(headers, [
    "اجمالي التحضير",
    "إجمالي التحضير",
    "التحضير المطلوب",
    "عدد التحضير",
    "المطلوب",
  ]);
  const registeredPrepCol = findColumn(
    headers,
    [
      "تحضير مسجل",
      "التحضير المسجل",
      "إجمالي التحضير المسجل",
      "اجمالي التحضير المسجل",
      "التحضير المنفذ",
      "تم التحضير",
      "المسجل",
      "registered",
    ],
    [totalPrepCol],
  );
  // إجمالي التحضير = مجموع قيم عمود إجمالي التحضير لكل الصفوف
  const totalPreparation = sumColumn(rows, totalPrepCol) ?? 0;
  const registeredPreparation = sumColumn(rows, registeredPrepCol) ?? 0;

  // تطبيق معادلات Excel حرفياً حسب موضع العمود، دون مطابقة أسماء أو استنتاجات:
  // COUNT(B:B) — B هو الفهرس 1 في صف CSV.
  const totalSections = rawRows.reduce(
    (count, cells) => count + (toNumber(cells[1]) !== null ? 1 : 0),
    0,
  );

  // COUNTIF(P:P, ">0") — P هو الفهرس 15 في صف CSV.
  const executedSections = rawRows.reduce((count, cells) => {
    const value = toNumber(cells[15]);
    return count + (value !== null && value > 0 ? 1 : 0);
  }, 0);

  return {
    totalPreparation,
    registeredPreparation,
    attendanceRate: pct(registeredPreparation, totalPreparation),
    totalSections,
    executedSections,
    executionRate: pct(executedSections, totalSections),
  };
}

