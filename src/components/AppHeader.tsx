import { Printer, FileDown, CalendarDays } from "lucide-react";

import logoAsset from "@/assets/tvtc-logo.png.asset.json";

const logo = logoAsset.url;

export interface OrgInfo {
  college: string;
  department: string;
  term: string;
}

interface Props {
  info: OrgInfo;
  onChange: (info: OrgInfo) => void;
  onPrint: () => void;
}

const today = () =>
  new Date().toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

export function AppHeader({ info, onChange, onPrint }: Props) {
  const terms = [
    "الفصل التدريبي الأول ١٤٤٨هـ",
    "الفصل التدريبي الثاني ١٤٤٨هـ",
  ];

  const field = (key: keyof OrgInfo, label: string, placeholder: string) => (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-[11px] font-semibold text-primary-foreground/80">{label}</span>
      <input
        value={info[key]}
        onChange={(e) => onChange({ ...info, [key]: e.target.value })}
        placeholder={placeholder}
        className="w-full rounded-lg border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-1.5 text-sm font-semibold text-primary-foreground outline-none transition-colors placeholder:text-primary-foreground/50 focus:border-primary-foreground/60"
      />
    </label>
  );

  return (
    <header className="brand-gradient sticky top-0 z-40 px-4 py-3 text-primary-foreground shadow-[var(--shadow-elevated)] print:static">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <img
            src={logo}
            alt="شعار المؤسسة العامة للتدريب التقني والمهني"
            width={56}
            height={56}
            className="size-12 rounded-xl bg-primary-foreground/95 p-1"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold sm:text-base">
              المؤسسة العامة للتدريب التقني والمهني
            </p>
            <p className="truncate text-xs text-primary-foreground/75">
              {info.college || "الكلية التقنية"} — {info.department || "القسم التدريبي"}
            </p>
          </div>
        </div>

        <div className="no-print grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3 lg:max-w-2xl">
          {field("college", "الكلية التقنية", "اكتب اسم الكلية")}
          {field("department", "القسم التدريبي", "اكتب اسم القسم")}
          <label className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] font-semibold text-primary-foreground/80">الفصل التدريبي</span>
            <select
              value={info.term}
              onChange={(e) => onChange({ ...info, term: e.target.value })}
              className="w-full appearance-none rounded-lg border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-1.5 text-sm font-semibold text-primary-foreground outline-none transition-colors focus:border-primary-foreground/60 [&>option]:bg-primary [&>option]:text-primary-foreground"
            >
              {terms.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-lg bg-primary-foreground/10 px-3 py-1.5 text-xs font-semibold xl:flex">
            <CalendarDays className="size-3.5" /> {today()}
          </span>
          <div className="no-print flex gap-2">
            <button
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-foreground/15 px-3 py-2 text-xs font-bold transition-colors hover:bg-primary-foreground/25"
            >
              <Printer className="size-4" /> طباعة
            </button>
            <button
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-foreground px-3 py-2 text-xs font-bold text-primary transition-opacity hover:opacity-90"
            >
              <FileDown className="size-4" /> تصدير PDF
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
