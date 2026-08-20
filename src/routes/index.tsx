import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Users,
  UserCheck,
  Percent,
  ClipboardList,
  ClipboardCheck,
  GraduationCap,
  Layers,
  CheckSquare,
  BookOpen,
  Building2,
  RefreshCw,
  Clock,
  AlertCircle,
  BarChart3,
  Table2,
  Gauge,
  FileText,
} from "lucide-react";

import logoAsset from "@/assets/tvtc-logo.png.asset.json";
import { AppHeader, type OrgInfo } from "@/components/AppHeader";
import { FileDrop, type FileStatus } from "@/components/FileDrop";
import { StatCard, type Tone } from "@/components/StatCard";
import { CircularProgress } from "@/components/CircularProgress";
import { DataTable, type Column } from "@/components/DataTable";
import { parseCsv, readFileAsText, type ParsedCsv } from "@/lib/csv";
import { analyzeS009, analyzeSt06, type AttendanceStats, type ContinuingStats } from "@/lib/analysis";

const logo = logoAsset.url;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "برنامج متابعة سير العملية التدريبية للأقسام التدريبية" },
      {
        name: "description",
        content:
          "منصة تحليلية لقراءة تقارير SO09 وST06 واستخراج مؤشرات الحضور والتحضير والشعب التدريبية وإصدار تقارير تنفيذية جاهزة للطباعة.",
      },
      { property: "og:title", content: "برنامج متابعة سير العملية التدريبية للأقسام التدريبية" },
      {
        property: "og:description",
        content: "منصة تحليلية لقراءة تقارير SO09 وST06 واستخراج مؤشرات الحضور والتحضير والشعب التدريبية وإصدار تقارير تنفيذية جاهزة للطباعة.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const fmt = (n: number) => new Intl.NumberFormat("ar-SA-u-nu-latn").format(Math.round(n));
const pct = (n: number) => `${n.toFixed(1)}%`;

function rateTone(rate: number): Tone {
  if (rate >= 90) return "success";
  if (rate >= 75) return "warning";
  return "danger";
}

function rateHint(rate: number): string {
  if (rate >= 90) return "أداء ممتاز";
  if (rate >= 75) return "أداء مقبول — يحتاج متابعة";
  return "أداء منخفض — يتطلب إجراء";
}

const norm = (s: string) =>
  s.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/\s+/g, " ").trim().toLowerCase();

function findHeader(headers: string[], keywords: string[]): string | null {
  for (const kw of keywords) {
    const h = headers.find((x) => norm(x).includes(norm(kw)));
    if (h) return h;
  }
  return null;
}

function tableFrom(csv: ParsedCsv | null, max = 7) {
  if (!csv) return { columns: [] as Column[], rows: [] as Record<string, string>[] };
  const columns = csv.headers
    .filter((h) => !h.startsWith("col_"))
    .slice(0, max)
    .map((h) => ({ key: h, label: h }));
  const rows = csv.rows.map((r) => {
    const o: Record<string, string> = {};
    columns.forEach((c) => (o[c.key] = r[c.key] ?? ""));
    return o;
  });
  return { columns, rows };
}

