import { useMemo, useState } from "react";
import { ArrowUpDown, Search } from "lucide-react";

export interface Column {
  key: string;
  label: string;
}

interface Props {
  title: string;
  columns: Column[];
  rows: Record<string, string | number>[];
  pageSize?: number;
  emptyText?: string;
}

export function DataTable({ title, columns, rows, pageSize = 8, emptyText = "لا توجد بيانات" }: Props) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [dir, setDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = q
      ? rows.filter((r) => columns.some((c) => String(r[c.key] ?? "").toLowerCase().includes(q)))
      : rows;
    if (sortKey) {
      out = [...out].sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        const an = typeof av === "number" ? av : Number(String(av).replace(/[^\d.-]/g, ""));
        const bn = typeof bv === "number" ? bv : Number(String(bv).replace(/[^\d.-]/g, ""));
        const cmp =
          Number.isFinite(an) && Number.isFinite(bn) && String(av) !== "" && String(bv) !== ""
            ? an - bn
            : String(av ?? "").localeCompare(String(bv ?? ""), "ar");
        return dir === "asc" ? cmp : -cmp;
      });
    }
    return out;
  }, [rows, columns, query, sortKey, dir]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages - 1);
  const view = filtered.slice(current * pageSize, current * pageSize + pageSize);

  return (
    <div className="card-elevated overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-base font-bold text-foreground">{title}</h3>
        <div className="no-print relative sm:w-64">
          <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder="بحث…"
            className="w-full rounded-lg border border-input bg-background py-2 pr-9 pl-3 text-sm outline-none transition-colors focus:border-primary"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-right text-sm">
          <thead className="bg-secondary/70">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className="px-4 py-3 font-bold text-secondary-foreground">
                  <button
                    onClick={() => {
                      if (sortKey === c.key) setDir(dir === "asc" ? "desc" : "asc");
                      else {
                        setSortKey(c.key);
                        setDir("asc");
                      }
                    }}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
                  >
                    {c.label}
                    <ArrowUpDown className="size-3.5 opacity-60" />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-muted-foreground">
                  {emptyText}
                </td>
              </tr>
            )}
            {view.map((r, i) => (
              <tr key={i} className="border-t border-border transition-colors hover:bg-secondary/40">
                {columns.map((c) => (
                  <td key={c.key} className="px-4 py-2.5 text-foreground">
                    {String(r[c.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="no-print flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
          <span>
            {filtered.length} سجل — صفحة {current + 1} من {pages}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(Math.max(0, current - 1))}
              disabled={current === 0}
              className="rounded-md border border-input px-3 py-1 font-semibold text-foreground disabled:opacity-40"
            >
              السابق
            </button>
            <button
              onClick={() => setPage(Math.min(pages - 1, current + 1))}
              disabled={current >= pages - 1}
              className="rounded-md border border-input px-3 py-1 font-semibold text-foreground disabled:opacity-40"
            >
              التالي
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