function Index() {
  const [org, setOrg] = useState<OrgInfo>({
    college: "",
    department: "",
    term: "الفصل التدريبي الأول ١٤٤٨هـ",
  });
  const [st06File, setSt06File] = useState<File | null>(null);
  const [s009File, setS009File] = useState<File | null>(null);
  const [st06Status, setSt06Status] = useState<FileStatus | undefined>();
  const [s009Status, setS009Status] = useState<FileStatus | undefined>();
  const [st06Csv, setSt06Csv] = useState<ParsedCsv | null>(null);
  const [s009Csv, setS009Csv] = useState<ParsedCsv | null>(null);
  const [continuing, setContinuing] = useState<ContinuingStats | null>(null);
  const [attendance, setAttendance] = useState<AttendanceStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [analyzedAt, setAnalyzedAt] = useState<Date | null>(null);
  const [totalTrainers, setTotalTrainers] = useState<string>("");
  const [presentTrainers, setPresentTrainers] = useState<string>("");

  const runAnalysis = useCallback(async (st06: File, s009: File) => {
    setLoading(true);
    setError(null);
    try {
      const [st06Text, s009Text] = await Promise.all([readFileAsText(st06), readFileAsText(s009)]);
      const st06Parsed = parseCsv(st06Text);
      const s009Parsed = parseCsv(s009Text);
      setSt06Csv(st06Parsed);
      setS009Csv(s009Parsed);
      setSt06Status({ name: st06.name, records: st06Parsed.rows.length, uploadedAt: new Date() });
      setS009Status({ name: s009.name, records: s009Parsed.rows.length, uploadedAt: new Date() });
      setContinuing(analyzeSt06(st06Parsed));
      setAttendance(analyzeS009(s009Parsed));
      setAnalyzedAt(new Date());
    } catch {
      setError("تعذر تحليل الملفات. تأكد من أن الملفين بصيغة CSV صحيحة.");
      setContinuing(null);
      setAttendance(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (st06File && s009File) void runAnalysis(st06File, s009File);
  }, [st06File, s009File, runAnalysis]);

  const trainersTotalNum = Number(totalTrainers) || 0;
  const trainersPresentNum = Number(presentTrainers) || 0;
  const trainerRate = trainersTotalNum > 0 ? (trainersPresentNum / trainersTotalNum) * 100 : 0;
  const hasTrainerRate = trainersTotalNum > 0;

  const traineesTotal = continuing?.totalTrainees ?? 0;
  const traineesRate = attendance?.attendanceRate ?? 0;
  const traineesPresent = Math.round((traineesRate / 100) * traineesTotal);

  const attendanceData = useMemo(
    () =>
      attendance
        ? [
            { name: "حضور المدربين", القيمة: Number(trainerRate.toFixed(1)) },
            { name: "حضور المتدربين", القيمة: Number(traineesRate.toFixed(1)) },
            { name: "تنفيذ الشعب", القيمة: Number(attendance.executionRate.toFixed(1)) },
          ]
        : [],
    [attendance, trainerRate, traineesRate],
  );

  const programData = useMemo(() => (continuing ? continuing.byProgram.slice(0, 10) : []), [continuing]);
  const sectionsProgramData = useMemo(
    () => (continuing ? continuing.sectionsByProgram.slice(0, 10) : []),
    [continuing],
  );

  const sectionsData = useMemo(
    () =>
      attendance
        ? [
            { name: "الشعب المنفذة", value: attendance.executedSections },
            {
              name: "الشعب غير المنفذة",
              value: Math.max(0, attendance.totalSections - attendance.executedSections),
            },
          ]
        : [],
    [attendance],
  );

  const programsTable = useMemo(() => {
    if (!continuing) return [];
    const secMap = new Map(continuing.sectionsByProgram.map((s) => [s.name, s.count]));
    return continuing.byProgram.map((p) => ({
      name: p.name,
      trainees: p.count,
      sections: secMap.get(p.name) ?? 0,
    }));
  }, [continuing]);

  const sectionsTable = useMemo(() => tableFrom(s009Csv), [s009Csv]);
  const traineesTable = useMemo(() => tableFrom(st06Csv), [st06Csv]);

  const trainersTable = useMemo(() => {
    const csv = s009Csv ?? st06Csv;
    if (!csv) return [] as { name: string; sections: number }[];
    const col = findHeader(csv.headers, ["المدرب", "اسم المدرب", "trainer", "instructor"]);
    if (!col) return [];
    const map = new Map<string, number>();
    for (const r of csv.rows) {
      const v = (r[col] ?? "").trim();
      if (!v) continue;
      map.set(v, (map.get(v) ?? 0) + 1);
    }
    return [...map.entries()]
      .map(([name, sections]) => ({ name, sections }))
      .sort((a, b) => b.sections - a.sections);
  }, [s009Csv, st06Csv]);

  const hasResults = Boolean(continuing && attendance);

  const reset = () => {
    setSt06File(null);
    setS009File(null);
    setSt06Status(undefined);
    setS009Status(undefined);
    setSt06Csv(null);
    setS009Csv(null);
    setContinuing(null);
    setAttendance(null);
    setAnalyzedAt(null);
    setError(null);
  };

  const print = () => window.print();

  const reportDate = new Date().toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="min-h-screen bg-background">
      <AppHeader info={org} onChange={setOrg} onPrint={print} />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 pb-20">
        {/* Hero */}
        <section className="no-print animate-fade-up panel overflow-hidden">
          <div className="brand-gradient px-6 py-8 text-primary-foreground">
            <p className="mb-2 inline-block rounded-full bg-primary-foreground/15 px-3 py-1 text-[11px] font-bold">
              منصة متابعة مؤسسية
            </p>
            <h1 className="text-2xl leading-relaxed font-extrabold sm:text-3xl">
              برنامج متابعة سير العملية التدريبية للأقسام التدريبية
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-primary-foreground/80">
              نظام تحليلي متكامل يقرأ تقارير SO09 وST06 داخل المتصفح ويحوّلها إلى مؤشرات أداء ورسوم
              بيانية تفاعلية وتقرير تنفيذي جاهز للطباعة — بدون تسجيل دخول وبدون قاعدة بيانات.
            </p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-primary-foreground/10 px-3 py-1.5 text-xs font-semibold text-primary-foreground/95">
              إعداد المهندس: رسام بن حزام البقمي — Rassam@tvtc.gov.sa
            </p>
          </div>

          <div className="grid gap-4 p-6 sm:grid-cols-2">
            <FileDrop
              title="تقرير SO09"
              subtitle="بيانات الحضور والتحضير والشعب (CSV)"
              status={s009Status}
              onFile={setS009File}
            />
            <FileDrop
              title="تقرير ST06"
              subtitle="بيانات المتدربين المستمرين والبرامج (CSV)"
              status={st06Status}
              onFile={setSt06File}
            />
          </div>
        </section>

        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/8 p-4 text-sm font-medium text-destructive">
            <AlertCircle className="size-5 shrink-0" />
            {error}
          </div>
        )}

        {loading && (
          <p className="text-center text-sm font-medium text-muted-foreground">جارٍ تحليل الملفات…</p>
        )}

        {!hasResults && !loading && !error && (
          <p className="no-print rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            الرجاء رفع الملفين لبدء التحليل تلقائياً.
          </p>
        )}

        {hasResults && continuing && attendance && (
          <>
            <div className="no-print flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="size-4 text-primary" />
                <span>
                  آخر تحليل:{" "}
                  <strong className="text-foreground">
                    {analyzedAt?.toLocaleString("ar-SA-u-ca-gregory-nu-latn", {
                      dateStyle: "full",
                      timeStyle: "short",
                    })}
                  </strong>
                </span>
              </div>
              <button
                onClick={reset}
                className="inline-flex items-center gap-2 rounded-lg border border-input bg-background px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary"
              >
                <RefreshCw className="size-4" /> تحليل جديد
              </button>
            </div>

            {/* Trainer manual inputs */}
            <section className="no-print grid gap-4 sm:grid-cols-2">
              <label className="card-elevated flex flex-col gap-2 p-4">
                <span className="text-sm font-semibold text-foreground">إجمالي عدد المدربين</span>
                <input
                  type="number"
                  min={0}
                  value={totalTrainers}
                  onChange={(e) => setTotalTrainers(e.target.value)}
                  placeholder="أدخل العدد"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="card-elevated flex flex-col gap-2 p-4">
                <span className="text-sm font-semibold text-foreground">عدد المدربين الحاضرين</span>
                <input
                  type="number"
                  min={0}
                  value={presentTrainers}
                  onChange={(e) => setPresentTrainers(e.target.value)}
                  placeholder="أدخل العدد"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
            </section>

            {/* KPIs */}
            <section className="animate-fade-up space-y-4">
              <h2 className="flex items-center gap-2 border-r-4 border-primary pr-3 text-xl font-bold text-foreground">
                <Gauge className="size-5 text-primary" /> لوحة المؤشرات الرئيسية
              </h2>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard label="إجمالي عدد المدربين" value={fmt(trainersTotalNum)} icon={Users} formula="إدخال يدوي من القسم التدريبي" />
                <StatCard
                  label="عدد المدربين الحاضرين"
                  value={fmt(trainersPresentNum)}
                  icon={UserCheck}
                  tone="success"
                  formula="إدخال يدوي من القسم التدريبي"
                />
                <StatCard
                  label="نسبة حضور المدربين"
                  value={`${fmt(trainersPresentNum)} من ${fmt(trainersTotalNum)}`}
                  icon={Percent}
                  tone={hasTrainerRate ? rateTone(trainerRate) : "neutral"}
                  percent={hasTrainerRate ? trainerRate : 0}
                  hint={hasTrainerRate ? rateHint(trainerRate) : "أدخل بيانات المدربين"}
                  formula="المدربون الحاضرون ÷ إجمالي المدربين × 100"
                />
                <StatCard
                  label="إجمالي التحضير"
                  value={fmt(attendance.totalPreparation)}
                  icon={ClipboardList}
                  formula="SUM(عمود إجمالي التحضير) من تقرير SO09"
                />
                <StatCard
                  label="التحضير المسجل"
                  value={fmt(attendance.registeredPreparation)}
                  icon={ClipboardCheck}
                  tone="success"
                  formula="SUM(عمود التحضير المسجل) من تقرير SO09"
                />
                <StatCard
                  label="إجمالي عدد المتدربين"
                  value={fmt(traineesTotal)}
                  icon={GraduationCap}
                  formula="إجمالي المتدربين المستمرين من تقرير ST06"
                />
                <StatCard
                  label="عدد المتدربين الحاضرين"
                  value={fmt(traineesPresent)}
                  icon={UserCheck}
                  tone="success"
                  formula="نسبة حضور المتدربين × إجمالي عدد المتدربين (تقريب لأقرب صحيح)"
                />
                <StatCard
                  label="نسبة حضور المتدربين"
                  value={`${fmt(attendance.registeredPreparation)} من ${fmt(attendance.totalPreparation)}`}
                  icon={Percent}
                  tone={rateTone(attendance.attendanceRate)}
                  percent={attendance.attendanceRate}
                  hint={rateHint(attendance.attendanceRate)}
                  formula="التحضير المسجل ÷ إجمالي التحضير × 100"
                />
                <StatCard
                  label="عدد الشعب الإجمالية"
                  value={fmt(attendance.totalSections)}
                  icon={Layers}
                  formula="COUNT للعمود B (الشعبة) في تقرير SO09"
                />
                <StatCard
                  label="عدد الشعب المنفذة"
                  value={fmt(attendance.executedSections)}
                  icon={CheckSquare}
                  tone="success"
                  formula='COUNTIF للعمود P بشرط ">0" في تقرير SO09'
                />
                <StatCard
                  label="نسبة الشعب المنفذة"
                  value={`${fmt(attendance.executedSections)} من ${fmt(attendance.totalSections)}`}
                  icon={Percent}
                  tone={rateTone(attendance.executionRate)}
                  percent={attendance.executionRate}
                  hint={rateHint(attendance.executionRate)}
                  formula="الشعب المنفذة ÷ الشعب الإجمالية × 100"
                />
                <StatCard
                  label="عدد البرامج / الأقسام"
                  value={`${fmt(continuing.programs)} برنامج · ${fmt(continuing.departments)} قسم`}
                  icon={BookOpen}
                  formula="عدد القيم الفريدة لأعمدة البرنامج والقسم في تقرير ST06"
                />
              </div>
            </section>

            {/* Charts */}
            <section className="animate-fade-up space-y-4">
              <h2 className="flex items-center gap-2 border-r-4 border-primary pr-3 text-xl font-bold text-foreground">
                <BarChart3 className="size-5 text-primary" /> الرسوم البيانية التفاعلية
              </h2>

              <div className="grid gap-4 lg:grid-cols-3">
                <div className="card-elevated flex flex-col items-center gap-3 p-5">
                  <h3 className="text-sm font-bold text-foreground">نسبة حضور المتدربين</h3>
                  <CircularProgress
                    value={attendance.attendanceRate}
                    size={140}
                    stroke={13}
                    tone={rateTone(attendance.attendanceRate)}
                  />
                </div>
                <div className="card-elevated flex flex-col items-center gap-3 p-5">
                  <h3 className="text-sm font-bold text-foreground">نسبة حضور المدربين</h3>
                  <CircularProgress
                    value={trainerRate}
                    size={140}
                    stroke={13}
                    tone={hasTrainerRate ? rateTone(trainerRate) : "neutral"}
                  />
                </div>
                <div className="card-elevated flex flex-col items-center gap-3 p-5">
                  <h3 className="text-sm font-bold text-foreground">نسبة تنفيذ الشعب</h3>
                  <CircularProgress
                    value={attendance.executionRate}
                    size={140}
                    stroke={13}
                    tone={rateTone(attendance.executionRate)}
                  />
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="card-elevated p-5">
                  <h3 className="mb-4 text-base font-bold text-foreground">مقارنة النسب الرئيسية</h3>
                  <div className="h-72 w-full" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={attendanceData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
                        <ReTooltip formatter={(v: number) => `${v}%`} />
                        <Bar dataKey="القيمة" radius={[8, 8, 0, 0]}>
                          {attendanceData.map((d) => (
                            <Cell
                              key={d.name}
                              fill={
                                d.القيمة >= 90
                                  ? "var(--success)"
                                  : d.القيمة >= 75
                                    ? "var(--warning)"
                                    : "var(--destructive)"
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card-elevated p-5">
                  <h3 className="mb-4 text-base font-bold text-foreground">الشعب المنفذة وغير المنفذة</h3>
                  <div className="h-72 w-full" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={sectionsData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={3}
                        >
                          <Cell fill="var(--primary)" />
                          <Cell fill="var(--warning)" />
                        </Pie>
                        <ReTooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card-elevated p-5">
                  <h3 className="mb-4 text-base font-bold text-foreground">توزيع المتدربين حسب البرامج</h3>
                  <div className="h-72 w-full" dir="ltr">
                    {programData.length ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={programData} layout="vertical" margin={{ left: 24 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                          <XAxis type="number" tick={{ fontSize: 12 }} />
                          <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} />
                          <ReTooltip />
                          <Bar dataKey="count" fill="var(--primary)" radius={[0, 8, 8, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
                        لا يوجد عمود للبرامج في تقرير ST06
                      </p>
                    )}
                  </div>
                </div>

                <div className="card-elevated p-5">
                  <h3 className="mb-4 text-base font-bold text-foreground">توزيع الشعب حسب البرامج</h3>
                  <div className="h-72 w-full" dir="ltr">
                    {sectionsProgramData.length ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={sectionsProgramData} layout="vertical" margin={{ left: 24 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                          <XAxis type="number" tick={{ fontSize: 12 }} />
                          <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} />
                          <ReTooltip />
                          <Bar dataKey="count" fill="var(--primary-glow)" radius={[0, 8, 8, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
                        لا تتوفر بيانات الشعب حسب البرنامج
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Tables */}
            <section className="no-print animate-fade-up space-y-4">
              <h2 className="flex items-center gap-2 border-r-4 border-primary pr-3 text-xl font-bold text-foreground">
                <Table2 className="size-5 text-primary" /> الجداول التفصيلية
              </h2>

              <DataTable
                title="بيانات البرامج"
                columns={[
                  { key: "name", label: "البرنامج" },
                  { key: "trainees", label: "عدد المتدربين" },
                  { key: "sections", label: "عدد الشعب" },
                ]}
                rows={programsTable}
                emptyText="لا يوجد عمود للبرامج في تقرير ST06"
              />

              <DataTable
                title="بيانات الشعب (SO09)"
                columns={sectionsTable.columns}
                rows={sectionsTable.rows}
              />

              <DataTable
                title="بيانات المدربين"
                columns={[
                  { key: "name", label: "المدرب" },
                  { key: "sections", label: "عدد السجلات" },
                ]}
                rows={trainersTable}
                emptyText="لا يوجد عمود للمدربين في التقارير المرفوعة"
              />

              <DataTable
                title="بيانات المتدربين (ST06)"
                columns={traineesTable.columns}
                rows={traineesTable.rows}
              />
            </section>

            {/* Executive report (print) */}
            <section className="animate-fade-up space-y-4">
              <h2 className="no-print flex items-center gap-2 border-r-4 border-primary pr-3 text-xl font-bold text-foreground">
                <FileText className="size-5 text-primary" /> التقرير التنفيذي
              </h2>

              <div className="print-sheet print-break panel space-y-5 p-6">
                <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={logo}
                      alt="شعار المؤسسة"
                      width={56}
                      height={56}
                      loading="lazy"
                      className="size-14"
                    />
                    <div>
                      <p className="text-sm font-extrabold text-foreground">
                        المؤسسة العامة للتدريب التقني والمهني
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {org.college} — {org.department}
                      </p>
                      <p className="text-xs text-muted-foreground">{org.term}</p>
                      <p className="text-[10px] text-muted-foreground/80">
                        إعداد المهندس: رسام بن حزام البقمي — Rassam@tvtc.gov.sa
                      </p>
                    </div>
                  </div>
                  <div className="text-left text-xs text-muted-foreground">
                    <p className="font-bold text-foreground">تقرير متابعة سير العملية التدريبية</p>
                    <p>تاريخ التقرير: {reportDate}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["إجمالي المدربين", fmt(trainersTotalNum)],
                    ["المدربون الحاضرون", fmt(trainersPresentNum)],
                    ["نسبة حضور المدربين", pct(trainerRate)],
                    ["إجمالي التحضير", fmt(attendance.totalPreparation)],
                    ["التحضير المسجل", fmt(attendance.registeredPreparation)],
                    ["إجمالي المتدربين", fmt(traineesTotal)],
                    ["المتدربون الحاضرون", fmt(traineesPresent)],
                    ["نسبة حضور المتدربين", pct(attendance.attendanceRate)],
                    ["الشعب الإجمالية", fmt(attendance.totalSections)],
                    ["الشعب المنفذة", fmt(attendance.executedSections)],
                    ["نسبة تنفيذ الشعب", pct(attendance.executionRate)],
                    ["عدد البرامج", fmt(continuing.programs)],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-border bg-secondary/40 p-3">
                      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
                      <p className="text-lg font-extrabold text-foreground">{value}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-around gap-4 rounded-lg border border-border p-4">
                  <CircularProgress
                    value={trainerRate}
                    size={110}
                    tone={hasTrainerRate ? rateTone(trainerRate) : "neutral"}
                    label="حضور المدربين"
                  />
                  <CircularProgress
                    value={attendance.attendanceRate}
                    size={110}
                    tone={rateTone(attendance.attendanceRate)}
                    label="حضور المتدربين"
                  />
                  <CircularProgress
                    value={attendance.executionRate}
                    size={110}
                    tone={rateTone(attendance.executionRate)}
                    label="تنفيذ الشعب"
                  />
                </div>

                <div className="space-y-2 rounded-lg border border-border p-4">
                  <h3 className="text-sm font-bold text-foreground">الملخص التنفيذي</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    بلغ إجمالي المتدربين المستمرين {fmt(traineesTotal)} متدرباً موزعين على{" "}
                    {fmt(continuing.programs)} برنامجاً تدريبياً و{fmt(continuing.sections)} شعبة ضمن{" "}
                    {fmt(continuing.departments)} قسماً تدريبياً. سجلت نسبة حضور المتدربين{" "}
                    {pct(attendance.attendanceRate)} ({rateHint(attendance.attendanceRate)})، فيما بلغت
                    نسبة تنفيذ الشعب {pct(attendance.executionRate)} بواقع{" "}
                    {fmt(attendance.executedSections)} شعبة منفذة من أصل {fmt(attendance.totalSections)}{" "}
                    شعبة.{" "}
                    {hasTrainerRate
                      ? `وبلغت نسبة حضور المدربين ${pct(trainerRate)} (${rateHint(trainerRate)}).`
                      : "ولم تُدخل بيانات حضور المدربين بعد."}
                  </p>
                  <p className="pt-2 text-xs text-muted-foreground">
                    تم إعداد هذا التقرير آلياً من تقريري SO09 وST06 بتاريخ {reportDate}.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="no-print border-t border-border bg-card py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row">
          <div className="text-center text-sm text-muted-foreground sm:text-right">
            <p className="font-semibold text-foreground">برنامج متابعة سير العملية التدريبية للأقسام التدريبية</p>
            <p className="text-xs">المؤسسة العامة للتدريب التقني والمهني — {org.college}</p>
          </div>
          <div className="text-center text-xs text-muted-foreground sm:text-left">
            <p>إعداد المهندس: رسام بن حزام البقمي</p>
            <p>Rassam@tvtc.gov.sa</p>
          </div>
          <p className="text-xs font-semibold text-foreground">جميع الحقوق محفوظة © {new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  );
}
